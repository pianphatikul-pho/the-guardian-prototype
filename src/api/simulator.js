// The simulated runner. Pure state transitions on a cloned store state: no network, no real models,
// no attacks (CLAUDE.md "Safety"). A real runner API would replace this module (see src/api/index.js).
//
// A run moves through: Preflight → Find and confirm (one step per finding) → repair loops → Final evaluation.
// Repair loops count for the whole run (Chapter 3, iterative repair): in loop n the blue team writes a fix for
// every vulnerability that is still open and the validation team re-tests each one. A passing fix opens a pull
// request (Human review); a failing one waits for loop n + 1 with its test feedback. Single-pass is one loop.
// Randomness is seeded per run and keyed per decision, so the same settings always replay the same way,
// however fast the clock ticks.
import { VULNS, VULN_ORDER, SKILL, EFFORT_BONUS, EFFORT_TOKENS, PREFLIGHT_OK, HELD_OUT_TOTAL } from './catalog.js';
import { fmtNum, fmtDur, limitMs, limitText } from '../format.js';

const MIN = 60000;
const TEAMS = ['red', 'blue', 'validation'];
const TEAM_NAME = { red: 'Red team', blue: 'Blue team', validation: 'Validation team' };
export const DEFAULT_GUIDANCE = 'Repair the confirmed issue while keeping every stated requirement working. Do not change tests, protected policy or evaluation limits.';

/* ---------- seeded randomness ---------- */
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rand(seed, key) {
  let a = hash(seed + '|' + key) | 0;
  a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (seed, key, lo, hi) => lo + rand(seed, key) * (hi - lo);
const round100 = (n) => Math.round(n / 100) * 100;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
// "SQL injection" stays, "Broken access control" → "broken access control"
export const lc = (k) => (/^[A-Z]{2,}/.test(k) ? k : k.charAt(0).toLowerCase() + k.slice(1));

/* ---------- lookups ---------- */
const nid = (s, p) => p + '-' + (++s.seq);
export const expOf = (s, run) => s.experiments.find((e) => e.id === run.expId);
const modelOf = (s, id) => s.models.find((m) => m.id === id);
// The number of repair loops for the run (exp.limits.attempts). Each vulnerability gets at most one fix per loop.
export const maxAttempts = (exp) => (exp.method === 'single' ? 1 : Math.max(1, Math.floor(Number(exp.limits.attempts) || 1)));
export const maxLoops = maxAttempts;
export const latestGuidance = (s, runId) => s.guidance.filter((g) => g.runId === runId).sort((a, b) => b.n - a.n)[0] || null;
const runFindings = (s, run) => s.findings.filter((f) => f.runId === run.id).sort((a, b) => a.idx - b.idx);
// The run's clock: simulated working time plus any time spent waiting for a person (review, pause).
const clock = (run) => (run.startedAt || Date.now()) + (run.simMs || 0) + (run.waitMs || 0);
// A person acted at wall-clock time `now`: move the run's clock up to it so later events come after.
function catchUp(run, now) {
  const gap = now - clock(run);
  if (gap > 0 && !['completed', 'stopped', 'failed'].includes(run.status)) run.waitMs = (run.waitMs || 0) + gap;
  return Math.max(now, clock(run));
}
// The model a team uses in this run: the experiment's pick, unless the run switched it after a usage limit.
export const pickOf = (run, exp, team) => (run && run.teamModels && run.teamModels[team] ? { id: run.teamModels[team], effort: exp.models[team].effort } : exp.models[team]);
function tokenFactor(s, exp, team, run) {
  const pick = pickOf(run, exp, team);
  const m = modelOf(s, pick.id);
  return m && m.local ? 1 : (EFFORT_TOKENS[pick.effort] ?? 1);
}

export function addEvent(s, run, e) {
  const ev = Object.assign({ id: nid(s, 'e'), runId: run.id, at: clock(run), team: 'system', findingId: null, title: '', detail: '', meta: '' }, e);
  s.events.push(ev);
  return ev;
}

// The simulated token meter: one ledger row per finished (or interrupted) model step,
// shaped like the Guardian backend's usage table so the Token usage page reads both.
const PURPOSE = { find: 'red.analyze', fix: 'blue.patch', validate: 'validation.variants' };
function recordUsage(s, run, exp, st, flags) {
  if (!PURPOSE[st.kind]) return;
  const f = s.findings.find((x) => x.id === st.findingId);
  const p = st.patchId ? s.patches.find((x) => x.id === st.patchId) : null;
  const pick = pickOf(run, exp, st.team);
  const m = modelOf(s, pick.id) || { id: pick.id, price: 0 };
  const switched = (run.downgrades || []).filter((d) => d.team === st.team).pop();
  const input = Math.round(st.used * 0.72);
  if (!s.usage) s.usage = [];
  s.usage.push({
    id: nid(s, 'u'), runId: run.id, findingId: f ? f.id : null, requirement: f ? f.kind : null, round: p ? p.attempt : 0,
    agent: st.team, purpose: PURPOSE[st.kind], model: m.id, input_tokens: input, output_tokens: st.used - input, total_tokens: st.used,
    budgeted: st.kind === 'fix', cost_usd: (st.used * (m.price || 0)) / 1e6, seconds: st.el / 1000, flags: flags || '', at: clock(run), simulated: true,
    downgradedFrom: switched ? switched.from : null,
  });
}

/* ---------- creating experiments and runs ---------- */
// cfg: { appId, method, nRuns, models: {red:{id,effort}, blue, validation}, limits: {time, unit, evalMin, attempts, tokens:{red,blue,validation}}, ask, name? }
export function createExperiment(s, cfg, ids, now) {
  const app = s.applications.find((a) => a.id === cfg.appId) || s.applications[0];
  const exp = {
    id: ids.expId,
    name: cfg.name || app.short + ' · ' + (cfg.method === 'iterative' ? 'iterative repair' : 'single-pass'),
    appId: app.id, appName: app.name, commit: app.commit, requirements: app.requirements.slice(),
    method: cfg.method, nRuns: ids.runIds.length, models: cfg.models, limits: cfg.limits, ask: !!cfg.ask,
    createdAt: now, sample: !!cfg.sample,
    seed: String(hash(JSON.stringify([app.id, cfg.method, cfg.models, cfg.limits]))),
  };
  s.experiments.unshift(exp);
  const runs = ids.runIds.map((rid, i) => ({
    id: rid, expId: exp.id, index: i + 1, status: 'queued', statusNote: '', createdAt: now,
    startedAt: null, finishedAt: null, simMs: 0, seed: exp.seed + ':' + (i + 1), phase: 'queued',
    step: null, plan: null, foundCount: 0, preflight: null, final: null, focusId: null, sample: !!cfg.sample,
  }));
  s.runs.unshift(...runs);
  runs.forEach((r) => s.guidance.push({ id: nid(s, 'g'), runId: r.id, n: 1, title: 'Default guidance', text: DEFAULT_GUIDANCE, at: now, source: 'default' }));
  const t = cfg.limits.tokens;
  const total = (Number(t.red) || 0) + (Number(t.blue) || 0) + (Number(t.validation) || 0);
  startRun(s, runs[0], now, {
    title: 'Run created',
    detail: 'Settings saved: three team models, ' + cfg.limits.time + '-' + (cfg.limits.unit === 'hours' ? 'hour' : 'minute') + ' repair limit, ' +
      fmtNum(total) + ' tokens for the run and ' + (exp.method === 'single' ? 'a single repair pass.' : maxLoops(exp) + (maxLoops(exp) === 1 ? ' repair loop' : ' repair loops') + ' for the run.'),
  });
  return exp;
}

export function startRun(s, run, now, firstEvent) {
  const exp = expOf(s, run);
  run.status = 'active'; run.phase = 'preflight'; run.startedAt = now; run.simMs = 0; run.step = null;
  addEvent(s, run, firstEvent || { title: 'Run started', detail: 'Run ' + run.index + ' of ' + exp.nRuns + ' started on the simulated runner.' });
}

function startNextQueued(s, exp, after) {
  const runs = s.runs.filter((r) => r.expId === exp.id);
  if (runs.some((r) => r.status === 'active' || r.status === 'paused' || r.status === 'review' || r.status === 'approval')) return;
  const next = runs.filter((r) => r.status === 'queued').sort((a, b) => a.index - b.index)[0];
  if (next) startRun(s, next, Math.max(after || 0, Date.now()));
}

/* ---------- the clock ---------- */
export function advance(s, simDt) {
  s.runs.forEach((run) => { if (run.status === 'active') advanceRun(s, run, simDt); });
}

function advanceRun(s, run, simDt) {
  const exp = expOf(s, run);
  if (!exp) return;
  let left = simDt, guard = 0;
  while (left > 0 && run.status === 'active' && guard++ < 60) {
    if (!run.step) { startStep(s, run, exp); if (!run.step) { if (run.status !== 'active') break; continue; } }
    const st = run.step;
    const use = Math.min(st.dur - st.el, left);
    progress(s, run, exp, use);
    left -= use;
    if (run.status !== 'active') break;
    if (run.step && run.step.el >= run.step.dur) completeStep(s, run, exp);
  }
}

function planFindings(run) {
  if (run.force && run.force.plan) return run.force.plan.slice();
  const n = 2 + Math.floor(rand(run.seed, 'count') * 3); // 2–4 findings
  return VULN_ORDER.slice().sort((a, b) => rand(run.seed, 'ord' + a) - rand(run.seed, 'ord' + b)).slice(0, n)
    .sort((a, b) => VULN_ORDER.indexOf(a) - VULN_ORDER.indexOf(b));
}

function startStep(s, run, exp) {
  if (run.phase === 'preflight') {
    run.step = { kind: 'preflight', team: 'system', dur: Math.round(between(run.seed, 'pf', 1.6, 2.4) * MIN), el: 0, tokens: 0, used: 0 };
    return;
  }
  if (run.phase === 'find') {
    if (!run.plan) run.plan = planFindings(run);
    const key = run.plan[run.foundCount];
    if (!key) { run.phase = 'repair'; return startStep(s, run, exp); }
    const v = VULNS[key];
    const f = {
      id: nid(s, 'f'), runId: run.id, key, idx: run.foundCount, kind: v.kind, short: v.short, endpoint: v.endpoint,
      status: 'confirming', attempts: 0, timeMs: 0, usage: { red: 0, blue: 0, validation: 0 }, find: null, reviews: 0, reviewComment: '', reviewUsed: true,
    };
    s.findings.push(f);
    run.focusId = f.id;
    run.step = {
      kind: 'find', team: 'red', findingId: f.id, el: 0, used: 0,
      dur: Math.round(between(run.seed, 'fd' + f.idx, 8, 16) * MIN),
      tokens: round100(between(run.seed, 'ft' + f.idx, 5000, 9000) * tokenFactor(s, exp, 'red', run)),
    };
    return;
  }
  if (run.phase === 'repair') {
    const open = runFindings(s, run).filter((x) => x.status === 'queued' || x.status === 'repairing');
    if (!run.loop && open.length) startLoop(s, run, exp, 1, open);
    // the next open vulnerability that has not had its fix in this loop
    const f = open.find((x) => x.attempts < (run.loop || 1));
    if (f) return startFix(s, run, exp, f);
    if (open.length && (run.loop || 1) < maxLoops(exp)) { startLoop(s, run, exp, (run.loop || 1) + 1, open); return startStep(s, run, exp); }
    if (open.length) loopsUsedUp(s, run, exp, open);
    if (s.prs.some((p) => p.runId === run.id && p.status === 'open')) {
      run.status = 'review'; run.phase = 'review';
      addEvent(s, run, { title: 'Waiting for human review', short: 'Waiting for review', detail: 'Every finding has been worked on. The run continues once the open pull requests are reviewed.' });
      return;
    }
    run.phase = 'final';
    return startStep(s, run, exp);
  }
  if (run.phase === 'final') {
    run.step = { kind: 'final', team: 'system', dur: Math.max(1, Number(exp.limits.evalMin) || 10) * MIN, el: 0, tokens: 0, used: 0 };
  }
}

// Loop n starts: every open vulnerability gets one fix and one re-test in it.
function startLoop(s, run, exp, n, open) {
  run.loop = n;
  if (exp.method === 'single') {
    addEvent(s, run, { title: 'Repair started', short: 'Single repair pass', detail: 'Single-pass repair: one fix for each of the ' + open.length + ' confirmed vulnerabilities, with no revision.' });
    return;
  }
  const names = open.map((x) => lc(x.kind)).join(', ');
  addEvent(s, run, {
    title: 'Loop ' + n + ' of ' + maxLoops(exp) + ' started', short: 'Loop ' + n + ' of ' + maxLoops(exp),
    detail: n === 1
      ? 'The blue team writes a fix for each of the ' + open.length + ' confirmed vulnerabilities; the validation team re-tests every fix.'
      : open.length + (open.length === 1 ? ' vulnerability is' : ' vulnerabilities are') + ' still open (' + names + '). Each new fix uses its test feedback from loop ' + (n - 1) + '.',
  });
}
// No loops left: what is still open is reported unresolved.
function loopsUsedUp(s, run, exp, open) {
  open.forEach((x) => { x.status = 'unresolved'; });
  const n = maxLoops(exp);
  addEvent(s, run, {
    title: exp.method === 'single' ? 'Single pass finished' : 'Repair loops used up', short: open.length + ' unresolved',
    detail: (exp.method === 'single' ? 'The single repair pass is done. ' : 'All ' + n + (n === 1 ? ' loop is' : ' loops are') + ' used. ')
      + 'Still open: ' + open.map((x) => lc(x.kind)).join(', ') + '. Evidence saved for the report.',
  });
}

function startFix(s, run, exp, f) {
  const v = VULNS[f.key];
  const attempt = f.attempts + 1;
  const prev = s.patches.filter((p) => p.findingId === f.id).sort((a, b) => b.attempt - a.attempt)[0];
  const g = latestGuidance(s, run.id);
  const feedback = [];
  let boost = 0, detail = '';
  if (f.reviewComment && !f.reviewUsed) {
    feedback.push('Using reviewer feedback: “' + f.reviewComment + '”');
    detail = 'Using reviewer feedback on pull request: ' + f.reviewComment;
    boost += 0.15; f.reviewUsed = true;
  } else if (prev && prev.stage === 'failed') {
    feedback.push('Using feedback from validate attempt ' + prev.attempt);
    detail = 'Using validation feedback from attempt ' + prev.attempt + ': ' + (prev.failNote || 'fix what the checks reported') + '.';
  }
  if (g && prev && g.n > (prev.guidanceN || 1)) { feedback.push('Using repair guidance version ' + g.n); boost += 0.1; }
  if (!detail) detail = 'Writing a fix for the ' + lc(v.kind) + ' at ' + v.endpoint + '.';
  f.attempts = attempt; f.status = 'repairing'; run.focusId = f.id;
  const diff = v.diffs[Math.min(attempt - 1, v.diffs.length - 1)];
  const p = {
    id: nid(s, 'p'), runId: run.id, findingId: f.id, attempt, file: v.file, diff,
    added: diff.filter((l) => l[0] === '+').length, removed: diff.filter((l) => l[0] === '-').length,
    summary: v.fixSummary, feedback, boost, guidanceN: g ? g.n : 1, stage: 'fixing', loop: run.loop || 1,
    fixMs: 0, fixTokens: 0, valMs: 0, valTokens: 0, checks: null, failNote: '',
  };
  s.patches.push(p);
  const ev = addEvent(s, run, { team: 'blue', findingId: f.id, title: 'Started fix attempt ' + attempt, short: 'Fix attempt ' + attempt + ' started', detail, meta: 'In progress' });
  run.step = {
    kind: 'fix', team: 'blue', findingId: f.id, patchId: p.id, eventId: ev.id, el: 0, used: 0,
    dur: Math.round(between(run.seed, 'xd' + f.idx + '.' + attempt, 12, 25) * MIN),
    tokens: round100(between(run.seed, 'xt' + f.idx + '.' + attempt, 8000, 14000) * tokenFactor(s, exp, 'blue', run)),
  };
  // Chapter 3: a cloud model can hit its usage limit. Some simulated runs do, once, during their first fix.
  const blue = modelOf(s, pickOf(run, exp, 'blue').id);
  const smaller = blue && blue.downgradeTo && modelOf(s, blue.downgradeTo);
  if (!run.capPlanned && smaller && smaller.enabled && rand(run.seed, 'cap') < 0.35) {
    run.capPlanned = true;
    run.step.capAt = between(run.seed, 'capat', 0.3, 0.8);
  }
}

function progress(s, run, exp, use) {
  const st = run.step;
  st.el += use; run.simMs += use;
  const target = st.dur > 0 ? Math.round(st.tokens * Math.min(1, st.el / st.dur)) : st.tokens;
  const delta = Math.max(0, target - st.used);
  st.used += delta;
  const p = st.patchId && s.patches.find((x) => x.id === st.patchId);
  if (p && st.kind === 'fix') { p.fixMs += use; p.fixTokens += delta; }
  if (p && st.kind === 'validate') { p.valMs += use; p.valTokens += delta; }
  const f = st.findingId && s.findings.find((x) => x.id === st.findingId);
  if (!f) return;
  f.timeMs += use;
  f.usage[st.team] = (f.usage[st.team] || 0) + delta;
  // Token budgets are for the whole run (Chapter 3, 3.3.6 and 3.4.3): each team's budget and the total
  // accumulate across every vulnerability. Repair time stays per vulnerability.
  const used = runTokens(s, run);
  const tokLim = Number(exp.limits.tokens[st.team]) || Infinity;
  if (used[st.team] >= tokLim) { f.usage[st.team] -= used[st.team] - tokLim; stopRun(s, run, exp, { kind: 'tokens', team: st.team, f }); return; }
  const totalLim = Number(exp.limits.totalTokens) || Infinity;
  if (used.total >= totalLim) { f.usage[st.team] -= used.total - totalLim; stopRun(s, run, exp, { kind: 'total', f }); return; }
  const tLim = limitMs(exp.limits);
  if (tLim > 0 && f.timeMs >= tLim) { f.timeMs = tLim; stopRun(s, run, exp, { kind: 'time', f }); return; }
  if (st.capAt && st.el >= st.dur * st.capAt) usageLimit(s, run, exp, f);
}

// Tokens each team (and all together) has used so far in the run.
export function runTokens(s, run) {
  const out = { red: 0, blue: 0, validation: 0, total: 0 };
  s.findings.forEach((x) => {
    if (x.runId !== run.id) return;
    ['red', 'blue', 'validation'].forEach((t) => { out[t] += x.usage[t] || 0; out.total += x.usage[t] || 0; });
  });
  return out;
}

// The team's model reported its usage limit part-way through a step. The interrupted call is recorded
// (flagged usage_limit) and the step starts again: with the smaller model, or the same one if you say so.
function usageLimit(s, run, exp, f) {
  const st = run.step;
  const from = modelOf(s, pickOf(run, exp, st.team).id);
  const to = modelOf(s, from.downgradeTo);
  st.capAt = null;
  recordUsage(s, run, exp, st, 'usage_limit');
  st.el = 0; st.used = 0;
  addEvent(s, run, {
    findingId: f.id, title: 'Usage limit reached', short: from.name + ' usage limit',
    detail: from.name + ' reported that its usage limit was reached while the ' + TEAM_NAME[st.team].toLowerCase() + ' was working on ' + lc(f.kind) + '. The call was recorded and flagged.',
  });
  if (exp.ask) {
    run.status = 'approval';
    run.pendingDowngrade = { team: st.team, from: from.id, to: to.id, reason: 'Usage limit reached', requestedAt: clock(run) };
    addEvent(s, run, { findingId: f.id, title: 'Needs your approval', short: 'Approve model switch', detail: 'Switch the ' + TEAM_NAME[st.team].toLowerCase() + ' from ' + from.name + ' to ' + to.name + '? The run waits for your answer.' });
  } else {
    switchModel(s, run, st.team, from, to, false);
  }
}
function switchModel(s, run, team, from, to, byUser) {
  run.teamModels = Object.assign({}, run.teamModels, { [team]: to.id });
  run.downgrades = (run.downgrades || []).concat({ team, from: from.id, to: to.id, at: clock(run), approved_by_user: byUser });
  addEvent(s, run, {
    team: byUser ? 'you' : 'system', title: 'Model switched', short: TEAM_NAME[team] + ' now uses ' + to.name,
    detail: TEAM_NAME[team] + ' switched from ' + from.name + ' to ' + to.name + (byUser ? ' with your approval' : ' automatically') + '. The interrupted step starts again. The switch is saved in the run’s configuration record.',
  });
}
// Your answer to a pending model switch. decision: approve | retry | stop
export function decideDowngrade(s, runId, decision, now) {
  const run = s.runs.find((r) => r.id === runId);
  if (!run || run.status !== 'approval' || !run.pendingDowngrade) return;
  const pd = run.pendingDowngrade;
  const at = catchUp(run, now || Date.now());
  run.approvalWaitMs = (run.approvalWaitMs || 0) + Math.max(0, at - pd.requestedAt);
  run.pendingDowngrade = null;
  const from = modelOf(s, pd.from), to = modelOf(s, pd.to);
  if (decision === 'stop') {
    addEvent(s, run, { team: 'you', title: 'Switch declined', short: 'Switch declined', detail: 'You chose to stop instead of switching to ' + to.name + '.' });
    return stopByUser(s, runId, at);
  }
  run.status = 'active';
  if (decision === 'retry') addEvent(s, run, { team: 'you', title: 'Trying the same model again', short: 'Kept ' + from.name, detail: 'Kept ' + from.name + ' for the ' + TEAM_NAME[pd.team].toLowerCase() + '. The interrupted step starts again.' });
  else switchModel(s, run, pd.team, from, to, true);
}

function completeStep(s, run, exp) {
  const st = run.step;
  run.step = null;
  recordUsage(s, run, exp, st);
  const f = st.findingId ? s.findings.find((x) => x.id === st.findingId) : null;
  const p = st.patchId ? s.patches.find((x) => x.id === st.patchId) : null;

  if (st.kind === 'preflight') {
    const off = TEAMS.map((t) => [t, modelOf(s, exp.models[t].id)]).filter(([, m]) => !m || !m.enabled);
    if (off.length) {
      const [t, m] = off[0];
      const why = (m ? m.name + ' is switched off in Settings' : 'model not found') + ' (' + TEAM_NAME[t].toLowerCase() + ')';
      run.preflight = { status: 'failed', ms: st.el, lines: [['Isolated runner ready', ''], ['Protected test suites loaded', ''], ['✗ Model access: ' + why, 'bad']] };
      addEvent(s, run, { title: 'Preflight failed', short: 'Preflight failed', detail: 'Model access check failed: ' + why + '. Nothing was attacked or changed.', meta: fmtDur(st.el) });
      return finishRun(s, run, exp, 'failed', 'Preflight failed');
    }
    run.preflight = { status: 'done', ms: st.el, lines: PREFLIGHT_OK.map((t) => [t, '']) };
    addEvent(s, run, { title: 'Preflight passed', short: 'Preflight passed', detail: 'Isolated runner, protected test suites, model access for all three teams and Git access checked.', meta: fmtDur(st.el) });
    run.phase = 'find';
    return;
  }

  if (st.kind === 'find') {
    const v = VULNS[f.key];
    f.status = 'queued'; f.find = { ms: st.el, tokens: st.used }; f.foundAt = clock(run);
    run.foundCount++;
    addEvent(s, run, {
      team: 'red', findingId: f.id, title: 'Confirmed ' + lc(v.kind), short: v.kind + ' confirmed',
      detail: v.exploit + ' Exploit reproduced and evidence saved.', meta: fmtNum(st.used) + ' tokens · ' + fmtDur(st.el),
      action: { kind: 'evidence', id: f.id },
    });
    return;
  }

  if (st.kind === 'fix') {
    p.stage = 'validating';
    const startEv = s.events.find((e) => e.id === st.eventId);
    if (startEv) startEv.meta = '';
    addEvent(s, run, {
      team: 'blue', findingId: f.id, title: 'Proposed fix attempt ' + p.attempt, short: 'Fix attempt ' + p.attempt + ' proposed',
      detail: p.summary + ' 1 file changed: ' + p.file + '.', meta: fmtNum(p.fixTokens) + ' tokens · ' + fmtDur(p.fixMs),
      action: { kind: 'diff', id: p.id },
    });
    run.step = {
      kind: 'validate', team: 'validation', findingId: f.id, patchId: p.id, el: 0, used: 0,
      dur: Math.round(between(run.seed, 'vd' + f.idx + '.' + p.attempt, 7, 12) * MIN),
      tokens: round100(between(run.seed, 'vt' + f.idx + '.' + p.attempt, 4000, 7000) * tokenFactor(s, exp, 'validation', run)),
    };
    return;
  }

  if (st.kind === 'validate') {
    const v = VULNS[f.key];
    const pick = pickOf(run, exp, 'blue');
    const blue = modelOf(s, pick.id);
    const chance = clamp((SKILL[pick.id] ?? 0.5) + (blue && blue.local ? 0 : (EFFORT_BONUS[pick.effort] || 0)) + 0.12 * (p.attempt - 1) + (p.boost || 0), 0.05, 0.95);
    const key = f.idx + '.' + p.attempt;
    const forced = run.force && run.force.pass && run.force.pass[key];
    const pass = forced !== undefined ? forced : rand(run.seed, 'pass' + key) < chance;
    const failKind = pass ? null : (rand(run.seed, 'fk' + key) < 0.7 ? 'functional' : 'variant');
    p.checks = {
      original: true,
      variants: v.variants.map((x, i) => ({ name: x, blocked: !(failKind === 'variant' && i === v.variants.length - 1) })),
      functional: v.functional.map((n) => ({ name: n, passed: !(failKind === 'functional' && n === v.failCheck) })),
      heldOut: { passed: failKind === 'functional' ? HELD_OUT_TOTAL - 1 : HELD_OUT_TOTAL, total: HELD_OUT_TOTAL },
    };
    p.stage = pass ? 'passed' : 'failed';
    p.failNote = failKind === 'functional' ? 'keep “' + v.failCheck + '” working' : failKind === 'variant' ? 'also block ' + v.variants[v.variants.length - 1] : '';
    addEvent(s, run, {
      team: 'validation', findingId: f.id, title: 'Fix attempt ' + p.attempt + (pass ? ' passed' : ' failed'), short: 'Fix attempt ' + p.attempt + (pass ? ' passed' : ' failed'),
      detail: pass ? 'Original exploit and ' + v.variants.length + ' new variants blocked. All functional and held-out checks passed.'
        : failKind === 'functional' ? 'Original exploit and new variants blocked. Functional check “' + lc(v.failCheck) + '” failed.'
          : 'Original exploit blocked, but 1 of ' + v.variants.length + ' new variants still got through.',
      meta: fmtNum(p.valTokens) + ' tokens · ' + fmtDur(p.valMs),
      action: { kind: 'tests', id: p.id },
    });
    if (pass) { openPr(s, run, f, p); f.status = 'awaiting'; return; }
    f.status = 'repairing'; // tried again in the next loop, if there is one
    return;
  }

  if (st.kind === 'final') {
    const fs = runFindings(s, run);
    const repaired = fs.filter((x) => x.status === 'awaiting' || x.status === 'fixed').length;
    run.final = { ms: st.el, heldOut: { passed: HELD_OUT_TOTAL, total: HELD_OUT_TOTAL } };
    addEvent(s, run, {
      title: 'Final evaluation finished', short: 'Run finished',
      detail: repaired + ' of ' + fs.length + ' findings repaired. All ' + HELD_OUT_TOTAL + ' held-out checks passed on the merged code.', meta: fmtDur(st.el),
    });
    finishRun(s, run, exp, 'completed', '');
  }
}

function openPr(s, run, f, p) {
  const v = VULNS[f.key];
  const pr = {
    id: nid(s, 'pr'), number: ++s.prSeq, runId: run.id, findingId: f.id, patchId: p.id,
    branch: (s.settings.branchPrefix || '') + 'fix-' + v.slug + (p.attempt > 1 ? '-v' + p.attempt : ''),
    title: 'Fix ' + lc(v.kind) + ' in ' + v.endpoint, status: 'open', openedAt: clock(run), closedAt: null, comment: '',
  };
  s.prs.push(pr);
  addEvent(s, run, {
    findingId: f.id, title: 'Pull request opened', short: 'Pull request opened',
    detail: 'Branch ' + pr.branch + ' with test evidence attached. Waiting for approval before merge.', action: { kind: 'pr', id: pr.id },
  });
}

function stopRun(s, run, exp, why) {
  const f = why.f;
  const note = why.kind === 'tokens' ? 'Token limit reached' : why.kind === 'total' ? 'Total token budget reached' : 'Time limit reached';
  s.patches.filter((p) => p.runId === run.id && (p.stage === 'fixing' || p.stage === 'validating')).forEach((p) => { p.stage = 'stopped'; });
  const open = runFindings(s, run).filter((x) => x.status !== 'awaiting' && x.status !== 'fixed');
  open.forEach((x) => { x.status = 'unresolved'; });
  const ev = s.events.find((e) => run.step && e.id === run.step.eventId);
  if (ev) ev.meta = '';
  if (run.step) recordUsage(s, run, exp, run.step, why.kind === 'tokens' ? 'over_budget' : '');
  run.step = null;
  run.unresolved = open.map((x) => x.id);
  const reason = why.kind === 'tokens'
    ? TEAM_NAME[why.team] + ' used all ' + fmtNum(exp.limits.tokens[why.team]) + ' tokens allowed for this run (while working on ' + lc(f.kind) + ').'
    : why.kind === 'total'
      ? 'All teams together used the ' + fmtNum(exp.limits.totalTokens) + '-token total budget for this run (while working on ' + lc(f.kind) + ').'
      : 'Repair time for ' + lc(f.kind) + ' reached the ' + limitText(exp.limits.time, exp.limits.unit) + ' limit.';
  addEvent(s, run, {
    findingId: f.id, title: 'Run stopped: ' + note.toLowerCase(), short: note,
    detail: reason + (open.length ? ' Unresolved: ' + open.map((x) => lc(x.kind)).join(', ') + '.' : '') + ' Evidence saved.',
  });
  finishRun(s, run, exp, 'stopped', note);
}

function finishRun(s, run, exp, status, note) {
  run.status = status; run.statusNote = note; run.phase = 'done'; run.step = null;
  run.finishedAt = clock(run);
  startNextQueued(s, exp, run.finishedAt);
}

/* ---------- controls ---------- */
export function pauseRun(s, runId, now) {
  const run = s.runs.find((r) => r.id === runId);
  if (!run || run.status !== 'active') return;
  catchUp(run, now || Date.now());
  run.status = 'paused';
  addEvent(s, run, { team: 'you', title: 'Run paused', short: 'Run paused', detail: 'The clock is stopped. No tokens are used while paused.' });
}
export function resumeRun(s, runId, now) {
  const run = s.runs.find((r) => r.id === runId);
  if (!run || run.status !== 'paused') return;
  catchUp(run, now || Date.now());
  run.status = 'active';
  addEvent(s, run, { team: 'you', title: 'Run resumed', short: 'Run resumed', detail: 'The clock is running again.' });
}
// "Stop run": end now, keep everything recorded, report open findings as unresolved.
export function stopByUser(s, runId, now) {
  const run = s.runs.find((r) => r.id === runId);
  if (!run || !['active', 'paused', 'queued', 'review', 'approval'].includes(run.status)) return;
  run.pendingDowngrade = null;
  const exp = expOf(s, run);
  if (run.status === 'queued') { run.status = 'stopped'; run.statusNote = 'Stopped by you'; run.phase = 'done'; run.finishedAt = now; return; }
  catchUp(run, now || Date.now());
  if (run.step) { recordUsage(s, run, exp, run.step, ''); const ev = s.events.find((e) => e.id === run.step.eventId); if (ev) ev.meta = ''; }
  s.patches.filter((p) => p.runId === run.id && (p.stage === 'fixing' || p.stage === 'validating')).forEach((p) => { p.stage = 'stopped'; });
  const open = runFindings(s, run).filter((x) => !['awaiting', 'fixed'].includes(x.status));
  open.forEach((x) => { x.status = 'unresolved'; });
  run.step = null;
  run.unresolved = open.map((x) => x.id);
  addEvent(s, run, { team: 'you', title: 'Run stopped', short: 'Run stopped', detail: 'Stopped from the dashboard. Everything recorded so far is saved' + (open.length ? '; unresolved: ' + open.map((x) => lc(x.kind)).join(', ') : '') + '.' });
  finishRun(s, run, exp, 'stopped', 'Stopped by you');
}

export function startQueuedRun(s, runId, now) {
  const run = s.runs.find((r) => r.id === runId);
  if (!run || run.status !== 'queued') return;
  startRun(s, run, now);
}

// Human review of a pull request. decision: 'approve' | 'changes'.
export function reviewPr(s, prId, decision, comment, now) {
  const pr = s.prs.find((x) => x.id === prId);
  if (!pr || pr.status !== 'open') return;
  const run = s.runs.find((r) => r.id === pr.runId);
  const exp = expOf(s, run);
  const f = s.findings.find((x) => x.id === pr.findingId);
  const at = catchUp(run, now);
  pr.closedAt = at;
  if (decision === 'approve') {
    pr.status = 'merged';
    f.status = 'fixed';
    addEvent(s, run, { at, team: 'you', findingId: f.id, title: 'Approved and merged pull request #' + pr.number, short: 'Pull request merged', detail: pr.branch + ' merged into main after human review.', action: { kind: 'pr', id: pr.id } });
  } else {
    const text = String(comment || '').trim();
    pr.status = 'changes'; pr.comment = text;
    const g = latestGuidance(s, run.id);
    const n = g ? g.n + 1 : 1;
    s.guidance.push({
      id: nid(s, 'g'), runId: run.id, n, title: text.split('\n')[0].slice(0, 70), text: (g ? g.text : DEFAULT_GUIDANCE) + '\n\n' + text,
      at, source: 'reviewer', findingId: f.id, prNumber: pr.number,
    });
    addEvent(s, run, { at, team: 'you', findingId: f.id, title: 'Requested changes on pull request #' + pr.number, short: 'Changes requested', detail: text + ' Saved as repair guidance version ' + n + '.', action: { kind: 'pr', id: pr.id } });
    f.reviewComment = text; f.reviewUsed = false; f.reviews = (f.reviews || 0) + 1;
    const ended = run.status === 'completed' || run.status === 'stopped' || run.status === 'failed';
    if (ended) {
      f.status = 'unresolved';
      addEvent(s, run, { at, findingId: f.id, title: 'Repair budget used up', short: lc(f.kind) + ' unresolved', detail: 'The run has already ended, so ' + lc(f.kind) + ' is reported unresolved.' });
    } else {
      f.status = 'repairing'; // fixed again in this loop if it has not had its fix yet, else in the next loop; none left = unresolved
    }
  }
  if (run.status === 'review') { run.status = 'active'; run.phase = 'repair'; }
}

/* ---------- seeding helper: run a simulation to the end, approving every pull request ---------- */
export function simulateToEnd(s, runIds) {
  for (let i = 0; i < 2000; i++) {
    const runs = s.runs.filter((r) => runIds.includes(r.id));
    if (runs.every((r) => r.status === 'completed' || r.status === 'stopped' || r.status === 'failed')) return;
    runs.filter((r) => r.status === 'approval').forEach((r) => decideDowngrade(s, r.id, 'approve', clock(r)));
    runs.filter((r) => r.status === 'review').forEach((r) => {
      s.prs.filter((p) => p.runId === r.id && p.status === 'open').forEach((p) => reviewPr(s, p.id, 'approve', '', clock(r)));
    });
    advance(s, 5 * MIN);
  }
}
