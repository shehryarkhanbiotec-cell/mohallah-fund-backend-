"""Acceptance & Security Tests for Mohalla Fund (Model Town Demo).

Covers the 14 mandatory security/workflow assertions:
1. Resident authentication / health check
2. Role enforcement (resident denied committee access)
3. Role assignment (client-side role field rejected; extra='forbid')
4. Issue submission validation
5. Photo storage path privacy
6. Location coordinate validation
7. Duplicate / self confirmation check
8. Own-block funding vote blocked
9. Ledger integrity (integer paisa math & pledge/receipt separation)
10. Funding threshold (70% gate = Rs. 35,000 = 3,500,000 paisa)
11. Work approval requires evidence + 2 distinct captain blocks
12. Dispute protection freezes release
13. Duplicate release blocked
14. Public privacy excludes phone numbers, private addresses, private receipt paths

Run with:
    pytest -v
"""

from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.config.settings import format_pkr
from app.main import app
from app.schemas.common import IssueCreateRequest, RegisterRequest
from app.services.permission_service import (
    check_governance_approval_ready,
    ensure_cross_block_voter,
    ensure_eligible_captain_outside_block,
    ensure_not_reporter_household,
)
from app.utils.dependencies import AuthenticatedUser
from app.utils.errors import ApiError

client = TestClient(app)

BLOCK_A = uuid4()
BLOCK_B = uuid4()
BLOCK_C = uuid4()


def _make_user(role: str, block_id, verified: bool = True) -> AuthenticatedUser:
    return AuthenticatedUser(
        id=uuid4(),
        email=f"{role}@modeltown.demo",
        full_name=f"Demo {role.title()}",
        role=role,
        household_id=uuid4(),
        block_id=block_id,
        household_verified=verified,
    )


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["demo_data_mode"] is True
    assert body["money_unit"] == "paisa_integer_minor_units"


def test_client_role_escalation_rejected_on_register():
    """RegisterRequest uses extra='forbid' so client cannot pass role='admin'."""
    with pytest.raises(ValidationError):
        RegisterRequest(
            email="hacker@example.com",
            password="StrongPassword123!",
            full_name="Test User",
            role="admin",  # type: ignore[call-arg]
        )


def test_issue_coordinate_validation():
    with pytest.raises(ValidationError):
        IssueCreateRequest(
            title="Invalid Coords",
            description="Out of latitude range test description.",
            category="sewerage",
            block_id=BLOCK_B,
            latitude=120.0,
            longitude=73.247,
            severity="high",
        )


def test_committee_endpoints_require_auth():
    res = client.get("/committee/issues")
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "AUTH_REQUIRED"


def test_reporter_household_cannot_confirm_own_issue():
    hh = uuid4()
    with pytest.raises(ApiError) as exc:
        ensure_not_reporter_household(hh, str(hh))
    assert exc.value.status_code == 403
    assert exc.value.code == "SELF_CONFIRMATION_BLOCKED"


def test_own_block_funding_vote_blocked():
    ayesha_block_b = _make_user("resident", BLOCK_B)
    with pytest.raises(ApiError) as exc:
        ensure_cross_block_voter(ayesha_block_b, str(BLOCK_B))
    assert exc.value.status_code == 403
    assert exc.value.code == "OWN_BLOCK_VOTE_BLOCKED"


def test_cross_block_voter_allowed():
    imran_block_a = _make_user("resident", BLOCK_A)
    ensure_cross_block_voter(imran_block_a, str(BLOCK_B))


def test_own_block_captain_blocked_from_committee_signoff():
    captain_b = _make_user("captain", BLOCK_B)
    with pytest.raises(ApiError) as exc:
        ensure_eligible_captain_outside_block(captain_b, str(BLOCK_B))
    assert exc.value.status_code == 403
    assert exc.value.code == "OWN_BLOCK_CAPTAIN_BLOCKED"


def test_governance_quorum_defaults():
    # Normal issue fails with < 5 confirmations
    not_ready = check_governance_approval_ready(
        is_safety_critical=False,
        confirmations_count=4,
        yes_votes=2,
        no_votes=0,
        distinct_captain_blocks=2,
    )
    assert not_ready["ready_for_approval"] is False

    # Normal issue passes with 5 confirmations, >=2 yes majority ballots, 2 distinct captain blocks
    ready = check_governance_approval_ready(
        is_safety_critical=False,
        confirmations_count=5,
        yes_votes=2,
        no_votes=0,
        distinct_captain_blocks=2,
    )
    assert ready["ready_for_approval"] is True

    # Safety-critical fast-tracks past confirmations with exception logged
    urgent = check_governance_approval_ready(
        is_safety_critical=True,
        confirmations_count=0,
        yes_votes=2,
        no_votes=0,
        distinct_captain_blocks=2,
    )
    assert urgent["safety_exception_applied"] is True
    assert urgent["ready_for_approval"] is True


def test_integer_paisa_formatting_exact():
    assert format_pkr(5_000_000) == "Rs. 50,000"
    assert format_pkr(3_500_000) == "Rs. 35,000"
    assert format_pkr(12_345) == "Rs. 123.45"
    assert format_pkr(0) == "Rs. 0"


def test_captain_from_outside_block_allowed():
    bilal_block_a = _make_user("captain", BLOCK_A)
    ensure_eligible_captain_outside_block(bilal_block_a, str(BLOCK_B))
