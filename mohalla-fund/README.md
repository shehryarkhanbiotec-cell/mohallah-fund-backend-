# Mohalla Fund — Backend (Model Town Demo)

Production-structured **Python 3 + FastAPI + Supabase PostgreSQL** backend for the fictional **Model Town (Blocks A–D)** neighbourhood trust, crowdfunding, and local-works demo.

> **Demo Disclaimer:** All seeded records, households, vendors, receipts, and PKR/paisa amounts are **fictional demo data**. No live payment collection, bank custody, or government integration exists in this project.

## Quick Start

1. **Create a Supabase project** (local CLI or cloud test project) and apply migrations in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_and_storage_policies.sql`
   - `supabase/migrations/003_seed_demo_data.sql`
2. **Install Python dependencies**:
   ```bash
   cd mohalla-fund/backend
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
3. **Configure environment variables**:
   ```bash
   cp .env.example .env
   # Fill SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_JWT_SECRET
   ```
4. **Run FastAPI & verify Swagger**:
   ```bash
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
   Open `http://127.0.0.1:8000/docs` and check `GET /health`.
5. **Run tests**:
   ```bash
   pytest -v
   ```

## Monetary Precision Convention

- All monetary columns and ledger mutations use **integer minor units (`BIGINT` paisa)** where `1 PKR = 100 paisa` — never floating-point.
- Demo sewerage repair project goal: `5000000` paisa (**Rs. 50,000**).
- 70% verified-receipt funding gate: `3500000` paisa (**Rs. 35,000**).
- **Pledges never count** toward collected funds or the 70% vendor bidding gate.
- `ledger_entries` and `audit_events` are enforced **append-only** via PostgreSQL triggers blocking `UPDATE` and `DELETE`.

## Standardized Error Envelope

```json
{
  "error": {
    "code": "OWN_BLOCK_VOTE_BLOCKED",
    "message": "Residents cannot vote on a funding decision primarily benefiting their own block.",
    "details": {}
  }
}
```

## Decisions Requiring Team Confirmation (Open Before Any Real Pilot)

1. Committee size, selection, rotation, quorum, and recall (demo default: 2 distinct outside-block captains + advisory majority with ≥ 2 ballots).
2. Real household verification workflow before pilot onboarding.
3. Prioritization formula (demo uses manual severity first; numeric scoring deferred).
4. Real money collection authorization, receipt verification, and lawful custody.
5. Procurement policy beyond the proposed 70% gate and rationale publication.
6. Multi-stage milestones and resident verification before real disbursement.
7. Utility coordination manual checklist ownership for unknown/pending statuses.

## Six-Week Validation Roadmap

- **Weeks 1–2:** Setup, Supabase schema/RLS, auth/roles, blocks A–D, issue reporting with private photo storage.
- **Weeks 3–4:** Confirmations (5 independent households), manual severity triage, cross-block voting, committee decisions.
- **Week 5:** Project goal (Rs. 50,000), pledges vs verified receipts, append-only ledger, 70% gate.
- **Week 6:** Public vendor bids, selection rationale, milestone evidence (before/during/after), two-captain review, dispute freeze, simulated release.
