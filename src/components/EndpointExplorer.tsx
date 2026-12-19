import React, { useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import type { EndpointSpec, SafePersona } from '../types';

interface EndpointExplorerProps {
  endpoints: EndpointSpec[];
  personas: SafePersona[];
  activeToken: string;
  onChangeToken: (token: string) => void;
  onAfterRequest: () => Promise<void>;
}

const METHOD_TEXT_COLOR: Record<string, string> = {
  GET: 'text-emerald-700',
  POST: 'text-blue-700',
  PATCH: 'text-amber-700',
  DELETE: 'text-red-700',
};

export const EndpointExplorer: React.FC<EndpointExplorerProps> = ({
  endpoints,
  personas,
  activeToken,
  onChangeToken,
  onAfterRequest,
}) => {
  const [selectedId, setSelectedId] = useState(endpoints[0]?.id ?? 'health');
  const [customPath, setCustomPath] = useState(endpoints[0]?.path ?? '/health');
  const [bodyText, setBodyText] = useState(endpoints[0]?.defaultBody ?? '');
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseJson, setResponseJson] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const activeEndpoint = useMemo(
    () => endpoints.find((e) => e.id === selectedId) ?? endpoints[0],
    [endpoints, selectedId]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, EndpointSpec[]>();
    for (const ep of endpoints) {
      map.set(ep.module, [...(map.get(ep.module) ?? []), ep]);
    }
    return Array.from(map.entries());
  }, [endpoints]);

  const handleSelect = (ep: EndpointSpec) => {
    setSelectedId(ep.id);
    setCustomPath(ep.path);
    setBodyText(ep.defaultBody ?? '');
    setResponseStatus(null);
    setResponseJson('');
  };

  const handleSend = async () => {
    if (!activeEndpoint) return;
    setLoading(true);
    try {
      let parsedBody: Record<string, unknown> = {};
      if (activeEndpoint.method !== 'GET' && bodyText.trim()) {
        try {
          parsedBody = JSON.parse(bodyText);
        } catch {
          setResponseStatus(400);
          setResponseJson(JSON.stringify({ error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } }, null, 2));
          return;
        }
      }
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (activeToken) {
        headers.Authorization = `Bearer ${activeToken}`;
      }
      const res = await fetch('/api/sandbox/request', {
        method: 'POST',
        headers,
        body: JSON.stringify({ method: activeEndpoint.method, path: customPath, body: parsedBody }),
      });
      const data = await res.json();
      setResponseStatus(data.status ?? res.status);
      setResponseJson(JSON.stringify(data.response, null, 2));
      await onAfterRequest();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">REST Endpoint Explorer</h1>
          <p className="mt-1 text-sm text-slate-600">
            Test requests directly against the sandbox rule engine using any Model Town demo persona.
          </p>
        </div>
        <div className="flex flex-col gap-1 sm:w-72">
          <label htmlFor="persona-select" className="text-xs font-medium text-slate-600">
            Active Bearer Persona
          </label>
          <select
            id="persona-select"
            value={activeToken}
            onChange={(e) => onChangeToken(e.target.value)}
            className="border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
          >
            <option value="">Anonymous (No Token)</option>
            {personas.map((p) => (
              <option key={p.id} value={p.token}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Route List */}
        <div className="lg:col-span-5 border border-slate-200 bg-white divide-y divide-slate-200 max-h-[640px] overflow-y-auto">
          {grouped.map(([mod, list]) => (
            <div key={mod}>
              <div className="bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">{mod}</div>
              <div className="divide-y divide-slate-100">
                {list.map((ep) => {
                  const isActive = ep.id === selectedId;
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => handleSelect(ep)}
                      className={`w-full px-3 py-2.5 text-left transition-colors ${isActive ? 'bg-teal-50' : 'hover:bg-slate-50'}`}
                    >
                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span className={`w-12 shrink-0 font-semibold ${METHOD_TEXT_COLOR[ep.method] ?? 'text-slate-700'}`}>
                          {ep.method}
                        </span>
                        <span className="truncate text-slate-900">{ep.path}</span>
                      </div>
                      <div className="mt-1 pl-14 text-xs text-slate-500">
                        {ep.auth} · {ep.summary}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Request / Response Workbench */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`font-mono text-xs font-semibold ${METHOD_TEXT_COLOR[activeEndpoint?.method ?? 'GET']}`}>
                {activeEndpoint?.method}
              </span>
              <input
                type="text"
                value={customPath}
                onChange={(e) => setCustomPath(e.target.value)}
                className="min-w-0 flex-1 border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSend}
                disabled={loading}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {loading ? 'Sending...' : 'Send Request'}
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Auth required: <span className="font-medium text-slate-900">{activeEndpoint?.auth}</span> · {activeEndpoint?.summary}
            </p>

            {activeEndpoint?.method !== 'GET' && (
              <div>
                <label htmlFor="req-body" className="block text-xs font-medium text-slate-700 mb-1.5">
                  JSON Request Body
                </label>
                <textarea
                  id="req-body"
                  rows={8}
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  className="w-full border border-slate-300 bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:border-teal-600 focus:outline-none"
                  spellCheck={false}
                />
              </div>
            )}
          </div>

          <div className="flex-1 border border-slate-200 bg-slate-950 p-4 text-slate-100 min-h-[240px]">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-slate-400">Response Body</span>
              {responseStatus !== null && (
                <span className={`font-mono font-semibold ${responseStatus >= 400 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  HTTP {responseStatus}
                </span>
              )}
            </div>
            {responseJson ? (
              <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-200">{responseJson}</pre>
            ) : (
              <p className="text-xs text-slate-500">Select an endpoint and click Send Request to inspect the response JSON and error envelope.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
