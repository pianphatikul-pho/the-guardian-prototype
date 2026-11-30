import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store/store.jsx';
import { getRun, getExp, getModel, runTitle, sortedRuns, runFindings, maxAttempts, pickOf, runTokens, FINDING_STATUS } from '../store/selectors.js';
import { Bar, Box, Button, DataLabel, Empty, FilterTabs, Flash, Label, PageHead, Select, Switch } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { TEAM } from '../theme.js';
import { FINDING_STATUS as BACKEND_STATUS } from '../api/guardian.js';
import { fmtNum, fmtCost, fmtDur, fmtWhen, limitMs } from '../format.js';

// Token usage: the token meter's ledger, in three views.
//   Totals   grouped totals (GET /api/tokens), like `tokenmeter.py report --by …`
//   Calls    single model calls with the provider's raw usage (GET /api/tokens/calls)
//   Budgets  every budget of one run: token budgets for the whole run, time / fixes / cost per vulnerability
//            (GET /api/runs/:id/budgets), like `tokenmeter.py budgets`
// Demo mode builds the same three views from the simulated ledger in the store.
const GROUPINGS = [
  ['model', 'Model', 'All runs of each model added together. Per-run and per-repair figures use completed runs only.'],
  ['arm', 'Model and method', 'Each model, split by repair method.'],
  ['run', 'Run', 'One row per run.'],
  ['round', 'Round', 'One run, split by vulnerability and repair round. Round 0 is the red team’s assessment.'],
  ['step', 'Step', 'Which team and step spends the tokens.'],
  ['team', 'Team', 'Red, blue and validation teams added up across the runs shown.'],
  ['provider', 'Provider', 'Which connection served the calls.'],
  ['reported_model', 'Reported model', 'The model name the provider reported back. A different name from the one configured is flagged.'],
  ['usage_source', 'Usage source', 'Reported by the provider, estimated from characters, or simulated.'],
  ['stop_reason', 'Stop reason', 'Why each response ended. Truncated output is flagged.'],
];
const STEP = {
  'red.analyze': 'Analyse finding', 'red.variant': 'New exploit variants', 'validation.variants': 'New exploit variants',
  'blue.patch': 'Write patch', 'blue.refine': 'Refine instructions', 'blue.exploits': 'New exploit variants', 'meter.check': 'Connection check',
};
const METHOD = { single: 'Single-pass', iterative: 'Iterative', single_pass: 'Single-pass', loop: 'Iterative', unmodified: 'Unmodified', baseline: 'Non-AI baseline' };
const SOURCE = { reported: 'Reported', estimated: 'Estimated', simulated: 'Simulated', none: 'None reported' };
const FLAG = {
  usage_limit: 'Usage limit', model_mismatch: 'Model mismatch', multiple_models: 'Several models', output_truncated: 'Output cut off',
  input_over_limit: 'Input over limit', output_at_limit: 'Output at limit', context_full: 'Context full', over_budget: 'Over budget',
  budget_refused: 'Refused (budget)',
};
const flagName = (f) => FLAG[f] || f.replace(/_/g, ' ');
const flagList = (s) => String(s || '').split(',').filter(Boolean);
const opt = (n) => (n == null ? 'n/a' : fmtNum(n));
const TEAM_KEYS = ['red', 'blue', 'validation'];
const PAGE = 50;

function TeamName({ team }) {
  const t = TEAM[team] || { name: team || '–', dot: 'var(--gray)' };
  return <span className="row-flex" style={{ gap: 6, flexWrap: 'nowrap' }}><span className="dot" style={{ width: 8, height: 8, background: t.dot }} />{t.name}</span>;
}

// Demo: one simulated ledger row in the backend's call shape.
function demoCall(s, u) {
  const m = getModel(s, u.model) || { name: u.model };
  const r = getRun(s, u.runId);
  const e = r && getExp(s, r);
  return {
    call_id: u.id, at: u.at, run_id: u.runId, model: u.model, arm: e ? e.method : '', agent: u.agent, purpose: u.purpose,
    requirement_id: u.requirement, round: u.round, provider: m.via || m.provider || '', provider_model: m.name, reported_model: m.name,
    input_tokens: u.input_tokens, cache_read_tokens: null, cache_write_tokens: null, output_tokens: u.output_tokens, reasoning_tokens: null,
    total_tokens: u.total_tokens, budgeted: u.budgeted, cost_usd: u.cost_usd, seconds: u.seconds, usage_source: 'simulated',
    stop_reason: u.flags === 'over_budget' ? 'stopped (limit)' : u.interrupted ? 'interrupted' : 'end_turn', flags: u.flags || '',
    prompt_chars: null, response_chars: null, reasoning_chars: null, error: null, downgraded_from: u.downgradedFrom || null, gpu_percent: null,
    raw_usage: { simulated: true, input_tokens: u.input_tokens, output_tokens: u.output_tokens },
  };
}
const GROUP_KEYS = {
  model: ['model'], arm: ['model', 'arm'], run: ['run_id', 'model'], round: ['requirement_id', 'round'], step: ['model', 'agent', 'purpose'],
  team: ['agent'], provider: ['provider'], reported_model: ['reported_model'], usage_source: ['usage_source'], stop_reason: ['stop_reason'],
};
function groupCalls(calls, by) {
  const groups = {};
  calls.forEach((c) => {
    const k = GROUP_KEYS[by].map((x) => c[x]).join('|');
    const g = groups[k] || (groups[k] = Object.assign({}, ...GROUP_KEYS[by].map((x) => ({ [x]: c[x] })), {
      calls: 0, failed_calls: 0, estimated_calls: 0, flagged_calls: 0, downgraded_calls: 0, budgeted_tokens: 0, flag_counts: {},
      input_tokens: 0, output_tokens: 0, cache_read_tokens: null, cache_write_tokens: null, reasoning_tokens: null, total_tokens: 0, cost_usd: 0, seconds: 0,
      prompt_chars: null, response_chars: null,
    }));
    g.calls += 1; g.flagged_calls += c.flags ? 1 : 0; g.downgraded_calls += c.downgraded_from ? 1 : 0;
    if (c.budgeted) g.budgeted_tokens += c.total_tokens;
    flagList(c.flags).forEach((f) => { g.flag_counts[f] = (g.flag_counts[f] || 0) + 1; });
    g.input_tokens += c.input_tokens; g.output_tokens += c.output_tokens; g.total_tokens += c.total_tokens; g.cost_usd += c.cost_usd; g.seconds += c.seconds;
  });
  return Object.values(groups).sort((a, b) => b.total_tokens - a.total_tokens);
}

// Demo: the budgets of one run, in the backend's /budgets shape.
function demoBudgets(s, run) {
  const exp = getExp(s, run);
  const lim = (t) => { const n = Number(exp.limits.tokens && exp.limits.tokens[t]); return n > 0 ? n : null; };
  const total = Number(exp.limits.totalTokens) > 0 ? Number(exp.limits.totalTokens) : null;
  const left = (l, u) => (l == null ? null : Math.max(0, l - u));
  const ledger = (s.usage || []).filter((u) => u.runId === run.id);
  const used = runTokens(s, run);
  return {
    run_id: run.id, final_evaluation_allowance_seconds: (Number(exp.limits.evalMin) || 10) * 60,
    repair_loops: { limit: maxAttempts(exp), current: run.loop || 0 },
    // Token budgets: for the whole run (Chapter 3, 3.3.6 and 3.4.3)
    run: {
      teams: TEAM_KEYS.map((t) => ({
        team: t, model: pickOf(run, exp, t).id, limit: lim(t), used: used[t], remaining: left(lim(t), used[t]),
        enforced: lim(t) ? 'checked while each step runs' : 'recorded only',
        refused_calls: 0, over_budget_calls: ledger.filter((u) => u.agent === t && u.flags === 'over_budget').length,
      })),
      total: { limit: total, used: used.total, remaining: left(total, used.total) },
    },
    // Repair time, fixes and cost: per vulnerability
    vulnerabilities: runFindings(s, run.id).map((f) => ({
      finding_id: f.id, requirement_id: f.kind, title: f.kind + ' at ' + (f.endpoint || ''), status: f.status, stop_reason: f.stopReason || null,
      tokens: { red: f.usage.red || 0, blue: f.usage.blue || 0, validation: f.usage.validation || 0 },
      time: { limit_seconds: limitMs(exp.limits) / 1000 || null, used_seconds: f.timeMs / 1000 },
      attempts: { limit: maxAttempts(exp), used: f.attempts },
      cost: { limit_usd: null, used_usd: ledger.filter((u) => u.findingId === f.id).reduce((a, u) => a + u.cost_usd, 0) },
    })),
  };
}

export default function TokenUsage() {
  const { state, api } = useStore();
  const remote = state.link && state.link.mode === 'guardian';
  const [view, setView] = useState('totals');
  const [by, setBy] = useState('model');
  const [runId, setRunId] = useState(state.ui.currentRunId);
  const [scope, setScope] = useState('all'); // all runs, or the selected run (calls)
  const [team, setTeam] = useState('');
  const [flag, setFlag] = useState('');
  const [includeSim, setIncludeSim] = useState(() => !state.runs.some((r) => r.remote && !r.simulatedTarget));
  const [remoteRows, setRemoteRows] = useState(null);
  const [remoteCalls, setRemoteCalls] = useState(null);
  const [remoteBudgets, setRemoteBudgets] = useState(null);
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');
  const runs = sortedRuns(state).filter((r) => r.status !== 'queued');
  const run = getRun(state, runId) || runs[0] || null;
  const nameOf = (key) => { const m = state.models.find((x) => x.id === key || x.providerModel === key); return m ? m.name : key || '–'; };
  const runLabel = (id) => { const r = getRun(state, String(id)); const e = r && getExp(state, r); return r && e ? e.name + ' · ' + runTitle(state, r) : 'Run ' + id; };
  const oneRun = view === 'budgets' || (view === 'totals' && by === 'round') || (view === 'calls' && scope === 'run');
  const filters = { agent: team || undefined, flag: flag || undefined };

  // connected: poll the backend for the view on screen
  useEffect(() => {
    if (!remote) return undefined;
    let alive = true, timer;
    const load = async () => {
      try {
        if (view === 'totals') { const rows = await api.tokens(by, by === 'round' && run ? run.id : null, includeSim, filters); if (alive) setRemoteRows(rows); }
        if (view === 'calls') { const res = await api.calls(scope === 'run' && run ? run.id : null, includeSim, filters, shown, 0); if (alive) setRemoteCalls(res); }
        if (view === 'budgets' && run) { const res = await api.budgets(run.id); if (alive) setRemoteBudgets(res); }
        if (alive) setError('');
      } catch (e) { if (alive) setError(e.message || String(e)); }
      if (alive) timer = setTimeout(load, 4000);
    };
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [remote, view, by, run && run.id, includeSim, team, flag, scope, shown]);

  // demo: the simulated ledger, newest first, filtered like the backend filters
  const localCalls = useMemo(() => {
    if (remote) return [];
    return (state.usage || []).slice().reverse().map((u) => demoCall(state, u))
      .filter((c) => (!team || c.agent === team) && (!flag || flagList(c.flags).includes(flag)));
  }, [remote, state.usage, team, flag]);

  const rows = remote ? (remoteRows || []) : groupCalls(localCalls.filter((c) => by !== 'round' || (run && c.run_id === run.id)), by);
  const callsAll = remote ? ((remoteCalls && remoteCalls.calls) || []) : localCalls.filter((c) => scope !== 'run' || (run && c.run_id === run.id));
  const callsTotal = remote ? (remoteCalls ? remoteCalls.total : 0) : callsAll.length;
  const calls = remote ? callsAll : callsAll.slice(0, shown);
  const budgets = remote ? remoteBudgets : run ? demoBudgets(state, run) : null;

  const sum = (k) => rows.reduce((a, r) => a + (r[k] || 0), 0);
  const any = (k) => rows.some((r) => r[k] != null);
  const flagTotals = {};
  rows.forEach((r) => Object.entries(r.flag_counts || {}).forEach(([f, n]) => { flagTotals[f] = (flagTotals[f] || 0) + n; }));
  const keyCols = {
    model: [['Model', (r) => nameOf(r.model)]],
    arm: [['Model', (r) => nameOf(r.model)], ['Method', (r) => METHOD[r.arm] || r.arm]],
    run: [['Run', (r) => runLabel(r.run_id)], ['Model', (r) => nameOf(r.model)]],
    round: [['Vulnerability', (r) => r.requirement_id || 'Whole run'], ['Round', (r) => (r.round === 0 ? 'Assessment' : 'Repair ' + r.round)]],
    step: [['Team', (r) => <TeamName team={r.agent} />], ['Step', (r) => STEP[r.purpose] || r.purpose], ['Model', (r) => nameOf(r.model)]],
    team: [['Team', (r) => <TeamName team={r.agent} />]],
    provider: [['Provider', (r) => r.provider || '–']],
    reported_model: [['Reported model', (r) => r.reported_model || 'Not reported']],
    usage_source: [['Usage source', (r) => SOURCE[r.usage_source] || r.usage_source]],
    stop_reason: [['Stop reason', (r) => r.stop_reason || 'Not reported']],
  }[by];
  const grouping = GROUPINGS.find((g) => g[0] === by);
  const perRepair = by === 'model' || by === 'arm';

  const exportCsv = () => {
    if (remote) {
      const q = new URLSearchParams({ include_simulated: String(includeSim) });
      if (oneRun && run) q.set('run_id', run.id);
      window.open(api.url('/tokens/export.csv?' + q.toString()), '_blank');
      return;
    }
    const cols = ['call_id', 'time', 'run', 'requirement', 'round', 'team', 'purpose', 'model', 'input_tokens', 'output_tokens', 'total_tokens', 'budgeted', 'cost_usd', 'seconds', 'usage_source', 'flags', 'downgraded_from', 'simulated'];
    const lines = [cols.join(',')].concat((state.usage || []).map((u) => [u.id, new Date(u.at).toISOString(), runLabel(u.runId), u.requirement || '', u.round, u.agent, u.purpose, u.model, u.input_tokens, u.output_tokens, u.total_tokens, u.budgeted, u.cost_usd.toFixed(6), u.seconds.toFixed(1), 'simulated', u.flags, u.downgradedFrom || '', 'true']
      .map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')));
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'guardian-token-ledger-simulated.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const runPicker = (
    <div className="toolbar-pick">
      <label htmlFor="tok-run">Run</label>
      <Select id="tok-run" value={run ? run.id : ''} onChange={(e) => { setRunId(e.target.value); setOpen(null); }} style={{ width: 260, maxWidth: '100%' }}>
        {runs.map((r) => <option key={r.id} value={r.id}>{runLabel(r.id)}</option>)}
      </Select>
    </div>
  );
  const filterBar = (
    <div className="row-flex">
      <div className="toolbar-pick">
        <label htmlFor="tok-team">Team</label>
        <Select id="tok-team" value={team} onChange={(e) => setTeam(e.target.value)} style={{ width: 150 }}>
          <option value="">All teams</option>
          {TEAM_KEYS.map((t) => <option key={t} value={t}>{TEAM[t].name}</option>)}
        </Select>
      </div>
      <div className="toolbar-pick">
        <label htmlFor="tok-flag">Flag</label>
        <Select id="tok-flag" value={flag} onChange={(e) => setFlag(e.target.value)} style={{ width: 170 }}>
          <option value="">Any calls</option>
          {Object.keys(FLAG).map((f) => <option key={f} value={f}>{FLAG[f]}</option>)}
        </Select>
      </div>
      {remote && !oneRun ? <Switch checked={includeSim} onChange={() => setIncludeSim(!includeSim)} label="Include simulated runs" stateText="Simulated runs" /> : null}
    </div>
  );

  return (
    <main className="main">
      <PageHead
        title="Token usage"
        label={remote ? <DataLabel remote /> : <DataLabel sample simulated />}
        sub={<span>{remote ? 'Every model call recorded by the Guardian token meter.' : 'Every model step recorded by the simulated token meter.'}</span>}
        actions={<Button icon="download" onClick={exportCsv}>Export CSV</Button>}
        below={<FilterTabs label="View" items={[['totals', 'Totals'], ['calls', 'Calls'], ['budgets', 'Budgets']]} value={view} onChange={(v) => { setView(v); setOpen(null); }} />}
      />
      {error ? <div className="banner-wrap"><Flash tone="danger" iconColor="var(--red-text)">{'Could not read token usage: ' + error}</Flash></div> : null}

      {view === 'totals' ? (
        <div className="stack">
          <div className="metrics box" style={{ overflow: 'hidden' }}>
            {[
              ['Total tokens', fmtNum(sum('total_tokens')), fmtNum(sum('budgeted_tokens')) + ' charged to budgets'],
              ['Input', fmtNum(sum('input_tokens')), any('cache_read_tokens') ? fmtNum(sum('cache_read_tokens')) + ' read from cache' : 'everything sent'],
              ['Output', fmtNum(sum('output_tokens')), any('reasoning_tokens') ? fmtNum(sum('reasoning_tokens')) + ' reasoning' : 'including reasoning'],
              ['Cost', fmtCost(sum('cost_usd')), remote ? 'from model pricing' : 'at sample prices'],
              ['Calls', fmtNum(sum('calls')), sum('failed_calls') ? fmtNum(sum('failed_calls')) + ' failed' : 'none failed'],
              ['Flagged', fmtNum(sum('flagged_calls')), sum('estimated_calls') ? fmtNum(sum('estimated_calls')) + ' estimated' : sum('downgraded_calls') ? fmtNum(sum('downgraded_calls')) + ' after a model switch' : 'need a second look'],
            ].map(([l, v, s]) => <div className="metric" key={l}><span className="metric-l">{l}</span><span className="metric-v">{v}</span><span className="metric-l">{s}</span></div>)}
          </div>
          {Object.keys(flagTotals).length ? (
            <div className="row-flex" style={{ gap: 6 }}>
              <span className="small muted">Flags:</span>
              {Object.entries(flagTotals).map(([f, n]) => (
                <button key={f} type="button" className="chip-btn" onClick={() => setFlag(flag === f ? '' : f)} aria-pressed={flag === f}>
                  <Label tone={f === 'usage_limit' || f === 'budget_refused' || f === 'over_budget' ? 'danger' : 'attention'}>{flagName(f) + ' · ' + n}</Label>
                </button>
              ))}
            </div>
          ) : null}

          <Box>
            <div className="box-hd">
              <div className="toolbar-pick">
                <label htmlFor="tok-by">Group by</label>
                <Select id="tok-by" value={by} onChange={(e) => setBy(e.target.value)} style={{ width: 190 }}>
                  {GROUPINGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </Select>
              </div>
              {by === 'round' ? runPicker : null}
              {filterBar}
            </div>
            <p className="hint" style={{ padding: '10px 16px 0' }}>{grouping[2]}</p>
            {rows.length ? (
              <div className="table-wrap">
                <table className="table stacked">
                  <thead>
                    <tr>
                      {keyCols.map(([h]) => <th key={h} scope="col">{h}</th>)}
                      <th scope="col" className="num">Calls</th><th scope="col" className="num">Input</th>
                      {any('cache_read_tokens') ? <th scope="col" className="num">Cache read</th> : null}
                      {any('cache_write_tokens') ? <th scope="col" className="num">Cache write</th> : null}
                      <th scope="col" className="num">Output</th>
                      {any('reasoning_tokens') ? <th scope="col" className="num">Reasoning</th> : null}
                      <th scope="col" className="num">Total</th><th scope="col" className="num">Budgeted</th>
                      {perRepair && remote ? <th scope="col" className="num">Per repair</th> : null}
                      {any('prompt_chars') ? <th scope="col" className="num">Chars in / out</th> : null}
                      <th scope="col" className="num">Cost</th><th scope="col" className="num">Time</th><th scope="col">Flags</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i}>
                        {keyCols.map(([h, fn], j) => <td key={h} className={j === 0 ? 'lead strong' : ''} data-label={h}>{fn(r)}</td>)}
                        <td data-label="Calls" className="num">{fmtNum(r.calls)}</td>
                        <td data-label="Input" className="num">{fmtNum(r.input_tokens)}</td>
                        {any('cache_read_tokens') ? <td data-label="Cache read" className="num">{opt(r.cache_read_tokens)}</td> : null}
                        {any('cache_write_tokens') ? <td data-label="Cache write" className="num">{opt(r.cache_write_tokens)}</td> : null}
                        <td data-label="Output" className="num">{fmtNum(r.output_tokens)}</td>
                        {any('reasoning_tokens') ? <td data-label="Reasoning" className="num">{opt(r.reasoning_tokens)}</td> : null}
                        <td data-label="Total" className="num strong">{fmtNum(r.total_tokens)}</td>
                        <td data-label="Budgeted" className="num">{fmtNum(r.budgeted_tokens)}</td>
                        {perRepair && remote ? (
                          <td data-label="Per repair" className="num" title={r.tokens_per_completed_run ? 'Per completed run: ' + fmtNum(r.tokens_per_completed_run.mean) + ' ± ' + fmtNum(r.tokens_per_completed_run.sd) + ' (n = ' + r.tokens_per_completed_run.n + ')' : 'No completed runs yet'}>
                            {r.tokens_per_verified_repair != null ? fmtNum(r.tokens_per_verified_repair) : 'n/a'}
                          </td>
                        ) : null}
                        {any('prompt_chars') ? <td data-label="Chars in / out" className="num">{opt(r.prompt_chars) + ' / ' + opt(r.response_chars)}</td> : null}
                        <td data-label="Cost" className="num">{fmtCost(r.cost_usd)}</td>
                        <td data-label="Time" className="num">{fmtDur((r.seconds || 0) * 1000)}</td>
                        <td data-label="Flags">
                          <span className="row-flex" style={{ gap: 4 }}>
                            {Object.entries(r.flag_counts || {}).map(([f, n]) => <Label key={f} tone={f === 'usage_limit' || f === 'over_budget' || f === 'budget_refused' ? 'danger' : 'attention'}>{flagName(f) + (n > 1 ? ' · ' + n : '')}</Label>)}
                            {r.estimated_calls ? <Label>{r.estimated_calls + ' estimated'}</Label> : null}
                            {r.failed_calls ? <Label tone="danger">{r.failed_calls + ' failed'}</Label> : null}
                            {r.downgraded_calls ? <Label tone="accent">{r.downgraded_calls + ' after switch'}</Label> : null}
                            {!r.flagged_calls && !r.estimated_calls && !r.failed_calls && !r.downgraded_calls ? <span className="muted">–</span> : null}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty>{remote && remoteRows === null ? 'Reading the ledger…' : remote && !includeSim ? 'No real (non-simulated) runs yet. Switch on Simulated runs to include them.' : 'No model calls match.'}</Empty>}
          </Box>
          {perRepair && remote ? <p className="hint">Per repair = tokens of completed runs ÷ verified repairs. Hover a value for tokens per completed run (mean ± SD).</p> : null}
        </div>
      ) : null}

      {view === 'calls' ? (
        <div className="stack">
          <Box>
            <div className="box-hd">
              <FilterTabs label="Which runs" items={[['all', remote ? 'All runs' : 'All runs'], ['run', 'One run']]} value={scope} onChange={(v) => { setScope(v); setOpen(null); }} />
              {scope === 'run' ? runPicker : null}
              {filterBar}
            </div>
            <p className="hint" style={{ padding: '10px 16px 0' }}>{(callsTotal ? fmtNum(callsTotal) + ' calls, newest first.' : '') + ' Select a call to see what the provider reported.'}</p>
            {calls.length ? (
              <div className="table-wrap">
                <table className="table stacked calls">
                  <thead>
                    <tr>
                      <th scope="col">Time</th><th scope="col">Team</th><th scope="col">Step</th><th scope="col">Model</th>
                      {scope !== 'run' ? <th scope="col">Run</th> : null}
                      <th scope="col">Vulnerability</th>
                      <th scope="col" className="num">Input</th><th scope="col" className="num">Output</th><th scope="col" className="num">Total</th>
                      <th scope="col" className="num">Time</th><th scope="col">Source</th><th scope="col">Flags</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calls.map((c) => {
                      const isOpen = open === c.call_id;
                      const flags = flagList(c.flags);
                      return (
                        <React.Fragment key={c.call_id}>
                          <tr className={'clickable' + (isOpen ? ' focused' : '')} onClick={() => setOpen(isOpen ? null : c.call_id)} aria-expanded={isOpen}>
                            <td className="lead" data-label="Time">{fmtWhen(c.at || Date.parse(c.time_utc))}</td>
                            <td data-label="Team"><TeamName team={c.agent} /></td>
                            <td data-label="Step">{STEP[c.purpose] || c.purpose}</td>
                            <td data-label="Model" className="wrap">{nameOf(c.model)}{c.downgraded_from ? <span className="muted small">{' (was ' + nameOf(c.downgraded_from) + ')'}</span> : null}</td>
                            {scope !== 'run' ? <td data-label="Run" className="wrap">{runLabel(c.run_id)}</td> : null}
                            <td data-label="Vulnerability">{c.requirement_id ? c.requirement_id + (c.round ? ' · repair ' + c.round : '') : '–'}</td>
                            <td data-label="Input" className="num">{fmtNum(c.input_tokens)}</td>
                            <td data-label="Output" className="num">{fmtNum(c.output_tokens)}</td>
                            <td data-label="Total" className="num strong">{fmtNum(c.total_tokens)}</td>
                            <td data-label="Time" className="num">{fmtDur((c.seconds || 0) * 1000)}</td>
                            <td data-label="Source">{SOURCE[c.usage_source] || c.usage_source}</td>
                            <td data-label="Flags">
                              <span className="row-flex" style={{ gap: 4 }}>
                                {flags.map((f) => <Label key={f} tone={f === 'usage_limit' || f === 'over_budget' || f === 'budget_refused' ? 'danger' : 'attention'}>{flagName(f)}</Label>)}
                                {c.error ? <Label tone="danger">Failed</Label> : null}
                                {!flags.length && !c.error ? <span className="muted">–</span> : null}
                              </span>
                            </td>
                          </tr>
                          {isOpen ? (
                            <tr className="detail-row">
                              <td colSpan={12}>
                                <div className="call-detail">
                                  <dl className="dl-grid">
                                    {[
                                      ['Provider', c.provider || '–'], ['Configured model', c.provider_model || '–'], ['Reported model', c.reported_model || 'Not reported'],
                                      ['Stop reason', c.stop_reason || 'Not reported'], ['Cache read / write', opt(c.cache_read_tokens) + ' / ' + opt(c.cache_write_tokens)],
                                      ['Reasoning', c.reasoning_tokens != null ? fmtNum(c.reasoning_tokens) + ' tokens' : c.reasoning_chars ? fmtNum(c.reasoning_chars) + ' characters' : 'n/a'],
                                      ['Characters in / out', opt(c.prompt_chars) + ' / ' + opt(c.response_chars)], ['Charged to budget', c.budgeted ? 'Yes' : 'No'],
                                      ['Cost', fmtCost(c.cost_usd)], ['GPU', c.gpu_percent != null ? c.gpu_percent + '%' : 'n/a'],
                                      ['Model switch', c.downgraded_from ? nameOf(c.downgraded_from) + ' → ' + nameOf(c.model) : 'None'],
                                    ].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                                  </dl>
                                  {c.error ? <Flash tone="danger" iconColor="var(--red-text)">{c.error}</Flash> : null}
                                  <div>
                                    <div className="small muted" style={{ marginBottom: 4 }}>{remote ? 'Raw usage, as the provider reported it' : 'Simulated usage record'}</div>
                                    <pre className="pre">{JSON.stringify(c.raw_usage || {}, null, 2)}</pre>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          ) : null}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <Empty>{remote && remoteCalls === null ? 'Reading the ledger…' : 'No model calls match.'}</Empty>}
            {callsTotal > calls.length ? (
              <div style={{ padding: '10px 16px' }}><Button onClick={() => setShown(shown + PAGE)}>{'Show ' + Math.min(PAGE, callsTotal - calls.length) + ' more'}</Button></div>
            ) : null}
          </Box>
        </div>
      ) : null}

      {view === 'budgets' ? (
        <div className="stack">
          <Box>
            <div className="box-hd">{runPicker}</div>
            <p className="hint" style={{ padding: '10px 16px 0' }}>
              Token budgets are for the whole run: every vulnerability and every repair loop draws from them. Repair time, fixes and cost are per vulnerability.
              {budgets && budgets.final_evaluation_allowance_seconds ? ' The final evaluation has its own ' + fmtDur(budgets.final_evaluation_allowance_seconds * 1000) + ' and is not counted here.' : ''}
            </p>
            {!run ? <Empty>No runs yet.</Empty> : !budgets ? <Empty>Reading budgets…</Empty> : (
              <div className="budget-list">
                {budgets.run ? (
                  <section className="budget-item">
                    <div className="row-flex" style={{ justifyContent: 'space-between' }}>
                      <h3 className="h3">Token budgets for this run</h3>
                      {budgets.repair_loops ? <Label>{(budgets.repair_loops.current ? 'Loop ' + budgets.repair_loops.current + ' of ' : 'Loops: ') + budgets.repair_loops.limit}</Label> : null}
                    </div>
                    <div className="budget-grid">
                      {budgets.run.teams.map((t) => (
                        <BudgetMeter key={t.team} label={<TeamName team={t.team} />}
                          sub={nameOf((run.teamModels && run.teamModels[t.team]) || t.model) + ' · ' + (t.team === 'blue' && remote ? 'repair and refinement · ' : '') + t.enforced}
                          used={t.used} limit={t.limit} color={(TEAM[t.team] || {}).dot}
                          note={[t.refused_calls ? t.refused_calls + ' refused' : '', t.over_budget_calls ? t.over_budget_calls + ' over budget' : ''].filter(Boolean).join(' · ')} />
                      ))}
                      <BudgetMeter label="All teams" sub="Total experiment budget" used={budgets.run.total.used} limit={budgets.run.total.limit} color="var(--accent)" />
                    </div>
                  </section>
                ) : null}
                {!budgets.vulnerabilities.length ? <Empty>No vulnerabilities confirmed in this run yet.</Empty> : budgets.vulnerabilities.map((v) => {
                  const st = FINDING_STATUS[remote ? BACKEND_STATUS[v.status] || v.status : v.status] || [v.status.replace(/_/g, ' '), 'default'];
                  const tok = v.tokens || {};
                  return (
                    <section key={v.finding_id} className="budget-item">
                      <div className="row-flex" style={{ justifyContent: 'space-between' }}>
                        <h3 className="h3">{v.title || v.requirement_id}</h3>
                        <span className="row-flex" style={{ gap: 6 }}>
                          {v.stop_reason ? <Label tone="danger">{v.stop_reason.replace(/_/g, ' ')}</Label> : null}
                          <Label tone={st[1]}>{st[0]}</Label>
                        </span>
                      </div>
                      <div className="budget-grid">
                        <BudgetMeter label="Time" sub="Repair time" used={v.time.used_seconds} limit={v.time.limit_seconds} color="var(--accent)" fmt={(x) => fmtDur(x * 1000)} />
                        <BudgetMeter label="Fixes (one per loop)" used={v.attempts.used} limit={v.attempts.limit} color="var(--gray)" fmt={(x) => String(x)} />
                        <BudgetMeter label="Cost" used={v.cost.used_usd || 0} limit={v.cost.limit_usd} color="var(--gray)" fmt={fmtCost} />
                      </div>
                      <p className="small muted p0">{'Tokens spent on it: ' + TEAM_KEYS.map((t) => TEAM[t].name.replace(' team', '').toLowerCase() + ' ' + fmtNum(tok[t] || 0)).join(' · ') + ' (counted in the run budgets above)'}</p>
                    </section>
                  );
                })}
              </div>
            )}
          </Box>
        </div>
      ) : null}

      <div className="notice" style={{ marginTop: 16 }}>
        <Icon name="alert" />
        <span>Models use different tokenizers, so the same text counts as different numbers of tokens for GPT, Claude, Qwen, DeepSeek and GLM. Claude Code and Codex are agents: one call can be several model turns, and their built-in instructions count as input. {remote ? 'Only repair and prompt-refinement requests are charged to the blue team’s budget.' : ''}</span>
      </div>
    </main>
  );
}

function BudgetMeter({ label, sub, used, limit, color, fmt = fmtNum, note }) {
  const pct = limit ? (used / limit) * 100 : 0;
  const over = limit && used >= limit;
  return (
    <div className="meter-team">
      <div className="meter-row"><b>{label}</b><span><b>{fmt(used)}</b>{limit ? ' of ' + fmt(limit) : ' · no limit'}</span></div>
      <Bar pct={limit ? pct : 0} color={over ? 'var(--red)' : color} label={limit ? Math.round(pct) + '% used' : 'No limit'} />
      {sub || note ? <div className="meter-row"><span>{sub}</span><span style={over ? { color: 'var(--red-text)' } : null}>{note || (limit ? (over ? 'Limit reached' : fmt(Math.max(0, limit - used)) + ' left') : '')}</span></div> : null}
    </div>
  );
}
