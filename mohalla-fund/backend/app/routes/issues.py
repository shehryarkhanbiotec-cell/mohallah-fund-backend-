"""Issue reporting, private photo upload, household confirmations & cross-block advisory votes."""

from uuid import UUID, uuid4
from fastapi import APIRouter, Depends, File, UploadFile
from supabase import Client

from app.config.database import get_supabase_admin
from app.config.settings import get_settings
from app.schemas.common import (
    ConfirmationRequest,
    IssueCreateRequest,
    IssueStatusPatchRequest,
    VoteRequest,
)
from app.services.audit_service import log_audit_event
from app.services.permission_service import (
    ensure_cross_block_voter,
    ensure_not_reporter_household,
    ensure_verified_household,
)
from app.utils.dependencies import AuthenticatedUser, get_current_user, require_roles
from app.utils.errors import ApiError

router = APIRouter(prefix="/issues", tags=["Issues, Confirmations & Voting"])

ALLOWED_PHOTO_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024


@router.post("", status_code=201)
def create_issue(
    payload: IssueCreateRequest,
    user: AuthenticatedUser = Depends(require_roles("resident")),
    db: Client = Depends(get_supabase_admin),
):
    block = db.table("blocks").select("id, code").eq("id", str(payload.block_id)).execute()
    if not block.data:
        raise ApiError(400, "INVALID_BLOCK", "Selected block does not exist in Model Town (A–D).")

    is_critical = payload.severity == "safety_critical"
    initial_status = "under_review" if is_critical else "reported"

    res = (
        db.table("issues")
        .insert(
            {
                "title": payload.title,
                "description": payload.description,
                "category": payload.category,
                "block_id": str(payload.block_id),
                "latitude": payload.latitude,
                "longitude": payload.longitude,
                "severity": payload.severity,
                "reporter_profile_id": str(user.id),
                "reporter_household_id": str(user.household_id) if user.household_id else None,
                "status": initial_status,
                "safety_exception_logged": is_critical,
                "is_demo_data": True,
            }
        )
        .execute()
    )
    issue = res.data[0]
    log_audit_event(
        db,
        actor_id=user.id,
        actor_role=user.role,
        action="issue.safety_critical_fast_track" if is_critical else "issue.created",
        entity_type="issue",
        entity_id=UUID(issue["id"]),
        metadata={"severity": payload.severity, "block_id": str(payload.block_id)},
    )
    return issue


@router.get("")
def list_issues(db: Client = Depends(get_supabase_admin)):
    """Public-safe issue list sourced from privacy-filtered view."""
    res = db.table("public_issues_view").select("*").order("created_at", desc=True).execute()
    return {"items": res.data or [], "is_demo_data": True}


@router.get("/{issue_id}")
def get_issue(issue_id: UUID, db: Client = Depends(get_supabase_admin)):
    res = db.table("public_issues_view").select("*").eq("id", str(issue_id)).single().execute()
    if not res.data:
        raise ApiError(404, "ISSUE_NOT_FOUND", "Issue not found.")
    return res.data


@router.patch("/{issue_id}/status")
def patch_issue_status(
    issue_id: UUID,
    payload: IssueStatusPatchRequest,
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    if payload.status in {"rejected", "deferred"} and not (payload.reason and len(payload.reason.strip()) >= 5):
        raise ApiError(422, "REASON_REQUIRED", "A written reason is required when rejecting or deferring an issue.")
    res = db.table("issues").update({"status": payload.status}).eq("id", str(issue_id)).execute()
    if not res.data:
        raise ApiError(404, "ISSUE_NOT_FOUND", "Issue not found.")
    log_audit_event(
        db,
        actor_id=user.id,
        actor_role=user.role,
        action="issue.status_updated",
        entity_type="issue",
        entity_id=issue_id,
        metadata={"status": payload.status, "reason": payload.reason},
    )
    return res.data[0]


@router.post("/{issue_id}/photo")
async def upload_issue_photo(
    issue_id: UUID,
    file: UploadFile = File(...),
    user: AuthenticatedUser = Depends(require_roles("resident")),
    db: Client = Depends(get_supabase_admin),
):
    if file.content_type not in ALLOWED_PHOTO_TYPES:
        raise ApiError(415, "UNSUPPORTED_MEDIA", "Only JPEG, PNG, and WebP photos are permitted.")
    raw = await file.read()
    if len(raw) > MAX_UPLOAD_BYTES:
        raise ApiError(413, "FILE_TOO_LARGE", "Issue photo must be 5 MB or smaller.")

    issue = (
        db.table("issues")
        .select("id, reporter_profile_id")
        .eq("id", str(issue_id))
        .single()
        .execute()
    ).data
    if not issue:
        raise ApiError(404, "ISSUE_NOT_FOUND", "Issue not found.")
    if issue["reporter_profile_id"] != str(user.id):
        raise ApiError(403, "ROLE_FORBIDDEN", "Only the reporting resident may attach the initial issue photo.")

    settings = get_settings()
    ext = file.content_type.split("/")[-1]
    storage_path = f"issues/{issue_id}/{uuid4()}.{ext}"
    db.storage.from_(settings.storage_bucket_issue_photos).upload(
        path=storage_path, file=raw, file_options={"content-type": file.content_type}
    )
    db.table("issues").update(
        {"photo_storage_path": storage_path, "photo_content_type": file.content_type}
    ).eq("id", str(issue_id)).execute()

    log_audit_event(
        db,
        actor_id=user.id,
        actor_role=user.role,
        action="issue.photo_uploaded",
        entity_type="issue",
        entity_id=issue_id,
        metadata={"storage_path": storage_path},
    )
    return {"ok": True, "storage_path": storage_path, "bucket": settings.storage_bucket_issue_photos}


@router.post("/{issue_id}/confirm", status_code=201)
def confirm_issue(
    issue_id: UUID,
    payload: ConfirmationRequest,
    user: AuthenticatedUser = Depends(require_roles("resident")),
    db: Client = Depends(get_supabase_admin),
):
    household_id = ensure_verified_household(user)
    issue = (
        db.table("issues")
        .select("id, reporter_household_id, status")
        .eq("id", str(issue_id))
        .single()
        .execute()
    ).data
    if not issue:
        raise ApiError(404, "ISSUE_NOT_FOUND", "Issue not found.")

    ensure_not_reporter_household(household_id, issue.get("reporter_household_id"))

    try:
        res = (
            db.table("confirmations")
            .insert(
                {
                    "issue_id": str(issue_id),
                    "household_id": str(household_id),
                    "confirmed_by": str(user.id),
                    "note": payload.note,
                    "is_demo_data": True,
                }
            )
            .execute()
        )
    except Exception as exc:
        if "unique" in str(exc).lower() or "23505" in str(exc):
            raise ApiError(
                409,
                "DUPLICATE_CONFIRMATION",
                "This household has already confirmed this issue.",
            ) from exc
        raise

    log_audit_event(
        db,
        actor_id=user.id,
        actor_role=user.role,
        action="issue.confirmed",
        entity_type="confirmation",
        entity_id=UUID(res.data[0]["id"]),
        metadata={"issue_id": str(issue_id), "household_id": str(household_id)},
    )
    return res.data[0]


@router.get("/{issue_id}/confirmations")
def list_confirmations(issue_id: UUID, db: Client = Depends(get_supabase_admin)):
    res = (
        db.table("confirmations")
        .select("id, issue_id, created_at")
        .eq("issue_id", str(issue_id))
        .execute()
    )
    count = len(res.data or [])
    required = get_settings().normal_issue_confirmations_required
    return {"issue_id": str(issue_id), "count": count, "required": required, "threshold_met": count >= required}


@router.post("/{issue_id}/vote", status_code=201)
def vote_on_issue(
    issue_id: UUID,
    payload: VoteRequest,
    user: AuthenticatedUser = Depends(require_roles("resident")),
    db: Client = Depends(get_supabase_admin),
):
    ensure_verified_household(user)
    issue = (
        db.table("issues")
        .select("id, block_id, status")
        .eq("id", str(issue_id))
        .single()
        .execute()
    ).data
    if not issue:
        raise ApiError(404, "ISSUE_NOT_FOUND", "Issue not found.")

    ensure_cross_block_voter(user, issue["block_id"])

    try:
        res = (
            db.table("votes")
            .insert(
                {
                    "issue_id": str(issue_id),
                    "voter_id": str(user.id),
                    "voter_block_id": str(user.block_id),
                    "choice": payload.choice,
                    "is_advisory": True,
                    "rationale": payload.rationale,
                    "is_demo_data": True,
                }
            )
            .execute()
        )
    except Exception as exc:
        if "unique" in str(exc).lower() or "23505" in str(exc):
            raise ApiError(409, "DUPLICATE_VOTE", "You have already submitted an advisory vote for this issue.") from exc
        raise

    log_audit_event(
        db,
        actor_id=user.id,
        actor_role=user.role,
        action="issue.advisory_vote_cast",
        entity_type="vote",
        entity_id=UUID(res.data[0]["id"]),
        metadata={"issue_id": str(issue_id), "choice": payload.choice},
    )
    return res.data[0]


@router.get("/{issue_id}/votes")
def get_issue_votes(issue_id: UUID, db: Client = Depends(get_supabase_admin)):
    res = db.table("votes").select("choice").eq("issue_id", str(issue_id)).execute()
    rows = res.data or []
    yes_count = sum(1 for r in rows if r["choice"] == "yes")
    no_count = sum(1 for r in rows if r["choice"] == "no")
    return {
        "issue_id": str(issue_id),
        "is_advisory": True,
        "yes": yes_count,
        "no": no_count,
        "total_ballots": yes_count + no_count,
        "min_ballots_required": get_settings().min_advisory_vote_ballots,
    }
