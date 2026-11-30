import React, { useEffect, useState } from 'react';
import { useStore } from '../store/store.jsx';
import {
  getRun, getExp, getModel, runFindings, runEvents, runStatus, runTitle, runWhen, modelLine, jobsFor, teamStates,
  FINDING_STATUS, maxAttempts, runMetrics, expSummary, methodComparison, isFinished, lc, teamLimit, pickOf, REPAIR_TARGET, MIN_REPETITIONS, runTokens,
} from '../store/selectors.js';
import { Box, Button, Counter, Dialog, Dot, Empty, Flash, KV, Label, Layout, PageHead, Select, Side, SideSection, Bar, SourceLabel } from '../components/ui.jsx';
import Icon, { StatusIcon } from '../components/Icon.jsx';
import { TEAMS, TEAM } from '../theme.js';
import { fmtNum, fmtDur, fmtShort, fmtClock, fmtPct, fmtCost, limitText, plural } from '../format.js';

const LINE = { ok: 'var(--green-text)', bad: 'var(--red-text)', '': 'var(--label)' };
const STATUS_ICON = { completed: 'check', failed: 'x', stopped: 'alert', paused: 'pause', queued: 'clock', approval: 'alert' };
const modelName = (state, id) => { const m = getModel(state, id); return m ? m.name : id; };

// Live token meter: what each team has spent in this run, against its budget for the run (Chapter 3).
function TokenMeter({ state, run, exp, findings }) {
  const remote = run.remote;
  const live = run.status === 'active';
  const ledger = (state.usage || []).filter((u) => u.runId === run.id);
  const teams = TEAMS.map((t) => {
    const fromFindings = findings.reduce((a, f) => a + ((f.usage && f.usage[t]) || 0), 0);
    const b = remote && run.usageByTeam ? run.usageByTeam[t] : null;
    const model = getModel(state, pickOf(run, exp, t).id);
    const tokens = b ? b.total_tokens : fromFindings;
    return {
      t, tokens, calls: b ? b.calls : ledger.filter((u) => u.agent === t).length + (run.step && run.step.team === t ? 1 : 0),
      cost: b ? b.cost_usd : (tokens * ((model && model.price) || 0)) / 1e6, limit: teamLimit(exp, t),
      // what counts against the budget: the blue team's repair and refinement tokens (backend), else every token
      charged: b && t === 'blue' && b.budgeted_tokens != null ? b.budgeted_tokens : tokens,
    };
  });
  const total = teams.reduce((a, x) => a + x.tokens, 0);
  const cost = teams.reduce((a, x) => a + x.cost, 0);
  const totalLimit = Number(exp.limits.totalTokens) > 0 ? Number(exp.limits.totalTokens) : null;
  const u = run.usageTotal;
  const flagged = remote && u ? u.flagged_calls || 0 : ledger.filter((x) => x.flags).length;
  const failed = remote && u ? u.failed_calls || 0 : 0;
  return (
    <SideSection title="Token meter" right={live ? <span className="live">Live</span> : <a href="#/tokens" className="small">Details</a>}>
      <div className="meter-total">
        <span className="meter-big">{fmtNum(total)}</span>
        <span className="small muted">{'tokens · ' + fmtCost(cost) + ' · ' + plural(teams.reduce((a, x) => a + x.calls, 0), 'call')}</span>
      </div>
      <div style={{ marginTop: 12 }}>
        {teams.map((x) => (
          <div className="meter-team" key={x.t}>
            <div className="meter-row">
              <span className="row-flex" style={{ gap: 6, flexWrap: 'nowrap' }}><Dot color={TEAM[x.t].dot} size={8} /><b>{TEAM[x.t].name}</b></span>
              <b>{fmtNum(x.tokens)}</b>
            </div>
            <Bar pct={x.limit ? (x.charged / x.limit) * 100 : 0} color={TEAM[x.t].dot} label={x.limit ? Math.round((x.charged / x.limit) * 100) + '% of the ' + TEAM[x.t].name.toLowerCase() + ' budget for this run' : 'No token limit for the ' + TEAM[x.t].name.toLowerCase()} />
            <span className="meter-row">{x.limit ? Math.round((x.charged / x.limit) * 100) + '% of ' + fmtNum(x.limit) + ' for the run' : 'No limit set'}<span>{fmtCost(x.cost)}</span></span>
          </div>
        ))}
        {totalLimit ? (
          <div className="meter-team">
            <div className="meter-row"><b>All teams</b><b>{fmtNum(total)}</b></div>
            <Bar pct={(total / totalLimit) * 100} color="var(--accent)" label={Math.round((total / totalLimit) * 100) + '% of the total budget for this run'} />
            <span className="meter-row">{'Total budget: ' + Math.round((total / totalLimit) * 100) + '% of ' + fmtNum(totalLimit)}<span /></span>
          </div>
        ) : null}
      </div>
      <p className="hint" style={{ marginTop: 12 }}>
        {flagged || failed ? plural(flagged, 'flagged call') + (failed ? ', ' + plural(failed, 'failed call') : '') + '. ' : ''}
        {remote ? 'From the Guardian token meter ledger. Limits are for the whole run.' : 'Simulated meter. Limits are for the whole run.'}{' '}
        <a href="#/tokens">Open token usage</a>
      </p>
    </SideSection>
  );
}

export default function RunOverview({ runId }) {
  const { state, dispatch, api } = useStore();
  const run = getRun(state, runId || state.ui.currentRunId) || state.runs.find((r) => r.status === 'active') || state.runs[0];
  const [focus, setFocus] = useState(null);
  const [openKey, setOpenKey] = useState(undefined);
  const [confirmStop, setConfirmStop] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (run) dispatch({ type: 'ui/currentRun', runId: run.id }); }, [run && run.id]);
  if (!run) {
    const connecting = state.link && state.link.mode === 'guardian' && state.link.status !== 'ok';
    return <main className="main"><Empty>{connecting ? 'Connecting to the Guardian backend…' : <>No runs yet. <a href="#/new">Start a new experiment</a>.</>}</Empty></main>;
  }

  const exp = getExp(state, run);
  const st = runStatus(run);
  const findings = runFindings(state, run.id);
  const f = findings.find((x) => x.id === focus) || findings.find((x) => x.id === run.focusId) || findings[findings.length - 1] || null;
  const jobs = jobsFor(state, run, f);
  const lastFailed = jobs.map((j) => j.status).lastIndexOf('failed');
  const activeIdx = jobs.findIndex((j) => j.status === 'active');
  const defaultOpen = lastFailed >= 0 && (activeIdx < 0 || lastFailed < activeIdx) ? jobs[lastFailed].key : activeIdx >= 0 ? jobs[activeIdx].key : null;
  const openJob = openKey === undefined ? defaultOpen : openKey;
  const teams = teamStates(state, run, f);
  const events = runEvents(state, run.id);
  const prs = state.prs.filter((p) => p.runId === run.id);
  const openPrs = prs.filter((p) => p.status === 'open');
  const patches = state.patches.filter((p) => p.runId === run.id);
  const validated = patches.filter((p) => p.checks || p.stage === 'passed' || p.stage === 'failed');
  const confirmed = findings.filter((x) => x.status !== 'confirming' && x.status !== 'not_confirmed');
  const m = runMetrics(state, run);
  const es = expSummary(state, exp);
  const cmp = methodComparison(state);
  const limits = TEAMS.map((t) => teamLimit(exp, t));
  const tokTotal = limits.every((x) => x) ? limits.reduce((a, b) => a + b, 0) : null;
  const finished = isFinished(run);
  const canPause = run.status === 'active' || run.status === 'paused' || (run.remote && run.status === 'queued');
  const unresolved = findings.filter((x) => x.status === 'unresolved');
  const prevRun = state.runs.find((r) => r.expId === run.expId && r.index === run.index - 1);

  const act = async (label, fn) => {
    setBusy(label); setError('');
    try { await fn(); } catch (e) { setError(e.message || String(e)); }
    setBusy('');
  };
  const pauseText = run.pausing ? 'Pausing…' : run.status === 'paused' ? 'Resume run' : 'Pause run';

  const banners = [];
  if (error) banners.push(<Flash key="err" tone="danger" iconColor="var(--red-text)">{error}</Flash>);
  const pd = run.status === 'approval' ? run.pendingDowngrade : null;
  if (pd) {
    const team = (TEAM[pd.team] || { name: pd.team }).name.toLowerCase();
    banners.push(
      <Flash key="approve" action={
        <span className="row-flex" style={{ gap: 6 }}>
          <Button size="sm" variant="primary" disabled={!!busy} onClick={() => act('approve', () => api.decideDowngrade(run.id, 'approve'))}>{'Switch to ' + modelName(state, pd.to)}</Button>
          <Button size="sm" disabled={!!busy} onClick={() => act('retry', () => api.decideDowngrade(run.id, 'retry'))}>Try the same model</Button>
          <Button size="sm" className="btn-danger" disabled={!!busy} onClick={() => setConfirmStop(true)}>Stop run</Button>
        </span>
      }>
        <span className="strong">{modelName(state, pd.from) + ' reached its usage limit.'}</span>
        {' Switch the ' + team + ' to ' + modelName(state, pd.to) + '? The run waits for your answer, and the time it waits is not counted as repair time.'}
      </Flash>,
    );
  }
  const downgrades = run.downgrades || [];
  if (downgrades.length && !pd) {
    banners.push(
      <Flash key="switched" tone="info" icon="sync" iconColor="var(--accent)">
        {downgrades.map((d, i) => (
          <React.Fragment key={i}>{i ? ' ' : ''}<span className="strong">{(TEAM[d.team] || { name: d.team }).name + ':'}</span>{' ' + modelName(state, d.from) + ' → ' + modelName(state, d.to) + (d.approved_by_user ? ' (approved by you).' : ' (switched automatically).')}</React.Fragment>
        ))}
        {' Calls after the switch are marked in Token usage.'}
      </Flash>,
    );
  }
  if (openPrs.length) {
    banners.push(
      <Flash key="pr" icon="pr" action={<Button size="sm" variant="primary" href={'#/pr/' + openPrs[0].id}>Review pull request</Button>}>
        <span className="strong">{plural(openPrs.length, 'pull request')}</span>{openPrs.length === 1 ? ' is' : ' are'} waiting for your review
      </Flash>,
    );
  }
  if (run.pausing) banners.push(<Flash key="pausing" tone="info" icon="clock" iconColor="var(--accent)">Pausing after the current step. A model call that has started finishes first.</Flash>);
  if (run.stopping) banners.push(<Flash key="stopping" tone="info" icon="clock" iconColor="var(--accent)">Stopping at the next budget check. Everything recorded so far is kept.</Flash>);
  if (run.status === 'stopped') {
    banners.push(
      <Flash key="stop" tone="danger" iconColor="var(--red-text)">
        <span className="strong">{run.statusNote || 'Stopped'}.</span>{' The run stopped and saved its evidence. '}
        {unresolved.length ? <>Unresolved: {unresolved.map((x, i) => <React.Fragment key={x.id}>{i ? ', ' : ''}<a href={'#/evidence/' + x.id}>{lc(x.kind)}</a></React.Fragment>)}.</> : null}
      </Flash>,
    );
  }
  if (run.status === 'failed') banners.push(<Flash key="fail" tone="danger" iconColor="var(--red-text)"><span className="strong">{run.statusNote || 'Run failed'}.</span>{run.remote ? ' Details are in Activity.' : ' Nothing was attacked or changed. '}{exp.cancelledNote || ''}</Flash>);
  if (run.status === 'completed') {
    banners.push(
      <Flash key="done" tone="success" icon="check" iconColor="var(--green-text)">
        <span className="strong">Run finished.</span>{' ' + m.repaired + ' of ' + m.findings + ' findings repaired, ' + m.merged + ' merged. '}
        {unresolved.length ? <>Unresolved: {unresolved.map((x, i) => <React.Fragment key={x.id}>{i ? ', ' : ''}<a href={'#/evidence/' + x.id}>{lc(x.kind)}</a></React.Fragment>)}.</> : null}
      </Flash>,
    );
  }
  if (run.status === 'queued') {
    banners.push(
      <Flash key="queued" tone="info" icon="clock" iconColor="var(--accent)" action={run.remote ? null : <Button size="sm" icon="play" onClick={() => api.startRun(run.id)}>Start now</Button>}>
        <span className="strong">Queued.</span>{run.remote ? ' The backend runs one experiment at a time; this one starts when the runner is free.' : prevRun ? ' Starts when ' + runTitle(state, prevRun) + ' finishes.' : ' Waiting to start.'}
      </Flash>,
    );
  }

  // Token budgets are for the whole run: compare what the team has used in the run with its budget.
  const runUsed = runTokens(state, run);
  const teamRow = (t) => {
    const pick = pickOf(run, exp, t);
    const switched = pick !== exp.models[t];
    const b = run.remote && run.usageByTeam ? run.usageByTeam[t] : null;
    const used = b ? (t === 'blue' ? b.budgeted_tokens : b.total_tokens) || 0 : runUsed[t];
    const lim = teamLimit(exp, t);
    const p = lim ? Math.round((used / lim) * 100) : 0;
    const [text, tone] = teams[t];
    return (
      <div className="team-row" key={t}>
        <div className="team-info">
          <div className="row-flex">
            <Dot color={TEAM[t].dot} />
            <span className="strong">{TEAM[t].name}</span>
            <Label tone={tone}>{text}</Label>
            {switched ? <Label tone="accent" title={'Switched from ' + modelName(state, exp.models[t].id)}>Switched</Label> : null}
          </div>
          <span className="small muted" style={{ paddingLeft: 18 }}>{modelLine(state, pick)}</span>
        </div>
        <div className="team-usage">
          <div className="small muted" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{t === 'blue' && run.remote ? 'Repair tokens this run' : 'Tokens this run'}</span>
            <span><span className="strong" style={{ color: 'var(--label)' }}>{fmtNum(used)}</span>{lim ? ' / ' + fmtNum(lim) : ' · no limit'}</span>
          </div>
          <Bar pct={p} color={TEAM[t].dot} label={lim ? p + '% of the ' + TEAM[t].name.toLowerCase() + ' token limit used' : 'No token limit'} />
        </div>
      </div>
    );
  };

  const main = (
    <div className="stack">
      <Box title="Teams" right={f ? 'Status: current vulnerability · tokens: whole run' : 'Whole run'}>{TEAMS.map(teamRow)}</Box>

      <Box
        title={f ? f.kind : (run.status === 'queued' ? 'Not started' : 'Finding vulnerabilities')}
        titleExtra={run.loop && exp.method !== 'single' ? <Label>{'Loop ' + run.loop + ' of ' + maxAttempts(exp)}</Label> : null}
        right={f ? fmtShort(f.timeMs) + ' of ' + limitText(exp.limits.time, exp.limits.unit) + ' used' : fmtShort(run.simMs) + ' elapsed'}
      >
        {jobs.map((j) => {
          const expanded = openJob === j.key;
          return (
            <div className="job" key={j.key}>
              <button type="button" className="job-btn" aria-expanded={expanded} onClick={() => setOpenKey(expanded ? null : j.key)}>
                <span className="job-chev" style={{ transform: expanded ? 'rotate(90deg)' : 'none' }}><Icon name="chevron" /></span>
                <StatusIcon kind={j.status === 'active' && (run.status === 'paused' || run.status === 'approval') ? 'paused' : j.status} />
                <span className="job-name" style={{ fontWeight: j.status === 'active' ? 600 : 400 }}>{j.name}</span>
                <span className="job-owner">{j.owner}</span>
                <span className="job-time">{j.ms != null && (j.ms > 0 || j.status !== 'pending') ? fmtDur(j.ms) : '–'}</span>
              </button>
              {expanded ? (
                <div className="job-lines">
                  {j.lines.map(([t, tone], i) => <span key={i} style={{ color: LINE[tone] || LINE[''] }}>{t}</span>)}
                  {j.prId ? <a href={'#/pr/' + j.prId} style={{ fontFamily: 'var(--font)' }}>Open the pull request</a> : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </Box>

      <Box title="Findings" titleExtra={<Counter>{confirmed.length}</Counter>} right={findings.length > 1 ? 'Select a finding to see its steps' : undefined}>
        {findings.length ? (
          <div className="table-wrap">
            <table className="table stacked">
              <thead><tr><th scope="col">Finding</th><th scope="col">Endpoint</th><th scope="col" className="num">Attempts</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {findings.map((x) => {
                  const [text, tone] = FINDING_STATUS[x.status] || [x.status, 'default'];
                  const on = f && f.id === x.id && findings.length > 1;
                  return (
                    <tr key={x.id} className={'clickable' + (on ? ' focused' : '')} onClick={() => { setFocus(x.id); setOpenKey(undefined); }}>
                      <td className="lead strong">
                        <button type="button" onClick={(e) => { e.stopPropagation(); setFocus(x.id); setOpenKey(undefined); }} aria-pressed={!!on}
                          style={{ border: 0, padding: 0, background: 'none', font: 'inherit', fontWeight: 600, color: 'inherit', cursor: 'pointer', textAlign: 'left' }}>{x.kind}</button>
                        {x.requirementId ? <div className="small muted" style={{ fontWeight: 400 }}>{x.requirementId}</div> : null}
                      </td>
                      <td data-label="Endpoint" className="mono small muted">{x.endpoint}</td>
                      <td data-label="Attempts" className="num">{x.attempts + ' of ' + maxAttempts(exp)}</td>
                      <td data-label="Status"><Label tone={tone}>{text}</Label></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <Empty>{run.status === 'queued' ? 'No findings yet. The red team starts after the preflight.' : run.status === 'failed' ? 'No findings: the run stopped before the assessment.' : finished ? 'No vulnerabilities were confirmed.' : 'The red team is still looking.'}</Empty>}
      </Box>

      <Box title="Results" titleExtra={run.remote ? <Label tone="success">Backend measures</Label> : <Label tone="accent">Simulated</Label>} right={finished ? 'Final' : 'So far'}>
        <div className="metrics">
          {[
            ['Repair success', fmtPct(m.repairRate), (m.findings ? m.repaired + ' of ' + m.findings + ' findings' : 'No findings yet') + ' · target ' + fmtPct(REPAIR_TARGET)],
            ['Functional success', fmtPct(m.functionalRate), m.validations ? 'across ' + plural(m.validations, 'validation') : run.remote ? 'after merging' : 'No validations yet'],
            ['Regressions', String(m.regressions), 'fixes that broke a feature'],
            ['Time', fmtShort(m.timeMs), run.remote ? 'active repair time' : 'simulated run time'],
            ['Tokens', fmtNum(m.tokens), 'all three teams'],
            ['Cost', fmtCost(m.cost), run.remote ? 'from model pricing' : 'at sample prices'],
          ].map(([l, v, sub]) => <div className="metric" key={l}><span className="metric-l">{l}</span><span className="metric-v">{v}</span><span className="metric-l">{sub}</span></div>)}
        </div>
        <div className="metrics-hd">Security and usability (Chapter 3 measures)</div>
        <div className="metrics">
          {[
            ['Attack success', m.attackBefore == null ? '–' : fmtPct(m.attackBefore) + ' → ' + fmtPct(m.attackAfter), 'before → after repair'],
            ['Unnecessary blocking', m.blocking ? fmtPct(m.blocking.rate) : '–', m.blocking
              ? m.blocking.affected.length + ' of ' + m.blocking.policies + ' policies affected' + (m.blocking.unresolved.length ? ', ' + m.blocking.unresolved.length + ' unresolved' : '') + (m.blocking.provisional ? ' · provisional' : '')
              : 'per policy, after repair'],
            ['New weaknesses', m.newWeaknesses == null ? '–' : String(m.newWeaknesses), run.remote ? 'security checks that newly fail' : 'not simulated: always 0'],
            ['Final evaluation', fmtShort(m.finalEvalMs), 'separate from repair time'],
            ['Waiting for review', fmtShort(m.humanWaitMs), 'not counted as repair time'],
            ['Waiting for approval', fmtShort(m.approvalWaitMs), 'model switches, not counted'],
          ].map(([l, v, sub]) => <div className="metric" key={l}><span className="metric-l">{l}</span><span className="metric-v">{v}</span><span className="metric-l">{sub}</span></div>)}
        </div>
        {m.blocking && m.blocking.newly.length ? <div className="row small"><span className="strong">Newly blocked: </span>{m.blocking.newly.join(', ')}</div> : null}
        <div className="row small muted">
          {exp.name + ' · '}
          {es.n ? plural(es.n, 'finished run') + ': repair success ' + fmtPct(es.repairRate) + ' ± ' + fmtPct(es.repairSd) + ', functional success ' + fmtPct(es.functionalRate) + ', ' + fmtShort(es.timeMs) + ' and ' + fmtNum(es.tokens) + ' tokens on average.' : 'no finished runs yet.'}
          {es.n ? (es.n < MIN_REPETITIONS ? ' The ' + fmtPct(REPAIR_TARGET) + ' target is checked after ' + MIN_REPETITIONS + ' runs.' : es.repairRate >= REPAIR_TARGET ? ' Meets the ' + fmtPct(REPAIR_TARGET) + ' target.' : ' Below the ' + fmtPct(REPAIR_TARGET) + ' target.') : ''}
        </div>
      </Box>

      <Box title="Single-pass vs iterative" titleExtra={run.remote ? null : <Label tone="accent">Simulated</Label>} right="Average per finished run">
        <div className="table-wrap">
          <table className="table stacked">
            <thead><tr><th scope="col">Method</th><th scope="col" className="num">Runs</th><th scope="col" className="num">Repair success</th><th scope="col">70% target</th><th scope="col" className="num">Functional success</th><th scope="col" className="num">Blocking</th><th scope="col" className="num">Regressions</th><th scope="col" className="num">Time</th><th scope="col" className="num">Tokens</th><th scope="col" className="num">Cost</th></tr></thead>
            <tbody>
              {cmp.map((c) => (
                <tr key={c.method} className={exp.method === c.method ? 'focused' : ''}>
                  <td className="lead strong">{c.label}</td>
                  <td data-label="Runs" className="num">{c.n + (c.running ? ' (+' + c.running + ' running)' : '')}</td>
                  <td data-label="Repair success" className="num">{fmtPct(c.repairRate) + (c.n > 1 ? ' ± ' + fmtPct(c.repairSd) : '')}</td>
                  <td data-label="70% target">{c.n < MIN_REPETITIONS ? <span className="muted small">{'Needs ' + MIN_REPETITIONS + ' runs'}</span> : c.repairRate >= REPAIR_TARGET ? <Label tone="success">Met</Label> : <Label tone="attention">Not met</Label>}</td>
                  <td data-label="Functional success" className="num">{fmtPct(c.functionalRate)}</td>
                  <td data-label="Blocking" className="num">{fmtPct(c.blockingRate)}</td>
                  <td data-label="Regressions" className="num">{c.regressions == null ? '–' : c.regressions.toFixed(1)}</td>
                  <td data-label="Time" className="num">{c.timeMs == null ? '–' : fmtShort(c.timeMs)}</td>
                  <td data-label="Tokens" className="num">{c.tokens == null ? '–' : fmtNum(c.tokens) + (c.n > 1 ? ' ± ' + fmtNum(c.tokensSd) : '')}</td>
                  <td data-label="Cost" className="num">{fmtCost(c.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Box>
    </div>
  );

  const link = state.link || {};
  const aside = (
    <Side>
      <TokenMeter state={state} run={run} exp={exp} findings={findings} />
      <SideSection title="Summary">
        <KV rows={[
          ['Findings confirmed', String(confirmed.length)],
          ['Fixes proposed', String(patches.filter((p) => p.stage !== 'fixing' && !(p.stage === 'stopped' && !p.valMs)).length)],
          ['Passed validation', patches.filter((p) => p.stage === 'passed').length + ' of ' + validated.length],
          ['Awaiting review', String(openPrs.length)],
        ]} />
      </SideSection>
      <SideSection title="Recent activity" right={<a href="#/activity" className="small">View all</a>}>
        <ul className="list">
          {events.slice(0, 3).map((e) => (
            <li key={e.id}>
              <Dot color={(TEAM[e.team] || TEAM.system).dot} size={8} />
              <span className="grow">{e.short || e.title}</span>
              <span className="small muted">{fmtClock(e.at)}</span>
            </li>
          ))}
          {events.length === 0 ? <li className="muted">Nothing yet</li> : null}
        </ul>
      </SideSection>
      <SideSection title="Limits" right={<a href={'#/run/' + run.id + '/settings'} className="small">Settings</a>}>
        <KV rows={[
          ['Repair time', exp.limits.time + (exp.limits.unit === 'hours' ? ' h' : ' min')],
          ['Tokens', tokTotal ? fmtNum(tokTotal) : 'Per team'],
          ['Total budget', Number(exp.limits.totalTokens) > 0 ? fmtNum(exp.limits.totalTokens) : 'None'],
          ['Repair loops', exp.method === 'single' ? '1 (single pass)' : maxAttempts(exp) + ' for the run'],
        ]} />
      </SideSection>
      {run.remote ? (
        <SideSection title="Connection" right={<Label tone={link.status === 'error' ? 'danger' : 'success'}>{link.status === 'error' ? 'Offline' : 'Live'}</Label>}>
          <p className="hint">Guardian backend {link.base ? <code className="mono">{link.base}</code> : 'through the dev server'}{run.simulatedTarget ? ', simulated target application.' : ', real target application.'} Updates every 2 seconds.</p>
        </SideSection>
      ) : (
        <SideSection title="Simulation" right={<Label tone="accent">Simulated</Label>}>
          <div className="stack-8">
            <label htmlFor="sim-speed" className="small muted">Clock speed for every simulated run</label>
            <Select id="sim-speed" value={String(state.settings.speed)} onChange={(e) => dispatch({ type: 'settings/set', key: 'speed', value: Number(e.target.value) })}>
              <option value="60">1 second = 1 minute</option>
              <option value="300">1 second = 5 minutes</option>
              <option value="1200">1 second = 20 minutes</option>
            </Select>
            <p className="hint">No real model is called and nothing is attacked. Connect the Guardian backend in Settings → Runner.</p>
          </div>
        </SideSection>
      )}
    </Side>
  );

  return (
    <main className="main">
      <PageHead
        crumbs={[['Runs', '#/runs'], [exp.name]]}
        title={runTitle(state, run)}
        titleExtra={<Label large tone={st.tone} icon={STATUS_ICON[run.status] || 'clock'}>{run.pausing ? 'Pausing' : st.text}</Label>}
        sub={<>
          <span><span className="strong" style={{ color: 'var(--label)' }}>{exp.name}</span>{' on ' + exp.appName + ' · ' + runWhen(run)}</span>
          <SourceLabel item={run} />
        </>}
        actions={<>
          {canPause ? (
            <Button disabled={!!busy || run.pausing} onClick={() => act('pause', () => (run.status === 'paused' || run.pausing ? api.resumeRun(run.id) : api.pauseRun(run.id)))} icon={run.status === 'paused' ? 'play' : 'pause'}>
              {pauseText}
            </Button>
          ) : null}
          {!finished ? <Button className="btn-danger" icon="stop" iconColor="var(--red-text)" disabled={!!busy || run.stopping} onClick={() => setConfirmStop(true)}>Stop</Button> : null}
          <Button href={'#/run/' + run.id + '/settings'} icon="gear">Run settings</Button>
        </>}
      />
      {banners.length ? <div className="banner-wrap">{banners}</div> : null}
      <Layout main={main} aside={aside} />
      {confirmStop ? (
        <Dialog title="Stop this run?" onClose={() => setConfirmStop(false)} footer={<>
          <Button onClick={() => setConfirmStop(false)}>Keep running</Button>
          <Button className="btn-danger-solid" onClick={() => { setConfirmStop(false); act('stop', () => (run.status === 'approval' ? api.decideDowngrade(run.id, 'stop') : api.stopRun(run.id))); }}>Stop run</Button>
        </>}>
          <p className="p0">The run stops {run.remote ? 'at its next budget check' : 'now'}. Everything recorded so far is kept, and findings without an approved fix are reported as unresolved. This cannot be undone.</p>
        </Dialog>
      ) : null}
    </main>
  );
}
