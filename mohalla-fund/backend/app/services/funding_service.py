"""Append-only financial ledger service operating exclusively in integer paisa."""

from uuid import UUID
from supabase import Client

from app.config.settings import format_pkr
from app.utils.errors import ApiError


def get_wallet_summary(db: Client, project_id: UUID) -> dict:
    """Fetch computed ledger balance from PostgreSQL RPC (never a mutable wallet column)."""
    res = db.rpc("get_project_wallet_summary", {"p_project_id": str(project_id)}).execute()
    rows = res.data or []
    if not rows:
        raise ApiError(404, "PROJECT_NOT_FOUND", "Project was not found.")
    row = rows[0]
    return {
        "project_id": row["project_id"],
        "funding_goal_paisa": int(row["funding_goal_paisa"]),
        "funding_goal_pkr": format_pkr(int(row["funding_goal_paisa"])),
        "funding_gate_bps": int(row["funding_gate_bps"]),
        "gate_threshold_paisa": int(row["gate_threshold_paisa"]),
        "gate_threshold_pkr": format_pkr(int(row["gate_threshold_paisa"])),
        "pledged_total_paisa": int(row["pledged_total_paisa"]),
        "pledged_total_pkr": format_pkr(int(row["pledged_total_paisa"])),
        "verified_receipts_paisa": int(row["verified_receipts_paisa"]),
        "verified_receipts_pkr": format_pkr(int(row["verified_receipts_paisa"])),
        "disbursed_total_paisa": int(row["disbursed_total_paisa"]),
        "disbursed_total_pkr": format_pkr(int(row["disbursed_total_paisa"])),
        "corrections_net_paisa": int(row["corrections_net_paisa"]),
        "available_balance_paisa": int(row["available_balance_paisa"]),
        "available_balance_pkr": format_pkr(int(row["available_balance_paisa"])),
        "funding_gate_met": bool(row["funding_gate_met"]),
        "is_simulated_money": True,
    }


def ensure_funding_gate_met(db: Client, project_id: UUID) -> dict:
    """Enforce the 70% verified-receipt funding gate (pledges excluded)."""
    wallet = get_wallet_summary(db, project_id)
    if not wallet["funding_gate_met"]:
        raise ApiError(
            409,
            "FUNDING_GATE_NOT_MET",
            f"Vendor bids require {wallet['gate_threshold_pkr']} in verified receipts "
            f"(currently {wallet['verified_receipts_pkr']}; pledges do not count).",
            {
                "verified_receipts_paisa": wallet["verified_receipts_paisa"],
                "gate_threshold_paisa": wallet["gate_threshold_paisa"],
                "pledged_total_paisa": wallet["pledged_total_paisa"],
            },
        )
    return wallet
