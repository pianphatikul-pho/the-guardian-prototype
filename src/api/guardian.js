// Connection to the main Guardian project (FastAPI, `guardian serve`, src/guardian/api/app.py).
//
// fetchSnapshot() reads what the backend has; adapt() turns it into the same shape the
// simulated store uses (experiments, runs, findings, patches, prs, events, guidance, models,
// applications), so every page works the same in demo mode and connected mode.

const TEAMS = ['red', 'blue', 'validation'];

// '' = same origin: `npm run dev` proxies /api to the backend (vite.config.js).
export const apiUrl = (base, path) => (base ? base.replace(/\/+$/, '') : '') + '/api' + path;

async function request(base, path, init) {
  const res = await fetch(apiUrl(base, path), Object.assign({ headers: { 'Content-Type': 'application/json' } }, init));
  if (!res.ok) {
    let detail = res.status + ' ' + res.statusText;
    try { const body = await res.json(); if (typeof body.detail === 'string') detail = body.detail; } catch (e) { /* keep status */ }
    throw new Error(detail);
  }
  return res.json();
}
const post = (base, path, body) => request(base, path, { method: 'POST', body: JSON.stringify(body || {}) });
const query = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');

export const client = {
  health: (b) => request(b, '/health'),
  meta: (b) => request(b, '/meta'),
  requirements: (b, id) => request(b, '/requirements/' + encodeURIComponent(id)),
  runs: (b) => request(b, '/runs'),
  run: (b, id) => request(b, '/runs/' + id),
  feedback: (b, id) => request(b, '/runs/' + id + '/feedback'),
  startRuns: (b, body) => post(b, '/runs', body),
  stop: (b, id) => post(b, '/runs/' + id + '/stop'),
  pause: (b, id) => post(b, '/runs/' + id + '/pause'),
  resume: (b, id) => post(b, '/runs/' + id + '/resume'),
  review: (b, attemptId, approved, feedback) => post(b, '/attempts/' + attemptId + '/review', { approved, feedback, reviewer: 'dashboard' }),
  savePrompt: (b, id, agent, content, note) => post(b, '/runs/' + id + '/prompts', { agent, content, note }),
  tokens: (b, by, runId, includeSimulated, filters) => request(b, '/tokens?' + query(Object.assign({ by, include_simulated: !!includeSimulated, run_id: runId }, filters))),
  calls: (b, runId, includeSimulated, filters, limit, offset) => request(b, '/tokens/calls?' + query(Object.assign({ run_id: runId, include_simulated: !!includeSimulated, limit, offset }, filters))),
  budgets: (b, id) => request(b, '/runs/' + id + '/budgets'),
  checkModel: (b, key) => post(b, '/models/' + encodeURIComponent(key) + '/check'),
  downgrade: (b, id, decision) => post(b, '/runs/' + id + '/downgrade', { decision }),
  summary: (b, includeSimulated) => request(b, '/experiments/summary?include_simulated=' + !!includeSimulated),
};

const FINISHED = ['completed', 'stopped', 'failed'];

// Everything the dashboard shows, read in one go. Finished runs are fetched once and kept.
export async function fetchSnapshot(base, previous) {
  const prev = previous || {};
  const [meta, runs] = await Promise.all([prev.meta && Date.now() - prev.metaAt < 30000 ? prev.meta : client.meta(base), client.runs(base)]);
  const details = {};
  const feedback = {};
  await Promise.all(runs.map(async (r) => {
    const old = prev.details && prev.details[r.id];
    const fresh = old && FINISHED.includes(r.status) && FINISHED.includes(old.status) && old.status === r.status && old.finished_at === r.finished_at;
    details[r.id] = fresh ? old : await client.run(base, r.id);
    const oldFb = prev.feedback && prev.feedback[r.id];
    feedback[r.id] = fresh && oldFb ? oldFb : await client.feedback(base, r.id).catch(() => oldFb || null);
  }));
  const reqsets = Object.assign({}, prev.reqsets);
  await Promise.all((meta.requirement_sets || []).filter((id) => !reqsets[id]).map(async (id) => {
    reqsets[id] = await client.requirements(base, id).catch(() => null);
  }));
  return { meta, metaAt: prev.meta === meta ? prev.metaAt : Date.now(), runs, details, feedback, reqsets, syncedAt: Date.now() };
}

/* ---------------- translation into the dashboard's shape ---------------- */

const PROVIDER = { claude_code: ['Anthropic', 'Claude Code'], codex: ['OpenAI', 'Codex CLI'], ollama: ['Local', 'Ollama'], mock: ['Simulation', 'Mock'], openai_compatible: ['Z.ai', 'OpenAI-compatible API'] };
const MAKER = (m) => (m.provider !== 'ollama' ? null : /deepseek/i.test(m.model) ? 'DeepSeek' : /qwen/i.test(m.model) ? 'Qwen' : 'Local');
// Local models are general-purpose or coding-focused (the project's Qwen set: general 14B, coding 14B and 30B).
const ROLE = (m) => (m.provider !== 'ollama' ? null : /coder/i.test(m.model) ? 'Coding' : 'General');
const CATEGORY = { sql_injection: ['SQL injection', 'SQL injection'], broken_access_control: ['Broken access control', 'Access control'], path_traversal: ['Path traversal', 'Path traversal'], authentication: ['Authentication flaw', 'Authentication'] };
export const FINDING_STATUS = { confirmed: 'queued', repairing: 'repairing', awaiting_review: 'awaiting', fixed: 'fixed', unresolved: 'unresolved', not_confirmed: 'not_confirmed' };
const RUN_STATUS = { queued: 'queued', running: 'active', paused: 'paused', awaiting_approval: 'approval', awaiting_review: 'review', completed: 'completed', stopped: 'stopped', failed: 'failed' };
const ARM_METHOD = { single_pass: 'single', loop: 'iterative', unmodified: 'unmodified', baseline: 'baseline' };
const ARM_NAME = { single_pass: 'single-pass', loop: 'iterative repair', unmodified: 'unmodified', baseline: 'non-AI baseline' };
const REASON = {
  attempt_limit: 'Attempt limit reached', loop_limit: 'Repair loops used up', time_limit: 'Time limit reached', token_limit: 'Token limit reached', total_token_limit: 'Total token budget reached',
  red_token_limit: 'Red team token limit reached', validation_token_limit: 'Validation token limit reached', cost_limit: 'Cost limit reached',
  stopped_by_user: 'Stopped', failed_final_evaluation: 'Failed the final evaluation', no_repair_arm: 'Measured only', merge_failed: 'Merge failed',
  no_baseline_registered: 'No baseline fix registered', baseline_applied_unvalidated: 'Baseline applied, not validated', not_confirmed: 'Not reproducible',
};
export const reasonText = (r) => (r ? REASON[r] || (r.startsWith('error:') ? 'Error: ' + r.slice(6).trim() : r.replace(/_/g, ' ')) : '');

const EVENT = {
  run_started: ['system', 'Run started'], run_finished: ['system', 'Run finished'], run_failed: ['system', 'Run failed'],
  finding_confirmed: ['red', 'Confirmed vulnerability'], finding_not_confirmed: ['red', 'Not reproducible'], no_findings: ['red', 'No vulnerabilities found'],
  attempt_started: ['blue', 'Started repair attempt'], loop_started: ['system', 'Repair loop started'], self_refine: ['blue', 'Repair instructions refined'],
  attempt_passed: ['validation', 'Repair attempt passed'], attempt_failed: ['validation', 'Repair attempt failed'], final_evaluation: ['validation', 'Final evaluation'],
  pr_opened: ['system', 'Pull request opened'], pr_error: ['system', 'Pull request error'], unresolved: ['system', 'Left unresolved'],
  merged: ['you', 'Approved and merged'], merge_failed: ['system', 'Merge failed'], review_rejected: ['you', 'Changes requested'],
  run_paused: ['you', 'Run paused'], run_resumed: ['you', 'Run resumed'], prompt_saved: ['you', 'Instructions saved'], baseline_error: ['system', 'Baseline error'],
  usage_limit: ['system', 'Usage limit reached'], downgrade_requested: ['system', 'Needs your approval'], downgraded: ['you', 'Model switched'], downgrade_declined: ['you', 'Switch declined'],
};

const ms = (seconds) => (seconds == null ? null : seconds * 1000);
const cleanLabel = (l) => String(l || '').replace(/\s*\((Extra High|thinking)\)\s*$/i, '');

function httpText(req) {
  if (!req) return '';
  const head = (req.method || 'GET') + ' ' + (req.path || '/') + ' HTTP/1.1';
  const headers = Object.entries(req.headers || {}).map(([k, v]) => k + ': ' + v);
  const body = req.json ? JSON.stringify(req.json, null, 2) : req.body || '';
  return [head].concat(headers).join('\n') + (body ? '\n\n' + body : '');
}

// unified diff text → [[type, text]] like src/api/catalog.js
function parseDiff(text) {
  const lines = [];
  let file = '';
  String(text || '').split('\n').forEach((l) => {
    if (l.startsWith('+++ ')) { file = l.slice(4).replace(/^b\//, ''); return; }
    if (l.startsWith('--- ') || l.startsWith('diff --git') || l.startsWith('index ')) return;
    if (l.startsWith('@@')) lines.push(['@', l.slice(1)]);
    else if (l.startsWith('+') || l.startsWith('-')) lines.push([l[0], l.slice(1)]);
    else if (l.length) lines.push([' ', l.startsWith(' ') ? l.slice(1) : l]);
  });
  return { lines, file };
}

function checksOf(attempt, finding) {
  const results = (attempt.validation && attempt.validation.results) || [];
  if (!results.length) return null;
  const own = results.filter((r) => r.kind === 'security' && r.requirement === finding.requirement_id);
  const originals = own.filter((r) => r.origin !== 'agent');
  const variants = own.filter((r) => r.origin === 'agent');
  const fe = attempt.final_evaluation || {};
  const heldFailed = (fe.exploits_still_working || []).length + (fe.functional_failed || []).length + (fe.new_weaknesses || []).length + (fe.incomplete || []).length;
  return {
    original: originals.length ? originals.every((r) => r.passed) : true,
    originals: originals.map((r) => ({ name: r.check_id, blocked: r.passed, detail: r.detail })),
    variants: variants.map((r) => ({ name: r.check_id, blocked: r.passed, detail: r.detail })),
    functional: results.filter((r) => r.kind === 'functional').map((r) => ({ name: r.requirement + ' · ' + r.check_id, passed: r.passed, detail: r.detail })),
    heldOut: attempt.final_passed == null ? null : { passed: Math.max(0, (fe.checks_run || 0) - heldFailed), total: fe.checks_run || 0, final: true },
    violations: (attempt.validation && attempt.validation.violations) || [],
  };
}

export function adapt(snap, local) {
  const meta = snap.meta || { models: [], targets: [], limits: {}, arms: [] };
  const hidden = (local.settings && local.settings.hiddenModels) || {};
  const models = (meta.models || []).map((m) => {
    const [provider0, via] = PROVIDER[m.provider] || [m.provider, m.provider];
    const provider = MAKER(m) || provider0;
    const price = m.pricing ? ((m.pricing.input || 0) * 0.7 + (m.pricing.output || 0) * 0.3) : 0;
    const opts = m.options || {};
    const sampling = m.provider === 'ollama'
      ? [m.think ? 'Thinking' : null, opts.temperature != null ? 'temp ' + opts.temperature : null, opts.top_p != null ? 'top-p ' + opts.top_p : null, opts.top_k != null ? 'top-k ' + opts.top_k : null].filter(Boolean).join(' · ')
      : '';
    return {
      id: m.key, providerModel: m.model, name: cleanLabel(m.label) || m.key, provider, via, local: m.provider === 'ollama' || m.provider === 'mock', mock: m.provider === 'mock',
      sampling: sampling || (m.provider === 'openai_compatible' ? 'Default settings' : ''), role: ROLE(m), price, effort: m.effort, available: m.available, availability: m.availability, enabled: m.available && !hidden[m.key],
      downgradeTo: m.downgrade_to || null, apiKeyEnv: m.api_key_env || null,
    };
  });
  const modelOf = (key) => models.find((m) => m.id === key);

  const reqsets = snap.reqsets || {};
  const applications = (meta.targets || []).map((t) => {
    const set = Object.values(reqsets).find((r) => r && r.target === t.key);
    return {
      id: t.key, name: (t.label || t.key) + (t.version ? ' ' + t.version : ''), short: (t.label || t.key).replace(/^OWASP\s+/, ''), commit: t.base_branch || t.version || '',
      repo: t.workspace || '', baseUrl: t.base_url, requirementSet: set ? set.id : (meta.requirement_sets || [])[0],
      requirements: set ? set.requirements.filter((r) => r.kind === 'functional').map((r) => r.title) : [],
    };
  });

  const experiments = [];
  const runs = [];
  const findings = [];
  const patches = [];
  const prs = [];
  const events = [];
  const guidance = [];
  const usage = [];
  const byExp = {};
  (snap.runs || []).slice().sort((a, b) => a.id - b.id).forEach((r) => {
    const key = r.experiment_id || 'run-' + r.id;
    (byExp[key] = byExp[key] || []).push(r);
  });

  Object.entries(byExp).forEach(([expKey, list]) => {
    const first = list[0];
    const lim = Object.assign({}, meta.limits, first.limits_snapshot);
    const teamModels = first.team_models || { red: first.model_key, blue: first.model_key, validation: first.model_key };
    const app = applications.find((a) => a.id === first.target) || { name: first.target, short: first.target, commit: '', requirements: [] };
    const wall = lim.wall_seconds_per_vulnerability || 43200;
    const hours = wall % 3600 === 0;
    const budgets = lim.team_token_budgets || {};
    const blueModel = modelOf(teamModels.blue);
    const tokens = {
      red: budgets.red || null,
      blue: budgets.blue || (blueModel && blueModel.local ? lim.local_token_budget : lim.cloud_token_budget) || null,
      validation: budgets.validation || null,
    };
    const expId = 'gx-' + expKey;
    experiments.push({
      id: expId, backendKey: expKey, name: app.short + ' · ' + (ARM_NAME[first.arm] || first.arm), appId: first.target, appName: app.name, commit: app.commit,
      requirements: app.requirements, requirementSet: first.requirement_set, method: ARM_METHOD[first.arm] || first.arm, arm: first.arm, nRuns: list.length,
      models: TEAMS.reduce((acc, t) => { const m = modelOf(teamModels[t]); acc[t] = { id: teamModels[t], effort: (m && m.effort) || 'xhigh' }; return acc; }, {}),
      limits: { time: hours ? wall / 3600 : Math.round(wall / 60), unit: hours ? 'hours' : 'minutes', evalMin: Math.round((lim.final_evaluation_seconds || 600) / 60), attempts: first.arm === 'single_pass' ? 1 : lim.max_attempts_per_vulnerability, tokens, totalTokens: lim.total_token_budget || null },
      ask: !!(first.options && first.options.ask_before_switching), createdAt: first.created_at * 1000, sample: false, remote: true, simulatedTarget: !!first.simulate,
    });

    list.forEach((r, i) => {
      const d = (snap.details || {})[r.id] || r;
      const runId = String(r.id);
      const status = RUN_STATUS[r.status] || r.status;
      const started = ms(r.started_at), finished = ms(r.finished_at);
      const backendFindings = (d.findings || []).slice().sort((a, b) => a.id - b.id);
      const evs = (d.events || []).slice().sort((a, b) => a.id - b.id);
      const lastStart = {};
      evs.forEach((e) => { if (e.kind === 'attempt_started' && e.finding_id) lastStart[e.finding_id] = { n: Number((/attempt (\d+)/i.exec(e.message) || [])[1]) || 0, at: e.created_at }; });
      const run = {
        id: runId, backendId: r.id, expId, index: i + 1, status, statusNote: r.status === 'failed' || r.status === 'stopped' ? reasonText(r.stop_reason) || (r.status === 'stopped' ? 'Stopped' : 'Failed') : '',
        pausing: !!r.pause_requested && r.status !== 'paused', stopping: !!r.stop_requested && !FINISHED.includes(r.status),
        createdAt: r.created_at * 1000, startedAt: started, finishedAt: finished,
        simMs: started ? (finished || Date.now()) - started : 0, phase: status, step: null, sample: false, remote: true, simulatedTarget: !!r.simulate,
        summary: (r.metrics && r.metrics.summary) || null, usageTotal: d.usage_total || null, usageByTeam: d.usage_by_team || null,
        loop: r.repair_loop || null, // the backend runs repair loops for the whole run too
        modelSnapshot: r.model_snapshot || null, limitsSnapshot: lim, pendingDowngrade: r.pending_downgrade && r.pending_downgrade.team ? r.pending_downgrade : null,
        downgrades: (r.options && r.options.downgrades) || [], approvalWaitMs: ((r.options && r.options.approval_wait_seconds) || 0) * 1000,
        teamModels: ((r.options && r.options.downgrades) || []).reduce((acc, d) => Object.assign(acc, { [d.team]: d.to }), {}),
        focusId: null, preflight: started ? { status: 'done', ms: null, lines: [['Run started on the Guardian backend', ''], ['Requirements and protected tests hashed', ''], ['Model connections checked for ' + TEAMS.length + ' teams', '']] } : null,
      };
      if (r.status === 'failed' && !backendFindings.length) run.preflight = { status: 'failed', ms: null, lines: [['✗ ' + reasonText(r.stop_reason), 'bad']] };
      runs.push(run);

      backendFindings.forEach((f, idx) => {
        const [kind, short] = CATEGORY[f.category] || [f.title || f.requirement_id, f.title || f.requirement_id];
        const results = (f.evidence && f.evidence.results) || [];
        const req = results[0] && results[0].evidence && results[0].evidence.request;
        const ev = f.evidence || {};
        const fid = runId + ':' + f.id;
        const teamTokens = Object.assign({ red: 0, blue: 0, validation: 0 }, f.team_tokens);
        findings.push({
          id: fid, backendId: f.id, runId, key: null, idx, kind, short, title: f.title, requirementId: f.requirement_id,
          endpoint: (req && req.path) || f.requirement_id, status: FINDING_STATUS[f.status] || f.status, stopReason: f.stop_reason,
          attempts: f.attempts_used, timeMs: ms(f.active_seconds), usage: teamTokens, budgetTokens: f.budget_tokens_used, cost: f.cost_usd,
          find: { ms: null, tokens: teamTokens.red }, foundAt: ms(f.created_at), reviews: 0,
          info: {
            exploit: ev.explanation || f.title, request: httpText(req), response: results.map((x) => x.check_id + ': ' + x.detail).join('\n'),
            confirmLines: [
              'Reproduced ' + (ev.reproductions || 1) + (ev.reproductions === 1 ? ' time' : ' times') + ' on the unpatched application',
              'Exploit variants: ' + (ev.variants_valid || 0) + ' of ' + (ev.variants_wanted || 0) + ' (' + (ev.variant_coverage || 'not generated') + ')',
            ].concat((f.affected_code || []).length ? ['Affected code: ' + f.affected_code.join(', ')] : []),
            variants: (f.variants || []).map((v) => (v.description || v.id) + (v.request ? ' — ' + (v.request.method || '') + ' ' + (v.request.path || '') : '')),
            variantAttempts: ev.variant_attempts || [], affected: f.affected_code || [],
          },
        });
        if (status === 'active' && f.status === 'repairing') run.focusId = fid;

        const attempts = (f.attempts || []).slice().sort((a, b) => a.number - b.number);
        attempts.forEach((a) => {
          const { lines, file } = parseDiff(a.diff);
          const checks = checksOf(a, f);
          const pid = runId + ':a' + a.id;
          patches.push({
            id: pid, backendId: a.id, runId, findingId: fid, attempt: a.number, file: file || (f.affected_code || [])[0] || 'patch', diff: lines,
            added: lines.filter((l) => l[0] === '+').length, removed: lines.filter((l) => l[0] === '-').length, summary: a.summary || 'Candidate patch',
            feedback: [], stage: a.passed ? 'passed' : 'failed', fixMs: ms(a.seconds), fixTokens: null, valMs: null, valTokens: null, checks,
            failNote: ((a.validation && a.validation.failed) || []).join(', '), finalPassed: a.final_passed, frozenCommit: a.frozen_commit, branch: a.branch, kind: a.kind,
            promptVersionId: a.prompt_version_id, createdAt: ms(a.created_at), findingBackendId: f.id, loop: a.loop || null,
          });
          if (a.review_status && a.review_status !== 'none') {
            prs.push({
              id: String(a.id), backendId: a.id, number: a.id, runId, findingId: fid, patchId: pid, branch: a.branch,
              title: 'Repair ' + f.requirement_id + ': ' + (f.title || kind), status: a.review_status === 'pending' ? 'open' : a.review_status === 'approved' ? 'merged' : 'changes',
              openedAt: ms(a.pr_opened_at) || ms(a.created_at), closedAt: ms(a.reviewed_at), comment: a.reviewer_feedback || '', url: a.pr_url,
            });
          }
        });
        // An attempt in progress has an event but no record yet: show it as being written.
        const live = lastStart[f.id];
        if ((status === 'active' || status === 'paused') && live && live.n > attempts.length) {
          patches.push({
            id: runId + ':live' + f.id, runId, findingId: fid, attempt: live.n, file: (f.affected_code || [])[0] || 'patch', diff: [], added: 0, removed: 0,
            summary: 'Candidate patch in progress', feedback: [], stage: 'fixing', fixMs: Math.max(0, Date.now() - live.at * 1000), fixTokens: null, valMs: null, valTokens: null, checks: null, failNote: '',
          });
          run.focusId = fid;
          run.step = { kind: 'fix', team: 'blue', findingId: fid, el: Date.now() - live.at * 1000 };
        }
      });
      if (!run.focusId) { const open = findings.filter((x) => x.runId === runId); run.focusId = open.length ? open[open.length - 1].id : null; }
      if ((status === 'active') && !backendFindings.length) run.phase = 'find';

      evs.forEach((e) => {
        const [team, title] = EVENT[e.kind] || ['system', e.kind.replace(/_/g, ' ')];
        const fid = e.finding_id ? runId + ':' + e.finding_id : null;
        const f = backendFindings.find((x) => x.id === e.finding_id);
        const n = Number((/attempt (\d+)/i.exec(e.message) || [])[1]) || 0;
        const att = f && (f.attempts || []).find((a) => a.number === n);
        let action = null;
        if (e.kind === 'finding_confirmed' && fid) action = { kind: 'evidence', id: fid };
        if ((e.kind === 'attempt_passed' || e.kind === 'attempt_failed' || e.kind === 'final_evaluation') && att) action = { kind: 'tests', id: runId + ':a' + att.id };
        if (e.kind === 'pr_opened' && f) { const pa = (f.attempts || []).filter((a) => a.review_status !== 'none').pop(); if (pa) action = { kind: 'pr', id: String(pa.id) }; }
        if ((e.kind === 'merged' || e.kind === 'review_rejected') && f) { const pa = (f.attempts || []).filter((a) => a.review_status === 'approved' || a.review_status === 'rejected').pop(); if (pa) action = { kind: 'pr', id: String(pa.id) }; }
        events.push({ id: 'ge' + e.id, runId, at: e.created_at * 1000, team, findingId: fid, title, short: title, detail: e.message, meta: '', action });
      });

      const fb = (snap.feedback || {})[r.id];
      const runPatches = patches.filter((x) => x.runId === runId && x.backendId);
      ((fb && fb.prompt_versions) || []).forEach((p) => {
        const f = backendFindings.find((x) => x.id === p.finding_id);
        // Link every instruction version to its patches (Chapter 3: feedback-loop history).
        const usedBy = runPatches.filter((x) => x.promptVersionId === p.id).map((x) => x.id);
        const before = p.finding_id ? runPatches.filter((x) => x.findingBackendId === p.finding_id && x.createdAt <= p.created_at * 1000).sort((a, b) => b.createdAt - a.createdAt)[0] : null;
        guidance.push({
          usedBy, after: p.source !== 'initial' && p.source !== 'manual' && before ? before.id : null,
          id: 'gp' + p.id, runId, agent: p.agent, n: p.version, findingId: p.finding_id ? runId + ':' + p.finding_id : null,
          title: p.note && p.source !== 'initial' ? p.note.split('\n')[0].slice(0, 80) : (p.source === 'initial' ? 'Base instructions' : p.source.replace(/_/g, ' ')),
          text: p.content, at: p.created_at * 1000, source: p.source === 'initial' ? 'default' : p.source === 'reviewer_feedback' ? 'reviewer' : p.source,
          scope: f ? f.requirement_id : null,
        });
      });

      Object.entries(d.usage_by_team || {}).forEach(([agent, u]) => usage.push(Object.assign({ runId, agent }, u)));
    });
  });

  return { experiments, runs, findings, patches, prs, events, guidance, models, applications, usage };
}
