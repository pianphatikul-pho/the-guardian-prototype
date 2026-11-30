import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store/store.jsx';
import { getRun, getExp, runTitle, sortedRuns } from '../store/selectors.js';
import { Box, Button, DataLabel, Empty, FilterTabs, Flash, Label, PageHead, Select, Switch } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { TEAM } from '../theme.js';
import { fmtNum, fmtCost, fmtDur } from '../format.js';

// Token usage: what the token meter recorded, per model, method, run, round or step.
// Connected: GET /api/tokens from the Guardian backend. Demo: the simulated ledger in the store.
const GROUPINGS = [
  ['model', 'Model', 'All runs of each model added together.'],
  ['arm', 'Model and method', 'Each model, split by repair method.'],
  ['run', 'Run', 'One row per run.'],
  ['round', 'Round', 'One run, split by vulnerability and repair round. Round 0 is the red team’s assessment.'],
  ['step', 'Step', 'Which team and step spends the tokens.'],
];
const STEP = {
  'red.analyze': 'Analyse finding', 'red.variant': 'New exploit variants', 'validation.variants': 'New exploit variants',
  'blue.patch': 'Write patch', 'blue.refine': 'Refine instructions', 'blue.exploits': 'New exploit variants',
};
const METHOD = { single: 'Single-pass', iterative: 'Iterative', single_pass: 'Single-pass', loop: 'Iterative', unmodified: 'Unmodified', baseline: 'Non-AI baseline' };
const opt = (n) => (n == null ? 'n/a' : fmtNum(n));

export default function TokenUsage() {
  const { state, api } = useStore();
  const remote = state.link && state.link.mode === 'guardian';
  const [by, setBy] = useState('model');
  const [runId, setRunId] = useState(state.ui.currentRunId);
  const [includeSim, setIncludeSim] = useState(() => !state.runs.some((r) => r.remote && !r.simulatedTarget));
  const [remoteRows, setRemoteRows] = useState(null);
  const [error, setError] = useState('');
  const runs = sortedRuns(state).filter((r) => r.status !== 'queued');
  const run = getRun(state, runId) || runs[0] || null;
  const nameOf = (key) => { const m = state.models.find((x) => x.id === key || x.providerModel === key); return m ? m.name : key; };
  const runLabel = (id) => { const r = getRun(state, String(id)); const e = r && getExp(state, r); return r && e ? e.name + ' · ' + runTitle(state, r) : 'Run ' + id; };

  // connected: poll the backend's ledger summary
  useEffect(() => {
    if (!remote) return undefined;
    let alive = true, timer;
    const load = async () => {
      try {
        const rows = await api.tokens(by, by === 'round' && run ? run.id : null, includeSim);
        if (alive) { setRemoteRows(rows); setError(''); }
      } catch (e) { if (alive) setError(e.message || String(e)); }
      if (alive) timer = setTimeout(load, 4000);
    };
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [remote, by, run && run.id, includeSim]);

  // demo: group the simulated ledger the same way the backend does
  const localRows = useMemo(() => {
    if (remote) return [];
    const ledger = (state.usage || []).filter((u) => by !== 'round' || (run && u.runId === run.id));
    const groups = {};
    ledger.forEach((u) => {
      const r = getRun(state, u.runId);
      const e = r && getExp(state, r);
      const keyParts = {
        model: [u.model], arm: [u.model, e ? e.method : ''], run: [u.runId, u.model], round: [u.requirement, u.round], step: [u.model, u.agent, u.purpose],
      }[by];
      const k = keyParts.join('|');
      const g = groups[k] || (groups[k] = {
        model: u.model, arm: e ? e.method : '', run_id: u.runId, requirement_id: u.requirement, round: u.round, agent: u.agent, purpose: u.purpose,
        calls: 0, failed_calls: 0, estimated_calls: 0, flagged_calls: 0, input_tokens: 0, output_tokens: 0, cache_read_tokens: null, reasoning_tokens: null, total_tokens: 0, cost_usd: 0, seconds: 0,
      });
      g.calls += 1; g.flagged_calls += u.flags ? 1 : 0;
      g.input_tokens += u.input_tokens; g.output_tokens += u.output_tokens; g.total_tokens += u.total_tokens; g.cost_usd += u.cost_usd; g.seconds += u.seconds;
    });
    return Object.values(groups).sort((a, b) => b.total_tokens - a.total_tokens);
  }, [remote, state.usage, by, run && run.id]);

  const rows = remote ? (remoteRows || []) : localRows;
  const sum = (k) => rows.reduce((a, r) => a + (r[k] || 0), 0);
  const anyCache = rows.some((r) => r.cache_read_tokens != null);
  const anyReasoning = rows.some((r) => r.reasoning_tokens != null);
  const keyCols = {
    model: [['Model', (r) => nameOf(r.model)]],
    arm: [['Model', (r) => nameOf(r.model)], ['Method', (r) => METHOD[r.arm] || r.arm]],
    run: [['Run', (r) => runLabel(r.run_id)], ['Model', (r) => nameOf(r.model)]],
    round: [['Vulnerability', (r) => r.requirement_id || 'Whole run'], ['Round', (r) => (r.round === 0 ? 'Assessment' : 'Repair ' + r.round)]],
    step: [['Team', (r) => <span className="row-flex" style={{ gap: 6, flexWrap: 'nowrap' }}><span className="dot" style={{ width: 8, height: 8, background: (TEAM[r.agent] || TEAM.system).dot }} />{(TEAM[r.agent] || { name: r.agent }).name}</span>], ['Step', (r) => STEP[r.purpose] || r.purpose], ['Model', (r) => nameOf(r.model)]],
  }[by];
  const grouping = GROUPINGS.find((g) => g[0] === by);

  const exportCsv = () => {
    if (remote) {
      const q = new URLSearchParams({ include_simulated: String(includeSim) });
      if (by === 'round' && run) q.set('run_id', run.id);
      window.open(api.url('/tokens/export.csv?' + q.toString()), '_blank');
      return;
    }
    const cols = ['call_id', 'time', 'run', 'requirement', 'round', 'team', 'purpose', 'model', 'input_tokens', 'output_tokens', 'total_tokens', 'budgeted', 'cost_usd', 'seconds', 'flags', 'simulated'];
    const lines = [cols.join(',')].concat((state.usage || []).map((u) => [u.id, new Date(u.at).toISOString(), runLabel(u.runId), u.requirement || '', u.round, u.agent, u.purpose, u.model, u.input_tokens, u.output_tokens, u.total_tokens, u.budgeted, u.cost_usd.toFixed(6), u.seconds.toFixed(1), u.flags, 'true']
      .map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')));
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'guardian-token-ledger-simulated.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <main className="main">
      <PageHead
        title="Token usage"
        label={remote ? <DataLabel remote /> : <DataLabel sample simulated />}
        sub={<span>{remote ? 'Every model call recorded by the Guardian token meter.' : 'Every model step recorded by the simulated token meter.'}</span>}
        actions={<Button icon="download" onClick={exportCsv}>Export CSV</Button>}
      />
      {error ? <div className="banner-wrap"><Flash tone="danger" iconColor="var(--red-text)">{'Could not read token usage: ' + error}</Flash></div> : null}
      <div className="stack">
        <div className="metrics box" style={{ overflow: 'hidden' }}>
          {[
            ['Total tokens', fmtNum(sum('total_tokens')), 'input + output'],
            ['Input', fmtNum(sum('input_tokens')), anyCache ? fmtNum(sum('cache_read_tokens')) + ' read from cache' : 'everything sent'],
            ['Output', fmtNum(sum('output_tokens')), anyReasoning ? fmtNum(sum('reasoning_tokens')) + ' reasoning' : 'including reasoning'],
            ['Cost', fmtCost(sum('cost_usd')), remote ? 'from model pricing' : 'at sample prices'],
            ['Calls', fmtNum(sum('calls')), sum('failed_calls') ? fmtNum(sum('failed_calls')) + ' failed' : 'none failed'],
            ['Flagged', fmtNum(sum('flagged_calls')), sum('estimated_calls') ? fmtNum(sum('estimated_calls')) + ' estimated' : 'need a second look'],
          ].map(([l, v, s]) => <div className="metric" key={l}><span className="metric-l">{l}</span><span className="metric-v">{v}</span><span className="metric-l">{s}</span></div>)}
        </div>

        <Box>
          <div className="box-hd">
            <FilterTabs label="Group by" items={GROUPINGS.map(([k, l]) => [k, l])} value={by} onChange={setBy} />
            <div className="row-flex">
              {by === 'round' ? (
                <div className="toolbar-pick">
                  <label htmlFor="tok-run">Run</label>
                  <Select id="tok-run" value={run ? run.id : ''} onChange={(e) => setRunId(e.target.value)} style={{ width: 260, maxWidth: '100%' }}>
                    {runs.map((r) => <option key={r.id} value={r.id}>{runLabel(r.id)}</option>)}
                  </Select>
                </div>
              ) : null}
              {remote && by !== 'round' ? <Switch checked={includeSim} onChange={() => setIncludeSim(!includeSim)} label="Include simulated runs" stateText="Simulated runs" /> : null}
            </div>
          </div>
          <p className="hint" style={{ padding: '10px 16px 0' }}>{grouping[2]}</p>
          {rows.length ? (
            <div className="table-wrap">
              <table className="table stacked">
                <thead>
                  <tr>
                    {keyCols.map(([h]) => <th key={h} scope="col">{h}</th>)}
                    <th scope="col" className="num">Calls</th><th scope="col" className="num">Input</th>
                    {anyCache ? <th scope="col" className="num">Cache read</th> : null}
                    <th scope="col" className="num">Output</th>
                    {anyReasoning ? <th scope="col" className="num">Reasoning</th> : null}
                    <th scope="col" className="num">Total</th><th scope="col" className="num">Cost</th><th scope="col" className="num">Time</th><th scope="col">Flags</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      {keyCols.map(([h, fn], j) => <td key={h} className={j === 0 ? 'lead strong' : ''} data-label={h}>{fn(r)}</td>)}
                      <td data-label="Calls" className="num">{fmtNum(r.calls)}</td>
                      <td data-label="Input" className="num">{fmtNum(r.input_tokens)}</td>
                      {anyCache ? <td data-label="Cache read" className="num">{opt(r.cache_read_tokens)}</td> : null}
                      <td data-label="Output" className="num">{fmtNum(r.output_tokens)}</td>
                      {anyReasoning ? <td data-label="Reasoning" className="num">{opt(r.reasoning_tokens)}</td> : null}
                      <td data-label="Total" className="num strong">{fmtNum(r.total_tokens)}</td>
                      <td data-label="Cost" className="num">{fmtCost(r.cost_usd)}</td>
                      <td data-label="Time" className="num">{fmtDur((r.seconds || 0) * 1000)}</td>
                      <td data-label="Flags">
                        <span className="row-flex" style={{ gap: 4 }}>
                          {r.flagged_calls ? <Label tone="attention">{r.flagged_calls + ' flagged'}</Label> : null}
                          {r.estimated_calls ? <Label>{r.estimated_calls + ' estimated'}</Label> : null}
                          {r.failed_calls ? <Label tone="danger">{r.failed_calls + ' failed'}</Label> : null}
                          {!r.flagged_calls && !r.estimated_calls && !r.failed_calls ? <span className="muted">–</span> : null}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty>{remote && remoteRows === null ? 'Reading the ledger…' : remote && !includeSim ? 'No real (non-simulated) runs yet. Switch on Simulated runs to include them.' : 'No model calls recorded yet.'}</Empty>}
        </Box>

        <div className="notice">
          <Icon name="alert" />
          <span>Models use different tokenizers, so the same text counts as different numbers of tokens for GPT, Claude and Qwen. Claude Code and Codex are agents: one call can be several model turns, and their built-in instructions count as input. {remote ? 'Only repair and prompt-refinement requests are charged to the blue team’s budget.' : ''}</span>
        </div>
      </div>
    </main>
  );
}
