// Derived values read by the pages: labels, counts, per-run job lists and results metrics.
import { VULNS, EFFORT_LABEL } from '../api/catalog.js';
import { maxAttempts, lc, pickOf, runTokens } from '../api/simulator.js';
import { TEAMS, TEAM } from '../theme.js';
import { fmtWhen } from '../format.js';

export const getRun = (s, id) => s.runs.find((r) => r.id === id) || null;
export const getExp = (s, run) => (run ? s.experiments.find((e) => e.id === run.expId) : null);
export const getModel = (s, id) => s.models.find((m) => m.id === id) || null;
export const getFinding = (s, id) => s.findings.find((f) => f.id === id) || null;
export const getPatch = (s, id) => s.patches.find((p) => p.id === id) || null;
export const getPr = (s, id) => s.prs.find((p) => p.id === id) || null;
export const runFindings = (s, runId) => s.findings.filter((f) => f.runId === runId).sort((a, b) => a.idx - b.idx);
export const runEvents = (s, runId) => s.events.filter((e) => e.runId === runId).sort((a, b) => b.at - a.at || idNum(b.id) - idNum(a.id));
export const runGuidance = (s, runId) => s.guidance.filter((g) => g.runId === runId).sort((a, b) => b.n - a.n);
const idNum = (id) => Number(String(id).replace(/\D/g, '')) || 0;
export const isFinished = (r) => r.status === 'completed' || r.status === 'stopped' || r.status === 'failed';
export { maxAttempts, lc, pickOf, runTokens };
// Chapter 3: the repair-rate target, checked over at least three repetitions.
export const REPAIR_TARGET = 0.7;
export const MIN_REPETITIONS = 3;

export const runTitle = (s, run) => 'Run ' + run.index + ' of ' + (getExp(s, run) || { nRuns: '?' }).nRuns;
export const runFullName = (s, run) => (getExp(s, run) || {}).name + ' · ' + runTitle(s, run);

// Status of a run: text, label tone, which Runs tab it belongs to, and its icon.
export function runStatus(run) {
  switch (run.status) {
    case 'active': return { text: 'In progress', tone: 'attention', tab: 'active', icon: 'active', bg: '#9A6700' };
    case 'paused': return { text: 'Paused', tone: 'default', tab: 'active', icon: 'paused', bg: '#59636E' };
    case 'review': return { text: 'Awaiting review', tone: 'attention', tab: 'active', icon: 'active', bg: '#9A6700' };
    case 'approval': return { text: 'Needs approval', tone: 'attention', tab: 'active', icon: 'paused', bg: '#9A6700' };
    case 'queued': return { text: 'Queued', tone: 'default', tab: 'active', icon: 'queued', bg: '#59636E' };
    case 'completed': return { text: 'Completed', tone: 'success', tab: 'completed', icon: 'done', bg: '#1A7F37' };
    case 'stopped': return { text: run.statusNote || 'Limit reached', tone: 'attention', tab: 'completed', icon: 'stopped', bg: '#9A6700' };
    default: return { text: run.statusNote || 'Failed', tone: 'danger', tab: 'failed', icon: 'failed', bg: '#D1242F' };
  }
}
export function runWhen(run) {
  if (run.status === 'queued') return 'not started';
  if (run.status === 'completed') return 'finished ' + fmtWhen(run.finishedAt);
  if (run.status === 'stopped') return 'stopped ' + fmtWhen(run.finishedAt);
  if (run.status === 'failed') return 'failed ' + fmtWhen(run.finishedAt);
  return 'started ' + fmtWhen(run.startedAt);
}

export const FINDING_STATUS = {
  confirming: ['Confirming', 'accent'], queued: ['Queued', 'default'], repairing: ['Repairing', 'accent'],
  awaiting: ['Awaiting review', 'attention'], fixed: ['Fixed', 'success'], unresolved: ['Unresolved', 'danger'],
  not_confirmed: ['Not reproducible', 'default'],
};
const COUNTED = (f) => f.status !== 'confirming' && f.status !== 'not_confirmed';
// Descriptive text for a finding: on the record (backend runs) or from the sample catalogue (demo).
export const findingInfo = (f) => (f && (f.info || VULNS[f.key])) || { exploit: '', confirmLines: [], variants: [], request: '', response: '' };
// A team's token limit for the whole run, or null when nothing limits it.
export const teamLimit = (exp, team) => { const n = Number(exp && exp.limits && exp.limits.tokens && exp.limits.tokens[team]); return n > 0 ? n : null; };

/* ---------- model settings (Chapter 3, 3.4.2) ----------
   Codex and Claude Code models: reasoning effort (Extra High to start). Local Qwen and DeepSeek models and GLM:
   temperature, top-p and top-k (null = the model's own default). The model holds the Chapter 3 values; a run's
   pick holds what the researcher chose: { id, effort, params, think }. */
const pv = (v) => (v == null || v === '' ? 'default' : String(v));
export function paramsText(p, think) {
  if (!p) return '';
  if ([p.temperature, p.top_p, p.top_k].every((v) => v == null || v === '')) return (think ? 'Thinking · ' : '') + 'All settings default';
  return (think ? 'Thinking · ' : '') + 'Temp ' + pv(p.temperature) + ' · top-p ' + pv(p.top_p) + ' · top-k ' + pv(p.top_k);
}
export function settingsText(m, pick) {
  if (!m) return '';
  if (m.params) {
    const p = (pick && pick.params) || m.params;
    const think = pick && pick.think != null ? pick.think : !!m.think;
    return paramsText(p, think) + (m.settingsNote && !settingsChanged(m, pick) ? ' (' + m.settingsNote + ')' : '');
  }
  if (m.local) return m.sampling || 'Fixed sampling settings';
  const effort = (pick && pick.effort) || m.effort;
  return effort ? (EFFORT_LABEL[effort] || effort) + ' effort' : m.sampling || 'Default settings';
}
// The editable values for a model, starting from its Chapter 3 settings.
export const defaultSettings = (m) => ({
  modelId: m.id, effort: m.effort || null,
  temperature: m.params ? m.params.temperature : null, top_p: m.params ? m.params.top_p : null, top_k: m.params ? m.params.top_k : null,
  think: !!m.think,
});
const nullable = (v) => (v === '' || v == null ? null : Number(v));
// What a run records for a team: the model and the settings chosen for it.
export function pickFromSettings(m, st) {
  const v = st || defaultSettings(m);
  return {
    id: m.id, effort: m.effort ? v.effort || m.effort : null,
    params: m.params ? { temperature: nullable(v.temperature), top_p: nullable(v.top_p), top_k: nullable(v.top_k) } : undefined,
    think: m.canThink ? !!v.think : undefined,
  };
}
// True when a pick differs from the model's Chapter 3 settings.
export function settingsChanged(m, pick) {
  if (!m || !pick) return false;
  if (m.effort && pick.effort && pick.effort !== m.effort) return true;
  if (m.params && pick.params) return ['temperature', 'top_p', 'top_k'].some((k) => nullable(pick.params[k]) !== nullable(m.params[k]));
  return !!(m.canThink && pick.think != null && !!pick.think !== !!m.think);
}
// A message when an edited value is out of range, else ''.
export function settingsError(m, st) {
  if (!m || !st || !m.params) return '';
  const t = st.temperature, p = st.top_p, k = st.top_k;
  const bad = (v, ok) => v !== '' && v != null && !(isFinite(Number(v)) && ok(Number(v)));
  if (bad(t, (x) => x >= 0 && x <= 2)) return 'Temperature must be between 0 and 2';
  if (bad(p, (x) => x > 0 && x <= 1)) return 'Top-p must be above 0 and at most 1';
  if (bad(k, (x) => x >= 1 && Math.floor(x) === x)) return 'Top-k must be a whole number of 1 or more';
  return '';
}
// "GPT-6 Sol · Codex CLI · Extra high effort"
export function modelLine(s, pick) {
  const m = getModel(s, pick.id);
  if (!m) return 'Unknown model';
  return m.name + ' · ' + m.via + ' · ' + (m.local ? 'Local' : settingsText(m, pick));
}
export const modelNote = (s, pick) => { const m = getModel(s, pick.id); return !m ? '' : m.local ? 'Local' : settingsText(m, pick); };

// Runs list ordering: newest experiment first; inside it, unfinished runs by number, then finished runs newest first.
export function sortedRuns(s) {
  const created = (id) => (s.experiments.find((e) => e.id === id) || {}).createdAt || 0;
  return s.runs.slice().sort((a, b) => {
    if (a.expId !== b.expId) return created(b.expId) - created(a.expId);
    const fa = isFinished(a), fb = isFinished(b);
    if (fa !== fb) return fa ? 1 : -1;
    if (fa) return (b.finishedAt || 0) - (a.finishedAt || 0);
    return a.index - b.index;
  });
}

export function runCounts(s, run) {
  const fs = runFindings(s, run.id).filter(COUNTED);
  return {
    found: fs.length,
    fixed: fs.filter((f) => f.status === 'awaiting' || f.status === 'fixed').length,
    toReview: s.prs.filter((p) => p.runId === run.id && p.status === 'open').length,
  };
}

/* ---------- results (brief step 8) ---------- */
export function runMetrics(s, run) {
  const exp = getExp(s, run);
  const all = runFindings(s, run.id);
  const fs = all.filter(COUNTED);
  const validated = s.patches.filter((p) => p.runId === run.id && p.checks);
  const repaired = fs.filter((f) => f.status === 'awaiting' || f.status === 'fixed').length;
  let fTotal = 0, fPassed = 0, regressions = 0;
  validated.forEach((p) => {
    p.checks.functional.forEach((c) => { fTotal++; if (c.passed) fPassed++; });
    if (p.checks.functional.some((c) => !c.passed)) regressions++;
  });
  const tokens = { red: 0, blue: 0, validation: 0 };
  all.forEach((f) => TEAMS.forEach((t) => { tokens[t] += f.usage[t] || 0; }));
  const total = tokens.red + tokens.blue + tokens.validation;
  const cost = TEAMS.reduce((acc, t) => { const m = getModel(s, exp.models[t].id); return acc + (tokens[t] * ((m && m.price) || 0)) / 1e6; }, 0);
  const sum = run.summary; // the backend's own measures (Chapter 3, section 3.5), when connected
  if (sum) {
    const b = sum.unnecessary_blocking_after || null;
    return {
      findings: fs.length, repaired: repaired, merged: sum.merged_repairs != null ? sum.merged_repairs : fs.filter((f) => f.status === 'fixed').length,
      unresolved: fs.filter((f) => f.status === 'unresolved').length,
      repairRate: sum.repair_rate, functionalRate: sum.functional_pass_rate_after, regressions: (sum.functional_regressions || []).length,
      validations: validated.length, timeMs: (sum.active_seconds || 0) * 1000, tokens: sum.total_tokens || total, tokensByTeam: tokens, cost: sum.cost_usd != null ? sum.cost_usd : cost,
      attackBefore: sum.attack_success_before, attackAfter: sum.attack_success_after,
      blocking: b ? { rate: b.rate, policies: b.policies, affected: b.affected || [], unaffected: b.unaffected || [], unresolved: b.unresolved || [], provisional: !!b.provisional, newly: sum.newly_blocked || [] } : null,
      newWeaknesses: (sum.new_weaknesses || []).length, finalEvalMs: (sum.final_evaluation_seconds || 0) * 1000,
      humanWaitMs: (sum.human_wait_seconds || 0) * 1000, approvalWaitMs: (sum.approval_wait_seconds || 0) * 1000,
      tokensPerRepair: sum.tokens_per_repair, final: true,
    };
  }
  // Demo: the same measures from the simulation. Every confirmed exploit worked before repair; after repair,
  // the ones without a merged fix still work. Blocking is judged per policy on the fixes that passed validation.
  const merged = fs.filter((f) => f.status === 'fixed').length;
  const passed = validated.filter((p) => p.stage === 'passed');
  const policies = {};
  passed.forEach((p) => p.checks.functional.forEach((c) => { policies[c.name] = policies[c.name] || !c.passed; }));
  const names = Object.keys(policies);
  const affected = names.filter((n) => policies[n]);
  const prs = s.prs.filter((p) => p.runId === run.id && p.closedAt);
  const fin = run.final ? run.final.ms : run.step && run.step.kind === 'final' ? run.step.el : 0;
  return {
    findings: fs.length, repaired, merged,
    unresolved: fs.filter((f) => f.status === 'unresolved').length,
    repairRate: fs.length ? repaired / fs.length : null,
    functionalRate: fTotal ? fPassed / fTotal : null,
    regressions, validations: validated.length, timeMs: run.simMs || 0, tokens: total, tokensByTeam: tokens, cost,
    attackBefore: fs.length ? 1 : null, attackAfter: fs.length ? (fs.length - merged) / fs.length : null,
    blocking: names.length ? { rate: affected.length / names.length, policies: names.length, affected, unaffected: names.filter((n) => !policies[n]), unresolved: [], provisional: !isFinished(run), newly: affected } : null,
    newWeaknesses: 0, finalEvalMs: fin, humanWaitMs: prs.reduce((a, p) => a + Math.max(0, p.closedAt - p.openedAt), 0),
    approvalWaitMs: run.approvalWaitMs || 0, tokensPerRepair: repaired ? total / repaired : null, final: isFinished(run),
  };
}

function average(list, key) {
  const vals = list.map((m) => m[key]).filter((x) => x != null && !isNaN(x));
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}
// Population standard deviation across runs (as the backend's /api/experiments/summary reports it).
function spread(list, key) {
  const vals = list.map((m) => m[key]).filter((x) => x != null && !isNaN(x));
  if (vals.length < 2) return vals.length ? 0 : null;
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  return Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length);
}
export function summarise(s, runs) {
  const ms = runs.map((r) => runMetrics(s, r));
  return {
    n: runs.length,
    repairRate: average(ms, 'repairRate'), repairSd: spread(ms, 'repairRate'), functionalRate: average(ms, 'functionalRate'), regressions: average(ms, 'regressions'),
    timeMs: average(ms, 'timeMs'), tokens: average(ms, 'tokens'), tokensSd: spread(ms, 'tokens'), cost: average(ms, 'cost'),
    blockingRate: average(ms.map((m) => ({ b: m.blocking ? m.blocking.rate : null })), 'b'), attackAfter: average(ms, 'attackAfter'),
  };
}
export const expSummary = (s, exp) => summarise(s, s.runs.filter((r) => r.expId === exp.id && (r.status === 'completed' || r.status === 'stopped')));
export function methodComparison(s) {
  return ['single', 'iterative'].map((method) => {
    const exps = s.experiments.filter((e) => e.method === method).map((e) => e.id);
    const runs = s.runs.filter((r) => exps.includes(r.expId));
    const done = runs.filter((r) => r.status === 'completed' || r.status === 'stopped');
    return Object.assign({ method, label: method === 'single' ? 'Single-pass AI' : 'Iterative AI repair', running: runs.filter((r) => !isFinished(r)).length }, summarise(s, done));
  });
}

/* ---------- Run overview: the steps for one finding ---------- */
const checkLines = (p) => {
  const c = p.checks;
  const lines = [['✓ Original exploit blocked', 'ok']];
  const blocked = c.variants.filter((x) => x.blocked).length;
  lines.push(blocked === c.variants.length ? ['✓ ' + blocked + ' new exploit variants blocked', 'ok'] : ['✗ ' + (c.variants.length - blocked) + ' of ' + c.variants.length + ' new exploit variants got through', 'bad']);
  const failed = c.functional.filter((x) => !x.passed);
  if (failed.length) failed.forEach((x) => lines.push(['✗ Functional check: ' + lc(x.name), 'bad']));
  else lines.push(['✓ All ' + c.functional.length + ' functional checks passed', 'ok']);
  return lines;
};

export function jobsFor(s, run, f) {
  const exp = getExp(s, run);
  const st = run.step;
  const ended = isFinished(run);
  const jobs = [];
  const push = (key, name, owner, status, ms, lines) => jobs.push({ key, name, owner, status, ms, lines });

  if (st && st.kind === 'preflight') push('pf', 'Preflight', 'System', 'active', st.el, [['Checking the isolated runner, test suites, model access and Git', '']]);
  else if (run.preflight) push('pf', 'Preflight', 'System', run.preflight.status, run.preflight.ms, run.preflight.lines);
  else push('pf', 'Preflight', 'System', 'pending', null, [[run.status === 'queued' ? 'Runs when this run starts' : 'Not run', '']]);
  if (run.preflight && run.preflight.status === 'failed') {
    push('find', 'Find and confirm', 'Red team', 'pending', null, [['Not run: the preflight failed', '']]);
    return jobs;
  }

  if (f) {
    const v = findingInfo(f);
    if (f.status === 'not_confirmed') {
      push('find', 'Find and confirm', 'Red team', 'failed', null, [['Not reproducible on the unpatched application: saved in the test report', '']]);
      return jobs;
    }
    if (f.status === 'confirming' || (f.status === 'unresolved' && !f.find)) {
      const now = st && st.findingId === f.id && st.kind === 'find';
      push('find', 'Find and confirm', 'Red team', now ? 'active' : 'failed', f.timeMs, now ? [['Probing ' + f.endpoint, ''], ['Trying exploit variants', '']] : [['Stopped before the exploit was confirmed', 'bad']]);
    } else {
      push('find', 'Find and confirm', 'Red team', 'done', f.find ? f.find.ms : null, v.confirmLines.map((t) => [t, '']));
    }
  } else {
    const finding = run.phase === 'find' || (st && st.kind === 'find');
    push('find', 'Find and confirm', 'Red team', finding ? 'active' : 'pending', null, [[finding ? 'Scanning for vulnerabilities' : 'Starts after the preflight', '']]);
    push('fix1', 'Fix attempt 1', 'Blue team', 'pending', null, [['Starts once a vulnerability is confirmed', '']]);
    push('val1', 'Validate attempt 1', 'Validation team', 'pending', null, [['Starts when fix attempt 1 is ready', '']]);
    push('review', 'Human review', 'You', 'pending', null, [['A pull request opens once every check passes', '']]);
    return jobs;
  }

  const v = findingInfo(f);
  const patches = s.patches.filter((p) => p.findingId === f.id).sort((a, b) => a.attempt - b.attempt);
  const prs = s.prs.filter((p) => p.findingId === f.id);
  const byYou = /by you/i.test(run.statusNote || '');
  patches.forEach((p) => {
    const n = p.attempt;
    const stoppedInFix = p.stage === 'stopped' && !p.valMs;
    const name = 'Fix attempt ' + n + (p.loop && exp && exp.method !== 'single' ? ' · loop ' + p.loop : '');
    if (p.stage === 'fixing') push('fix' + n, name, 'Blue team', 'active', p.fixMs, p.feedback.map((t) => [t, '']).concat([['Editing ' + p.file, '']]));
    else if (stoppedInFix) push('fix' + n, name, 'Blue team', 'failed', p.fixMs, [[byYou ? 'Stopped by you before the fix was ready' : 'Stopped: a limit was reached before the fix was ready', 'bad']]);
    else push('fix' + n, name, 'Blue team', 'done', p.fixMs, [[p.file + '  +' + p.added + ' −' + p.removed, ''], [v.fixLine || p.summary.replace(/\.$/, ''), '']].concat(p.feedback.map((t) => [t, ''])));

    if (p.stage === 'fixing') push('val' + n, 'Validate attempt ' + n, 'Validation team', 'pending', null, [['Starts when fix attempt ' + n + ' is ready', '']]);
    else if (stoppedInFix) push('val' + n, 'Validate attempt ' + n, 'Validation team', 'pending', null, [['Not run', '']]);
    else if (p.stage === 'validating') push('val' + n, 'Validate attempt ' + n, 'Validation team', 'active', p.valMs, [['Re-running the original exploit', ''], ['Trying ' + (v.variants || []).length + ' new exploit variants', ''], ['Running functional and held-out checks', '']]);
    else if (p.stage === 'stopped') push('val' + n, 'Validate attempt ' + n, 'Validation team', 'failed', p.valMs, [[byYou ? 'Stopped by you before validation finished' : 'Stopped: a limit was reached before validation finished', 'bad']]);
    else push('val' + n, 'Validate attempt ' + n, 'Validation team', p.stage === 'passed' ? 'done' : 'failed', p.valMs, checkLines(p));

    prs.filter((pr) => pr.patchId === p.id).forEach((pr) => {
      if (pr.status === 'open') push('pr' + pr.number, 'Human review', 'You', 'active', null, [['Pull request #' + pr.number + ' is open: ' + pr.branch, ''], ['Waiting for your review', '']], pr);
      else if (pr.status === 'merged') push('pr' + pr.number, 'Human review', 'You', 'done', null, [['Pull request #' + pr.number + ' approved and merged', 'ok']]);
      else push('pr' + pr.number, 'Human review', 'You', 'failed', null, [['Changes requested on pull request #' + pr.number + ': “' + pr.comment + '”', 'bad']]);
      jobs[jobs.length - 1].prId = pr.id;
    });
  });

  const last = patches[patches.length - 1];
  const lastRejected = last && prs.some((pr) => pr.patchId === last.id && pr.status === 'changes');
  const needsMore = !ended && (f.status === 'queued' || (f.status === 'repairing' && (!last || last.stage === 'failed' || lastRejected)));
  if (needsMore) {
    const n = f.attempts + 1;
    const loop = run.loop || 1;
    const next = f.attempts < loop ? loop : loop + 1;
    push('fix' + n, 'Fix attempt ' + n + (next && exp && exp.method !== 'single' ? ' · loop ' + next : ''), 'Blue team', 'pending', null,
      [[n === 1 ? 'Waits for its turn in this loop' : (next && next > loop ? 'Waits for loop ' + next + '; ' : '') + 'will use the feedback from attempt ' + (n - 1), '']]);
    push('val' + n, 'Validate attempt ' + n, 'Validation team', 'pending', null, [['Starts when fix attempt ' + n + ' is ready', '']]);
  }
  if (!prs.some((pr) => pr.status === 'open' || pr.status === 'merged')) {
    push('review', 'Human review', 'You', 'pending', null, [[f.status === 'unresolved' ? 'Not reached: ' + lc(f.kind) + ' is unresolved' : 'A pull request opens once every check passes', '']]);
  }
  if (st && st.kind === 'final') push('final', 'Final evaluation', 'System', 'active', st.el, [['Running held-out checks on the merged code', '']]);
  else if (run.final) push('final', 'Final evaluation', 'System', 'done', run.final.ms, [['✓ ' + run.final.heldOut.passed + ' of ' + run.final.heldOut.total + ' held-out checks passed', 'ok']]);
  return jobs;
}

// What each team is doing on the finding in focus.
export function teamStates(s, run, f) {
  const st = run.step;
  const working = () => (run.status === 'paused' ? ['Paused', 'default'] : run.status === 'approval' ? ['Needs approval', 'attention'] : ['Working', 'attention']);
  const waiting = ['Waiting', 'default'], done = ['Done', 'success'];
  const out = {};
  if (!f) out.red = (run.phase === 'find' || (st && st.kind === 'find')) && !isFinished(run) ? working() : run.preflight ? done : waiting;
  else out.red = f.status === 'confirming' && st && st.findingId === f.id ? working() : f.find ? done : waiting;
  const patches = f ? s.patches.filter((p) => p.findingId === f.id) : [];
  out.blue = st && f && st.kind === 'fix' && st.findingId === f.id ? working() : f && (f.status === 'awaiting' || f.status === 'fixed') ? done : waiting;
  out.validation = st && f && st.kind === 'validate' && st.findingId === f.id ? working() : patches.some((p) => p.stage === 'passed') ? done : waiting;
  if (run.status === 'stopped' && f) {
    const exp = getExp(s, run);
    const used = runTokens(s, run);
    TEAMS.forEach((t) => { const lim = teamLimit(exp, t); if (lim && used[t] >= lim) out[t] = ['Limit reached', 'danger']; });
  }
  return out;
}

export const teamName = (k) => (TEAM[k] || TEAM.system).name;
