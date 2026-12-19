import React from 'react';

const OPEN_DECISIONS = [
  'Committee size, selection, rotation, quorum, and recall (demo default: 2 outside-block captains + advisory majority with ≥2 ballots).',
  'Real household verification method before onboarding real residents in any pilot.',
  'Issue prioritization formula (manual severity first; numeric scoring deferred).',
  'Money collection authorization, receipt verification, and lawful custody (no live cash in demo).',
  'Procurement policy beyond the proposed 70% verified-receipt gate and rationale publication.',
  'Multi-stage milestones and resident verification before real disbursement.',
  'Manual utility coordination checklist ownership for pending or unknown statuses.',
];

export const ContractDocs: React.FC = () => {
  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Frontend Contract &amp; Open Governance Decisions</h1>
        <p className="mt-1 text-sm text-slate-600">
          Shared integration guide for the React + Tailwind + Leaflet developer and items requiring team confirmation prior to any live pilot.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Standardized Error Envelope</h2>
          <p className="text-xs text-slate-600">
            Every 4xx/5xx error returned by FastAPI and the sandbox mirror uses a consistent JSON structure.
          </p>
          <pre className="bg-slate-950 p-4 font-mono text-xs text-slate-200 overflow-x-auto">
{`{
  "error": {
    "code": "OWN_BLOCK_VOTE_BLOCKED",
    "message": "Residents cannot vote on a funding decision primarily benefiting their own block.",
    "details": {}
  }
}`}
          </pre>
        </div>

        <div className="border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Backend Privacy Filtering</h2>
          <p className="text-xs text-slate-600">
            Public endpoints explicitly project safe fields on the server (via Pydantic models and PostgreSQL views):
          </p>
          <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-5">
            <li>Phone numbers (`private_phone`) are never exposed publicly.</li>
            <li>Street addresses (`private_address`) stay restricted to own household and admins.</li>
            <li>Private receipt images (`private_receipt_path`) are excluded from public ledger responses.</li>
            <li>Internal reporter UUIDs are omitted from public issue and dashboard views.</li>
            <li>Private Storage buckets (`issue-photos`, `private-receipts`, `milestone-evidence`) use short-lived signed URLs.</li>
          </ul>
        </div>
      </div>

      <div className="border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Decisions Requiring Team Confirmation Before Pilot</h2>
        <p className="text-xs text-slate-600">
          These items use proposed demo defaults in Model Town and remain open for team sign-off:
        </p>
        <ol className="space-y-2 text-xs text-slate-700 list-decimal pl-5">
          {OPEN_DECISIONS.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ol>
      </div>
    </div>
  );
};
