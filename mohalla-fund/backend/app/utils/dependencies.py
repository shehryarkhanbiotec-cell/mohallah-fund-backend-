"""Authentication and server-side RBAC dependencies.

All protected endpoints verify the Supabase JWT server-side and load the
authoritative role and block assignment from `public.profiles`.
Client-supplied roles or user IDs are never trusted.
"""

from dataclasses import dataclass
from typing import Callable, Optional
from uuid import UUID

import jwt
from fastapi import Depends, Header
from supabase import Client

from app.config.database import get_supabase_admin
from app.config.settings import get_settings
from app.utils.errors import ApiError


@dataclass(frozen=True)
class AuthenticatedUser:
    id: UUID
    email: Optional[str]
    full_name: str
    role: str
    household_id: Optional[UUID]
    block_id: Optional[UUID]
    household_verified: bool
    business_name: Optional[str] = None


def verify_bearer_token(authorization: Optional[str]) -> dict:
    """Validate Authorization: Bearer <jwt> using configured Supabase JWT secret."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise ApiError(401, "AUTH_REQUIRED", "Missing or malformed Authorization Bearer token.")

    token = authorization.split(" ", 1)[1].strip()
    settings = get_settings()
    if not settings.supabase_jwt_secret:
        raise ApiError(500, "AUTH_CONFIG_MISSING", "SUPABASE_JWT_SECRET is not configured.")

    try:
        payload = jwt.decode(
            token,
            settings.supabase_jwt_secret,
            algorithms=["HS256"],
            audience="authenticated",
        )
        return payload
    except jwt.ExpiredSignatureError as exc:
        raise ApiError(401, "TOKEN_EXPIRED", "Access token has expired.") from exc
    except jwt.InvalidTokenError as exc:
        raise ApiError(401, "INVALID_TOKEN", "Access token could not be verified.") from exc


def get_current_user(
    authorization: Optional[str] = Header(default=None),
    db: Client = Depends(get_supabase_admin),
) -> AuthenticatedUser:
    """Load authoritative profile, role, household verification, and block from DB."""
    claims = verify_bearer_token(authorization)
    user_id = claims.get("sub")
    if not user_id:
        raise ApiError(401, "INVALID_TOKEN", "Token payload is missing subject identifier.")

    result = (
        db.table("profiles")
        .select(
            "id, full_name, role, household_id, business_name, is_active, "
            "households(block_id, verification_status)"
        )
        .eq("id", user_id)
        .single()
        .execute()
    )
    row = result.data
    if not row or not row.get("is_active", False):
        raise ApiError(403, "ACCOUNT_INACTIVE", "User profile is missing or deactivated.")

    hh = row.get("households") or {}
    return AuthenticatedUser(
        id=UUID(row["id"]),
        email=claims.get("email"),
        full_name=row["full_name"],
        role=row["role"],
        household_id=UUID(row["household_id"]) if row.get("household_id") else None,
        block_id=UUID(hh["block_id"]) if hh.get("block_id") else None,
        household_verified=(hh.get("verification_status") == "verified"),
        business_name=row.get("business_name"),
    )


def require_roles(*allowed_roles: str) -> Callable[[AuthenticatedUser], AuthenticatedUser]:
    """Dependency factory enforcing exact server-side role authorization."""

    def _checker(user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
        if user.role not in allowed_roles:
            raise ApiError(
                403,
                "ROLE_FORBIDDEN",
                f"Role '{user.role}' is not permitted to perform this action.",
                {"required_roles": list(allowed_roles)},
            )
        return user

    return _checker
