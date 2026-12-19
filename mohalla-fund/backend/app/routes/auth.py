"""Authentication, profile, admin role assignment, and household management routes."""

from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from supabase import Client

from app.config.database import get_supabase_admin, get_supabase_anon
from app.schemas.common import (
    AdminRoleAssignRequest,
    HouseholdCreateRequest,
    LoginRequest,
    PasswordResetRequest,
    RegisterRequest,
)
from app.services.audit_service import log_audit_event
from app.utils.dependencies import AuthenticatedUser, get_current_user, require_roles
from app.utils.errors import ApiError

router = APIRouter(tags=["Authentication & Users"])


@router.post("/auth/register", status_code=201)
def register(payload: RegisterRequest, anon: Client = Depends(get_supabase_anon), admin: Client = Depends(get_supabase_admin)):
    """Register a new resident account. Role is always forced server-side to 'resident'."""
    res = anon.auth.sign_up(
        {"email": payload.email, "password": payload.password, "options": {"data": {"full_name": payload.full_name}}}
    )
    if not res.user:
        raise ApiError(400, "REGISTRATION_FAILED", "Could not create user account.")

    # Force default 'resident' role server-side; never accept role from client.
    admin.table("profiles").upsert(
        {
            "id": res.user.id,
            "full_name": payload.full_name,
            "role": "resident",
            "is_demo_data": True,
        }
    ).execute()

    log_audit_event(
        admin,
        actor_id=UUID(res.user.id),
        actor_role="resident",
        action="auth.registered",
        entity_type="profile",
        entity_id=UUID(res.user.id),
    )
    return {"id": res.user.id, "email": res.user.email, "role": "resident", "full_name": payload.full_name}


@router.post("/auth/login")
def login(payload: LoginRequest, anon: Client = Depends(get_supabase_anon)):
    try:
        res = anon.auth.sign_in_with_password({"email": payload.email, "password": payload.password})
    except Exception as exc:
        raise ApiError(401, "INVALID_CREDENTIALS", "Email or password is invalid.") from exc
    if not res.session:
        raise ApiError(401, "INVALID_CREDENTIALS", "Email or password is invalid.")
    return {
        "access_token": res.session.access_token,
        "token_type": "bearer",
        "expires_in": res.session.expires_in,
        "user_id": res.user.id,
    }


@router.post("/auth/logout")
def logout(user: AuthenticatedUser = Depends(get_current_user), admin: Client = Depends(get_supabase_admin)):
    log_audit_event(admin, actor_id=user.id, actor_role=user.role, action="auth.logout", entity_type="profile", entity_id=user.id)
    return {"ok": True, "message": "Signed out. Discard bearer token on client."}


@router.get("/auth/me")
def get_me(user: AuthenticatedUser = Depends(get_current_user)):
    return {
        "id": str(user.id),
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "household_id": str(user.household_id) if user.household_id else None,
        "block_id": str(user.block_id) if user.block_id else None,
        "household_verified": user.household_verified,
        "business_name": user.business_name,
    }


@router.post("/auth/password-reset")
def password_reset(payload: PasswordResetRequest, anon: Client = Depends(get_supabase_anon)):
    anon.auth.reset_password_email(payload.email)
    return {"ok": True, "message": "If an account exists, a password reset link has been sent."}


@router.get("/users/{user_id}")
def get_user_profile(
    user_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: Client = Depends(get_supabase_admin),
):
    """Self or admin only; strips private phone numbers for non-admin responses."""
    if user.role != "admin" and user.id != user_id:
        raise ApiError(403, "ROLE_FORBIDDEN", "You may only view your own profile.")
    row = (
        db.table("profiles")
        .select("id, full_name, role, household_id, business_name, is_active, created_at")
        .eq("id", str(user_id))
        .single()
        .execute()
    ).data
    if not row:
        raise ApiError(404, "USER_NOT_FOUND", "User profile not found.")
    return row


@router.patch("/admin/users/{user_id}/role")
def assign_user_role(
    user_id: UUID,
    payload: AdminRoleAssignRequest,
    admin_user: AuthenticatedUser = Depends(require_roles("admin")),
    db: Client = Depends(get_supabase_admin),
):
    """Only authorized admin workflows may assign or change user roles."""
    updated = (
        db.table("profiles")
        .update({"role": payload.role})
        .eq("id", str(user_id))
        .execute()
    )
    if not updated.data:
        raise ApiError(404, "USER_NOT_FOUND", "Target user profile not found.")

    log_audit_event(
        db,
        actor_id=admin_user.id,
        actor_role=admin_user.role,
        action="admin.role_assigned",
        entity_type="profile",
        entity_id=user_id,
        metadata={"new_role": payload.role, "reason": payload.reason},
    )
    return {"ok": True, "user_id": str(user_id), "role": payload.role}


@router.post("/admin/households", status_code=201)
def create_household(
    payload: HouseholdCreateRequest,
    admin_user: AuthenticatedUser = Depends(require_roles("admin")),
    db: Client = Depends(get_supabase_admin),
):
    res = db.table("households").insert(payload.model_dump(mode="json")).execute()
    row = res.data[0]
    log_audit_event(
        db,
        actor_id=admin_user.id,
        actor_role=admin_user.role,
        action="household.created",
        entity_type="household",
        entity_id=UUID(row["id"]),
    )
    return row


@router.patch("/admin/households/{household_id}/verify")
def verify_household(
    household_id: UUID,
    admin_user: AuthenticatedUser = Depends(require_roles("admin")),
    db: Client = Depends(get_supabase_admin),
):
    res = (
        db.table("households")
        .update({"verification_status": "verified", "verified_by": str(admin_user.id)})
        .eq("id", str(household_id))
        .execute()
    )
    if not res.data:
        raise ApiError(404, "HOUSEHOLD_NOT_FOUND", "Household not found.")
    log_audit_event(
        db,
        actor_id=admin_user.id,
        actor_role=admin_user.role,
        action="household.verified",
        entity_type="household",
        entity_id=household_id,
    )
    return res.data[0]
