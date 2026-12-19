"""Supabase PostgreSQL client factories separating anon and service-role access."""

from functools import lru_cache
from supabase import Client, create_client

from app.config.settings import get_settings


@lru_cache
def get_supabase_admin() -> Client:
    """Service-role client for trusted server-side workflows and Storage signing.

    WARNING: Never expose the service-role key or return raw private rows unfiltered.
    """
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured in .env."
        )
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


@lru_cache
def get_supabase_anon() -> Client:
    """Anon-key client used for auth sign-in / sign-up flows."""
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_anon_key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_ANON_KEY must be configured in .env."
        )
    return create_client(settings.supabase_url, settings.supabase_anon_key)
