import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Code2,
  Landmark,
  LayoutDashboard,
  RotateCcw,
  ShieldCheck,
  TerminalSquare,
} from 'lucide-react';
import { ArtifactBrowser } from './components/ArtifactBrowser';
import { ContractDocs } from './components/ContractDocs';
import { EndpointExplorer } from './components/EndpointExplorer';
import { LedgerAudit } from './components/LedgerAudit';
import { OverviewDemo } from './components/OverviewDemo';
import { SecurityMatrix } from './components/SecurityMatrix';
import type { SandboxSnapshot } from './types';

type TabKey = 'overview' | 'endpoints' | 'ledger' | 'artifacts' | 'security' | 'contract';

const NAV_ITEMS: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'overview', label: 'Demo Overview', icon: LayoutDashboard },
  { key: 'endpoints', label: 'API Explorer', icon: TerminalSquare },
  { key: 'ledger', label: 'Ledger & Audit', icon: Landmark },
  { key: 'artifacts', label: 'SQL & Code', icon: Code2 },
  { key: 'security', label: 'Security Tests', icon: ShieldCheck },
  { key: 'contract', label: 'API Contract', icon: BookOpen },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [snapshot, setSnapshot] = useState<SandboxSnapshot | null>(null);
  const [activeToken, setActiveToken] = useState<string>('demo-token-ayesha');
  const [error, setError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const loadState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to load sandbox state.');
      const data = (await res.json()) as SandboxSnapshot;
      setSnapshot(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach demo server.');
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const handleReset = async () => {
    setResetting(true);
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      const data = await res.json();
      if (data.state) setSnapshot(data.state as SandboxSnapshot);
    } finally {
      setResetting(false);
    }
  };

  const handleRunStep = async (step: number) => {
    const res = await fetch(`/api/demo/step/${step}`, { method: 'POST' });
    const data = await res.json();
    if (data.state) setSnapshot(data.state as SandboxSnapshot);
    return (data.logs ?? []) as Array<{ call: string; actor: string; status: number; summary: string }>;
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Single-row 3-zone top bar contract */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-8 border-b border-slate-200 bg-white px-6">
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('overview');
          }}
          className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Mohalla Fund
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {NAV_ITEMS.slice(0, 5).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                activeTab === item.key ? 'text-teal-700 underline underline-offset-8 decoration-2' : ''
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {resetting ? 'Resetting...' : 'Reset Demo Data'}
          </button>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-3.5rem)]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-semibold text-slate-500 px-2.5 pb-2">Backend Workbench</div>
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-sm transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-white font-medium text-teal-800 border border-slate-200'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-auto border-t border-slate-200 pt-4 px-2 space-y-1 text-xs text-slate-500">
            <div className="font-medium text-slate-700">Model Town Demo Notice</div>
            <p className="leading-relaxed">
              Fictional blocks A–D, households, bids, and simulated paisa ledger. No live payments or government links.
            </p>
          </div>
        </aside>

        {/* Mobile Tab Selector */}
        <main className="min-w-0 flex-1 px-5 py-6 sm:px-8 lg:px-10">
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`whitespace-nowrap shrink-0 border px-3 py-1.5 text-xs font-medium ${
                  activeTab === item.key
                    ? 'border-teal-700 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {error}
            </div>
          )}

          {!snapshot ? (
            <div className="space-y-4">
              <div className="h-8 w-64 bg-slate-100" />
              <div className="h-24 w-full bg-slate-100" />
              <div className="h-64 w-full bg-slate-100" />
            </div>
          ) : (
            <div className="mx-auto max-w-6xl">
              {activeTab === 'overview' && (
                <OverviewDemo
                  snapshot={snapshot}
                  onRunStep={handleRunStep}
                  onReset={handleReset}
                />
              )}
              {activeTab === 'endpoints' && (
                <EndpointExplorer
                  endpoints={snapshot.endpoint_catalog}
                  personas={snapshot.personas}
                  activeToken={activeToken}
                  onChangeToken={setActiveToken}
                  onAfterRequest={loadState}
                />
              )}
              {activeTab === 'ledger' && <LedgerAudit snapshot={snapshot} />}
              {activeTab === 'artifacts' && <ArtifactBrowser />}
              {activeTab === 'security' && <SecurityMatrix />}
              {activeTab === 'contract' && <ContractDocs />}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
