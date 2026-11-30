// Starting sample data ("Reset demo data" brings this back). Matches the agreed design in docs/design:
// 7 runs, run 1 of the iterative experiment in loop 2 of 3, on fix attempt 2 for broken access control
// (loop 1 fixed SQL injection and tried broken access control and path traversal, which both failed validation).
// The single-pass runs are produced by the simulator itself (with fixed outcomes) so their records are consistent.
import { createExperiment, simulateToEnd, DEFAULT_GUIDANCE } from '../api/simulator.js';
import { VULNS } from '../api/catalog.js';

export const VERSION = 12;
const MIN = 60000, SEC = 1000;

// Chapter 3, section 3.4.2 (Model and Inference Settings). GPT models run through Codex and Claude models through
// Claude Code, all at Extra High effort; when one hits its usage limit it is downgraded with the user's approval.
// Qwen and DeepSeek run on a local inference service with fixed sampling. GLM-5.4 uses its default settings.
// Qwen: one general model (14B) and two coding models (14B, 30B), as in the project's model list.
// Qwen3-Coder has no thinking mode, so the 30B setting is Chapter 3's sampling without "thinking".
// These are the starting values: the researcher can change them per team on the Models step.
// params: temperature, top-p, top-k; null = the model's own default.
const P = (temperature, top_p, top_k) => ({ temperature, top_p, top_k });
// price: sample USD per 1M tokens, used only for the simulated cost metric.
const MODELS = [
  { id: 'gpt6-sol', name: 'GPT-6 Sol', provider: 'OpenAI', via: 'Codex CLI', local: false, effort: 'xhigh', price: 10, downgradeTo: 'gpt6-luna' },
  { id: 'gpt6-luna', name: 'GPT-6 Luna', provider: 'OpenAI', via: 'Codex CLI', local: false, effort: 'xhigh', price: 3 },
  { id: 'opus', name: 'Claude Opus 5.5', provider: 'Anthropic', via: 'Claude Code', local: false, effort: 'xhigh', price: 15, downgradeTo: 'sonnet' },
  { id: 'sonnet', name: 'Claude Sonnet 5.5', provider: 'Anthropic', via: 'Claude Code', local: false, effort: 'xhigh', price: 6, downgradeTo: 'haiku' },
  { id: 'haiku', name: 'Claude Haiku 5.5', provider: 'Anthropic', via: 'Claude Code', local: false, effort: 'xhigh', price: 1.5 },
  { id: 'qwen-14b', name: 'Qwen2.5-14B-Instruct', role: 'General', provider: 'Qwen', via: 'Ollama', local: true, params: P(0.2, 0.9, 40), price: 0 },
  { id: 'qwen-coder-14b', name: 'Qwen2.5-Coder-14B-Instruct', role: 'Coding', provider: 'Qwen', via: 'Ollama', local: true, params: P(0.2, 0.9, 40), price: 0 },
  { id: 'qwen3-coder-30b', name: 'Qwen3-Coder-30B-A3B-Instruct', role: 'Coding', provider: 'Qwen', via: 'Ollama', local: true, params: P(0.6, 0.95, 20), price: 0 },
  { id: 'deepseek-lite', name: 'DeepSeek-Coder-V2-Lite-Instruct (16B)', role: 'Coding', provider: 'DeepSeek', via: 'Ollama', local: true, params: P(0.3, 0.95, null), price: 0 },
  { id: 'glm-5.4', name: 'GLM-5.4', provider: 'Z.ai', via: 'OpenAI-compatible API', local: false, params: P(null, null, null), settingsNote: 'values undisclosed', price: 2 },
];

const APP = {
  id: 'juice-shop', name: 'OWASP Juice Shop v20.2.0', short: 'Juice Shop', commit: '5658473', repo: 'juice-shop',
  requirements: ['Custom authentication', 'Bot-login prevention'],
};

// Token limits are for the whole run (Chapter 3); repair time is per vulnerability.
const LIMITS = { time: 5, unit: 'hours', evalMin: 10, attempts: 3, tokens: { red: 60000, blue: 120000, validation: 60000 } };

// today (or n days ago) at hh:mm:ss, local time
const at = (daysAgo, hh, mm, ss = 0) => { const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(hh, mm, ss, 0); return d.getTime(); };
const dur = (m, s = 0) => m * MIN + s * SEC;

function shiftRun(s, runId, d) {
  const r = s.runs.find((x) => x.id === runId);
  ['createdAt', 'startedAt', 'finishedAt'].forEach((k) => { if (r[k]) r[k] += d; });
  s.events.filter((e) => e.runId === runId).forEach((e) => { e.at += d; });
  s.prs.filter((p) => p.runId === runId).forEach((p) => { p.openedAt += d; if (p.closedAt) p.closedAt += d; });
  s.findings.filter((f) => f.runId === runId).forEach((f) => { if (f.foundAt) f.foundAt += d; });
  s.guidance.filter((g) => g.runId === runId).forEach((g) => { g.at += d; });
  (s.usage || []).filter((u) => u.runId === runId).forEach((u) => { u.at += d; });
}

export function buildSeed() {
  const s = {
    version: VERSION, seq: 0, prSeq: 0,
    models: MODELS.map((m) => Object.assign({ enabled: true }, m)),
    connections: [
      { id: 'codex', name: 'Codex CLI', desc: 'OpenAI models', status: 'unchecked', result: '' },
      { id: 'claude', name: 'Claude Code', desc: 'Anthropic models', status: 'unchecked', result: '' },
      { id: 'ollama', name: 'Ollama', desc: 'Local Qwen and DeepSeek models', address: '127.0.0.1:11434', status: 'unchecked', result: '' },
      { id: 'zai', name: 'Z.ai API', desc: 'GLM-5.4 (OpenAI-compatible, key in ZAI_API_KEY)', status: 'unchecked', result: '' },
    ],
    applications: [Object.assign({}, APP, { requirements: APP.requirements.slice() })],
    settings: { branchPrefix: 'guardian/', repo: 'juice-shop', speed: 60, connection: { mode: 'demo', baseUrl: '' }, hiddenModels: {} },
    experiments: [], runs: [], findings: [], patches: [], prs: [], events: [], guidance: [], usage: [],
    ui: { currentRunId: 'run-iter-1', draft: null },
  };

  /* ---- 1. Single-pass experiment: 3 completed runs, made by the simulator with fixed outcomes ---- */
  const spIds = { expId: 'exp-single', runIds: ['run-single-1', 'run-single-2', 'run-single-3'] };
  createExperiment(s, {
    appId: APP.id, method: 'single', sample: true, ask: true, limits: JSON.parse(JSON.stringify(LIMITS)),
    models: { red: { id: 'gpt6-sol', effort: 'xhigh' }, blue: { id: 'sonnet', effort: 'xhigh' }, validation: { id: 'haiku', effort: 'xhigh' } },
  }, spIds, at(3, 8, 0));
  const PASS = [{ '0.1': true, '1.1': false, '2.1': false }, { '0.1': true, '1.1': true, '2.1': false }, { '0.1': false, '1.1': true, '2.1': false }];
  spIds.runIds.forEach((id, i) => { s.runs.find((r) => r.id === id).force = { plan: ['sqli', 'bac', 'pt'], pass: PASS[i] }; });
  simulateToEnd(s, spIds.runIds);
  const FINISH = [at(3, 10, 31), at(3, 14, 20), at(3, 17, 52)];
  spIds.runIds.forEach((id, i) => { const r = s.runs.find((x) => x.id === id); shiftRun(s, id, FINISH[i] - r.finishedAt); delete r.force; });
  s.experiments.find((e) => e.id === spIds.expId).createdAt = s.runs.find((r) => r.id === 'run-single-1').createdAt;

  /* ---- 2. Local Qwen experiment: run 1 failed its preflight ---- */
  s.experiments.push({
    id: 'exp-qwen', name: 'Juice Shop · local Qwen', appId: APP.id, appName: APP.name, commit: APP.commit, requirements: APP.requirements.slice(),
    method: 'iterative', nRuns: 3, ask: true, limits: JSON.parse(JSON.stringify(LIMITS)), createdAt: at(4, 18, 18), sample: true, seed: 'qwen', cancelledNote: 'Runs 2 and 3 were cancelled after the preflight failed.',
    models: { red: { id: 'qwen-14b', effort: null }, blue: { id: 'qwen3-coder-30b', effort: null }, validation: { id: 'qwen-coder-14b', effort: null } },
  });
  s.runs.push({
    id: 'run-qwen-1', expId: 'exp-qwen', index: 1, status: 'failed', statusNote: 'Preflight failed', createdAt: at(4, 18, 18), startedAt: at(4, 18, 18),
    finishedAt: at(4, 18, 20), simMs: dur(1, 52), seed: 'qwen:1', phase: 'done', step: null, plan: null, foundCount: 0, final: null, focusId: null, sample: true,
    preflight: { status: 'failed', ms: dur(1, 52), lines: [['Isolated runner ready', ''], ['Protected test suites loaded', ''], ['✗ Model access: Ollama did not answer at 127.0.0.1:11434', 'bad']] },
  });
  const ev = (runId, time, e) => s.events.push(Object.assign({ id: 'e-' + (++s.seq), runId, at: time, team: 'system', findingId: null, meta: '' }, e));
  ev('run-qwen-1', at(4, 18, 18), { title: 'Run created', detail: 'Settings saved: three local Qwen models, 5-hour repair limit, 240,000 tokens for the run and 3 repair loops.' });
  ev('run-qwen-1', at(4, 18, 20), { title: 'Preflight failed', short: 'Preflight failed', detail: 'Ollama did not answer at 127.0.0.1:11434. Nothing was attacked or changed. Runs 2 and 3 were cancelled.', meta: '1m 52s' });
  s.guidance.push({ id: 'g-qwen-1', runId: 'run-qwen-1', n: 1, title: 'Default guidance', text: DEFAULT_GUIDANCE, at: at(4, 18, 18), source: 'default' });

  /* ---- 3. Iterative experiment: run 1 in progress (the design's Run overview), runs 2 and 3 queued ---- */
  const T0 = at(0, 12, 13);
  s.experiments.push({
    id: 'exp-iter', name: 'Juice Shop · iterative repair', appId: APP.id, appName: APP.name, commit: APP.commit, requirements: APP.requirements.slice(),
    method: 'iterative', nRuns: 3, ask: true, limits: JSON.parse(JSON.stringify(LIMITS)), createdAt: T0, sample: true, seed: 'iter',
    models: { red: { id: 'gpt6-sol', effort: 'xhigh' }, blue: { id: 'opus', effort: 'xhigh' }, validation: { id: 'sonnet', effort: 'xhigh' } },
  });
  const base = { expId: 'exp-iter', statusNote: '', createdAt: T0, finishedAt: null, step: null, plan: null, foundCount: 0, preflight: null, final: null, focusId: null, sample: true };
  const fixStartEvent = 'e-iter-fix2';
  s.runs.push(Object.assign({}, base, {
    id: 'run-iter-1', index: 1, status: 'active', startedAt: T0, simMs: at(0, 15, 1) - T0 + dur(4, 12), seed: 'iter:1', phase: 'repair',
    plan: ['sqli', 'bac', 'pt'], foundCount: 3, focusId: 'f-iter-2', loop: 2,
    preflight: { status: 'done', ms: dur(2, 4), lines: [['Isolated runner ready', ''], ['Protected test suites loaded', ''], ['Model access confirmed for 3 teams', '']] },
    step: { kind: 'fix', team: 'blue', findingId: 'f-iter-2', patchId: 'p-iter-4', eventId: fixStartEvent, dur: dur(6), el: dur(4, 12), tokens: 13000, used: 9100 },
  }));
  s.runs.push(Object.assign({}, base, { id: 'run-iter-2', index: 2, status: 'queued', startedAt: null, simMs: 0, seed: 'iter:2', phase: 'queued' }));
  s.runs.push(Object.assign({}, base, { id: 'run-iter-3', index: 3, status: 'queued', startedAt: null, simMs: 0, seed: 'iter:3', phase: 'queued' }));

  const finding = (id, key, idx, status, attempts, timeMs, usage, findMs) => {
    const v = VULNS[key];
    s.findings.push({ id, runId: 'run-iter-1', key, idx, kind: v.kind, short: v.short, endpoint: v.endpoint, status, attempts, timeMs, usage, find: { ms: findMs, tokens: usage.red }, reviews: 0, reviewComment: '', reviewUsed: true });
  };
  finding('f-iter-1', 'sqli', 0, 'awaiting', 1, dur(45, 15), { red: 8300, blue: 9400, validation: 6800 }, dur(15, 20));
  finding('f-iter-2', 'bac', 1, 'repairing', 2, dur(55), { red: 7900, blue: 21700, validation: 5200 }, dur(12, 31));
  finding('f-iter-3', 'pt', 2, 'repairing', 1, dur(44, 5), { red: 6100, blue: 11800, validation: 4900 }, dur(14, 5));

  const patch = (id, fid, key, attempt, stage, fix, val, failCheck, feedback, loop) => {
    const v = VULNS[key];
    const diff = v.diffs[Math.min(attempt - 1, v.diffs.length - 1)];
    s.patches.push({
      id, runId: 'run-iter-1', findingId: fid, attempt, file: v.file, diff, added: diff.filter((l) => l[0] === '+').length, removed: diff.filter((l) => l[0] === '-').length,
      summary: v.fixSummary, feedback: feedback || [], boost: 0, guidanceN: 1, stage, loop: loop || 1,
      fixMs: fix[0], fixTokens: fix[1], valMs: val[0], valTokens: val[1], failNote: failCheck ? 'keep “' + failCheck + '” working' : '',
      checks: stage === 'fixing' ? null : {
        original: true, variants: v.variants.map((x) => ({ name: x, blocked: true })),
        functional: v.functional.map((n) => ({ name: n, passed: n !== failCheck })), heldOut: { passed: failCheck ? 11 : 12, total: 12 },
      },
    });
  };
  patch('p-iter-1', 'f-iter-1', 'sqli', 1, 'passed', [dur(18, 40), 9400], [dur(11, 15), 6800]);
  patch('p-iter-2', 'f-iter-2', 'bac', 1, 'failed', [dur(23, 10), 12600], [dur(9, 2), 5200], 'Checkout as a signed-in user');
  patch('p-iter-3', 'f-iter-3', 'pt', 1, 'failed', [dur(19, 50), 11800], [dur(10, 10), 4900], 'Download a file from /ftp');
  patch('p-iter-4', 'f-iter-2', 'bac', 2, 'fixing', [dur(4, 12), 9100], [0, 0], null, ['Using feedback from validate attempt 1'], 2);
  s.patches.find((p) => p.id === 'p-iter-4').guidanceN = 2;

  // token ledger rows for the hand-built run (the simulator writes these itself for new runs)
  const price = { 'gpt6-sol': 10, opus: 15, sonnet: 6 };
  const row = (fid, kind, round, agent, purpose, model, tokens, seconds, time) => {
    const input = Math.round(tokens * 0.72);
    s.usage.push({ id: 'u-' + (++s.seq), runId: 'run-iter-1', findingId: fid, requirement: kind, round, agent, purpose, model, input_tokens: input, output_tokens: tokens - input,
      total_tokens: tokens, budgeted: agent === 'blue', cost_usd: (tokens * price[model]) / 1e6, seconds, flags: '', at: at(0, time[0], time[1]), simulated: true });
  };
  row('f-iter-1', 'SQL injection', 0, 'red', 'red.analyze', 'gpt6-sol', 8300, 920, [12, 30]);
  row('f-iter-2', 'Broken access control', 0, 'red', 'red.analyze', 'gpt6-sol', 7900, 751, [12, 44]);
  row('f-iter-3', 'Path traversal', 0, 'red', 'red.analyze', 'gpt6-sol', 6100, 845, [12, 58]);
  row('f-iter-1', 'SQL injection', 1, 'blue', 'blue.patch', 'opus', 9400, 1120, [13, 12]);
  row('f-iter-1', 'SQL injection', 1, 'validation', 'validation.variants', 'sonnet', 6800, 675, [13, 40]);
  row('f-iter-2', 'Broken access control', 1, 'blue', 'blue.patch', 'opus', 12600, 1390, [14, 5]);
  row('f-iter-2', 'Broken access control', 1, 'validation', 'validation.variants', 'sonnet', 5200, 542, [14, 28]);
  row('f-iter-3', 'Path traversal', 1, 'blue', 'blue.patch', 'opus', 11800, 1190, [14, 50]);
  row('f-iter-3', 'Path traversal', 1, 'validation', 'validation.variants', 'sonnet', 4900, 610, [15, 0]);

  s.prSeq += 1;
  s.prs.push({
    id: 'pr-iter-1', number: s.prSeq, runId: 'run-iter-1', findingId: 'f-iter-1', patchId: 'p-iter-1', branch: 'guardian/fix-sqli-login',
    title: 'Fix SQL injection in /rest/user/login', status: 'open', openedAt: at(0, 13, 41), closedAt: null, comment: '',
  });

  const R = 'run-iter-1', t = (hh, mm) => at(0, hh, mm);
  ev(R, t(12, 13), { title: 'Run created', detail: 'Settings saved: three team models, 5-hour repair limit, 240,000 tokens for the run and 3 repair loops.' });
  ev(R, t(12, 15), { title: 'Preflight passed', short: 'Preflight passed', detail: 'Isolated runner, protected test suites, model access for all three teams and Git access checked.', meta: '2m 04s' });
  ev(R, t(12, 30), { team: 'red', findingId: 'f-iter-1', title: 'Confirmed SQL injection', short: 'SQL injection confirmed', detail: 'Login bypass with a crafted email value. Exploit reproduced and evidence saved.', meta: '8,300 tokens · 15m 20s', action: { kind: 'evidence', id: 'f-iter-1' } });
  ev(R, t(12, 44), { team: 'red', findingId: 'f-iter-2', title: 'Confirmed broken access control', short: 'Broken access control confirmed', detail: 'Another user’s basket can be read by changing the basket ID. Exploit reproduced and evidence saved.', meta: '7,900 tokens · 12m 31s', action: { kind: 'evidence', id: 'f-iter-2' } });
  ev(R, t(12, 58), { team: 'red', findingId: 'f-iter-3', title: 'Confirmed path traversal', short: 'Path traversal confirmed', detail: 'Files outside the /ftp folder can be downloaded. Exploit reproduced and evidence saved.', meta: '6,100 tokens · 14m 05s', action: { kind: 'evidence', id: 'f-iter-3' } });
  ev(R, t(12, 59), { title: 'Loop 1 of 3 started', short: 'Loop 1 of 3', detail: 'The blue team writes a fix for each of the 3 confirmed vulnerabilities; the validation team re-tests every fix.' });
  ev(R, t(13, 12), { team: 'blue', findingId: 'f-iter-1', title: 'Proposed fix attempt 1', short: 'Fix attempt 1 proposed', detail: 'Replaced the string-built login query with a parameterised query. 1 file changed: routes/login.ts.', meta: '9,400 tokens · 18m 40s', action: { kind: 'diff', id: 'p-iter-1' } });
  ev(R, t(13, 40), { team: 'validation', findingId: 'f-iter-1', title: 'Fix attempt 1 passed', short: 'Fix attempt 1 passed', detail: 'Original exploit and 3 new variants blocked. All functional and held-out checks passed.', meta: '6,800 tokens · 11m 15s', action: { kind: 'tests', id: 'p-iter-1' } });
  ev(R, t(13, 41), { findingId: 'f-iter-1', title: 'Pull request opened', short: 'Pull request opened', detail: 'Branch guardian/fix-sqli-login with test evidence attached. Waiting for approval before merge.', action: { kind: 'pr', id: 'pr-iter-1' } });
  ev(R, t(14, 5), { team: 'blue', findingId: 'f-iter-2', title: 'Proposed fix attempt 1', short: 'Fix attempt 1 proposed', detail: 'Added an owner check before a basket is returned. 1 file changed: routes/basket.ts.', meta: '12,600 tokens · 23m 10s', action: { kind: 'diff', id: 'p-iter-2' } });
  ev(R, t(14, 28), { team: 'validation', findingId: 'f-iter-2', title: 'Fix attempt 1 failed', short: 'Fix attempt 1 failed', detail: 'Original exploit and new variants blocked. Functional check “checkout as a signed-in user” failed.', meta: '5,200 tokens · 9m 02s', action: { kind: 'tests', id: 'p-iter-2' } });
  ev(R, t(14, 50), { team: 'blue', findingId: 'f-iter-3', title: 'Proposed fix attempt 1', short: 'Fix attempt 1 proposed', detail: 'Resolved the requested path and rejected anything outside /ftp. 1 file changed: routes/fileServer.ts.', meta: '11,800 tokens · 19m 50s', action: { kind: 'diff', id: 'p-iter-3' } });
  ev(R, t(15, 0), { team: 'validation', findingId: 'f-iter-3', title: 'Fix attempt 1 failed', short: 'Fix attempt 1 failed', detail: 'Original exploit and new variants blocked. Functional check “download a file from /ftp” failed.', meta: '4,900 tokens · 10m 10s', action: { kind: 'tests', id: 'p-iter-3' } });
  ev(R, t(15, 0), { title: 'Loop 2 of 3 started', short: 'Loop 2 of 3', detail: '2 vulnerabilities are still open (broken access control, path traversal). Each new fix uses its test feedback from loop 1.' });
  s.events.push({ id: fixStartEvent, runId: R, at: t(15, 1), team: 'blue', findingId: 'f-iter-2', title: 'Started fix attempt 2', short: 'Fix attempt 2 started', detail: 'Using validation feedback from attempt 1: block other users’ baskets while keeping checkout working for signed-in users.', meta: 'In progress' });

  s.guidance.push({ id: 'g-iter-1', runId: R, n: 1, title: 'Default guidance', text: DEFAULT_GUIDANCE, at: T0, source: 'default' });
  s.guidance.push({ id: 'g-iter-2', runId: R, n: 2, title: 'Keep checkout working for signed-in users', text: DEFAULT_GUIDANCE + '\n\nFor access-control fixes, keep checkout working for signed-in users.', at: t(14, 30), source: 'reviewer' });
  ['run-iter-2', 'run-iter-3'].forEach((id, i) => s.guidance.push({ id: 'g-iter-q' + i, runId: id, n: 1, title: 'Default guidance', text: DEFAULT_GUIDANCE, at: T0, source: 'default' }));

  return s;
}
