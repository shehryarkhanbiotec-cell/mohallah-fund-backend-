"""Application configuration loaded from environment variables.

Never hardcode Supabase secrets in source control.
"""

from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Mohalla Fund API"
    app_env: str = "development"
    demo_data_mode: bool = True
    api_host: str = "127.0.0.1"
    api_port: int = 8000
    allowed_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    # Supabase credentials (supplied via .env or host secrets)
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = ""
    database_url: str = ""

    # Private Storage buckets
    storage_bucket_issue_photos: str = "issue-photos"
    storage_bucket_receipts: str = "private-receipts"
    storage_bucket_evidence: str = "milestone-evidence"
    signed_url_ttl_seconds: int = 300

    # Proposed Model Town demo governance defaults (open for team confirmation)
    normal_issue_confirmations_required: int = 5
    min_advisory_vote_ballots: int = 2
    captains_required_for_approval: int = 2
    funding_gate_bps: int = 7000  # 70.00%
    demo_funding_goal_paisa: int = 5_000_000  # Rs. 50,000.00

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


def format_pkr(amount_paisa: int) -> str:
    """Format integer minor units (paisa) as a display PKR string without floats."""
    sign = "-" if amount_paisa < 0 else ""
    abs_val = abs(int(amount_paisa))
    rupees, paisa = divmod(abs_val, 100)
    if paisa == 0:
        return f"{sign}Rs. {rupees:,}"
    return f"{sign}Rs. {rupees:,}.{paisa:02d}"


@lru_cache
def get_settings() -> Settings:
    return Settings()
