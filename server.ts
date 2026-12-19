import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { ENDPOINT_CATALOG } from './server/endpointCatalog';
import {
  BLOCK_IDS,
  DEMO_ISSUE_ID,
  DEMO_PROJECT_ID,
  SandboxState,
  computeWallet,
  createSeedState,
  executeSandboxRequest,
  formatPkr,
  publicIssueProjection,
  runSecurityTestMatrix,
} from './server/sandboxStore';

const PORT = Number(process.env.PORT || 3000);
const REPO_ROOT = process.cwd();
const ALLOWED_ARTIFACT_ROOT = path.resolve(REPO_ROOT, 'mohalla-fund');

const ARTIFACT_MANIFEST: Array<{ relPath: string; category: string; label: string }> = [
  { relPath: 'supabase/migrations/001_initial_schema.sql', category: 'SQL Migrations', label: '001_initial_schema.sql' },
  { relPath: 'supabase/migrations/002_rls_and_storage_policies.sql', category: 'SQL Migrations', label: '002_rls_and_storage_policies.sql' },
  { relPath: 'supabase/migrations/003_seed_demo_data.sql', category: 'SQL Migrations', label: '003_seed_demo_data.sql' },
  { relPath: 'backend/app/main.py', category: 'FastAPI Core', label: 'app/main.py' },
  { relPath: 'backend/app/config/settings.py', category: 'FastAPI Core', label: 'app/config/settings.py' },
  { relPath: 'backend/app/config/database.py', category: 'FastAPI Core', label: 'app/config/database.py' },
  { relPath: 'backend/app/utils/errors.py', category: 'FastAPI Core', label: 'app/utils/errors.py' },
  { relPath: 'backend/app/utils/dependencies.py', category: 'FastAPI Core', label: 'app/utils/dependencies.py' },
  { relPath: 'backend/app/schemas/common.py', category: 'FastAPI Core', label: 'app/schemas/common.py' },
  { relPath: 'backend/app/services/permission_service.py', category: 'Services', label: 'app/services/permission_service.py' },
  { relPath: 'backend/app/services/funding_service.py', category: 'Services', label: 'app/services/funding_service.py' },
  { relPath: 'backend/app/services/audit_service.py', category: 'Services', label: 'app/services/audit_service.py' },
  { relPath: 'backend/app/routes/auth.py', category: 'Routes', label: 'app/routes/auth.py' },
  { relPath: 'backend/app/routes/issues.py', category: 'Routes', label: 'app/routes/issues.py' },
  { relPath: 'backend/app/routes/committee.py', category: 'Routes', label: 'app/routes/committee.py' },
  { relPath: 'backend/app/routes/projects.py', category: 'Routes', label: 'app/routes/projects.py' },
  { relPath: 'backend/app/routes/vendors_milestones.py', category: 'Routes', label: 'app/routes/vendors_milestones.py' },
  { relPath: 'backend/app/routes/dashboard.py', category: 'Routes', label: 'app/routes/dashboard.py' },
  { relPath: 'backend/tests/test_security_and_workflows.py', category: 'Tests & Docs', label: 'tests/test_security_and_workflows.py' },
  { relPath: 'backend/requirements.txt', category: 'Tests & Docs', label: 'requirements.txt' },
  { relPath: 'backend/.env.example', category: 'Tests & Docs', label: '.env.example' },
  { relPath: 'README.md', category: 'Tests & Docs', label: 'README.md' },
];

const ALLOWED_RELATIVE_PATHS = new Set(ARTIFACT_MANIFEST.map((a) => a.relPath));

let sandboxState: SandboxState = createSeedState();

function resolvePersona(authHeader?: string) {
  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return sandboxState.personas.find((p) => p.token === token) ?? null;
}

function buildClientSnapshot() {
  const wallet = computeWallet(sandboxState, DEMO_PROJECT_ID);
  const issue = sandboxState.issues.find((i) => i.id === DEMO_ISSUE_ID);
  const confirmationsCount = sandboxState.confirmations.filter((c) => c.issue_id === DEMO_ISSUE_ID).length;
  const votesForMain = sandboxState.votes.filter((v) => v.issue_id === DEMO_ISSUE_ID);
  const decisionsForMain = sandboxState.decisions.filter((d) => d.issue_id === DEMO_ISSUE_ID);
  const milestone = sandboxState.milestones[0] ?? null;

  return {
    is_demo_data: true,
    is_simulated_money: true,
    neighbourhood: 'Model Town (Blocks A–D)',
    blocks: sandboxState.blocks,
    personas: sandboxState.personas.map(({ private_phone: _p, ...safe }) => safe),
    endpoint_catalog: ENDPOINT_CATALOG,
    issues: sandboxState.issues.map((i) => publicIssueProjection(sandboxState, i)),
    main_issue_progress: {
      issue_id: DEMO_ISSUE_ID,
      status: issue?.status ?? 'reported',
      confirmations_count: confirmationsCount,
      confirmations_required: 5,
      votes_yes: votesForMain.filter((v) => v.choice === 'yes').length,
      votes_no: votesForMain.filter((v) => v.choice === 'no').length,
      captain_approvals: new Set(decisionsForMain.filter((d) => d.decision === 'approve').map((d) => d.actor_block_id)).size,
    },
    projects: sandboxState.projects.map((p) => computeWallet(sandboxState, p.id)),
    active_wallet: wallet,
    ledger_entries: sandboxState.ledger_entries.map(({ private_receipt_path: _r, actor_id: _a, ...pub }) => ({
      ...pub,
      amount_pkr: formatPkr(pub.amount_paisa),
    })),
    bids: sandboxState.bids.map(({ vendor_id: _v, ...pub }) => ({
      ...pub,
      proposed_price_pkr: formatPkr(pub.proposed_price_paisa),
    })),
    milestone: milestone ? { ...milestone, amount_pkr: formatPkr(milestone.amount_paisa) } : null,
    evidence: sandboxState.evidence.map(({ uploaded_by: _u, ...pub }) => pub),
    milestone_reviews: sandboxState.milestone_reviews,
    disputes: sandboxState.disputes,
    audit_events: sandboxState.audit_events.slice(0, 60),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/state', (_req, res) => {
    res.json(buildClientSnapshot());
  });

  app.post('/api/reset', (_req, res) => {
    sandboxState = createSeedState();
    res.json({ ok: true, message: 'Model Town demo sandbox reset to canonical seed state.', state: buildClientSnapshot() });
  });

  app.post('/api/sandbox/request', (req, res) => {
    const method = String(req.body?.method || 'GET').toUpperCase();
    const apiPath = String(req.body?.path || '/health');
    const payload = typeof req.body?.body === 'object' && req.body?.body !== null ? req.body.body : {};
    const persona = resolvePersona(req.headers.authorization);

    const result = executeSandboxRequest(sandboxState, method, apiPath, persona, payload);
    res.status(result.status).json({
      request: { method, path: apiPath, actor: persona ? `${persona.full_name} (${persona.role}${persona.block_code ? `, Block ${persona.block_code}` : ''})` : 'Anonymous' },
      status: result.status,
      response: result.body,
      state: buildClientSnapshot(),
    });
  });

  // Guided 7-step Model Town walkthrough executor
  app.post('/api/demo/step/:step', (req, res) => {
    const step = Number(req.params.step);
    const byName = (name: string) => sandboxState.personas.find((p) => p.full_name === name)!;
    const logs: Array<{ call: string; actor: string; status: number; summary: string }> = [];

    const record = (method: string, p: string, actorName: string, body: Record<string, unknown> = {}) => {
      const actor = byName(actorName);
      const out = executeSandboxRequest(sandboxState, method, p, actor, body);
      const summary = out.status >= 400
        ? String((out.body.error as { code?: string })?.code || 'ERROR')
        : 'OK';
      logs.push({ call: `${method} ${p}`, actor: `${actor.full_name} (${actor.role})`, status: out.status, summary });
      return out;
    };

    if (step === 1) {
      const r = record('GET', '/issues', 'Ayesha');
      logs[0].summary = `${((r.body.items as unknown[]) || []).length} seeded Model Town issues loaded`;
    } else if (step === 2) {
      record('POST', '/issues', 'Ayesha', {
        title: '[DEMO] Side Street Sewerage Backflow',
        description: 'Secondary drain overflow reported by Ayesha with photo metadata and map coordinates.',
        category: 'sewerage',
        block_id: BLOCK_IDS.B,
        latitude: 34.4565,
        longitude: 73.2476,
        severity: 'high',
        photo_storage_path: 'issues/block-b/ayesha-report.jpg',
      });
    } else if (step === 3) {
      ['Farhan', 'Nadia', 'Imran', 'Zubair', 'Hina'].forEach((n) =>
        record('POST', `/issues/${DEMO_ISSUE_ID}/confirm`, n, { note: 'Independent verified household confirmation.' })
      );
      record('POST', `/issues/${DEMO_ISSUE_ID}/vote`, 'Ayesha', { choice: 'yes' });
      record('POST', `/issues/${DEMO_ISSUE_ID}/vote`, 'Imran', { choice: 'yes', rationale: 'Prevents downstream blockage.' });
      record('POST', `/issues/${DEMO_ISSUE_ID}/vote`, 'Zubair', { choice: 'yes', rationale: 'High public health benefit.' });
    } else if (step === 4) {
      record('POST', `/committee/issues/${DEMO_ISSUE_ID}/approve`, 'Bilal', { reason: 'Verified sewerage health hazard.' });
      record('POST', `/committee/issues/${DEMO_ISSUE_ID}/approve`, 'Sana', { reason: 'Approved with cross-block majority.' });
      record('POST', '/projects', 'Admin', {
        issue_id: DEMO_ISSUE_ID,
        title: '[DEMO DATA] Model Town Sewerage Repair Project',
        funding_goal_paisa: 5000000,
      });
      record('POST', `/projects/${DEMO_PROJECT_ID}/pledges`, 'Imran', {
        amount_paisa: 1500000,
        description: 'Pledged household contribution (Rs. 15,000)',
        idempotency_key: 'walkthrough-pledge-1',
      });
      record('POST', `/projects/${DEMO_PROJECT_ID}/receipts`, 'Admin', {
        amount_paisa: 3500000,
        receipt_reference: 'RCPT-MT-DEMO-35K',
        description: 'Simulated verified receipts reaching 70% gate (Rs. 35,000)',
        idempotency_key: 'walkthrough-rcpt-1',
      });
    } else if (step === 5) {
      const b1 = record('POST', `/projects/${DEMO_PROJECT_ID}/bids`, 'Tariq', {
        proposed_price_paisa: 3200000,
        timeline_days: 8,
        scope_summary: 'Replace 40ft line with HDPE pipe, re-grade slope, seal manhole collar.',
        quality_notes: '12-month warranty and daily site cleanup.',
      });
      record('POST', `/projects/${DEMO_PROJECT_ID}/bids`, 'Zara', {
        proposed_price_paisa: 2950000,
        timeline_days: 14,
        scope_summary: 'Concrete patch repair and partial pipe replacement.',
        quality_notes: '6-month workmanship warranty.',
      });
      const bidId = String(b1.body.id || sandboxState.bids[0]?.id || '');
      if (bidId) {
        record('POST', `/projects/${DEMO_PROJECT_ID}/select-vendor`, 'Bilal', {
          bid_id: bidId,
          rationale: 'Selected CivicFlow Works despite slightly higher bid due to HDPE durability, 8-day schedule, and 12-month warranty.',
        });
      }
    } else if (step === 6) {
      const msRes = sandboxState.milestones[0]
        ? { body: sandboxState.milestones[0] }
        : record('POST', `/projects/${DEMO_PROJECT_ID}/milestones`, 'Bilal', {
            title: 'Full Sewerage Line Replacement',
            amount_paisa: 3200000,
          });
      const msId = String(msRes.body.id || '');
      if (msId) {
        ['before', 'during', 'after'].forEach((stage) =>
          record('POST', `/milestones/${msId}/evidence`, 'Tariq', {
            stage,
            caption: `Simulated ${stage} photo proof uploaded by selected vendor.`,
          })
        );
        record('POST', `/milestones/${msId}/review`, 'Bilal', { approved: true, notes: 'Slope & seal verified.' });
        record('POST', `/milestones/${msId}/review`, 'Sana', { approved: true, notes: 'Area cleared and water draining cleanly.' });
      }
    } else if (step === 7) {
      const ms = sandboxState.milestones[0];
      if (ms) {
        record('POST', `/milestones/${ms.id}/release`, 'Admin', {
          idempotency_key: 'walkthrough-release-1',
          description: 'Simulated final milestone disbursement (Rs. 32,000)',
        });
        record('POST', `/milestones/${ms.id}/release`, 'Admin', {
          idempotency_key: 'walkthrough-release-dup',
          description: 'Intentional duplicate release attempt (should be blocked)',
        });
      }
    }

    res.json({ step, logs, state: buildClientSnapshot() });
  });

  app.post('/api/tests/run', (_req, res) => {
    res.json(runSecurityTestMatrix());
  });

  app.get('/api/artifacts', (_req, res) => {
    res.json({ items: ARTIFACT_MANIFEST });
  });

  app.get('/api/artifacts/read', (req, res) => {
    const relPath = String(req.query.path || '');
    if (!ALLOWED_RELATIVE_PATHS.has(relPath)) {
      res.status(403).json({ error: { code: 'FORBIDDEN_PATH', message: 'Requested file is outside the allowlisted backend manifest.' } });
      return;
    }
    const resolved = path.resolve(ALLOWED_ARTIFACT_ROOT, relPath);
    if (!resolved.startsWith(ALLOWED_ARTIFACT_ROOT + path.sep)) {
      res.status(403).json({ error: { code: 'PATH_TRAVERSAL_BLOCKED', message: 'Invalid path.' } });
      return;
    }
    if (!fs.existsSync(resolved)) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'File not found.' } });
      return;
    }
    const content = fs.readFileSync(resolved, 'utf-8');
    res.json({ path: `mohalla-fund/${relPath}`, content });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(REPO_ROOT, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mohalla Fund API Explorer listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
