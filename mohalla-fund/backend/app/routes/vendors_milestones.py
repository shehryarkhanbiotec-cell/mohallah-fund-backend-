"""Vendor bidding (70% gate), selection rationale, milestones, evidence, disputes & atomic release."""

from uuid import UUID
from fastapi import APIRouter, Depends
from supabase import Client

from app.config.database import get_supabase_admin
from app.config.settings import format_pkr
from app.schemas.common import (
    BidCreateRequest,
    DisputeCreateRequest,
    DisputeResolveRequest,
    EvidenceUploadMetadata,
    MilestoneCreateRequest,
    MilestoneReviewRequest,
    ReleaseRequest,
    VendorSelectRequest,
)
from app.services.audit_service import log_audit_event
from app.services.funding_service import ensure_funding_gate_met
from app.utils.dependencies import AuthenticatedUser, get_current_user, require_roles
from app.utils.errors import ApiError

router = APIRouter(tags=["Vendors, Milestones & Disputes"])


@router.post("/projects/{project_id}/bids", status_code=201)
def submit_bid(
    project_id: UUID,
    payload: BidCreateRequest,
    user: AuthenticatedUser = Depends(require_roles("vendor")),
    db: Client = Depends(get_supabase_admin),
):
    ensure_funding_gate_met(db, project_id)
    try:
        res = (
            db.table("bids")
            .insert(
                {
                    "project_id": str(project_id),
                    "vendor_id": str(user.id),
                    "vendor_display_name": user.business_name or user.full_name,
                    "proposed_price_paisa": payload.proposed_price_paisa,
                    "timeline_days": payload.timeline_days,
                    "scope_summary": payload.scope_summary,
                    "quality_notes": payload.quality_notes,
                    "is_demo_data": True,
                }
            )
            .execute()
        )
    except Exception as exc:
        if "unique" in str(exc).lower() or "23505" in str(exc):
            raise ApiError(409, "DUPLICATE_BID", "This vendor has already submitted a bid for this project.") from exc
        raise

    log_audit_event(
        db, actor_id=user.id, actor_role=user.role, action="vendor.bid_submitted",
        entity_type="bid", entity_id=UUID(res.data[0]["id"]),
        metadata={"project_id": str(project_id), "proposed_price_paisa": payload.proposed_price_paisa},
    )
    return {**res.data[0], "proposed_price_pkr": format_pkr(payload.proposed_price_paisa)}


@router.get("/projects/{project_id}/bids")
def list_bids(project_id: UUID, db: Client = Depends(get_supabase_admin)):
    res = (
        db.table("bids")
        .select("id, project_id, vendor_display_name, proposed_price_paisa, timeline_days, scope_summary, quality_notes, is_selected, created_at")
        .eq("project_id", str(project_id))
        .order("created_at", desc=False)
        .execute()
    )
    items = [{**b, "proposed_price_pkr": format_pkr(int(b["proposed_price_paisa"]))} for b in (res.data or [])]
    return {"items": items}


@router.post("/projects/{project_id}/select-vendor")
def select_vendor(
    project_id: UUID,
    payload: VendorSelectRequest,
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    ensure_funding_gate_met(db, project_id)
    bid = db.table("bids").select("*").eq("id", str(payload.bid_id)).eq("project_id", str(project_id)).single().execute().data
    if not bid:
        raise ApiError(404, "BID_NOT_FOUND", "Selected bid not found on this project.")

    db.table("bids").update({"is_selected": False}).eq("project_id", str(project_id)).execute()
    db.table("bids").update({"is_selected": True}).eq("id", str(payload.bid_id)).execute()
    db.table("projects").update(
        {
            "selected_vendor_id": bid["vendor_id"],
            "selected_bid_id": bid["id"],
            "selection_rationale": payload.rationale,
            "selection_decided_by": str(user.id),
            "status": "vendor_selected",
        }
    ).eq("id", str(project_id)).execute()

    log_audit_event(
        db, actor_id=user.id, actor_role=user.role, action="vendor.selected",
        entity_type="project", entity_id=project_id,
        metadata={"bid_id": bid["id"], "rationale": payload.rationale},
    )
    return {"ok": True, "selected_bid_id": bid["id"], "vendor_display_name": bid["vendor_display_name"], "selection_rationale": payload.rationale}


@router.get("/projects/{project_id}/selected-vendor")
def get_selected_vendor(project_id: UUID, db: Client = Depends(get_supabase_admin)):
    proj = (
        db.table("projects")
        .select("id, selected_bid_id, selection_rationale, selection_decided_at")
        .eq("id", str(project_id))
        .single()
        .execute()
    ).data
    if not proj or not proj.get("selected_bid_id"):
        return {"selected": None}
    bid = (
        db.table("bids")
        .select("id, vendor_display_name, proposed_price_paisa, timeline_days, scope_summary")
        .eq("id", proj["selected_bid_id"])
        .single()
        .execute()
    ).data
    return {"selected": bid, "selection_rationale": proj["selection_rationale"]}


@router.post("/projects/{project_id}/milestones", status_code=201)
def create_milestone(
    project_id: UUID,
    payload: MilestoneCreateRequest,
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    res = db.table("milestones").insert({"project_id": str(project_id), **payload.model_dump(mode="json")}).execute()
    return {**res.data[0], "amount_pkr": format_pkr(payload.amount_paisa)}


@router.post("/milestones/{milestone_id}/evidence", status_code=201)
def upload_evidence(
    milestone_id: UUID,
    payload: EvidenceUploadMetadata,
    user: AuthenticatedUser = Depends(require_roles("vendor")),
    db: Client = Depends(get_supabase_admin),
):
    milestone = db.table("milestones").select("id, project_id").eq("id", str(milestone_id)).single().execute().data
    if not milestone:
        raise ApiError(404, "MILESTONE_NOT_FOUND", "Milestone not found.")
    project = db.table("projects").select("selected_vendor_id").eq("id", milestone["project_id"]).single().execute().data
    if not project or project.get("selected_vendor_id") != str(user.id):
        raise ApiError(403, "ONLY_SELECTED_VENDOR", "Only the selected vendor may upload work proof for this milestone.")

    res = db.table("evidence").insert(
        {
            "milestone_id": str(milestone_id),
            "project_id": milestone["project_id"],
            "uploaded_by": str(user.id),
            **payload.model_dump(mode="json"),
        }
    ).execute()
    log_audit_event(
        db, actor_id=user.id, actor_role=user.role, action="milestone.evidence_uploaded",
        entity_type="milestone", entity_id=milestone_id, metadata={"stage": payload.stage},
    )
    return res.data[0]


@router.post("/milestones/{milestone_id}/review")
def review_milestone(
    milestone_id: UUID,
    payload: MilestoneReviewRequest,
    user: AuthenticatedUser = Depends(require_roles("captain")),
    db: Client = Depends(get_supabase_admin),
):
    milestone = db.table("milestones").select("id, project_id").eq("id", str(milestone_id)).single().execute().data
    if not milestone:
        raise ApiError(404, "MILESTONE_NOT_FOUND", "Milestone not found.")

    evidence = db.table("evidence").select("stage").eq("milestone_id", str(milestone_id)).execute().data or []
    stages = {e["stage"] for e in evidence}
    missing = sorted({"before", "during", "after"} - stages)
    if payload.approved and missing:
        raise ApiError(409, "MISSING_EVIDENCE", f"Cannot approve milestone; missing required evidence stages: {', '.join(missing)}.")

    db.table("milestone_reviews").insert(
        {
            "milestone_id": str(milestone_id),
            "reviewer_id": str(user.id),
            "reviewer_block_id": str(user.block_id),
            "approved": payload.approved,
            "notes": payload.notes,
        }
    ).execute()

    approvals = (
        db.table("milestone_reviews")
        .select("reviewer_block_id")
        .eq("milestone_id", str(milestone_id))
        .eq("approved", True)
        .execute()
    ).data or []
    distinct_blocks = len({a["reviewer_block_id"] for a in approvals})
    if distinct_blocks >= 2:
        db.table("milestones").update({"status": "approved"}).eq("id", str(milestone_id)).execute()

    return {"milestone_id": str(milestone_id), "approved_captain_blocks": distinct_blocks, "status": "approved" if distinct_blocks >= 2 else "under_review"}


@router.post("/projects/{project_id}/disputes", status_code=201)
def raise_dispute(
    project_id: UUID,
    payload: DisputeCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    db: Client = Depends(get_supabase_admin),
):
    res = db.table("disputes").insert(
        {
            "project_id": str(project_id),
            "milestone_id": str(payload.milestone_id) if payload.milestone_id else None,
            "raised_by": str(user.id),
            "reason": payload.reason,
            "evidence_storage_path": payload.evidence_storage_path,
            "status": "open",
        }
    ).execute()
    db.table("projects").update({"status": "dispute_frozen"}).eq("id", str(project_id)).execute()
    log_audit_event(
        db, actor_id=user.id, actor_role=user.role, action="dispute.opened_release_frozen",
        entity_type="project", entity_id=project_id, metadata={"reason": payload.reason},
    )
    return res.data[0]


@router.get("/projects/{project_id}/disputes")
def list_disputes(project_id: UUID, db: Client = Depends(get_supabase_admin)):
    res = db.table("disputes").select("id, project_id, milestone_id, reason, status, resolution_notes, created_at, resolved_at").eq("project_id", str(project_id)).execute()
    return {"items": res.data or []}


@router.post("/disputes/{dispute_id}/resolve")
def resolve_dispute(
    dispute_id: UUID,
    payload: DisputeResolveRequest,
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    res = (
        db.table("disputes")
        .update({"status": payload.outcome, "resolution_notes": payload.resolution_notes, "resolved_by": str(user.id)})
        .eq("id", str(dispute_id))
        .execute()
    )
    if not res.data:
        raise ApiError(404, "DISPUTE_NOT_FOUND", "Dispute not found.")
    return res.data[0]


@router.post("/milestones/{milestone_id}/release")
def release_milestone(
    milestone_id: UUID,
    payload: ReleaseRequest,
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    """Atomic transactional release checking evidence, 2 captains, dispute freeze, duplicate release & balance."""
    try:
        res = db.rpc(
            "release_milestone_funds_atomic",
            {
                "p_milestone_id": str(milestone_id),
                "p_actor_id": str(user.id),
                "p_idempotency_key": payload.idempotency_key,
                "p_description": payload.description,
            },
        ).execute()
    except Exception as exc:
        msg = str(exc)
        for code, status in [
            ("DUPLICATE_RELEASE_BLOCKED", 409),
            ("DISPUTE_FREEZE_ACTIVE", 409),
            ("MISSING_EVIDENCE", 409),
            ("CAPTAIN_APPROVAL_REQUIRED", 409),
            ("INSUFFICIENT_VERIFIED_BALANCE", 409),
            ("MILESTONE_NOT_FOUND", 404),
        ]:
            if code in msg:
                raise ApiError(status, code, f"Release blocked by governance safeguard: {code}.") from exc
        raise
    return {"ok": True, "disbursement": res.data, "is_simulated_money": True}
