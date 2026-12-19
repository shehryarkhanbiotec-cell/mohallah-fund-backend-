import React, { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import type { SandboxSnapshot } from '../types';

interface OverviewDemoProps {
  snapshot: SandboxSnapshot;
  onRunStep: (step: number) => Promise<Array<{ call: string; actor: string; status: number; summary: string }>>;
  onReset: () => Promise<void>;
}

const DEMO_STEPS = [
  { step: 1, title: 'Load seeded issues', detail: 'Inspect the 4 fictional Model Town issues (Blocks A–D) via GET /issues.' },
  { step: 2, title: 'Ayesha reports sewerage issue', detail: 'Block B resident submits photo metadata, coordinates, and high severity.' },
  { step: 3, title: '5 confirmations & cross-block vote', detail: '5 independent households confirm; Ayesha’s own-block vote is blocked (403).' },
  { step: 4, title: 'Approve project & 70% receipt gate', detail: '2 distinct captains approve; Rs. 15k pledge stays separate; Rs. 35k receipt unlocks bids.' },
  { step: 5, title: 'Vendor bids & selection rationale', detail: 'CivicFlow and GreenLine bid; committee records justification beyond price alone.' },
  { step: 6, title: 'Evidence & two-captain review', detail: 'Selected vendor uploads before/during/after proof; Captains A & C approve.' },
  { step: 7, title: 'Simulated release & duplicate block', detail: 'Releases Rs. 32,000 once; second release attempt is rejected (409).' },
];

export const OverviewDemo: React.FC<OverviewDemoProps> = ({ snapshot, onRunStep, onReset }) => {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [runningStep, setRunningStep] = useState<number | null>(null);
  const [lastLogs, setLastLogs] = useState<Array<{ call: string; actor: string; status: number; summary: string }>>([]);

  const wallet = snapshot.active_wallet;
  const pct = wallet
    ? Math.min(100, Math.round((wallet.verified_receipts_paisa / Math.max(1, wallet.funding_goal_paisa)) * 100))
    : 0;

  const handleStep = async (step: number) => {
    setRunningStep(step);
    try {
      const logs = await onRunStep(step);
      setLastLogs(logs);
      setCompletedSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
    } finally {
      setRunningStep(null);
    }
  };

  const handleResetAll = async () => {
    await onReset();
    setCompletedSteps([]);
    setLastLogs([]);
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-slate-500">
          Model Town · Blocks A–D · Fictional demo data · Integer paisa ledger
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Backend Governance &amp; End-to-End Demo
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Exercise the Mohalla Fund FastAPI rules directly in this sandbox. Every action runs through
          server-side role checks, household eligibility rules, append-only ledger math, and backend
          privacy filtering. All seeded records and money values represent simulated demo data.
        </p>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Seeded &amp; Reported Issues</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {snapshot.issues.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Main issue: {snapshot.main_issue_progress.status.replace('_', ' ')}
          </div>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Independent Confirmations</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {snapshot.main_issue_progress.confirmations_count} / 5
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Votes: {snapshot.main_issue_progress.votes_yes} Yes · {snapshot.main_issue_progress.votes_no} No
          </div>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Verified Receipts (Goal Rs. 50,000)</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {wallet ? wallet.verified_receipts_pkr : 'Rs. 0'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Pledged (excluded): {wallet ? wallet.pledged_total_pkr : 'Rs. 0'}
          </div>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Available Wallet Balance</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {wallet ? wallet.available_balance_pkr : 'Rs. 0'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {wallet?.funding_gate_met ? '70% gate met · Bidding open' : '70% gate pending (Rs. 35,000)'}
          </div>
        </div>
      </div>

      {/* 70% Funding Gate Bar */}
      <div className="border border-slate-200 bg-slate-50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-900">70% Verified-Receipt Funding Gate</span>
          <span className="font-mono tabular-nums text-slate-600">
            {wallet ? `${wallet.verified_receipts_pkr} / ${wallet.funding_goal_pkr} (${pct}%)` : 'Project not created yet (Rs. 0 / Rs. 50,000)'}
          </span>
        </div>
        <div className="relative mt-3 h-2.5 w-full overflow-hidden bg-slate-200">
          <div
            className="h-full bg-teal-700 transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${Math.max(0.001, pct / 100)})`, opacity: pct > 0 ? 1 : 0 }}
          />
          <div
            className="absolute top-0 h-full w-px bg-slate-900"
            style={{ left: '70%' }}
            title="70% gate threshold (Rs. 35,000)"
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
          <span>Pledges never move this bar</span>
          <span className="font-mono tabular-nums">Gate threshold: Rs. 35,000 (3,500,000 paisa)</span>
        </div>
      </div>

      {/* 7-Step Interactive Walkthrough */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Model Town 7-Step Demo Sequence</h2>
            <p className="text-xs text-slate-500">Run steps sequentially to verify live workflow gates and audit trail updates.</p>
          </div>
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset sequence
          </button>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 bg-white">
          {DEMO_STEPS.map((item) => {
            const done = completedSteps.includes(item.step);
            const busy = runningStep === item.step;
            return (
              <div key={item.step} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-medium tabular-nums text-slate-500">
                      0{item.step}.
                    </span>
                    <span className="text-sm font-medium text-slate-900">{item.title}</span>
                    {done && <span className="text-xs font-medium text-emerald-700">· Executed</span>}
                  </div>
                  <p className="mt-0.5 pl-6 text-xs text-slate-600">{item.detail}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStep(item.step)}
                  className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  {busy ? 'Running...' : done ? 'Re-run step' : 'Run step'}
                </button>
              </div>
            );
          })}
        </div>

        {lastLogs.length > 0 && (
          <div className="border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-200">
            <div className="mb-2 text-slate-400">Latest Step Execution Log</div>
            <div className="space-y-1.5">
              {lastLogs.map((entry, idx) => (
                <div key={idx} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-1.5 last:border-b-0 last:pb-0">
                  <span className="truncate">{entry.call}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-slate-400">{entry.actor}</span>
                    <span className={entry.status >= 400 ? 'text-amber-400' : 'text-emerald-400'}>
                      {entry.status} {entry.summary}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Seeded & Reported Issues Table */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Public Issues Queue (Privacy-Filtered)</h2>
        <div className="overflow-x-auto border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-medium">Issue Title</th>
                <th className="px-4 py-2.5 font-medium">Block</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 font-medium">Severity</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium">Confirmations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {snapshot.issues.map((issue) => (
                <tr key={issue.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-medium text-slate-900">{issue.title}</td>
                  <td className="px-4 py-2.5 text-slate-600">{issue.block_code}</td>
                  <td className="px-4 py-2.5 text-slate-600">{issue.category}</td>
                  <td className={`px-4 py-2.5 ${issue.severity === 'safety_critical' ? 'font-medium text-red-700' : 'text-slate-600'}`}>
                    {issue.severity}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{issue.status.replace('_', ' ')}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {issue.confirmations_count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
