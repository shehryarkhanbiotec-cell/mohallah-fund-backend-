import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { ArtifactItem } from '../types';

export const ArtifactBrowser: React.FC = () => {
  const [items, setItems] = useState<ArtifactItem[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/artifacts')
      .then((r) => r.json())
      .then((data) => {
        const list = (data.items ?? []) as ArtifactItem[];
        setItems(list);
        if (list[0]) {
          setSelectedPath(list[0].relPath);
        }
      });
  }, []);

  useEffect(() => {
    if (!selectedPath) return;
    setLoading(true);
    fetch(`/api/artifacts/read?path=${encodeURIComponent(selectedPath)}`)
      .then((r) => r.json())
      .then((data) => setContent(String(data.content ?? '')))
      .finally(() => setLoading(false));
  }, [selectedPath]);

  const grouped = useMemo(() => {
    const map = new Map<string, ArtifactItem[]>();
    for (const it of items) {
      map.set(it.category, [...(map.get(it.category) ?? []), it]);
    }
    return Array.from(map.entries());
  }, [items]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">SQL Migrations &amp; FastAPI Source Files</h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect and copy the production-structured Python 3 / FastAPI modules, Supabase PostgreSQL migrations, RLS policies, seed data, and pytest suite.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-4 border border-slate-200 bg-white divide-y divide-slate-200 max-h-[680px] overflow-y-auto">
          {grouped.map(([cat, files]) => (
            <div key={cat}>
              <div className="bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">{cat}</div>
              <div className="divide-y divide-slate-100">
                {files.map((f) => (
                  <button
                    key={f.relPath}
                    type="button"
                    onClick={() => setSelectedPath(f.relPath)}
                    className={`w-full px-3 py-2 text-left font-mono text-xs transition-colors ${
                      selectedPath === f.relPath ? 'bg-teal-50 font-medium text-teal-900' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8 flex flex-col border border-slate-200 bg-slate-950 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
            <span className="truncate font-mono text-xs text-slate-300">mohalla-fund/{selectedPath}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-slate-700 px-2.5 py-1 text-xs text-slate-200 transition-colors hover:bg-slate-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy file'}
            </button>
          </div>
          <div className="max-h-[640px] overflow-auto p-4">
            {loading ? (
              <p className="font-mono text-xs text-slate-400">Loading file...</p>
            ) : (
              <pre className="font-mono text-xs leading-relaxed text-slate-200">{content}</pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
