-- Mohalla Fund — Migration 001: Initial Schema, Constraints, Indexes & Atomic Functions
-- Target: Supabase PostgreSQL 15+
-- DEMO NOTE: Designed for fictional Model Town (Blocks A-D). Simulated money only.
-- Monetary Convention: ALL amounts stored as BIGINT minor units (paisa). 1 PKR = 100 paisa.
-- Example: Rs. 50,000 goal = 5000000 paisa; 70% threshold Rs. 35,000 = 3500000 paisa.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Domain Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('resident', 'captain', 'vendor', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_status as enum ('pending', 'verified', 'rejected', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.issue_category as enum ('sewerage', 'road', 'streetlight', 'garbage', 'water', 'safety', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.issue_severity as enum ('low', 'medium', 'high', 'safety_critical');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.issue_status as enum (
    'reported',
    'under_review',
    'approved',
    'deferred',
    'rejected',
    'project_created',
    'in_progress',
    'completed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.vote_choice as enum ('yes', 'no');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.decision_type as enum ('approve', 'reject', 'defer');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.utility_status as enum ('not_required', 'pending', 'cleared', 'blocked', 'unknown');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_status as enum (
    'funding_open',
    'gate_met_bidding_open',
    'vendor_selected',
    'in_progress',
    'dispute_frozen',
    'ready_for_release',
    'completed',
    'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ledger_entry_type as enum (
    'pledge',
    'verified_receipt',
    'disbursement',
    'correction'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.milestone_status as enum (
    'pending_evidence',
    'under_review',
    'approved',
    'dispute_frozen',
    'released'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.evidence_stage as enum ('before', 'during', 'after', 'dispute');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.dispute_status as enum ('open', 'resolved_dismissed', 'resolved_rework');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- 2. Core Identity & Geography Tables
-- ---------------------------------------------------------------------------
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('A', 'B', 'C', 'D')),
  name text not null unique,
  description text not null default '',
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  block_id uuid not null references public.blocks(id) on delete restrict,
  household_name text not null,
  private_address text,            -- NEVER exposed in public endpoints/views
  private_phone text,              -- NEVER exposed in public endpoints/views
  verification_status public.verification_status not null default 'pending',
  verified_by uuid,                -- FK attached after profiles exists
  verified_at timestamptz,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  constraint uq_household_name_per_block unique (block_id, household_name)
);

create index if not exists idx_households_block_status
  on public.households (block_id, verification_status);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  household_id uuid references public.households(id) on delete set null,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  role public.user_role not null default 'resident',
  private_phone text,              -- NEVER exposed in public endpoints/views
  business_name text,              -- Populated for vendor accounts
  is_active boolean not null default true,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.households
  drop constraint if exists fk_households_verified_by;
alter table public.households
  add constraint fk_households_verified_by
  foreign key (verified_by) references public.profiles(id) on delete set null;

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_household on public.profiles (household_id);

-- ---------------------------------------------------------------------------
-- 3. Civic Intake, Confirmations, Voting & Committee Governance
-- ---------------------------------------------------------------------------
create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  block_id uuid not null references public.blocks(id) on delete restrict,
  reporter_profile_id uuid not null references public.profiles(id) on delete restrict,
  reporter_household_id uuid references public.households(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 3 and 140),
  description text not null check (char_length(trim(description)) >= 10),
  category public.issue_category not null,
  severity public.issue_severity not null default 'medium',
  latitude numeric(9, 6) not null check (latitude between -90 and 90),
  longitude numeric(9, 6) not null check (longitude between -180 and 180),
  status public.issue_status not null default 'reported',
  photo_storage_path text,         -- Path inside private bucket 'issue-photos'
  photo_content_type text,
  photo_is_public_safe boolean not null default true,
  safety_exception_logged boolean not null default false,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_issues_block_status on public.issues (block_id, status);
create index if not exists idx_issues_severity on public.issues (severity);
create index if not exists idx_issues_created_at on public.issues (created_at desc);

-- Required constraint: One confirmation per eligible household per issue
create table if not exists public.confirmations (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete restrict,
  confirmed_by uuid not null references public.profiles(id) on delete restrict,
  note text,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  constraint uq_confirmations_issue_household unique (issue_id, household_id)
);

create index if not exists idx_confirmations_issue on public.confirmations (issue_id);

-- Advisory funding vote: one ballot per voter per issue (own-block enforced in service & RLS)
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete restrict,
  voter_block_id uuid not null references public.blocks(id) on delete restrict,
  choice public.vote_choice not null,
  is_advisory boolean not null default true,
  rationale text,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  constraint uq_votes_issue_voter unique (issue_id, voter_id)
);

create index if not exists idx_votes_issue on public.votes (issue_id, choice);

-- Committee review & captain sign-offs
create table if not exists public.decisions (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  actor_block_id uuid not null references public.blocks(id) on delete restrict,
  decision public.decision_type not null,
  reason text,
  safety_exception boolean not null default false,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  constraint chk_reason_required_for_reject_defer check (
    decision = 'approve' or (reason is not null and char_length(trim(reason)) >= 5)
  ),
  constraint uq_decisions_issue_actor_type unique (issue_id, actor_id, decision)
);

create index if not exists idx_decisions_issue on public.decisions (issue_id, decision);

create table if not exists public.utility_checks (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  checked_by uuid not null references public.profiles(id) on delete restrict,
  utility_type text not null,
  status public.utility_status not null default 'pending',
  source text not null,
  checked_date date not null default current_date,
  notes text,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_utility_checks_issue on public.utility_checks (issue_id);

-- ---------------------------------------------------------------------------
-- 4. Projects & Append-Only Financial Ledger (Integer Paisa)
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null unique references public.issues(id) on delete restrict,
  title text not null check (char_length(trim(title)) >= 3),
  description text not null default '',
  funding_goal_paisa bigint not null check (funding_goal_paisa > 0),
  funding_gate_bps integer not null default 7000 check (funding_gate_bps between 100 and 10000),
  currency text not null default 'PKR' check (currency = 'PKR'),
  status public.project_status not null default 'funding_open',
  selected_vendor_id uuid references public.profiles(id) on delete set null,
  selected_bid_id uuid,
  selection_rationale text,
  selection_decided_by uuid references public.profiles(id) on delete set null,
  selection_decided_at timestamptz,
  is_simulated_money boolean not null default true,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_status on public.projects (status);

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete restrict,
  entry_type public.ledger_entry_type not null,
  amount_paisa bigint not null check (amount_paisa > 0),
  direction smallint not null check (direction in (1, -1)), -- +1 inflow/pledge, -1 disbursement/debit correction
  actor_id uuid not null references public.profiles(id) on delete restrict,
  contributor_household_id uuid references public.households(id) on delete set null,
  receipt_reference text,          -- Unique reference prevents double-counting verified receipts
  private_receipt_path text,       -- Path inside private bucket 'private-receipts'; NEVER public
  idempotency_key text not null unique,
  reference_entry_id uuid references public.ledger_entries(id) on delete restrict,
  description text not null,
  is_simulated_money boolean not null default true,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  constraint chk_receipt_ref_for_verified check (
    entry_type <> 'verified_receipt' or (receipt_reference is not null and char_length(trim(receipt_reference)) >= 3)
  ),
  constraint chk_ledger_direction check (
    (entry_type in ('pledge', 'verified_receipt') and direction = 1)
    or (entry_type = 'disbursement' and direction = -1)
    or (entry_type = 'correction')
  )
);

-- Prevent duplicate receipt counting at DB level
create unique index if not exists uq_ledger_receipt_reference
  on public.ledger_entries (project_id, lower(trim(receipt_reference)))
  where entry_type = 'verified_receipt' and receipt_reference is not null;

create index if not exists idx_ledger_project_type
  on public.ledger_entries (project_id, entry_type, created_at);

-- ---------------------------------------------------------------------------
-- 5. Vendor Bids, Milestones, Evidence & Disputes
-- ---------------------------------------------------------------------------
create table if not exists public.bids (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  vendor_id uuid not null references public.profiles(id) on delete restrict,
  vendor_display_name text not null,
  proposed_price_paisa bigint not null check (proposed_price_paisa > 0),
  timeline_days integer not null check (timeline_days between 1 and 365),
  scope_summary text not null check (char_length(trim(scope_summary)) >= 10),
  quality_notes text,
  is_selected boolean not null default false,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  constraint uq_bids_project_vendor unique (project_id, vendor_id)
);

alter table public.projects
  drop constraint if exists fk_projects_selected_bid;
alter table public.projects
  add constraint fk_projects_selected_bid
  foreign key (selected_bid_id) references public.bids(id) on delete set null;

create index if not exists idx_bids_project on public.bids (project_id);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  sequence_no integer not null default 1 check (sequence_no >= 1),
  title text not null check (char_length(trim(title)) >= 3),
  description text not null default '',
  amount_paisa bigint not null check (amount_paisa > 0),
  status public.milestone_status not null default 'pending_evidence',
  released_ledger_entry_id uuid unique references public.ledger_entries(id) on delete restrict,
  released_at timestamptz,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  constraint uq_milestone_project_seq unique (project_id, sequence_no)
);

create index if not exists idx_milestones_project on public.milestones (project_id);

create table if not exists public.milestone_reviews (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  reviewer_block_id uuid not null references public.blocks(id) on delete restrict,
  approved boolean not null,
  notes text not null default '',
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  constraint uq_milestone_review_reviewer unique (milestone_id, reviewer_id)
);

create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  milestone_id uuid not null references public.milestones(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  stage public.evidence_stage not null check (stage in ('before', 'during', 'after', 'dispute')),
  storage_path text not null,
  content_type text not null,
  caption text not null default '',
  is_public boolean not null default true,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_evidence_milestone_stage on public.evidence (milestone_id, stage);

create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  milestone_id uuid references public.milestones(id) on delete set null,
  raised_by uuid not null references public.profiles(id) on delete restrict,
  reason text not null check (char_length(trim(reason)) >= 5),
  evidence_storage_path text,
  status public.dispute_status not null default 'open',
  resolution_notes text,
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_disputes_project_status on public.disputes (project_id, status);

-- ---------------------------------------------------------------------------
-- 6. Immutable Audit Log
-- ---------------------------------------------------------------------------
create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role public.user_role,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_events_created_at on public.audit_events (created_at desc);
create index if not exists idx_audit_events_entity on public.audit_events (entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- 7. Append-Only Immutability Triggers (Ledger & Audit)
-- ---------------------------------------------------------------------------
create or replace function public.prevent_mutation_append_only()
returns trigger language plpgsql as $$
begin
  raise exception '% is append-only; % operations are forbidden. Record a correction entry instead.', tg_table_name, tg_op
    using errcode = '55000';
end;
$$;

drop trigger if exists trg_ledger_append_only on public.ledger_entries;
create trigger trg_ledger_append_only
  before update or delete on public.ledger_entries
  for each row execute function public.prevent_mutation_append_only();

drop trigger if exists trg_audit_append_only on public.audit_events;
create trigger trg_audit_append_only
  before update or delete on public.audit_events
  for each row execute function public.prevent_mutation_append_only();

-- Auto-update updated_at columns
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_issues_updated_at on public.issues;
create trigger trg_issues_updated_at before update on public.issues
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at before update on public.projects
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 8. Transactional Computed Wallet & Atomic Release Functions
-- ---------------------------------------------------------------------------
create or replace function public.get_project_wallet_summary(p_project_id uuid)
returns table (
  project_id uuid,
  funding_goal_paisa bigint,
  funding_gate_bps integer,
  gate_threshold_paisa bigint,
  pledged_total_paisa bigint,
  verified_receipts_paisa bigint,
  disbursed_total_paisa bigint,
  corrections_net_paisa bigint,
  available_balance_paisa bigint,
  funding_gate_met boolean
) language sql stable security definer as $$
  select
    p.id as project_id,
    p.funding_goal_paisa,
    p.funding_gate_bps,
    ((p.funding_goal_paisa * p.funding_gate_bps) / 10000)::bigint as gate_threshold_paisa,
    coalesce(sum(case when l.entry_type = 'pledge' then l.amount_paisa else 0 end), 0)::bigint as pledged_total_paisa,
    coalesce(sum(case when l.entry_type = 'verified_receipt' then l.amount_paisa else 0 end), 0)::bigint as verified_receipts_paisa,
    coalesce(sum(case when l.entry_type = 'disbursement' then l.amount_paisa else 0 end), 0)::bigint as disbursed_total_paisa,
    coalesce(sum(case when l.entry_type = 'correction' then (l.amount_paisa * l.direction) else 0 end), 0)::bigint as corrections_net_paisa,
    (
      coalesce(sum(case when l.entry_type = 'verified_receipt' then l.amount_paisa else 0 end), 0)
      + coalesce(sum(case when l.entry_type = 'correction' then (l.amount_paisa * l.direction) else 0 end), 0)
      - coalesce(sum(case when l.entry_type = 'disbursement' then l.amount_paisa else 0 end), 0)
    )::bigint as available_balance_paisa,
    (
      coalesce(sum(case when l.entry_type = 'verified_receipt' then l.amount_paisa else 0 end), 0)
      >= ((p.funding_goal_paisa * p.funding_gate_bps) / 10000)
    ) as funding_gate_met
  from public.projects p
  left join public.ledger_entries l on l.project_id = p.id
  where p.id = p_project_id
  group by p.id;
$$;

-- Atomic disbursement release preventing race-condition double spend, overdraft, or release during open dispute
create or replace function public.release_milestone_funds_atomic(
  p_milestone_id uuid,
  p_actor_id uuid,
  p_idempotency_key text,
  p_description text default 'Simulated milestone disbursement'
) returns public.ledger_entries language plpgsql security definer as $$
declare
  v_milestone public.milestones%rowtype;
  v_project public.projects%rowtype;
  v_open_disputes integer;
  v_approved_captains integer;
  v_evidence_stages integer;
  v_balance bigint;
  v_entry public.ledger_entries%rowtype;
begin
  -- Lock milestone row and parent project row to serialize concurrent release requests
  select * into v_milestone from public.milestones where id = p_milestone_id for update;
  if not found then
    raise exception 'MILESTONE_NOT_FOUND';
  end if;

  select * into v_project from public.projects where id = v_milestone.project_id for update;
  if v_milestone.status = 'released' or v_milestone.released_ledger_entry_id is not null then
    raise exception 'DUPLICATE_RELEASE_BLOCKED';
  end if;

  select count(*) into v_open_disputes
  from public.disputes
  where project_id = v_project.id and status = 'open';
  if v_open_disputes > 0 then
    raise exception 'DISPUTE_FREEZE_ACTIVE';
  end if;

  select count(distinct stage) into v_evidence_stages
  from public.evidence
  where milestone_id = v_milestone.id and stage in ('before', 'during', 'after');
  if v_evidence_stages < 3 then
    raise exception 'MISSING_EVIDENCE';
  end if;

  select count(distinct reviewer_block_id) into v_approved_captains
  from public.milestone_reviews
  where milestone_id = v_milestone.id and approved = true;
  if v_approved_captains < 2 then
    raise exception 'CAPTAIN_APPROVAL_REQUIRED';
  end if;

  select available_balance_paisa into v_balance
  from public.get_project_wallet_summary(v_project.id);
  if v_balance < v_milestone.amount_paisa then
    raise exception 'INSUFFICIENT_VERIFIED_BALANCE';
  end if;

  insert into public.ledger_entries (
    project_id, entry_type, amount_paisa, direction, actor_id,
    idempotency_key, description, is_simulated_money, is_demo_data
  ) values (
    v_project.id, 'disbursement', v_milestone.amount_paisa, -1, p_actor_id,
    p_idempotency_key, p_description, true, true
  ) returning * into v_entry;

  update public.milestones
  set status = 'released',
      released_ledger_entry_id = v_entry.id,
      released_at = now()
  where id = v_milestone.id;

  update public.projects
  set status = 'completed'
  where id = v_project.id;

  insert into public.audit_events (actor_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    p_actor_id,
    (select role from public.profiles where id = p_actor_id),
    'milestone.released',
    'milestone',
    v_milestone.id,
    jsonb_build_object('project_id', v_project.id, 'amount_paisa', v_milestone.amount_paisa, 'ledger_entry_id', v_entry.id)
  );

  return v_entry;
end;
$$;
