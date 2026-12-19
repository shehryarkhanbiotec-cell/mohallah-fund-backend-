"""Committee review, decision sign-off, safety-critical fast-track & utility checklist routes."""

from uuid import UUID
from fastapi import APIRouter, Depends
from supabase import Client

from app.config.database import get_supabase_admin
from app.schemas.common import CommitteeDecisionRequest, UtilityCheckRequest
from app.services.audit_service import log_audit_event
from app.services.permission_service import (
    check_governance_approval_ready,
    ensure_eligible_captain_outside_block,
)
from app.utils.dependencies import AuthenticatedUser, require_roles
from app.utils.errors import ApiError

router = APIRouter(prefix="/committee", tags=["Committee"])


@router.get("/issues")
def list_committee_issues(
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    res = db.table("public_issues_view").select("*").order("created_at", desc=True).execute()
    return {"items": res.data or [], "viewer_role": user.role}


@router.post("/issues/{issue_id}/approve")
def approve_issue(
    issue_id: UUID,
    payload: CommitteeDecisionRequest,
    user: AuthenticatedUser = Depends(require_roles("captain")),
    db: Client = Depends(get_supabase_admin),
):
    issue = (
        db.table("issues")
        .select("id, block_id, severity, status")
        .eq("id", str(issue_id))
        .single()
        .execute()
    ).data
    if not issue:
        raise ApiError(404, "ISSUE_NOT_FOUND", "Issue not found.")

    ensure_eligible_captain_outside_block(user, issue["block_id"])

    is_critical = issue["severity"] == "safety_critical"
    confirmations = db.table("confirmations").select("id").eq("issue_id", str(issue_id)).execute().data or []
    votes = db.table("votes").select("choice").eq("issue_id", str(issue_id)).execute().data or []
    yes_votes = sum(1 for v in votes if v["choice"] == "yes")
    no_votes = sum(1 for v in votes if v["choice"] == "no")

    # Record this captain's distinct-block approval
    try:
        db.table("decisions").insert(
            {
                "issue_id": str(issue_id),
                "actor_id": str(user.id),
                "actor_block_id": str(user.block_id),
                "decision": "approve",
                "reason": payload.reason or "Captain committee approval",
                "safety_exception": is_critical and len(confirmations) < 5,
                "is_demo_data": True,
            }
        ).execute()
    except Exception as exc:
        if "unique" in str(exc).lower() or "23505" in str(exc):
            raise ApiError(409, "DUPLICATE_DECISION", "You have already recorded an approval for this issue.") from exc
        raise

    all_approvals = (
        db.table("decisions")
        .select("actor_block_id")
        .eq("issue_id", str(issue_id))
        .eq("decision", "approve")
        .execute()
    ).data or []
    distinct_blocks = len({row["actor_block_id"] for row in all_approvals})

    readiness = check_governance_approval_ready(
        is_safety_critical=is_critical,
        confirmations_count=len(confirmations),
        yes_votes=yes_votes,
        no_votes=no_votes,
        distinct_captain_blocks=distinct_blocks,
    )

    if readiness["ready_for_approval"]:
        db.table("issues").update({"status": "approved"}).eq("id", str(issue_id)).execute()

    log_audit_event(
        db,
        actor_id=user.id,
        actor_role=user.role,
        action="committee.issue_approval_recorded",
        entity_type="issue",
        entity_id=issue_id,
        metadata=readiness,
    )
    return {"issue_id": str(issue_id), "governance": readiness, "status": "approved" if readiness["ready_for_approval"] else "under_review"}


@router.post("/issues/{issue_id}/reject")
def reject_issue(
    issue_id: UUID,
    payload: CommitteeDecisionRequest,
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    if not payload.reason or len(payload.reason.strip()) < 5:
        raise ApiError(422, "REASON_REQUIRED", "A written reason is required when rejecting an issue.")
    issue = db.table("issues").select("id, block_id").eq("id", str(issue_id)).single().execute().data
    if not issue:
        raise ApiError(404, "ISSUE_NOT_FOUND", "Issue not found.")
    if user.role == "captain":
        ensure_eligible_captain_outside_block(user, issue["block_id"])

    db.table("decisions").insert(
        {
            "issue_id": str(issue_id),
            "actor_id": str(user.id),
            "actor_block_id": str(user.block_id or issue["block_id"]),
            "decision": "reject",
            "reason": payload.reason.strip(),
            "is_demo_data": True,
        }
    ).execute()
    db.table("issues").update({"status": "rejected"}).eq("id", str(issue_id)).execute()
    log_audit_event(
        db, actor_id=user.id, actor_role=user.role, action="committee.issue_rejected",
        entity_type="issue", entity_id=issue_id, metadata={"reason": payload.reason.strip()},
    )
    return {"issue_id": str(issue_id), "status": "rejected", "reason": payload.reason.strip()}


@router.post("/issues/{issue_id}/defer")
def defer_issue(
    issue_id: UUID,
    payload: CommitteeDecisionRequest,
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    if not payload.reason or len(payload.reason.strip()) < 5:
        raise ApiError(422, "REASON_REQUIRED", "A written reason is required when deferring an issue.")
    issue = db.table("issues").select("id, block_id").eq("id", str(issue_id)).single().execute().data
    if not issue:
        raise ApiError(404, "ISSUE_NOT_FOUND", "Issue not found.")
    if user.role == "captain":
        ensure_eligible_captain_outside_block(user, issue["block_id"])

    db.table("decisions").insert(
        {
            "issue_id": str(issue_id),
            "actor_id": str(user.id),
            "actor_block_id": str(user.block_id or issue["block_id"]),
            "decision": "defer",
            "reason": payload.reason.strip(),
            "is_demo_data": True,
        }
    ).execute()
    db.table("issues").update({"status": "deferred"}).eq("id", str(issue_id)).execute()
    log_audit_event(
        db, actor_id=user.id, actor_role=user.role, action="committee.issue_deferred",
        entity_type="issue", entity_id=issue_id, metadata={"reason": payload.reason.strip()},
    )
    return {"issue_id": str(issue_id), "status": "deferred", "reason": payload.reason.strip()}


@router.get("/decisions")
def list_decisions(
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    res = db.table("decisions").select("*").order("created_at", desc=True).execute()
    return {"items": res.data or []}


@router.post("/issues/{issue_id}/utility-check", status_code=201)
def record_utility_check(
    issue_id: UUID,
    payload: UtilityCheckRequest,
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    res = db.table("utility_checks").insert(
        {
            "issue_id": str(issue_id),
            "checked_by": str(user.id),
            **payload.model_dump(mode="json", exclude_none=True),
        }
    ).execute()
    log_audit_event(
        db, actor_id=user.id, actor_role=user.role, action="utility_check.recorded",
        entity_type="issue", entity_id=issue_id, metadata={"status": payload.status},
    )
    return res.data[0]
