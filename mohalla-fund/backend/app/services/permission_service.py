"""Centralized server-side governance and contextual eligibility checks."""

from uuid import UUID

from app.config.settings import get_settings
from app.utils.dependencies import AuthenticatedUser
from app.utils.errors import ApiError


def ensure_verified_household(user: AuthenticatedUser) -> UUID:
    if not user.household_id or not user.household_verified:
        raise ApiError(
            403,
            "HOUSEHOLD_NOT_VERIFIED",
            "Only residents linked to a verified household may perform this action.",
        )
    return user.household_id


def ensure_not_reporter_household(
    user_household_id: UUID, reporter_household_id: str | None
) -> None:
    if reporter_household_id and str(user_household_id) == str(reporter_household_id):
        raise ApiError(
            403,
            "SELF_CONFIRMATION_BLOCKED",
            "The reporter's household cannot count as an independent confirmation.",
        )


def ensure_cross_block_voter(user: AuthenticatedUser, issue_block_id: str) -> None:
    """Block residents from voting on funding decisions primarily benefiting their own block."""
    if not user.block_id:
        raise ApiError(403, "BLOCK_NOT_ASSIGNED", "Voter has no assigned neighbourhood block.")
    if str(user.block_id) == str(issue_block_id):
        raise ApiError(
            403,
            "OWN_BLOCK_VOTE_BLOCKED",
            "Residents cannot vote on a funding decision primarily benefiting their own block.",
        )


def ensure_eligible_captain_outside_block(user: AuthenticatedUser, issue_block_id: str) -> None:
    """Committee sign-offs require captains outside the target block."""
    if user.role != "captain":
        raise ApiError(403, "ROLE_FORBIDDEN", "Only eligible captains may sign off on committee decisions.")
    if not user.block_id:
        raise ApiError(403, "BLOCK_NOT_ASSIGNED", "Captain has no assigned neighbourhood block.")
    if str(user.block_id) == str(issue_block_id):
        raise ApiError(
            403,
            "OWN_BLOCK_CAPTAIN_BLOCKED",
            "Captains cannot approve funding or work for their own target block.",
        )


def check_governance_approval_ready(
    *,
    is_safety_critical: bool,
    confirmations_count: int,
    yes_votes: int,
    no_votes: int,
    distinct_captain_blocks: int,
) -> dict:
    """Evaluate Model Town proposed demo governance defaults."""
    settings = get_settings()
    total_ballots = yes_votes + no_votes
    majority_yes = total_ballots >= settings.min_advisory_vote_ballots and yes_votes > no_votes
    confirmations_ok = (
        is_safety_critical or confirmations_count >= settings.normal_issue_confirmations_required
    )
    captains_ok = distinct_captain_blocks >= settings.captains_required_for_approval

    return {
        "confirmations_ok": confirmations_ok,
        "safety_exception_applied": is_safety_critical and confirmations_count < settings.normal_issue_confirmations_required,
        "total_ballots": total_ballots,
        "advisory_majority_met": majority_yes,
        "distinct_captain_blocks": distinct_captain_blocks,
        "captain_quorum_met": captains_ok,
        "ready_for_approval": confirmations_ok and majority_yes and captains_ok,
    }
