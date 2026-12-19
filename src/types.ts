export interface SafePersona {
  id: string;
  token: string;
  full_name: string;
  email: string;
  role: 'resident' | 'captain' | 'vendor' | 'admin';
  block_id: string | null;
  block_code: string | null;
  household_id: string | null;
  household_verified: boolean;
  business_name?: string;
  label: string;
}

export interface EndpointSpec {
  id: string;
  module: string;
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  auth: string;
  summary: string;
  defaultBody?: string;
}

export interface PublicIssue {
  id: string;
  block_code: string;
  block_name: string;
  title: string;
  description: string;
  category: string;
  severity: string;
  latitude: number;
  longitude: number;
  status: string;
  confirmations_count: number;
  safety_exception_logged: boolean;
  has_photo_in_private_storage: boolean;
  is_demo_data: boolean;
  created_at: string;
}

export interface WalletSummary {
  project_id: string;
  title: string;
  status: string;
  funding_goal_paisa: number;
  funding_goal_pkr: string;
  funding_gate_bps: number;
  gate_threshold_paisa: number;
  gate_threshold_pkr: string;
  pledged_total_paisa: number;
  pledged_total_pkr: string;
  verified_receipts_paisa: number;
  verified_receipts_pkr: string;
  disbursed_total_paisa: number;
  disbursed_total_pkr: string;
  corrections_net_paisa: number;
  available_balance_paisa: number;
  available_balance_pkr: string;
  funding_gate_met: boolean;
  is_simulated_money: boolean;
}

export interface LedgerEntry {
  id: string;
  project_id: string;
  entry_type: 'pledge' | 'verified_receipt' | 'disbursement' | 'correction';
  amount_paisa: number;
  amount_pkr: string;
  direction: 1 | -1;
  receipt_reference: string | null;
  description: string;
  is_simulated_money: boolean;
  created_at: string;
}

export interface PublicBid {
  id: string;
  project_id: string;
  vendor_display_name: string;
  proposed_price_paisa: number;
  proposed_price_pkr: string;
  timeline_days: number;
  scope_summary: string;
  quality_notes: string | null;
  is_selected: boolean;
  created_at: string;
}

export interface AuditEvent {
  id: string;
  actor_name: string;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SandboxSnapshot {
  is_demo_data: boolean;
  is_simulated_money: boolean;
  neighbourhood: string;
  personas: SafePersona[];
  endpoint_catalog: EndpointSpec[];
  issues: PublicIssue[];
  main_issue_progress: {
    issue_id: string;
    status: string;
    confirmations_count: number;
    confirmations_required: number;
    votes_yes: number;
    votes_no: number;
    captain_approvals: number;
  };
  projects: WalletSummary[];
  active_wallet: WalletSummary | null;
  ledger_entries: LedgerEntry[];
  bids: PublicBid[];
  milestone: {
    id: string;
    title: string;
    amount_paisa: number;
    amount_pkr: string;
    status: string;
    released_at: string | null;
  } | null;
  evidence: Array<{ id: string; stage: string; caption: string; created_at: string }>;
  milestone_reviews: Array<{ id: string; reviewer_block_id: string; approved: boolean; notes: string }>;
  disputes: Array<{ id: string; reason: string; status: string; resolution_notes: string | null }>;
  audit_events: AuditEvent[];
}

export interface SecurityTestResult {
  id: string;
  name: string;
  expected: string;
  actual_status: number;
  passed: boolean;
  detail: string;
}

export interface SecurityMatrixReport {
  total: number;
  passed: number;
  failed: number;
  results: SecurityTestResult[];
}

export interface ArtifactItem {
  relPath: string;
  category: string;
  label: string;
}
