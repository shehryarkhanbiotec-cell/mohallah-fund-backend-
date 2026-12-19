import React, { useState } from 'react';
import type { SandboxSnapshot } from '../types';

interface LedgerAuditProps {
  snapshot: SandboxSnapshot;
}

export const LedgerAudit: React.FC<LedgerAuditProps> = ({ snapshot }) => {
  const [deleteResult, setDeleteResult] = useState<string>('');
  const wallet = snapshot.active_wallet;

  const testImmutableDelete = async () => {
    const res = await fetch('/api/sandbox/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer demo-token-admin' },
      body: JSON.stringify({ method: 'DELETE', path: '/projects/50000000-0000-0000-0000-000000000001/ledger' }),
    });
    const data = await res.json();
    setDeleteResult(`HTTP ${data.status}: ${data.response?.error?.code} — ${data.response?.error?.message}`);
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Ledger, Procurement &amp; Audit History</h1>
        <p className="mt-1 text-sm text-slate-600">
          Computed wallet balance in exact integer minor units (paisa), append-only entries, vendor bids, milestone proof, and immutable audit stream.
        </p>
      </div>

      {/* Wallet Breakdown */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Pledged (Separate)</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">{wallet ? wallet.pledged_total_pkr : 'Rs. 0'}</div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-400">{wallet ? wallet.pledged_total_paisa : 0} paisa</div>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Verified Receipts</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700">{wallet ? wallet.verified_receipts_pkr : 'Rs. 0'}</div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-400">{wallet ? wallet.verified_receipts_paisa : 0} paisa</div>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Simulated Disbursed</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">{wallet ? wallet.disbursed_total_pkr : 'Rs. 0'}</div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-400">{wallet ? wallet.disbursed_total_paisa : 0} paisa</div>
        </div>
        <div className="border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Computed Balance</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">{wallet ? wallet.available_balance_pkr : 'Rs. 0'}</div>
          <div className="mt-1 font-mono text-xs tabular-nums text-slate-400">{wallet ? wallet.available_balance_paisa : 0} paisa</div>
        </div>
      </div>

      {/* Append-Only Ledger Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">Append-Only Ledger Entries</h2>
          <button
            type="button"
            onClick={testImmutableDelete}
            className="whitespace-nowrap shrink-0 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Test DELETE /ledger (Should Block)
          </button>
        </div>
        {deleteResult && (
          <div className="border border-amber-300 bg-amber-50 px-3 py-2 font-mono text-xs text-amber-900">
            {deleteResult}
          </div>
        )}
        <div className="overflow-x-auto border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">Receipt Ref</th>
                <th className="px-4 py-2.5 font-medium">Description</th>
                <th className="px-4 py-2.5 text-right font-medium">Paisa</th>
                <th className="px-4 py-2.5 text-right font-medium">PKR Display</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {snapshot.ledger_entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    No ledger entries yet. Run Step 4 on Overview to record a pledge and a verified simulated receipt.
                  </td>
                </tr>
              ) : (
                snapshot.ledger_entries.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-900">{e.entry_type}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{e.receipt_reference ?? '—'}</td>
                    <td className="px-4 py-2.5 text-slate-700">{e.description}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {e.direction === -1 ? '-' : '+'}{e.amount_paisa.toLocaleString('en-US')}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-slate-900">
                      {e.direction === -1 ? '-' : '+'}{e.amount_pkr}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Vendor Bids & Milestones */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Public Vendor Bids</h2>
          <div className="border border-slate-200 bg-white divide-y divide-slate-200">
            {snapshot.bids.length === 0 ? (
              <div className="p-5 text-xs text-slate-500">No vendor bids submitted yet. Unlocks after verified receipts reach Rs. 35,000.</div>
            ) : (
              snapshot.bids.map((b) => (
                <div key={b.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-900">
                      {b.vendor_display_name} {b.is_selected ? '· Selected' : ''}
                    </span>
                    <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {b.proposed_price_pkr} · {b.timeline_days}d
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{b.scope_summary}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Milestone Proof &amp; Disputes</h2>
          <div className="border border-slate-200 bg-white p-4 space-y-3 text-xs">
            {!snapshot.milestone ? (
              <p className="text-slate-500">No milestone created yet. Run Step 6 on Overview to simulate before/during/after evidence and captain reviews.</p>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-900">{snapshot.milestone.title}</span>
                  <span className="font-mono tabular-nums text-slate-700">{snapshot.milestone.amount_pkr}</span>
                </div>
                <div className="text-slate-600">
                  Status: <span className="font-medium text-slate-900">{snapshot.milestone.status.replace('_', ' ')}</span> ·
                  Evidence stages: <span className="font-mono">{snapshot.evidence.map((e) => e.stage).join(', ') || 'none'}</span> ·
                  Captain approvals: <span className="font-mono tabular-nums">{snapshot.milestone_reviews.filter((r) => r.approved).length} / 2</span>
                </div>
                {snapshot.disputes.length > 0 && (
                  <div className="border-t border-slate-200 pt-2 text-red-700">
                    Disputes: {snapshot.disputes.map((d) => `${d.status} (${d.reason})`).join('; ')}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Audit Events Stream */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Immutable Audit Events</h2>
        <div className="overflow-x-auto border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-medium">Timestamp</th>
                <th className="px-4 py-2.5 font-medium">Actor</th>
                <th className="px-4 py-2.5 font-medium">Action</th>
                <th className="px-4 py-2.5 font-medium">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {snapshot.audit_events.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-4 py-2 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {ev.created_at.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="px-4 py-2 text-slate-700 whitespace-nowrap">
                    {ev.actor_name} {ev.actor_role ? `(${ev.actor_role})` : ''}
                  </td>
                  <td className="px-4 py-2 font-mono text-slate-900">{ev.action}</td>
                  <td className="px-4 py-2 text-slate-500">{ev.entity_type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
