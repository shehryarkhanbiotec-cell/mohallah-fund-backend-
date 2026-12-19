"""Immutable audit logging service for authorization and workflow actions."""

from typing import Any, Dict, Optional
from uuid import UUID
from supabase import Client


def log_audit_event(
    db: Client,
    *,
    actor_id: Optional[UUID],
    actor_role: Optional[str],
    action: str,
    entity_type: str,
    entity_id: Optional[UUID] = None,
    metadata: Optional[Dict[str, Any]] = None,
) -> None:
    """Append an event to the append-only `audit_events` table."""
    db.table("audit_events").insert(
        {
            "actor_id": str(actor_id) if actor_id else None,
            "actor_role": actor_role,
            "action": action,
            "entity_type": entity_type,
            "entity_id": str(entity_id) if entity_id else None,
            "metadata": metadata or {},
            "is_demo_data": True,
        }
    ).execute()
