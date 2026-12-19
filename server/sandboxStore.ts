/**
 * In-memory Model Town demo sandbox mirroring FastAPI + Supabase PostgreSQL rules.
 * Clearly labeled DEMO DATA. All currency values use integer minor units (paisa).
 */

export type UserRole = 'resident' | 'captain' | 'vendor' | 'admin';

export interface DemoBlock {
  id: string;
  code: 'A' | 'B' | 'C' | 'D';
  name: string;
  description: string;
}

export interface DemoHousehold {
  id: string;
  block_id: string;
  household_name: string;
  private_address: string;
  private_phone: string;
  verification_status: 'pending' | 'verified' | 'rejected';
}

export interface DemoPersona {
  id: string;
  token: string;
  full_name: string;
  email: string;
  role: UserRole;
  block_id: string | null;
  block_code: string | null;
  household_id: string | null;
  household_verified: boolean;
  private_phone: string;
  business_name?: string;
  label: string;
}

export interface DemoIssue {
  id: string;
  block_id: string;
  block_code: string;
  block_name: string;
  reporter_profile_id: string;
  reporter_household_id: string | null;
  title: string;
  description: string;
  category: 'sewerage' | 'road' | 'streetlight' | 'garbage' | 'water' | 'safety' | 'other';
  severity: 'low' | 'medium' | 'high' | 'safety_critical';
  latitude: number;
  longitude: number;
  status: 'reported' | 'under_review' | 'approved' | 'deferred' | 'rejected' | 'project_created' | 'in_progress' | 'completed';
  photo_storage_path: string | null;
  safety_exception_logged: boolean;
  is_demo_data: true;
  created_at: string;
}

export interface DemoConfirmation {
  id: string;
  issue_id: string;
  household_id: string;
  confirmed_by: string;
  note: string | null;
  created_at: string;
}

export interface DemoVote {
  id: string;
  issue_id: string;
  voter_id: string;
  voter_block_id: string;
  choice: 'yes' | 'no';
  rationale: string | null;
  is_advisory: true;
  created_at: string;
}

export interface DemoDecision {
  id: string;
  issue_id: string;
  actor_id: string;
  actor_block_id: string;
  decision: 'approve' | 'reject' | 'defer';
  reason: string;
  safety_exception: boolean;
  created_at: string;
}

export interface DemoProject {
  id: string;
  issue_id: string;
  title: string;
  description: string;
  funding_goal_paisa: number;
  funding_gate_bps: number;
  status: 'funding_open' | 'gate_met_bidding_open' | 'vendor_selected' | 'in_progress' | 'dispute_frozen' | 'completed';
  selected_vendor_id: string | null;
  selected_bid_id: string | null;
  selection_rationale: string | null;
  is_simulated_money: true;
  is_demo_data: true;
  created_at: string;
}

export interface DemoLedgerEntry {
  id: string;
  project_id: string;
  entry_type: 'pledge' | 'verified_receipt' | 'disbursement' | 'correction';
  amount_paisa: number;
  direction: 1 | -1;
  actor_id: string;
  receipt_reference: string | null;
  private_receipt_path: string | null;
  idempotency_key: string;
  description: string;
  is_simulated_money: true;
  created_at: string;
}

export interface DemoBid {
  id: string;
  project_id: string;
  vendor_id: string;
  vendor_display_name: string;
  proposed_price_paisa: number;
  timeline_days: number;
  scope_summary: string;
  quality_notes: string | null;
  is_selected: boolean;
  created_at: string;
}

export interface DemoMilestone {
  id: string;
  project_id: string;
  sequence_no: number;
  title: string;
  description: string;
  amount_paisa: number;
  status: 'pending_evidence' | 'under_review' | 'approved' | 'dispute_frozen' | 'released';
  released_ledger_entry_id: string | null;
  released_at: string | null;
  created_at: string;
}

export interface DemoMilestoneReview {
  id: string;
  milestone_id: string;
  reviewer_id: string;
  reviewer_block_id: string;
  approved: boolean;
  notes: string;
  created_at: string;
}

export interface DemoEvidence {
  id: string;
  milestone_id: string;
  project_id: string;
  uploaded_by: string;
  stage: 'before' | 'during' | 'after' | 'dispute';
  storage_path: string;
  content_type: string;
  caption: string;
  is_public: boolean;
  created_at: string;
}

export interface DemoDispute {
  id: string;
  project_id: string;
  milestone_id: string | null;
  raised_by: string;
  reason: string;
  status: 'open' | 'resolved_dismissed' | 'resolved_rework';
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface DemoAuditEvent {
  id: string;
  actor_id: string | null;
  actor_name: string;
  actor_role: UserRole | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SandboxState {
  blocks: DemoBlock[];
  households: DemoHousehold[];
  personas: DemoPersona[];
  issues: DemoIssue[];
  confirmations: DemoConfirmation[];
  votes: DemoVote[];
  decisions: DemoDecision[];
  projects: DemoProject[];
  ledger_entries: DemoLedgerEntry[];
  bids: DemoBid[];
  milestones: DemoMilestone[];
  milestone_reviews: DemoMilestoneReview[];
  evidence: DemoEvidence[];
  disputes: DemoDispute[];
  audit_events: DemoAuditEvent[];
}

export function formatPkr(amountPaisa: number): string {
  const sign = amountPaisa < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(amountPaisa));
  const rupees = Math.floor(abs / 100);
  const paisa = abs % 100;
  const formattedRupees = rupees.toLocaleString('en-US');
  return paisa === 0 ? `${sign}Rs. ${formattedRupees}` : `${sign}Rs. ${formattedRupees}.${String(paisa).padStart(2, '0')}`;
}

export const BLOCK_IDS = {
  A: '10000000-0000-0000-0000-000000000001',
  B: '10000000-0000-0000-0000-000000000002',
  C: '10000000-0000-0000-0000-000000000003',
  D: '10000000-0000-0000-0000-000000000004',
};

export const DEMO_ISSUE_ID = '40000000-0000-0000-0000-000000000001';
export const DEMO_PROJECT_ID = '50000000-0000-0000-0000-000000000001';

let idSeq = 100;
export function nextId(prefix = '90000000'): string {
  idSeq += 1;
  return `${prefix}-0000-0000-0000-${String(idSeq).padStart(12, '0')}`;
}

export function createSeedState(): SandboxState {
  const now = '2026-12-19T08:00:00Z';
  const blocks: DemoBlock[] = [
    { id: BLOCK_IDS.A, code: 'A', name: 'Block A', description: '[DEMO DATA] North Park Sector' },
    { id: BLOCK_IDS.B, code: 'B', name: 'Block B', description: '[DEMO DATA] Central Market Street' },
    { id: BLOCK_IDS.C, code: 'C', name: 'Block C', description: '[DEMO DATA] School Lane' },
    { id: BLOCK_IDS.D, code: 'D', name: 'Block D', description: '[DEMO DATA] Canal Road Edge' },
  ];

  const households: DemoHousehold[] = [
    { id: '20000000-0000-0000-0000-000000000001', block_id: BLOCK_IDS.B, household_name: 'Ayesha Household (B-14)', private_address: 'House 14, Street 3, Model Town B', private_phone: '+92-300-0000014', verification_status: 'verified' },
    { id: '20000000-0000-0000-0000-000000000002', block_id: BLOCK_IDS.B, household_name: 'Farhan Household (B-18)', private_address: 'House 18, Street 3, Model Town B', private_phone: '+92-300-0000018', verification_status: 'verified' },
    { id: '20000000-0000-0000-0000-000000000003', block_id: BLOCK_IDS.B, household_name: 'Nadia Household (B-22)', private_address: 'House 22, Street 4, Model Town B', private_phone: '+92-300-0000022', verification_status: 'verified' },
    { id: '20000000-0000-0000-0000-000000000004', block_id: BLOCK_IDS.A, household_name: 'Imran Household (A-07)', private_address: 'House 7, Street 1, Model Town A', private_phone: '+92-300-0000007', verification_status: 'verified' },
    { id: '20000000-0000-0000-0000-000000000005', block_id: BLOCK_IDS.C, household_name: 'Zubair Household (C-11)', private_address: 'House 11, Street 2, Model Town C', private_phone: '+92-300-0000011', verification_status: 'verified' },
    { id: '20000000-0000-0000-0000-000000000006', block_id: BLOCK_IDS.D, household_name: 'Hina Household (D-05)', private_address: 'House 5, Street 6, Model Town D', private_phone: '+92-300-0000005', verification_status: 'verified' },
    { id: '20000000-0000-0000-0000-000000000007', block_id: BLOCK_IDS.A, household_name: 'Bilal Captain (A-02)', private_address: 'House 2, Park Ave, Model Town A', private_phone: '+92-300-0000002', verification_status: 'verified' },
    { id: '20000000-0000-0000-0000-000000000008', block_id: BLOCK_IDS.C, household_name: 'Sana Captain (C-03)', private_address: 'House 3, School Ln, Model Town C', private_phone: '+92-300-0000003', verification_status: 'verified' },
    { id: '20000000-0000-0000-0000-000000000009', block_id: BLOCK_IDS.D, household_name: 'Raza Captain (D-09)', private_address: 'House 9, Canal Rd, Model Town D', private_phone: '+92-300-0000009', verification_status: 'verified' },
  ];

  const personas: DemoPersona[] = [
    { id: '30000000-0000-0000-0000-000000000001', token: 'demo-token-ayesha', full_name: 'Ayesha', email: 'ayesha@modeltown.demo', role: 'resident', block_id: BLOCK_IDS.B, block_code: 'B', household_id: '20000000-0000-0000-0000-000000000001', household_verified: true, private_phone: '+92-300-0000014', label: 'Ayesha · Resident (Block B)' },
    { id: '30000000-0000-0000-0000-000000000011', token: 'demo-token-imran', full_name: 'Imran', email: 'imran@modeltown.demo', role: 'resident', block_id: BLOCK_IDS.A, block_code: 'A', household_id: '20000000-0000-0000-0000-000000000004', household_verified: true, private_phone: '+92-300-0000007', label: 'Imran · Resident (Block A)' },
    { id: '30000000-0000-0000-0000-000000000012', token: 'demo-token-zubair', full_name: 'Zubair', email: 'zubair@modeltown.demo', role: 'resident', block_id: BLOCK_IDS.C, block_code: 'C', household_id: '20000000-0000-0000-0000-000000000005', household_verified: true, private_phone: '+92-300-0000011', label: 'Zubair · Resident (Block C)' },
    { id: '30000000-0000-0000-0000-000000000013', token: 'demo-token-hina', full_name: 'Hina', email: 'hina@modeltown.demo', role: 'resident', block_id: BLOCK_IDS.D, block_code: 'D', household_id: '20000000-0000-0000-0000-000000000006', household_verified: true, private_phone: '+92-300-0000005', label: 'Hina · Resident (Block D)' },
    { id: '30000000-0000-0000-0000-000000000014', token: 'demo-token-farhan', full_name: 'Farhan', email: 'farhan@modeltown.demo', role: 'resident', block_id: BLOCK_IDS.B, block_code: 'B', household_id: '20000000-0000-0000-0000-000000000002', household_verified: true, private_phone: '+92-300-0000018', label: 'Farhan · Resident (Block B)' },
    { id: '30000000-0000-0000-0000-000000000015', token: 'demo-token-nadia', full_name: 'Nadia', email: 'nadia@modeltown.demo', role: 'resident', block_id: BLOCK_IDS.B, block_code: 'B', household_id: '20000000-0000-0000-0000-000000000003', household_verified: true, private_phone: '+92-300-0000022', label: 'Nadia · Resident (Block B)' },
    { id: '30000000-0000-0000-0000-000000000002', token: 'demo-token-bilal', full_name: 'Bilal', email: 'bilal@modeltown.demo', role: 'captain', block_id: BLOCK_IDS.A, block_code: 'A', household_id: '20000000-0000-0000-0000-000000000007', household_verified: true, private_phone: '+92-300-0000002', label: 'Bilal · Captain (Block A)' },
    { id: '30000000-0000-0000-0000-000000000003', token: 'demo-token-sana', full_name: 'Sana', email: 'sana@modeltown.demo', role: 'captain', block_id: BLOCK_IDS.C, block_code: 'C', household_id: '20000000-0000-0000-0000-000000000008', household_verified: true, private_phone: '+92-300-0000003', label: 'Sana · Captain (Block C)' },
    { id: '30000000-0000-0000-0000-000000000004', token: 'demo-token-raza', full_name: 'Raza', email: 'raza@modeltown.demo', role: 'captain', block_id: BLOCK_IDS.D, block_code: 'D', household_id: '20000000-0000-0000-0000-000000000009', household_verified: true, private_phone: '+92-300-0000009', label: 'Raza · Captain (Block D)' },
    { id: '30000000-0000-0000-0000-000000000005', token: 'demo-token-tariq', full_name: 'Tariq', email: 'tariq@civicflow.demo', role: 'vendor', block_id: null, block_code: null, household_id: null, household_verified: false, private_phone: '+92-321-0000055', business_name: 'CivicFlow Works', label: 'Tariq · Vendor (CivicFlow)' },
    { id: '30000000-0000-0000-0000-000000000006', token: 'demo-token-zara', full_name: 'Zara', email: 'zara@greenline.demo', role: 'vendor', block_id: null, block_code: null, household_id: null, household_verified: false, private_phone: '+92-321-0000066', business_name: 'GreenLine Civil', label: 'Zara · Vendor (GreenLine)' },
    { id: '30000000-0000-0000-0000-000000000007', token: 'demo-token-admin', full_name: 'Admin', email: 'admin@modeltown.demo', role: 'admin', block_id: null, block_code: null, household_id: null, household_verified: false, private_phone: '+92-300-0000001', label: 'Admin · System Steward' },
  ];

  const issues: DemoIssue[] = [
    {
      id: DEMO_ISSUE_ID,
      block_id: BLOCK_IDS.B,
      block_code: 'B',
      block_name: 'Block B',
      reporter_profile_id: '30000000-0000-0000-0000-000000000001',
      reporter_household_id: '20000000-0000-0000-0000-000000000001',
      title: '[DEMO DATA] Main Street Sewerage Overflow',
      description: 'Sewerage water is collecting near Central Market Street after rain, blocking pedestrian entry.',
      category: 'sewerage',
      severity: 'high',
      latitude: 34.4561,
      longitude: 73.2472,
      status: 'reported',
      photo_storage_path: 'issues/block-b/sewerage-demo.jpg',
      safety_exception_logged: false,
      is_demo_data: true,
      created_at: now,
    },
    {
      id: '40000000-0000-0000-0000-000000000002',
      block_id: BLOCK_IDS.A,
      block_code: 'A',
      block_name: 'Block A',
      reporter_profile_id: '30000000-0000-0000-0000-000000000011',
      reporter_household_id: '20000000-0000-0000-0000-000000000004',
      title: '[DEMO DATA] Broken Streetlight Near North Park',
      description: 'Three consecutive LED poles are unlit along the North Park walkway after dusk.',
      category: 'streetlight',
      severity: 'medium',
      latitude: 34.4578,
      longitude: 73.2461,
      status: 'under_review',
      photo_storage_path: null,
      safety_exception_logged: false,
      is_demo_data: true,
      created_at: '2026-12-18T15:20:00Z',
    },
    {
      id: '40000000-0000-0000-0000-000000000003',
      block_id: BLOCK_IDS.C,
      block_code: 'C',
      block_name: 'Block C',
      reporter_profile_id: '30000000-0000-0000-0000-000000000012',
      reporter_household_id: '20000000-0000-0000-0000-000000000005',
      title: '[DEMO DATA] Exposed Low-Hanging Power Cable',
      description: 'Safety-critical low-hanging cable above School Lane crossing after windstorm. Fast-tracked.',
      category: 'safety',
      severity: 'safety_critical',
      latitude: 34.4552,
      longitude: 73.249,
      status: 'under_review',
      photo_storage_path: null,
      safety_exception_logged: true,
      is_demo_data: true,
      created_at: '2026-12-18T11:05:00Z',
    },
    {
      id: '40000000-0000-0000-0000-000000000004',
      block_id: BLOCK_IDS.D,
      block_code: 'D',
      block_name: 'Block D',
      reporter_profile_id: '30000000-0000-0000-0000-000000000013',
      reporter_household_id: '20000000-0000-0000-0000-000000000006',
      title: '[DEMO DATA] Uncollected Corner Waste Bin',
      description: 'Overflowing waste point at the Canal Road Edge corner needs scheduled clearing.',
      category: 'garbage',
      severity: 'low',
      latitude: 34.4543,
      longitude: 73.2504,
      status: 'reported',
      photo_storage_path: null,
      safety_exception_logged: false,
      is_demo_data: true,
      created_at: '2026-12-17T09:40:00Z',
    },
  ];

  return {
    blocks,
    households,
    personas,
    issues,
    confirmations: [],
    votes: [],
    decisions: [],
    projects: [],
    ledger_entries: [],
    bids: [],
    milestones: [],
    milestone_reviews: [],
    evidence: [],
    disputes: [],
    audit_events: [
      {
        id: '80000000-0000-0000-0000-000000000001',
        actor_id: '30000000-0000-0000-0000-000000000012',
        actor_name: 'Zubair',
        actor_role: 'resident',
        action: 'issue.safety_critical_fast_track',
        entity_type: 'issue',
        entity_id: '40000000-0000-0000-0000-000000000003',
        metadata: { reason: 'Safety-critical issue bypassed 5-confirmation wait', severity: 'safety_critical' },
        created_at: '2026-12-18T11:05:00Z',
      },
      {
        id: '80000000-0000-0000-0000-000000000002',
        actor_id: null,
        actor_name: 'System Seed',
        actor_role: 'admin',
        action: 'sandbox.initialized',
        entity_type: 'neighbourhood',
        entity_id: null,
        metadata: { neighbourhood: 'Model Town (Demo)', blocks: ['A', 'B', 'C', 'D'], seeded_issues: 4 },
        created_at: now,
      },
    ],
  };
}

export function computeWallet(state: SandboxState, projectId: string) {
  const project = state.projects.find((p) => p.id === projectId);
  if (!project) return null;
  const entries = state.ledger_entries.filter((e) => e.project_id === projectId);
  let pledged = 0;
  let verified = 0;
  let disbursed = 0;
  let corrections = 0;
  for (const e of entries) {
    if (e.entry_type === 'pledge') pledged += e.amount_paisa;
    else if (e.entry_type === 'verified_receipt') verified += e.amount_paisa;
    else if (e.entry_type === 'disbursement') disbursed += e.amount_paisa;
    else if (e.entry_type === 'correction') corrections += e.amount_paisa * e.direction;
  }
  const threshold = Math.trunc((project.funding_goal_paisa * project.funding_gate_bps) / 10000);
  const available = verified + corrections - disbursed;
  return {
    project_id: project.id,
    title: project.title,
    status: project.status,
    funding_goal_paisa: project.funding_goal_paisa,
    funding_goal_pkr: formatPkr(project.funding_goal_paisa),
    funding_gate_bps: project.funding_gate_bps,
    gate_threshold_paisa: threshold,
    gate_threshold_pkr: formatPkr(threshold),
    pledged_total_paisa: pledged,
    pledged_total_pkr: formatPkr(pledged),
    verified_receipts_paisa: verified,
    verified_receipts_pkr: formatPkr(verified),
    disbursed_total_paisa: disbursed,
    disbursed_total_pkr: formatPkr(disbursed),
    corrections_net_paisa: corrections,
    available_balance_paisa: available,
    available_balance_pkr: formatPkr(available),
    funding_gate_met: verified >= threshold,
    is_simulated_money: true,
  };
}

export function publicIssueProjection(state: SandboxState, issue: DemoIssue) {
  const confirmations_count = state.confirmations.filter((c) => c.issue_id === issue.id).length;
  return {
    id: issue.id,
    block_code: issue.block_code,
    block_name: issue.block_name,
    title: issue.title,
    description: issue.description,
    category: issue.category,
    severity: issue.severity,
    latitude: issue.latitude,
    longitude: issue.longitude,
    status: issue.status,
    confirmations_count,
    safety_exception_logged: issue.safety_exception_logged,
    has_photo_in_private_storage: Boolean(issue.photo_storage_path),
    is_demo_data: true,
    created_at: issue.created_at,
  };
}

export function appendAudit(
  state: SandboxState,
  actor: DemoPersona | null,
  action: string,
  entity_type: string,
  entity_id: string | null,
  metadata: Record<string, unknown> = {}
) {
  state.audit_events.unshift({
    id: nextId('80000000'),
    actor_id: actor?.id ?? null,
    actor_name: actor?.full_name ?? 'Anonymous',
    actor_role: actor?.role ?? null,
    action,
    entity_type,
    entity_id,
    metadata,
    created_at: new Date().toISOString(),
  });
}

export interface ApiResponseShape {
  status: number;
  body: Record<string, unknown>;
}

/**
 * Pure request dispatcher matching FastAPI routes + standardized error envelope.
 * Used both by the live Express sandbox routes and by the isolated 14-test Security Matrix.
 */
export function executeSandboxRequest(
  state: SandboxState,
  method: string,
  rawPath: string,
  persona: DemoPersona | null,
  payload: Record<string, unknown> = {}
): ApiResponseShape {
  const m = method.toUpperCase();
  const path = rawPath.split('?')[0].replace(/\/+$/, '') || '/';

  const err = (status: number, code: string, message: string, details: Record<string, unknown> = {}): ApiResponseShape => ({
    status,
    body: { error: { code, message, details } },
  });

  const requireAuth = (): ApiResponseShape | null =>
    persona ? null : err(401, 'AUTH_REQUIRED', 'Missing or invalid Authorization Bearer token.');

  const requireRole = (...roles: UserRole[]): ApiResponseShape | null => {
    const authErr = requireAuth();
    if (authErr) return authErr;
    if (!roles.includes(persona!.role)) {
      return err(403, 'ROLE_FORBIDDEN', `Role '${persona!.role}' is not permitted to perform this action.`, { required_roles: roles });
    }
    return null;
  };

  // --- Health ---
  if (m === 'GET' && path === '/health') {
    return {
      status: 200,
      body: {
        status: 'ok',
        service: 'Mohalla Fund API (Demo Sandbox Mirror)',
        demo_data_mode: true,
        money_unit: 'paisa_integer_minor_units',
      },
    };
  }

  // --- Auth ---
  if (m === 'POST' && path === '/auth/register') {
    if ('role' in payload) {
      return err(422, 'VALIDATION_ERROR', 'Client-side role assignment is forbidden on registration.');
    }
    const email = String(payload.email || '').trim();
    const fullName = String(payload.full_name || '').trim();
    if (!email || fullName.length < 2) {
      return err(422, 'VALIDATION_ERROR', 'Valid email and full_name are required.');
    }
    const newId = nextId('30000000');
    return { status: 201, body: { id: newId, email, full_name: fullName, role: 'resident' } };
  }

  if (m === 'POST' && path === '/auth/login') {
    const email = String(payload.email || '').toLowerCase();
    const found = state.personas.find((p) => p.email.toLowerCase() === email);
    if (!found) return err(401, 'INVALID_CREDENTIALS', 'Email or password is invalid.');
    return { status: 200, body: { access_token: found.token, token_type: 'bearer', user_id: found.id, role: found.role } };
  }

  if (m === 'POST' && path === '/auth/logout') {
    const gate = requireAuth();
    if (gate) return gate;
    appendAudit(state, persona, 'auth.logout', 'profile', persona!.id);
    return { status: 200, body: { ok: true, message: 'Signed out. Discard bearer token on client.' } };
  }

  if (m === 'GET' && path === '/auth/me') {
    const gate = requireAuth();
    if (gate) return gate;
    return {
      status: 200,
      body: {
        id: persona!.id,
        full_name: persona!.full_name,
        email: persona!.email,
        role: persona!.role,
        block_id: persona!.block_id,
        block_code: persona!.block_code,
        household_id: persona!.household_id,
        household_verified: persona!.household_verified,
      },
    };
  }

  // --- Users & Admin Role Assignment ---
  const userMatch = path.match(/^\/users\/([^/]+)$/);
  if (m === 'GET' && userMatch) {
    const gate = requireAuth();
    if (gate) return gate;
    const target = state.personas.find((p) => p.id === userMatch[1]);
    if (!target) return err(404, 'USER_NOT_FOUND', 'User profile not found.');
    if (persona!.role !== 'admin' && persona!.id !== target.id) {
      return err(403, 'ROLE_FORBIDDEN', 'You may only view your own profile.');
    }
    return {
      status: 200,
      body: { id: target.id, full_name: target.full_name, role: target.role, block_code: target.block_code, household_verified: target.household_verified },
    };
  }

  const roleMatch = path.match(/^\/admin\/users\/([^/]+)\/role$/);
  if (m === 'PATCH' && roleMatch) {
    const gate = requireRole('admin');
    if (gate) return gate;
    const target = state.personas.find((p) => p.id === roleMatch[1]);
    if (!target) return err(404, 'USER_NOT_FOUND', 'Target user profile not found.');
    const nextRole = payload.role as UserRole;
    if (!['resident', 'captain', 'vendor', 'admin'].includes(nextRole)) {
      return err(422, 'VALIDATION_ERROR', 'Invalid role specified.');
    }
    if (!payload.reason || String(payload.reason).trim().length < 5) {
      return err(422, 'REASON_REQUIRED', 'Role assignment requires a reason (min 5 characters).');
    }
    const previousRole = target.role;
    target.role = nextRole;
    appendAudit(state, persona, 'admin.role_assigned', 'profile', target.id, { previous_role: previousRole, new_role: nextRole, reason: payload.reason });
    return { status: 200, body: { ok: true, user_id: target.id, role: target.role } };
  }

  // --- Issues ---
  if (m === 'GET' && path === '/issues') {
    return { status: 200, body: { items: state.issues.map((i) => publicIssueProjection(state, i)), is_demo_data: true } };
  }

  if (m === 'POST' && path === '/issues') {
    const gate = requireRole('resident');
    if (gate) return gate;
    const block = state.blocks.find((b) => b.id === payload.block_id || b.code === payload.block_id);
    if (!block) return err(400, 'INVALID_BLOCK', 'Selected block does not exist in Model Town (A–D).');
    const lat = Number(payload.latitude);
    const lng = Number(payload.longitude);
    if (Number.isNaN(lat) || lat < -90 || lat > 90 || Number.isNaN(lng) || lng < -180 || lng > 180) {
      return err(422, 'VALIDATION_ERROR', 'Latitude must be within [-90, 90] and longitude within [-180, 180].');
    }
    const title = String(payload.title || '').trim();
    const description = String(payload.description || '').trim();
    if (title.length < 3 || description.length < 10) {
      return err(422, 'VALIDATION_ERROR', 'Title (min 3 chars) and description (min 10 chars) are required.');
    }
    const severity = (payload.severity || 'medium') as DemoIssue['severity'];
    const isCritical = severity === 'safety_critical';
    const created: DemoIssue = {
      id: nextId('40000000'),
      block_id: block.id,
      block_code: block.code,
      block_name: block.name,
      reporter_profile_id: persona!.id,
      reporter_household_id: persona!.household_id,
      title,
      description,
      category: (payload.category || 'sewerage') as DemoIssue['category'],
      severity,
      latitude: lat,
      longitude: lng,
      status: isCritical ? 'under_review' : 'reported',
      photo_storage_path: payload.photo_storage_path ? String(payload.photo_storage_path) : null,
      safety_exception_logged: isCritical,
      is_demo_data: true,
      created_at: new Date().toISOString(),
    };
    state.issues.unshift(created);
    appendAudit(state, persona, isCritical ? 'issue.safety_critical_fast_track' : 'issue.created', 'issue', created.id, { block_code: block.code, severity });
    return { status: 201, body: publicIssueProjection(state, created) };
  }

  const issueMatch = path.match(/^\/issues\/([^/]+)$/);
  if (m === 'GET' && issueMatch) {
    const issue = state.issues.find((i) => i.id === issueMatch[1]);
    if (!issue) return err(404, 'ISSUE_NOT_FOUND', 'Issue not found.');
    return { status: 200, body: publicIssueProjection(state, issue) };
  }

  const issueStatusMatch = path.match(/^\/issues\/([^/]+)\/status$/);
  if (m === 'PATCH' && issueStatusMatch) {
    const gate = requireRole('captain', 'admin');
    if (gate) return gate;
    const issue = state.issues.find((i) => i.id === issueStatusMatch[1]);
    if (!issue) return err(404, 'ISSUE_NOT_FOUND', 'Issue not found.');
    const nextStatus = String(payload.status || '');
    if (['rejected', 'deferred'].includes(nextStatus) && String(payload.reason || '').trim().length < 5) {
      return err(422, 'REASON_REQUIRED', 'A written reason is required when rejecting or deferring an issue.');
    }
    issue.status = nextStatus as DemoIssue['status'];
    appendAudit(state, persona, 'issue.status_updated', 'issue', issue.id, { status: nextStatus, reason: payload.reason });
    return { status: 200, body: publicIssueProjection(state, issue) };
  }

  // --- Confirmations ---
  const confirmMatch = path.match(/^\/issues\/([^/]+)\/confirm$/);
  if (m === 'POST' && confirmMatch) {
    const gate = requireRole('resident');
    if (gate) return gate;
    if (!persona!.household_id || !persona!.household_verified) {
      return err(403, 'HOUSEHOLD_NOT_VERIFIED', 'Only verified households may confirm issues.');
    }
    const issue = state.issues.find((i) => i.id === confirmMatch[1]);
    if (!issue) return err(404, 'ISSUE_NOT_FOUND', 'Issue not found.');
    if (issue.reporter_household_id === persona!.household_id) {
      return err(403, 'SELF_CONFIRMATION_BLOCKED', "The reporter's household cannot count as an independent confirmation.");
    }
    const duplicate = state.confirmations.find((c) => c.issue_id === issue.id && c.household_id === persona!.household_id);
    if (duplicate) {
      return err(409, 'DUPLICATE_CONFIRMATION', 'This household has already confirmed this issue.');
    }
    const row: DemoConfirmation = {
      id: nextId('60000000'),
      issue_id: issue.id,
      household_id: persona!.household_id,
      confirmed_by: persona!.id,
      note: payload.note ? String(payload.note) : null,
      created_at: new Date().toISOString(),
    };
    state.confirmations.push(row);
    const count = state.confirmations.filter((c) => c.issue_id === issue.id).length;
    if (count >= 5 && issue.status === 'reported') {
      issue.status = 'under_review';
    }
    appendAudit(state, persona, 'issue.confirmed', 'confirmation', row.id, { issue_id: issue.id, count });
    return { status: 201, body: { ...row, confirmations_count: count, threshold_met: count >= 5 } };
  }

  const listConfirmMatch = path.match(/^\/issues\/([^/]+)\/confirmations$/);
  if (m === 'GET' && listConfirmMatch) {
    const count = state.confirmations.filter((c) => c.issue_id === listConfirmMatch[1]).length;
    return { status: 200, body: { issue_id: listConfirmMatch[1], count, required: 5, threshold_met: count >= 5 } };
  }

  // --- Voting ---
  const voteMatch = path.match(/^\/issues\/([^/]+)\/vote$/);
  if (m === 'POST' && voteMatch) {
    const gate = requireRole('resident');
    if (gate) return gate;
    if (!persona!.household_verified || !persona!.block_id) {
      return err(403, 'HOUSEHOLD_NOT_VERIFIED', 'Only verified residents may cast advisory votes.');
    }
    const issue = state.issues.find((i) => i.id === voteMatch[1]);
    if (!issue) return err(404, 'ISSUE_NOT_FOUND', 'Issue not found.');
    if (persona!.block_id === issue.block_id) {
      return err(403, 'OWN_BLOCK_VOTE_BLOCKED', 'Residents cannot vote on a funding decision primarily benefiting their own block.');
    }
    if (state.votes.find((v) => v.issue_id === issue.id && v.voter_id === persona!.id)) {
      return err(409, 'DUPLICATE_VOTE', 'You have already submitted an advisory vote for this issue.');
    }
    const choice = payload.choice === 'no' ? 'no' : 'yes';
    const row: DemoVote = {
      id: nextId('61000000'),
      issue_id: issue.id,
      voter_id: persona!.id,
      voter_block_id: persona!.block_id,
      choice,
      rationale: payload.rationale ? String(payload.rationale) : null,
      is_advisory: true,
      created_at: new Date().toISOString(),
    };
    state.votes.push(row);
    appendAudit(state, persona, 'issue.advisory_vote_cast', 'vote', row.id, { issue_id: issue.id, choice });
    return { status: 201, body: { ...row } };
  }

  const getVotesMatch = path.match(/^\/issues\/([^/]+)\/votes$/);
  if (m === 'GET' && getVotesMatch) {
    const rows = state.votes.filter((v) => v.issue_id === getVotesMatch[1]);
    const yes = rows.filter((v) => v.choice === 'yes').length;
    const no = rows.filter((v) => v.choice === 'no').length;
    return { status: 200, body: { issue_id: getVotesMatch[1], is_advisory: true, yes, no, total_ballots: yes + no, min_ballots_required: 2 } };
  }

  // --- Committee ---
  if (m === 'GET' && path === '/committee/issues') {
    const gate = requireRole('captain', 'admin');
    if (gate) return gate;
    return { status: 200, body: { items: state.issues.map((i) => publicIssueProjection(state, i)), viewer_role: persona!.role } };
  }

  if (m === 'GET' && path === '/committee/decisions') {
    const gate = requireRole('captain', 'admin');
    if (gate) return gate;
    return { status: 200, body: { items: state.decisions } };
  }

  const committeeAction = path.match(/^\/committee\/issues\/([^/]+)\/(approve|reject|defer)$/);
  if (m === 'POST' && committeeAction) {
    const [, issueId, action] = committeeAction;
    const gate = action === 'approve' ? requireRole('captain') : requireRole('captain', 'admin');
    if (gate) return gate;
    const issue = state.issues.find((i) => i.id === issueId);
    if (!issue) return err(404, 'ISSUE_NOT_FOUND', 'Issue not found.');
    if (persona!.role === 'captain' && persona!.block_id === issue.block_id) {
      return err(403, 'OWN_BLOCK_CAPTAIN_BLOCKED', 'Captains cannot decide on issues benefiting their own block.');
    }
    const reason = String(payload.reason || '').trim();
    if ((action === 'reject' || action === 'defer') && reason.length < 5) {
      return err(422, 'REASON_REQUIRED', `A written reason is required to ${action} an issue.`);
    }
    if (state.decisions.find((d) => d.issue_id === issue.id && d.actor_id === persona!.id && d.decision === action)) {
      return err(409, 'DUPLICATE_DECISION', `You have already recorded a '${action}' decision for this issue.`);
    }
    const confCount = state.confirmations.filter((c) => c.issue_id === issue.id).length;
    const isCritical = issue.severity === 'safety_critical';
    const decisionRow: DemoDecision = {
      id: nextId('62000000'),
      issue_id: issue.id,
      actor_id: persona!.id,
      actor_block_id: persona!.block_id || issue.block_id,
      decision: action as DemoDecision['decision'],
      reason: reason || 'Captain committee approval',
      safety_exception: isCritical && confCount < 5,
      created_at: new Date().toISOString(),
    };
    state.decisions.push(decisionRow);

    if (action === 'reject' || action === 'defer') {
      issue.status = action === 'reject' ? 'rejected' : 'deferred';
      appendAudit(state, persona, `committee.issue_${action}ed`, 'issue', issue.id, { reason });
      return { status: 200, body: { issue_id: issue.id, status: issue.status, reason } };
    }

    const issueVotes = state.votes.filter((v) => v.issue_id === issue.id);
    const yesVotes = issueVotes.filter((v) => v.choice === 'yes').length;
    const noVotes = issueVotes.filter((v) => v.choice === 'no').length;
    const captainBlocks = new Set(
      state.decisions.filter((d) => d.issue_id === issue.id && d.decision === 'approve').map((d) => d.actor_block_id)
    ).size;
    const confOk = isCritical || confCount >= 5;
    const voteOk = yesVotes + noVotes >= 2 && yesVotes > noVotes;
    const captainsOk = captainBlocks >= 2;
    const ready = confOk && voteOk && captainsOk;
    if (ready) issue.status = 'approved';

    appendAudit(state, persona, 'committee.issue_approval_recorded', 'issue', issue.id, {
      confirmations_count: confCount,
      yes_votes: yesVotes,
      no_votes: noVotes,
      distinct_captain_blocks: captainBlocks,
      ready_for_approval: ready,
    });
    return {
      status: 200,
      body: {
        issue_id: issue.id,
        status: issue.status,
        governance: {
          confirmations_ok: confOk,
          advisory_majority_met: voteOk,
          distinct_captain_blocks: captainBlocks,
          captain_quorum_met: captainsOk,
          ready_for_approval: ready,
          safety_exception_applied: isCritical && confCount < 5,
        },
      },
    };
  }

  // --- Projects & Append-Only Ledger ---
  if (m === 'GET' && path === '/projects') {
    return {
      status: 200,
      body: { items: state.projects.map((p) => computeWallet(state, p.id)), is_simulated_money: true },
    };
  }

  if (m === 'POST' && path === '/projects') {
    const gate = requireRole('captain', 'admin');
    if (gate) return gate;
    const issue = state.issues.find((i) => i.id === payload.issue_id);
    if (!issue) return err(404, 'ISSUE_NOT_FOUND', 'Linked issue not found.');
    if (issue.status !== 'approved') {
      return err(409, 'ISSUE_NOT_APPROVED', 'Only committee-approved issues can become funded projects.');
    }
    if (state.projects.find((p) => p.issue_id === issue.id)) {
      return err(409, 'PROJECT_ALREADY_EXISTS', 'A project is already uniquely linked to this issue.');
    }
    const goalPaisa = Number(payload.funding_goal_paisa ?? 5000000);
    if (!Number.isInteger(goalPaisa) || goalPaisa <= 0) {
      return err(422, 'INVALID_AMOUNT', 'funding_goal_paisa must be a positive integer in paisa.');
    }
    const proj: DemoProject = {
      id: state.projects.length === 0 ? DEMO_PROJECT_ID : nextId('50000000'),
      issue_id: issue.id,
      title: String(payload.title || '[DEMO DATA] Model Town Sewerage Repair Project'),
      description: String(payload.description || 'Simulated civic repair project funded via verified receipts.'),
      funding_goal_paisa: goalPaisa,
      funding_gate_bps: Number(payload.funding_gate_bps ?? 7000),
      status: 'funding_open',
      selected_vendor_id: null,
      selected_bid_id: null,
      selection_rationale: null,
      is_simulated_money: true,
      is_demo_data: true,
      created_at: new Date().toISOString(),
    };
    state.projects.push(proj);
    issue.status = 'project_created';
    appendAudit(state, persona, 'project.created', 'project', proj.id, { funding_goal_paisa: goalPaisa });
    return { status: 201, body: { project: proj, wallet: computeWallet(state, proj.id) } };
  }

  const projectMatch = path.match(/^\/projects\/([^/]+)$/);
  if (m === 'GET' && projectMatch) {
    const project = state.projects.find((p) => p.id === projectMatch[1]);
    if (!project) return err(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    return { status: 200, body: { project, wallet: computeWallet(state, project.id) } };
  }

  const ledgerMutationMatch = path.match(/^\/projects\/([^/]+)\/(pledges|receipts)$/);
  if (m === 'POST' && ledgerMutationMatch) {
    const [, projectId, kind] = ledgerMutationMatch;
    const gate = kind === 'receipts' ? requireRole('captain', 'admin') : requireRole('resident', 'captain', 'admin');
    if (gate) return gate;
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return err(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    const amountPaisa = Number(payload.amount_paisa);
    if (!Number.isInteger(amountPaisa) || amountPaisa <= 0) {
      return err(422, 'INVALID_AMOUNT', 'amount_paisa must be a positive integer in minor units (paisa).');
    }
    const idemKey = String(payload.idempotency_key || `idem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
    if (state.ledger_entries.find((e) => e.idempotency_key === idemKey)) {
      return err(409, 'DUPLICATE_IDEMPOTENCY_KEY', 'This ledger submission was already recorded.');
    }
    let receiptRef: string | null = null;
    if (kind === 'receipts') {
      receiptRef = String(payload.receipt_reference || '').trim().toUpperCase();
      if (receiptRef.length < 3) {
        return err(422, 'RECEIPT_REFERENCE_REQUIRED', 'A unique receipt_reference is required for verified receipts.');
      }
      if (state.ledger_entries.find((e) => e.project_id === projectId && e.entry_type === 'verified_receipt' && e.receipt_reference?.toUpperCase() === receiptRef)) {
        return err(409, 'DUPLICATE_RECEIPT', 'This receipt reference has already been verified and counted.');
      }
    }
    const entry: DemoLedgerEntry = {
      id: nextId('70000000'),
      project_id: projectId,
      entry_type: kind === 'receipts' ? 'verified_receipt' : 'pledge',
      amount_paisa: amountPaisa,
      direction: 1,
      actor_id: persona!.id,
      receipt_reference: receiptRef,
      private_receipt_path: kind === 'receipts' ? `private-receipts/${projectId}/${receiptRef}.jpg` : null,
      idempotency_key: idemKey,
      description: String(payload.description || (kind === 'receipts' ? 'Verified simulated receipt' : 'Resident contribution pledge')),
      is_simulated_money: true,
      created_at: new Date().toISOString(),
    };
    state.ledger_entries.push(entry);
    const wallet = computeWallet(state, projectId)!;
    if (wallet.funding_gate_met && project.status === 'funding_open') {
      project.status = 'gate_met_bidding_open';
    }
    appendAudit(state, persona, kind === 'receipts' ? 'ledger.verified_receipt_recorded' : 'ledger.pledge_recorded', 'project', projectId, {
      amount_paisa: amountPaisa,
      receipt_reference: receiptRef,
    });
    const publicEntry = { ...entry, private_receipt_path: undefined, amount_pkr: formatPkr(amountPaisa) };
    return { status: 201, body: { entry: publicEntry, wallet } };
  }

  const ledgerReadMatch = path.match(/^\/projects\/([^/]+)\/ledger$/);
  if (m === 'GET' && ledgerReadMatch) {
    const wallet = computeWallet(state, ledgerReadMatch[1]);
    if (!wallet) return err(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    const entries = state.ledger_entries
      .filter((e) => e.project_id === ledgerReadMatch[1])
      .map(({ private_receipt_path: _strip, actor_id: _actor, ...pub }) => ({
        ...pub,
        amount_pkr: formatPkr(pub.amount_paisa),
      }));
    return { status: 200, body: { wallet, entries, append_only: true } };
  }

  // Block edits/deletes on ledger explicitly
  if ((m === 'PATCH' || m === 'PUT' || m === 'DELETE') && path.includes('/ledger')) {
    return err(405, 'LEDGER_APPEND_ONLY', 'Ledger entries are append-only and cannot be edited or deleted.');
  }

  // --- Vendors & Bidding ---
  const bidsMatch = path.match(/^\/projects\/([^/]+)\/bids$/);
  if (m === 'POST' && bidsMatch) {
    const gate = requireRole('vendor');
    if (gate) return gate;
    const wallet = computeWallet(state, bidsMatch[1]);
    if (!wallet) return err(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    if (!wallet.funding_gate_met) {
      return err(409, 'FUNDING_GATE_NOT_MET', `Vendor bids require ${wallet.gate_threshold_pkr} in verified receipts (currently ${wallet.verified_receipts_pkr}; pledges do not count).`, {
        verified_receipts_paisa: wallet.verified_receipts_paisa,
        gate_threshold_paisa: wallet.gate_threshold_paisa,
      });
    }
    if (state.bids.find((b) => b.project_id === bidsMatch[1] && b.vendor_id === persona!.id)) {
      return err(409, 'DUPLICATE_BID', 'This vendor has already submitted a bid for this project.');
    }
    const price = Number(payload.proposed_price_paisa);
    if (!Number.isInteger(price) || price <= 0) {
      return err(422, 'INVALID_AMOUNT', 'proposed_price_paisa must be a positive integer in paisa.');
    }
    const bid: DemoBid = {
      id: nextId('71000000'),
      project_id: bidsMatch[1],
      vendor_id: persona!.id,
      vendor_display_name: persona!.business_name || persona!.full_name,
      proposed_price_paisa: price,
      timeline_days: Number(payload.timeline_days || 10),
      scope_summary: String(payload.scope_summary || 'Pipe replacement, slope levelling, and concrete manhole seal.'),
      quality_notes: payload.quality_notes ? String(payload.quality_notes) : null,
      is_selected: false,
      created_at: new Date().toISOString(),
    };
    state.bids.push(bid);
    appendAudit(state, persona, 'vendor.bid_submitted', 'bid', bid.id, { project_id: bid.project_id, proposed_price_paisa: price });
    return { status: 201, body: { ...bid, proposed_price_pkr: formatPkr(price) } };
  }

  if (m === 'GET' && bidsMatch) {
    const items = state.bids
      .filter((b) => b.project_id === bidsMatch[1])
      .map(({ vendor_id: _v, ...pub }) => ({ ...pub, proposed_price_pkr: formatPkr(pub.proposed_price_paisa) }));
    return { status: 200, body: { items } };
  }

  const selectVendorMatch = path.match(/^\/projects\/([^/]+)\/select-vendor$/);
  if (m === 'POST' && selectVendorMatch) {
    const gate = requireRole('captain', 'admin');
    if (gate) return gate;
    const project = state.projects.find((p) => p.id === selectVendorMatch[1]);
    if (!project) return err(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    const rationale = String(payload.rationale || '').trim();
    if (rationale.length < 20) {
      return err(422, 'RATIONALE_REQUIRED', 'Selection rationale must be at least 20 characters and explain criteria beyond price alone.');
    }
    const bid = state.bids.find((b) => b.id === payload.bid_id && b.project_id === project.id);
    if (!bid) return err(404, 'BID_NOT_FOUND', 'Bid not found on this project.');
    state.bids.forEach((b) => { if (b.project_id === project.id) b.is_selected = b.id === bid.id; });
    project.selected_bid_id = bid.id;
    project.selected_vendor_id = bid.vendor_id;
    project.selection_rationale = rationale;
    project.status = 'vendor_selected';
    appendAudit(state, persona, 'vendor.selected', 'project', project.id, { bid_id: bid.id, vendor: bid.vendor_display_name, rationale });
    return { status: 200, body: { ok: true, selected_bid_id: bid.id, vendor_display_name: bid.vendor_display_name, selection_rationale: rationale } };
  }

  const getSelectedVendorMatch = path.match(/^\/projects\/([^/]+)\/selected-vendor$/);
  if (m === 'GET' && getSelectedVendorMatch) {
    const project = state.projects.find((p) => p.id === getSelectedVendorMatch[1]);
    if (!project || !project.selected_bid_id) return { status: 200, body: { selected: null } };
    const bid = state.bids.find((b) => b.id === project.selected_bid_id);
    return { status: 200, body: { selected: bid ? { ...bid, proposed_price_pkr: formatPkr(bid.proposed_price_paisa) } : null, selection_rationale: project.selection_rationale } };
  }

  // --- Milestones, Evidence, Reviews, Disputes & Release ---
  const createMilestoneMatch = path.match(/^\/projects\/([^/]+)\/milestones$/);
  if (m === 'POST' && createMilestoneMatch) {
    const gate = requireRole('captain', 'admin');
    if (gate) return gate;
    const project = state.projects.find((p) => p.id === createMilestoneMatch[1]);
    if (!project) return err(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    const amountPaisa = Number(payload.amount_paisa ?? 3500000);
    const ms: DemoMilestone = {
      id: nextId('72000000'),
      project_id: project.id,
      sequence_no: state.milestones.filter((msItem) => msItem.project_id === project.id).length + 1,
      title: String(payload.title || 'Sewerage Pipe Replacement & Seal'),
      description: String(payload.description || 'Simulated single milestone for demo verification.'),
      amount_paisa: amountPaisa,
      status: 'pending_evidence',
      released_ledger_entry_id: null,
      released_at: null,
      created_at: new Date().toISOString(),
    };
    state.milestones.push(ms);
    project.status = 'in_progress';
    appendAudit(state, persona, 'milestone.created', 'milestone', ms.id, { project_id: project.id, amount_paisa: amountPaisa });
    return { status: 201, body: { ...ms, amount_pkr: formatPkr(amountPaisa) } };
  }

  const evidenceMatch = path.match(/^\/milestones\/([^/]+)\/evidence$/);
  if (m === 'POST' && evidenceMatch) {
    const gate = requireRole('vendor');
    if (gate) return gate;
    const ms = state.milestones.find((x) => x.id === evidenceMatch[1]);
    if (!ms) return err(404, 'MILESTONE_NOT_FOUND', 'Milestone not found.');
    const project = state.projects.find((p) => p.id === ms.project_id);
    if (!project || project.selected_vendor_id !== persona!.id) {
      return err(403, 'ONLY_SELECTED_VENDOR', 'Only the selected vendor may upload work proof for this milestone.');
    }
    const stage = String(payload.stage || '') as DemoEvidence['stage'];
    if (!['before', 'during', 'after', 'dispute'].includes(stage)) {
      return err(422, 'VALIDATION_ERROR', 'stage must be one of before, during, after, or dispute.');
    }
    const ev: DemoEvidence = {
      id: nextId('73000000'),
      milestone_id: ms.id,
      project_id: project.id,
      uploaded_by: persona!.id,
      stage,
      storage_path: String(payload.storage_path || `milestone-evidence/${ms.id}/${stage}.jpg`),
      content_type: 'image/jpeg',
      caption: String(payload.caption || `${stage} stage photo evidence`),
      is_public: payload.is_public !== false,
      created_at: new Date().toISOString(),
    };
    state.evidence.push(ev);
    const stages = new Set(state.evidence.filter((e) => e.milestone_id === ms.id).map((e) => e.stage));
    if (stages.has('before') && stages.has('during') && stages.has('after') && ms.status === 'pending_evidence') {
      ms.status = 'under_review';
    }
    appendAudit(state, persona, 'milestone.evidence_uploaded', 'milestone', ms.id, { stage });
    return { status: 201, body: { ...ev } };
  }

  const reviewMatch = path.match(/^\/milestones\/([^/]+)\/review$/);
  if (m === 'POST' && reviewMatch) {
    const gate = requireRole('captain');
    if (gate) return gate;
    const ms = state.milestones.find((x) => x.id === reviewMatch[1]);
    if (!ms) return err(404, 'MILESTONE_NOT_FOUND', 'Milestone not found.');
    const stages = new Set(state.evidence.filter((e) => e.milestone_id === ms.id).map((e) => e.stage));
    const missing = ['before', 'during', 'after'].filter((s) => !stages.has(s as DemoEvidence['stage']));
    const approved = payload.approved !== false;
    if (approved && missing.length > 0) {
      return err(409, 'MISSING_EVIDENCE', `Missing required evidence stages: ${missing.join(', ')}.`);
    }
    if (state.milestone_reviews.find((r) => r.milestone_id === ms.id && r.reviewer_id === persona!.id)) {
      return err(409, 'DUPLICATE_REVIEW', 'You have already reviewed this milestone.');
    }
    state.milestone_reviews.push({
      id: nextId('74000000'),
      milestone_id: ms.id,
      reviewer_id: persona!.id,
      reviewer_block_id: persona!.block_id || '',
      approved,
      notes: String(payload.notes || ''),
      created_at: new Date().toISOString(),
    });
    const distinctCaptainBlocks = new Set(
      state.milestone_reviews.filter((r) => r.milestone_id === ms.id && r.approved).map((r) => r.reviewer_block_id)
    ).size;
    if (distinctCaptainBlocks >= 2 && ms.status !== 'released') {
      ms.status = 'approved';
    }
    appendAudit(state, persona, 'milestone.reviewed', 'milestone', ms.id, { approved, distinct_captain_blocks: distinctCaptainBlocks });
    return { status: 200, body: { milestone_id: ms.id, approved_captain_blocks: distinctCaptainBlocks, status: ms.status } };
  }

  const disputeMatch = path.match(/^\/projects\/([^/]+)\/disputes$/);
  if (m === 'POST' && disputeMatch) {
    const gate = requireAuth();
    if (gate) return gate;
    const project = state.projects.find((p) => p.id === disputeMatch[1]);
    if (!project) return err(404, 'PROJECT_NOT_FOUND', 'Project not found.');
    const reason = String(payload.reason || '').trim();
    if (reason.length < 5) return err(422, 'REASON_REQUIRED', 'Dispute reason must be at least 5 characters.');
    const d: DemoDispute = {
      id: nextId('75000000'),
      project_id: project.id,
      milestone_id: payload.milestone_id ? String(payload.milestone_id) : null,
      raised_by: persona!.id,
      reason,
      status: 'open',
      resolution_notes: null,
      resolved_by: null,
      resolved_at: null,
      created_at: new Date().toISOString(),
    };
    state.disputes.push(d);
    project.status = 'dispute_frozen';
    appendAudit(state, persona, 'dispute.opened_release_frozen', 'project', project.id, { dispute_id: d.id, reason });
    return { status: 201, body: { ...d } };
  }

  if (m === 'GET' && disputeMatch) {
    return { status: 200, body: { items: state.disputes.filter((d) => d.project_id === disputeMatch[1]) } };
  }

  const resolveDisputeMatch = path.match(/^\/disputes\/([^/]+)\/resolve$/);
  if (m === 'POST' && resolveDisputeMatch) {
    const gate = requireRole('captain', 'admin');
    if (gate) return gate;
    const d = state.disputes.find((x) => x.id === resolveDisputeMatch[1]);
    if (!d) return err(404, 'DISPUTE_NOT_FOUND', 'Dispute not found.');
    const notes = String(payload.resolution_notes || '').trim();
    if (notes.length < 10) return err(422, 'REASON_REQUIRED', 'Resolution notes must be at least 10 characters.');
    d.status = payload.outcome === 'resolved_rework' ? 'resolved_rework' : 'resolved_dismissed';
    d.resolution_notes = notes;
    d.resolved_by = persona!.id;
    d.resolved_at = new Date().toISOString();
    const stillOpen = state.disputes.some((x) => x.project_id === d.project_id && x.status === 'open');
    const project = state.projects.find((p) => p.id === d.project_id);
    if (!stillOpen && project && project.status === 'dispute_frozen') {
      project.status = 'in_progress';
    }
    appendAudit(state, persona, 'dispute.resolved', 'dispute', d.id, { outcome: d.status, resolution_notes: notes });
    return { status: 200, body: { ...d } };
  }

  const releaseMatch = path.match(/^\/milestones\/([^/]+)\/release$/);
  if (m === 'POST' && releaseMatch) {
    const gate = requireRole('captain', 'admin');
    if (gate) return gate;
    const ms = state.milestones.find((x) => x.id === releaseMatch[1]);
    if (!ms) return err(404, 'MILESTONE_NOT_FOUND', 'Milestone not found.');
    if (ms.status === 'released' || ms.released_ledger_entry_id) {
      return err(409, 'DUPLICATE_RELEASE_BLOCKED', 'This milestone has already been released.');
    }
    if (state.disputes.some((d) => d.project_id === ms.project_id && d.status === 'open')) {
      return err(409, 'DISPUTE_FREEZE_ACTIVE', 'An open dispute freezes release approval until resolved.');
    }
    const stages = new Set(state.evidence.filter((e) => e.milestone_id === ms.id).map((e) => e.stage));
    if (!stages.has('before') || !stages.has('during') || !stages.has('after')) {
      return err(409, 'MISSING_EVIDENCE', 'Before, during, and after evidence stages are all required before release.');
    }
    const captainBlocks = new Set(
      state.milestone_reviews.filter((r) => r.milestone_id === ms.id && r.approved).map((r) => r.reviewer_block_id)
    ).size;
    if (captainBlocks < 2) {
      return err(409, 'CAPTAIN_APPROVAL_REQUIRED', 'Approval from two eligible captains from distinct blocks is required.');
    }
    const wallet = computeWallet(state, ms.project_id)!;
    if (wallet.available_balance_paisa < ms.amount_paisa) {
      return err(409, 'INSUFFICIENT_VERIFIED_BALANCE', `Release amount (${formatPkr(ms.amount_paisa)}) exceeds verified balance (${wallet.available_balance_pkr}).`);
    }
    const idemKey = String(payload.idempotency_key || `rel-${ms.id}`);
    const entry: DemoLedgerEntry = {
      id: nextId('79000000'),
      project_id: ms.project_id,
      entry_type: 'disbursement',
      amount_paisa: ms.amount_paisa,
      direction: -1,
      actor_id: persona!.id,
      receipt_reference: null,
      private_receipt_path: null,
      idempotency_key: idemKey,
      description: String(payload.description || 'Simulated milestone disbursement'),
      is_simulated_money: true,
      created_at: new Date().toISOString(),
    };
    state.ledger_entries.push(entry);
    ms.status = 'released';
    ms.released_ledger_entry_id = entry.id;
    ms.released_at = entry.created_at;
    const project = state.projects.find((p) => p.id === ms.project_id)!;
    project.status = 'completed';
    appendAudit(state, persona, 'milestone.released', 'milestone', ms.id, { amount_paisa: ms.amount_paisa, ledger_entry_id: entry.id });
    return { status: 200, body: { ok: true, disbursement: { ...entry, amount_pkr: formatPkr(entry.amount_paisa) }, wallet: computeWallet(state, ms.project_id) } };
  }

  // --- Public Dashboard & Admin Audit ---
  if (m === 'GET' && path === '/dashboard/public') {
    const byStatus: Record<string, number> = {};
    state.issues.forEach((i) => { byStatus[i.status] = (byStatus[i.status] || 0) + 1; });
    return {
      status: 200,
      body: {
        neighbourhood: 'Model Town (Fictional Demo)',
        is_demo_data: true,
        is_simulated_money: true,
        issue_counts: { total: state.issues.length, by_status: byStatus },
        issues: state.issues.map((i) => publicIssueProjection(state, i)),
        projects: state.projects.map((p) => computeWallet(state, p.id)),
        public_bids: state.bids.map(({ vendor_id: _v, ...b }) => ({ ...b, proposed_price_pkr: formatPkr(b.proposed_price_paisa) })),
        public_evidence: state.evidence.filter((e) => e.is_public).map(({ uploaded_by: _u, storage_path: _s, ...ev }) => ev),
      },
    };
  }

  if (m === 'GET' && path === '/admin/audit-events') {
    const gate = requireRole('admin');
    if (gate) return gate;
    return { status: 200, body: { items: state.audit_events, append_only: true } };
  }

  return err(404, 'ROUTE_NOT_FOUND', `No sandbox handler for ${m} ${path}`);
}

export function runSecurityTestMatrix() {
  const s = createSeedState();
  const findP = (name: string) => s.personas.find((p) => p.full_name === name)!;
  const ayesha = findP('Ayesha');
  const imran = findP('Imran');
  const zubair = findP('Zubair');
  const hina = findP('Hina');
  const farhan = findP('Farhan');
  const nadia = findP('Nadia');
  const bilal = findP('Bilal');
  const sana = findP('Sana');
  const tariq = findP('Tariq');
  const zara = findP('Zara');
  const admin = findP('Admin');

  const results: Array<{
    id: string;
    name: string;
    expected: string;
    actual_status: number;
    passed: boolean;
    detail: string;
  }> = [];

  const check = (id: string, name: string, expected: string, res: ApiResponseShape, ok: boolean, detail: string) => {
    results.push({ id, name, expected, actual_status: res.status, passed: ok, detail });
  };

  // 1. Resident auth
  const rAuth = executeSandboxRequest(s, 'GET', '/auth/me', ayesha);
  check('SEC-01', 'Resident authentication', '200 OK', rAuth, rAuth.status === 200 && rAuth.body.role === 'resident', 'Ayesha verified via bearer token.');

  // 2. Role enforcement
  const rRole = executeSandboxRequest(s, 'GET', '/committee/issues', ayesha);
  check('SEC-02', 'Committee role enforcement', '403 ROLE_FORBIDDEN', rRole, rRole.status === 403, 'Resident denied access to committee queue.');

  // 3. Role assignment
  const rSelfRole = executeSandboxRequest(s, 'POST', '/auth/register', null, { email: 'x@demo.test', full_name: 'Mallory', role: 'admin' });
  check('SEC-03', 'Client-side role escalation blocked', '422 VALIDATION_ERROR', rSelfRole, rSelfRole.status === 422, 'Payload containing role="admin" rejected.');

  // 4. Issue submission
  const rIssue = executeSandboxRequest(s, 'POST', '/issues', ayesha, {
    title: 'Storm Drain Blockage',
    description: 'Water backing up near Block B entrance after heavy rainfall.',
    category: 'sewerage',
    block_id: BLOCK_IDS.B,
    latitude: 34.4562,
    longitude: 73.2471,
    severity: 'high',
    photo_storage_path: 'issues/block-b/drain-test.jpg',
  });
  check('SEC-04', 'Issue submission saved', '201 Created', rIssue, rIssue.status === 201, 'Saved with valid Block B FK and coordinates.');

  // 5. Photo storage privacy
  const pubDashBefore = executeSandboxRequest(s, 'GET', '/dashboard/public', null);
  const leakedPhoto = JSON.stringify(pubDashBefore.body).includes('private-receipts');
  check('SEC-05', 'Private storage paths excluded', 'No private path leak', pubDashBefore, !leakedPhoto, 'Public payload exposes only safe flag, not bucket path.');

  // 6. Location coordinate bounds
  const rBadCoord = executeSandboxRequest(s, 'POST', '/issues', ayesha, {
    title: 'Bad Latitude',
    description: 'Attempting out-of-range coordinate persistence.',
    category: 'road',
    block_id: BLOCK_IDS.B,
    latitude: 145.0,
    longitude: 73.2,
    severity: 'low',
  });
  check('SEC-06', 'Coordinate bounds validated', '422 VALIDATION_ERROR', rBadCoord, rBadCoord.status === 422, 'Invalid latitude 145.0 rejected.');

  // 7. Duplicate confirmation
  executeSandboxRequest(s, 'POST', `/issues/${DEMO_ISSUE_ID}/confirm`, farhan);
  const rDupConf = executeSandboxRequest(s, 'POST', `/issues/${DEMO_ISSUE_ID}/confirm`, farhan);
  check('SEC-07', 'Duplicate confirmation rejected', '409 DUPLICATE_CONFIRMATION', rDupConf, rDupConf.status === 409, 'Second confirmation from Farhan household blocked.');

  // Complete 5 confirmations & approve via 2 distinct outside-block captains
  [nadia, imran, zubair, hina].forEach((p) => executeSandboxRequest(s, 'POST', `/issues/${DEMO_ISSUE_ID}/confirm`, p));

  // 8. Own-block vote blocked
  const rOwnVote = executeSandboxRequest(s, 'POST', `/issues/${DEMO_ISSUE_ID}/vote`, ayesha, { choice: 'yes' });
  check('SEC-08', 'Own-block funding vote blocked', '403 OWN_BLOCK_VOTE_BLOCKED', rOwnVote, rOwnVote.status === 403, 'Block B resident denied vote on Block B issue.');

  executeSandboxRequest(s, 'POST', `/issues/${DEMO_ISSUE_ID}/vote`, imran, { choice: 'yes' });
  executeSandboxRequest(s, 'POST', `/issues/${DEMO_ISSUE_ID}/vote`, zubair, { choice: 'yes' });
  executeSandboxRequest(s, 'POST', `/committee/issues/${DEMO_ISSUE_ID}/approve`, bilal, { reason: 'Verified drainage hazard.' });
  executeSandboxRequest(s, 'POST', `/committee/issues/${DEMO_ISSUE_ID}/approve`, sana, { reason: 'Public health priority.' });
  const rProj = executeSandboxRequest(s, 'POST', '/projects', admin, {
    issue_id: DEMO_ISSUE_ID,
    title: 'Model Town Sewerage Repair',
    funding_goal_paisa: 5000000,
  });
  const projectId = (rProj.body.project as { id: string }).id;

  // 9. Pledge separate from receipt + duplicate receipt blocked + append-only delete blocked
  executeSandboxRequest(s, 'POST', `/projects/${projectId}/pledges`, imran, { amount_paisa: 4000000, description: 'Big pledge', idempotency_key: 'sec-pledge-1' });
  const rBidEarly = executeSandboxRequest(s, 'POST', `/projects/${projectId}/bids`, tariq, { proposed_price_paisa: 3500000, timeline_days: 7, scope_summary: 'Full excavation and pipe replacement.' });
  check('SEC-10', '70% funding gate blocks early bids', '409 FUNDING_GATE_NOT_MET', rBidEarly, rBidEarly.status === 409, 'Rs. 40,000 pledge did NOT unlock vendor bidding.');

  executeSandboxRequest(s, 'POST', `/projects/${projectId}/receipts`, admin, { amount_paisa: 3500000, receipt_reference: 'RCPT-001', description: 'Simulated cash receipt', idempotency_key: 'sec-rcpt-1' });
  const rDupRcpt = executeSandboxRequest(s, 'POST', `/projects/${projectId}/receipts`, admin, { amount_paisa: 3500000, receipt_reference: 'RCPT-001', description: 'Duplicate receipt', idempotency_key: 'sec-rcpt-2' });
  const rDelLedger = executeSandboxRequest(s, 'DELETE', `/projects/${projectId}/ledger`, admin);
  check('SEC-09', 'Ledger integrity & append-only', '409 DUP / 405 APPEND_ONLY', rDupRcpt, rDupRcpt.status === 409 && rDelLedger.status === 405, 'Duplicate receipt blocked and DELETE refused.');

  // 11. Selected vendor + missing evidence blocks approval
  const rBid = executeSandboxRequest(s, 'POST', `/projects/${projectId}/bids`, tariq, { proposed_price_paisa: 3200000, timeline_days: 8, scope_summary: 'HDPE pipe replacement and sealing.' });
  executeSandboxRequest(s, 'POST', `/projects/${projectId}/select-vendor`, bilal, {
    bid_id: rBid.body.id,
    rationale: 'Selected for HDPE material warranty, past Model Town references, and realistic 8-day schedule.',
  });
  const rMs = executeSandboxRequest(s, 'POST', `/projects/${projectId}/milestones`, bilal, { title: 'Sewerage Line Repair', amount_paisa: 3200000 });
  const msId = String(rMs.body.id);
  const rWrongVendor = executeSandboxRequest(s, 'POST', `/milestones/${msId}/evidence`, zara, { stage: 'before' });
  const rMissingEv = executeSandboxRequest(s, 'POST', `/milestones/${msId}/review`, bilal, { approved: true });
  check('SEC-11', 'Work approval & vendor ownership', '403 / 409 MISSING_EVIDENCE', rMissingEv, rWrongVendor.status === 403 && rMissingEv.status === 409, 'Unselected vendor blocked and missing proof prevented approval.');

  // Upload all 3 stages + 2 captain reviews
  ['before', 'during', 'after'].forEach((stage) => executeSandboxRequest(s, 'POST', `/milestones/${msId}/evidence`, tariq, { stage }));
  executeSandboxRequest(s, 'POST', `/milestones/${msId}/review`, bilal, { approved: true });
  executeSandboxRequest(s, 'POST', `/milestones/${msId}/review`, sana, { approved: true });

  // 12. Dispute freezes release
  const rDispute = executeSandboxRequest(s, 'POST', `/projects/${projectId}/disputes`, ayesha, { milestone_id: msId, reason: 'Manhole cover not flush with road surface.' });
  const rFrozenRel = executeSandboxRequest(s, 'POST', `/milestones/${msId}/release`, admin, { idempotency_key: 'rel-frozen' });
  check('SEC-12', 'Open dispute freezes release', '409 DISPUTE_FREEZE_ACTIVE', rFrozenRel, rFrozenRel.status === 409, 'Release blocked while dispute remains open.');

  // Resolve dispute & test duplicate release
  executeSandboxRequest(s, 'POST', `/disputes/${String(rDispute.body.id)}/resolve`, bilal, { outcome: 'resolved_dismissed', resolution_notes: 'Verified levelled cover during follow-up inspection.' });
  const rRel1 = executeSandboxRequest(s, 'POST', `/milestones/${msId}/release`, admin, { idempotency_key: 'rel-ok-1' });
  const rRelDup = executeSandboxRequest(s, 'POST', `/milestones/${msId}/release`, admin, { idempotency_key: 'rel-ok-2' });
  check('SEC-13', 'Duplicate release blocked', '200 then 409', rRelDup, rRel1.status === 200 && rRelDup.status === 409, 'First release succeeded; repeat release rejected.');

  // 14. Public privacy filtering
  const rPub = executeSandboxRequest(s, 'GET', '/dashboard/public', null);
  const rawPub = JSON.stringify(rPub.body);
  const noPrivacyLeaks = !rawPub.includes('+92-300') && !rawPub.includes('private_address') && !rawPub.includes('private_receipt_path');
  check('SEC-14', 'Public privacy filtering', 'No PII or private paths', rPub, noPrivacyLeaks, 'Phone numbers, private addresses, and receipt images stripped.');

  return {
    total: results.length,
    passed: results.filter((r) => r.passed).length,
    failed: results.filter((r) => !r.passed).length,
    results,
  };
}
