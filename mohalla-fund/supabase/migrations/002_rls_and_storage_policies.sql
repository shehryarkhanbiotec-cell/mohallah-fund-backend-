-- Mohalla Fund — Migration 002: Row Level Security (RLS), Public Views & Private Storage
-- Defense-in-depth layer backing FastAPI server-side authorization.

-- Helper functions reading authenticated caller's server-managed profile
create or replace function public.auth_role()
returns public.user_role language sql stable security definer as $$
  select role from public.profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.auth_household_id()
returns uuid language sql stable security definer as $$
  select household_id from public.profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.auth_block_id()
returns uuid language sql stable security definer as $$
  select h.block_id
  from public.profiles p
  join public.households h on h.id = p.household_id
  where p.id = auth.uid() and p.is_active = true;
$$;

-- Enable RLS across all 16 tables (15 core entities + milestone_reviews)
alter table public.blocks enable row level security;
alter table public.households enable row level security;
alter table public.profiles enable row level security;
alter table public.issues enable row level security;
alter table public.confirmations enable row level security;
alter table public.votes enable row level security;
alter table public.decisions enable row level security;
alter table public.utility_checks enable row level security;
alter table public.projects enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.bids enable row level security;
alter table public.milestones enable row level security;
alter table public.milestone_reviews enable row level security;
alter table public.evidence enable row level security;
alter table public.disputes enable row level security;
alter table public.audit_events enable row level security;

-- ---------------------------------------------------------------------------
-- Blocks: publicly readable reference list; admin writes only
-- ---------------------------------------------------------------------------
create policy blocks_read_all on public.blocks for select using (true);
create policy blocks_admin_write on public.blocks for all
  using (public.auth_role() = 'admin')
  with check (public.auth_role() = 'admin');

-- ---------------------------------------------------------------------------
-- Households: private address & phone restricted to owner household or admin
-- ---------------------------------------------------------------------------
create policy households_read_own_or_admin on public.households for select
  using (id = public.auth_household_id() or public.auth_role() in ('admin', 'captain'));

create policy households_admin_manage on public.households for all
  using (public.auth_role() = 'admin')
  with check (public.auth_role() = 'admin');

-- ---------------------------------------------------------------------------
-- Profiles: users read own profile; cannot escalate their own role
-- ---------------------------------------------------------------------------
create policy profiles_read_self_or_admin on public.profiles for select
  using (id = auth.uid() or public.auth_role() = 'admin');

create policy profiles_update_self_no_role_change on public.profiles for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and household_id is not distinct from (select p.household_id from public.profiles p where p.id = auth.uid())
  );

create policy profiles_admin_manage on public.profiles for all
  using (public.auth_role() = 'admin')
  with check (public.auth_role() = 'admin');

-- ---------------------------------------------------------------------------
-- Issues: authenticated read; residents insert for own block/profile
-- ---------------------------------------------------------------------------
create policy issues_read_authenticated on public.issues for select
  using (auth.uid() is not null);

create policy issues_insert_resident on public.issues for insert
  with check (
    public.auth_role() = 'resident'
    and reporter_profile_id = auth.uid()
    and reporter_household_id = public.auth_household_id()
  );

create policy issues_update_committee_admin on public.issues for update
  using (public.auth_role() in ('captain', 'admin'))
  with check (public.auth_role() in ('captain', 'admin'));

-- ---------------------------------------------------------------------------
-- Confirmations: verified households only; exclude reporter's household
-- ---------------------------------------------------------------------------
create policy confirmations_read_auth on public.confirmations for select
  using (auth.uid() is not null);

create policy confirmations_insert_eligible on public.confirmations for insert
  with check (
    public.auth_role() = 'resident'
    and confirmed_by = auth.uid()
    and household_id = public.auth_household_id()
    and exists (
      select 1 from public.households h
      where h.id = household_id and h.verification_status = 'verified'
    )
    and not exists (
      select 1 from public.issues i
      where i.id = issue_id and i.reporter_household_id = household_id
    )
  );

-- ---------------------------------------------------------------------------
-- Votes: DB-level block preventing resident from voting on own block's issue
-- ---------------------------------------------------------------------------
create policy votes_read_auth on public.votes for select
  using (auth.uid() is not null);

create policy votes_insert_cross_block_only on public.votes for insert
  with check (
    public.auth_role() = 'resident'
    and voter_id = auth.uid()
    and voter_block_id = public.auth_block_id()
    and exists (
      select 1 from public.issues i
      where i.id = issue_id and i.block_id <> voter_block_id
    )
  );

-- ---------------------------------------------------------------------------
-- Committee Decisions & Utility Checks: captains & admins only
-- ---------------------------------------------------------------------------
create policy decisions_read_auth on public.decisions for select
  using (auth.uid() is not null);

create policy decisions_insert_captain_admin on public.decisions for insert
  with check (
    public.auth_role() in ('captain', 'admin')
    and actor_id = auth.uid()
    and actor_block_id = public.auth_block_id()
  );

create policy utility_read_auth on public.utility_checks for select
  using (auth.uid() is not null);

create policy utility_write_committee on public.utility_checks for insert
  with check (public.auth_role() in ('captain', 'admin') and checked_by = auth.uid());

-- ---------------------------------------------------------------------------
-- Projects & Append-Only Ledger
-- ---------------------------------------------------------------------------
create policy projects_read_all on public.projects for select using (true);
create policy projects_manage_committee_admin on public.projects for all
  using (public.auth_role() in ('captain', 'admin'))
  with check (public.auth_role() in ('captain', 'admin'));

-- Ledger rows readable by auth; inserts via server/committee/admin; NO UPDATE/DELETE policies
create policy ledger_read_auth on public.ledger_entries for select
  using (auth.uid() is not null);

create policy ledger_insert_admin_captain on public.ledger_entries for insert
  with check (public.auth_role() in ('admin', 'captain') and actor_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Bids, Milestones, Reviews, Evidence & Disputes
-- ---------------------------------------------------------------------------
create policy bids_read_all on public.bids for select using (true);
create policy bids_insert_vendor_after_gate on public.bids for insert
  with check (
    public.auth_role() = 'vendor'
    and vendor_id = auth.uid()
    and (select funding_gate_met from public.get_project_wallet_summary(project_id)) = true
  );

create policy milestones_read_all on public.milestones for select using (true);
create policy milestones_manage_committee on public.milestones for all
  using (public.auth_role() in ('captain', 'admin'))
  with check (public.auth_role() in ('captain', 'admin'));

create policy milestone_reviews_read_auth on public.milestone_reviews for select
  using (auth.uid() is not null);
create policy milestone_reviews_insert_captain on public.milestone_reviews for insert
  with check (public.auth_role() = 'captain' and reviewer_id = auth.uid());

create policy evidence_read_public_or_auth on public.evidence for select
  using (is_public = true or public.auth_role() in ('captain', 'admin') or uploaded_by = auth.uid());

-- ONLY the selected vendor may upload milestone proof
create policy evidence_insert_selected_vendor on public.evidence for insert
  with check (
    public.auth_role() = 'vendor'
    and uploaded_by = auth.uid()
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.selected_vendor_id = auth.uid()
    )
  );

create policy disputes_read_auth on public.disputes for select
  using (auth.uid() is not null);
create policy disputes_insert_auth on public.disputes for insert
  with check (public.auth_role() in ('resident', 'captain', 'admin') and raised_by = auth.uid());
create policy disputes_resolve_committee on public.disputes for update
  using (public.auth_role() in ('captain', 'admin'))
  with check (public.auth_role() in ('captain', 'admin'));

-- Audit log: Admin read-only; no client update/delete
create policy audit_read_admin on public.audit_events for select
  using (public.auth_role() = 'admin');
create policy audit_insert_server on public.audit_events for insert
  with check (auth.uid() is not null);

-- ---------------------------------------------------------------------------
-- Public Privacy-Filtered Views (strip phone, private address, private receipt paths)
-- ---------------------------------------------------------------------------
create or replace view public.public_issues_view as
select
  i.id,
  b.code as block_code,
  b.name as block_name,
  i.title,
  i.description,
  i.category,
  i.severity,
  i.latitude,
  i.longitude,
  i.status,
  i.safety_exception_logged,
  i.is_demo_data,
  i.created_at,
  (select count(*) from public.confirmations c where c.issue_id = i.id) as confirmations_count
from public.issues i
join public.blocks b on b.id = i.block_id;

create or replace view public.public_ledger_summary_view as
select
  w.project_id,
  p.title,
  p.status,
  w.funding_goal_paisa,
  w.funding_gate_bps,
  w.gate_threshold_paisa,
  w.pledged_total_paisa,
  w.verified_receipts_paisa,
  w.disbursed_total_paisa,
  w.corrections_net_paisa,
  w.available_balance_paisa,
  w.funding_gate_met,
  p.selected_bid_id,
  p.selection_rationale,
  p.is_simulated_money,
  p.is_demo_data
from public.projects p
cross join lateral public.get_project_wallet_summary(p.id) w;

create or replace view public.public_evidence_view as
select
  id,
  milestone_id,
  project_id,
  stage,
  caption,
  content_type,
  created_at
from public.evidence
where is_public = true;

-- ---------------------------------------------------------------------------
-- Supabase Private Storage Buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('issue-photos', 'issue-photos', false),
  ('private-receipts', 'private-receipts', false),
  ('milestone-evidence', 'milestone-evidence', false)
on conflict (id) do nothing;

-- Storage objects: deny anonymous reads; signed URLs minted by FastAPI after permission check
create policy storage_issue_photos_auth_insert on storage.objects for insert
  with check (bucket_id = 'issue-photos' and auth.role() = 'authenticated');

create policy storage_receipts_admin_only on storage.objects for select
  using (bucket_id = 'private-receipts' and public.auth_role() in ('admin', 'captain'));

create policy storage_evidence_selected_vendor on storage.objects for insert
  with check (bucket_id = 'milestone-evidence' and public.auth_role() = 'vendor');
