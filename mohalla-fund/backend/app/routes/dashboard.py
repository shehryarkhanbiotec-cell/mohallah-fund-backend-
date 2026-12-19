"""Public privacy-filtered dashboard and admin-only audit log routes."""

from fastapi import APIRouter, Depends
from supabase import Client

from app.config.database import get_supabase_admin
from app.utils.dependencies import AuthenticatedUser, require_roles

router = APIRouter(tags=["Dashboard & Audit"])


@router.get("/dashboard/public")
def get_public_dashboard(db: Client = Depends(get_supabase_admin)):
    """Public-safe summary excluding phone numbers, private addresses, and private receipt paths."""
    issues = db.table("public_issues_view").select("*").execute().data or []
    projects = db.table("public_ledger_summary_view").select("*").execute().data or []
    evidence = db.table("public_evidence_view").select("*").execute().data or []
    bids = (
        db.table("bids")
        .select("id, project_id, vendor_display_name, proposed_price_paisa, timeline_days, is_selected")
        .execute()
    ).data or []

    status_counts: dict[str, int] = {}
    for item in issues:
        st = item["status"]
        status_counts[st] = status_counts.get(st, 0) + 1

    return {
        "neighbourhood": "Model Town (Fictional Demo)",
        "is_demo_data": True,
        "is_simulated_money": True,
        "issue_counts": {"total": len(issues), "by_status": status_counts},
        "projects": projects,
        "public_bids": bids,
        "public_evidence": evidence,
    }


@router.get("/admin/audit-events")
def list_audit_events(
    user: AuthenticatedUser = Depends(require_roles("admin")),
    db: Client = Depends(get_supabase_admin),
):
    """Immutable authorization and workflow audit history (Admin only)."""
    res = db.table("audit_events").select("*").order("created_at", desc=True).limit(200).execute()
    return {"items": res.data or [], "append_only": True}
