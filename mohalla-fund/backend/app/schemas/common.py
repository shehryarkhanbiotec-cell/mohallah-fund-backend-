"""Pydantic request/response schemas with strict validation and privacy filtering."""

from datetime import date, datetime
from typing import Any, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


RoleType = Literal["resident", "captain", "vendor", "admin"]
IssueCategory = Literal["sewerage", "road", "streetlight", "garbage", "water", "safety", "other"]
IssueSeverity = Literal["low", "medium", "high", "safety_critical"]
VoteChoice = Literal["yes", "no"]
EvidenceStage = Literal["before", "during", "after", "dispute"]


class StrictModel(BaseModel):
    """Reject unknown fields so client-side role or user_id tampering fails loudly."""
    model_config = ConfigDict(extra="forbid")


# --- Auth & Users ---
class RegisterRequest(StrictModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=120)
    # Note: 'role' is intentionally NOT accepted from public registration payloads.


class LoginRequest(StrictModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class PasswordResetRequest(StrictModel):
    email: EmailStr


class AdminRoleAssignRequest(StrictModel):
    role: RoleType
    reason: str = Field(min_length=5, max_length=300)


class HouseholdCreateRequest(StrictModel):
    block_id: UUID
    household_name: str = Field(min_length=2, max_length=120)
    private_address: Optional[str] = Field(default=None, max_length=240)
    private_phone: Optional[str] = Field(default=None, max_length=40)


# --- Issues, Confirmations & Voting ---
class IssueCreateRequest(StrictModel):
    title: str = Field(min_length=3, max_length=140)
    description: str = Field(min_length=10, max_length=2000)
    category: IssueCategory
    block_id: UUID
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    severity: IssueSeverity = "medium"


class IssueStatusPatchRequest(StrictModel):
    status: Literal[
        "reported",
        "under_review",
        "approved",
        "deferred",
        "rejected",
        "project_created",
        "in_progress",
        "completed",
    ]
    reason: Optional[str] = Field(default=None, max_length=500)


class PublicIssueResponse(BaseModel):
    """Privacy-safe public issue representation (no phone, address, or user UUID)."""
    id: UUID
    block_code: str
    block_name: str
    title: str
    description: str
    category: IssueCategory
    severity: IssueSeverity
    latitude: float
    longitude: float
    status: str
    confirmations_count: int
    safety_exception_logged: bool
    is_demo_data: bool = True
    created_at: datetime


class ConfirmationRequest(StrictModel):
    note: Optional[str] = Field(default=None, max_length=300)


class VoteRequest(StrictModel):
    choice: VoteChoice
    rationale: Optional[str] = Field(default=None, max_length=400)


# --- Committee ---
class CommitteeDecisionRequest(StrictModel):
    reason: Optional[str] = Field(default=None, max_length=600)


class UtilityCheckRequest(StrictModel):
    utility_type: str = Field(min_length=2, max_length=80)
    status: Literal["not_required", "pending", "cleared", "blocked", "unknown"]
    source: str = Field(min_length=2, max_length=160)
    checked_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=500)


# --- Projects & Append-Only Ledger (Integer Paisa) ---
class ProjectCreateRequest(StrictModel):
    issue_id: UUID
    title: str = Field(min_length=3, max_length=140)
    description: str = Field(default="", max_length=1500)
    funding_goal_paisa: int = Field(gt=0, description="Goal in integer paisa (1 PKR = 100 paisa)")
    funding_gate_bps: int = Field(default=7000, ge=100, le=10000)


class PledgeCreateRequest(StrictModel):
    amount_paisa: int = Field(gt=0)
    description: str = Field(min_length=3, max_length=300)
    idempotency_key: str = Field(min_length=6, max_length=100)


class VerifiedReceiptCreateRequest(StrictModel):
    amount_paisa: int = Field(gt=0)
    receipt_reference: str = Field(min_length=3, max_length=80)
    description: str = Field(min_length=3, max_length=300)
    idempotency_key: str = Field(min_length=6, max_length=100)
    contributor_household_id: Optional[UUID] = None
    private_receipt_path: Optional[str] = None

    @field_validator("receipt_reference")
    @classmethod
    def normalize_ref(cls, value: str) -> str:
        return value.strip().upper()


class WalletSummaryResponse(BaseModel):
    project_id: UUID
    funding_goal_paisa: int
    funding_goal_pkr: str
    funding_gate_bps: int
    gate_threshold_paisa: int
    gate_threshold_pkr: str
    pledged_total_paisa: int
    pledged_total_pkr: str
    verified_receipts_paisa: int
    verified_receipts_pkr: str
    disbursed_total_paisa: int
    disbursed_total_pkr: str
    corrections_net_paisa: int
    available_balance_paisa: int
    available_balance_pkr: str
    funding_gate_met: bool
    is_simulated_money: bool = True


# --- Vendors, Milestones, Evidence & Disputes ---
class BidCreateRequest(StrictModel):
    proposed_price_paisa: int = Field(gt=0)
    timeline_days: int = Field(ge=1, le=365)
    scope_summary: str = Field(min_length=10, max_length=1500)
    quality_notes: Optional[str] = Field(default=None, max_length=600)


class VendorSelectRequest(StrictModel):
    bid_id: UUID
    rationale: str = Field(
        min_length=20,
        max_length=1000,
        description="Justification explaining technical merit & reliability, not price alone.",
    )


class MilestoneCreateRequest(StrictModel):
    title: str = Field(min_length=3, max_length=140)
    description: str = Field(default="", max_length=1000)
    amount_paisa: int = Field(gt=0)
    sequence_no: int = Field(default=1, ge=1)


class EvidenceUploadMetadata(StrictModel):
    stage: EvidenceStage
    storage_path: str = Field(min_length=3, max_length=240)
    content_type: str = Field(default="image/jpeg", max_length=100)
    caption: str = Field(default="", max_length=400)
    is_public: bool = True


class MilestoneReviewRequest(StrictModel):
    approved: bool
    notes: str = Field(default="", max_length=600)


class DisputeCreateRequest(StrictModel):
    milestone_id: Optional[UUID] = None
    reason: str = Field(min_length=5, max_length=800)
    evidence_storage_path: Optional[str] = None


class DisputeResolveRequest(StrictModel):
    outcome: Literal["resolved_dismissed", "resolved_rework"]
    resolution_notes: str = Field(min_length=10, max_length=800)


class ReleaseRequest(StrictModel):
    idempotency_key: str = Field(min_length=6, max_length=100)
    description: str = Field(default="Simulated milestone disbursement", max_length=300)


class GenericMessageResponse(BaseModel):
    ok: bool = True
    message: str
    data: Optional[dict[str, Any]] = None
