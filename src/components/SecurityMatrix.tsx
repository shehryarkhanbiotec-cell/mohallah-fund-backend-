import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { SecurityMatrixReport } from '../types';

export const SecurityMatrix: React.FC = () => {
  const [report, setReport] = useState<SecurityMatrixReport | null>(null);
  const [running, setRunning] = useState(false);

  const runMatrix = async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/tests/run', { method: 'POST' });
      const data = await res.json();
      setReport(data as SecurityMatrixReport);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Acceptance &amp; Security Test Matrix</h1>
          <p className="mt-1 text-sm text-slate-600">
            Executes all 14 mandatory security, RBAC, ledger, gate, dispute, and privacy tests against a fresh isolated Model Town snapshot.
          </p>
        </div>
        <button
          type="button"
          onClick={runMatrix}
          disabled={running}
          className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-50"
        >
          <ShieldCheck className="h-4 w-4" />
          {running ? 'Running suite...' : 'Run 14 Security Tests'}
        </button>
      </div>

      {!report ? (
        <div className="border border-slate-200 bg-slate-50 p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No test run executed yet</p>
          <p className="mt-1 text-xs text-slate-600">
            Click &ldquo;Run 14 Security Tests&rdquo; to verify every authorization, ledger, dispute freeze, and privacy assertion live.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4">
            <div className="border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Total Checks</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">{report.total}</div>
            </div>
            <div className="border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Passed</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700">{report.passed}</div>
            </div>
            <div className="border border-slate-200 bg-white p-4">
              <div className="text-xs text-slate-500">Failed</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">{report.failed}</div>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-medium">ID</th>
                  <th className="px-4 py-2.5 font-medium">Security / Workflow Assertion</th>
                  <th className="px-4 py-2.5 font-medium">Expected</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {report.results.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-500">{r.id}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      <div>{r.name}</div>
                      <div className="mt-0.5 font-normal text-slate-500">{r.detail}</div>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{r.expected}</td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-700">HTTP {r.actual_status}</td>
                    <td className={`px-4 py-2.5 font-medium ${r.passed ? 'text-emerald-700' : 'text-red-700'}`}>
                      {r.passed ? 'Pass' : 'Fail'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
