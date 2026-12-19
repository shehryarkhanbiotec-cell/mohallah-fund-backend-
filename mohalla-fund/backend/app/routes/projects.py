"""Projects, pledges, verified receipts, and append-only integer-paisa ledger routes."""

from uuid import UUID
from fastapi import APIRouter, Depends
from supabase import Client

from app.config.database import get_supabase_admin
from app.config.settings import format_pkr
from app.schemas.common import (
    PledgeCreateRequest,
    ProjectCreateRequest,
    VerifiedReceiptCreateRequest,
)
from app.services.audit_service import log_audit_event
from app.services.funding_service import get_wallet_summary
from app.utils.dependencies import AuthenticatedUser, require_roles
from app.utils.errors import ApiError

router = APIRouter(prefix="/projects", tags=["Projects & Funding Ledger"])


@router.post("", status_code=201)
def create_project(
    payload: ProjectCreateRequest,
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    issue = db.table("issues").select("id, status").eq("id", str(payload.issue_id)).single().execute().data
    if not issue:
        raise ApiError(404, "ISSUE_NOT_FOUND", "Linked issue not found.")
    if issue["status"] != "approved":
        raise ApiError(409, "ISSUE_NOT_APPROVED", "Only committee-approved issues can become funded projects.")

    try:
        res = (
            db.table("projects")
            .insert(
                {
                    "issue_id": str(payload.issue_id),
                    "title": payload.title,
                    "description": payload.description,
                    "funding_goal_paisa": payload.funding_goal_paisa,
                    "funding_gate_bps": payload.funding_gate_bps,
                    "is_simulated_money": True,
                    "is_demo_data": True,
                }
            )
            .execute()
        )
    except Exception as exc:
        if "unique" in str(exc).lower() or "23505" in str(exc):
            raise ApiError(409, "PROJECT_ALREADY_EXISTS", "A project is already uniquely linked to this issue.") from exc
        raise

    project = res.data[0]
    db.table("issues").update({"status": "project_created"}).eq("id", str(payload.issue_id)).execute()
    log_audit_event(
        db, actor_id=user.id, actor_role=user.role, action="project.created",
        entity_type="project", entity_id=UUID(project["id"]),
        metadata={"funding_goal_paisa": payload.funding_goal_paisa},
    )
    return project


@router.get("")
def list_projects(db: Client = Depends(get_supabase_admin)):
    res = db.table("public_ledger_summary_view").select("*").execute()
    return {"items": res.data or [], "is_simulated_money": True}


@router.get("/{project_id}")
def get_project(project_id: UUID, db: Client = Depends(get_supabase_admin)):
    project = db.table("projects").select("*").eq("id", str(project_id)).single().execute().data
    if not project:
        raise ApiError(404, "PROJECT_NOT_FOUND", "Project not found.")
    wallet = get_wallet_summary(db, project_id)
    return {"project": project, "wallet": wallet}


@router.post("/{project_id}/pledges", status_code=201)
def record_pledge(
    project_id: UUID,
    payload: PledgeCreateRequest,
    user: AuthenticatedUser = Depends(require_roles("resident", "captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    """Pledges are recorded in the append-only ledger but NEVER count toward verified collected funds."""
    try:
        res = (
            db.table("ledger_entries")
            .insert(
                {
                    "project_id": str(project_id),
                    "entry_type": "pledge",
                    "amount_paisa": payload.amount_paisa,
                    "direction": 1,
                    "actor_id": str(user.id),
                    "contributor_household_id": str(user.household_id) if user.household_id else None,
                    "idempotency_key": payload.idempotency_key,
                    "description": payload.description,
                    "is_simulated_money": True,
                    "is_demo_data": True,
                }
            )
            .execute()
        )
    except Exception as exc:
        if "unique" in str(exc).lower() or "23505" in str(exc):
            raise ApiError(409, "DUPLICATE_IDEMPOTENCY_KEY", "This pledge submission was already recorded.") from exc
        raise

    wallet = get_wallet_summary(db, project_id)
    return {"entry": res.data[0], "amount_pkr": format_pkr(payload.amount_paisa), "wallet": wallet}


@router.post("/{project_id}/receipts", status_code=201)
def record_verified_receipt(
    project_id: UUID,
    payload: VerifiedReceiptCreateRequest,
    user: AuthenticatedUser = Depends(require_roles("captain", "admin")),
    db: Client = Depends(get_supabase_admin),
):
    """Record a manually verified contribution receipt; prevents duplicate receipt counting at DB layer."""
    try:
        res = (
            db.table("ledger_entries")
            .insert(
                {
                    "project_id": str(project_id),
                    "entry_type": "verified_receipt",
                    "amount_paisa": payload.amount_paisa,
                    "direction": 1,
                    "actor_id": str(user.id),
                    "contributor_household_id": str(payload.contributor_household_id) if payload.contributor_household_id else None,
                    "receipt_reference": payload.receipt_reference,
                    "private_receipt_path": payload.private_receipt_path,
                    "idempotency_key": payload.idempotency_key,
                    "description": payload.description,
                    "is_simulated_money": True,
                    "is_demo_data": True,
                }
            )
            .execute()
        )
    except Exception as exc:
        msg = str(exc).lower()
        if "uq_ledger_receipt_reference" in msg or "receipt_reference" in msg or "23505" in msg:
            raise ApiError(409, "DUPLICATE_RECEIPT", "This receipt reference has already been verified and counted.") from exc
        raise

    wallet = get_wallet_summary(db, project_id)
    if wallet["funding_gate_met"]:
        db.table("projects").update({"status": "gate_met_bidding_open"}).eq("id", str(project_id)).eq("status", "funding_open").execute()

    log_audit_event(
        db, actor_id=user.id, actor_role=user.role, action="ledger.verified_receipt_recorded",
        entity_type="project", entity_id=project_id,
        metadata={"receipt_reference": payload.receipt_reference, "amount_paisa": payload.amount_paisa},
    )
    return {"entry": res.data[0], "amount_pkr": format_pkr(payload.amount_paisa), "wallet": wallet}


@router.get("/{project_id}/ledger")
def get_project_ledger(project_id: UUID, db: Client = Depends(get_supabase_admin)):
    """Public-safe ledger summary: explicitly omits private_receipt_path and actor identifiers."""
    entries = (
        db.table("ledger_entries")
        .select("id, entry_type, amount_paisa, direction, receipt_reference, description, is_simulated_money, created_at")
        .eq("project_id", str(project_id))
        .order("created_at", desc=False)
        .execute()
    ).data or []
    for entry in entries:
        entry["amount_pkr"] = format_pkr(int(entry["amount_paisa"]))
    return {"wallet": get_wallet_summary(db, project_id), "entries": entries, "append_only": True}
