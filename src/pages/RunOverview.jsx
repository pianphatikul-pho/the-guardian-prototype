import React, { useEffect, useState } from 'react';
import { useStore } from '../store/store.jsx';
import {
  getRun, getExp, getModel, runFindings, runEvents, runStatus, runTitle, runWhen, modelLine, jobsFor, teamStates,
  FINDING_STATUS, maxAttempts, runMetrics, expSummary, methodComparison, isFinished, lc,
} from '../store/selectors.js';
import { Box, Button, Counter, DataLabel, Dot, Empty, Flash, KV, Label, Layout, PageHead, Select, Side, SideSection, Bar } from '../components/ui.jsx';
import Icon, { StatusIcon } from '../components/Icon.jsx';
import { TEAMS, TEAM } from '../theme.js';
import { fmtNum, fmtDur, fmtShort, fmtClock, fmtPct, fmtCost, limitText, plural } from '../format.js';

const LINE = { ok: '#1A7F37', bad: '#D1242F', '': '#1F2328' };

export default function RunOverview({ runId }) {
  const { state, dispatch, api } = useStore();
  const run = getRun(state, runId || state.ui.currentRunId) || state.runs.find((r) => r.status === 'active') || state.runs[0];
  const [focus, setFocus] = useState(null);
  const [openKey, setOpenKey] = useState(undefined);
  useEffect(() => { if (run) dispatch({ type: 'ui/currentRun', runId: run.id }); }, [run && run.id]);
  if (!run) return <main className="main"><Empty>No runs yet. <a href="#/new">Start a new experiment</a>.</Empty></main>;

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
  const validated = patches.filter((p) => p.checks);
  const confirmed = findings.filter((x) => x.status !== 'confirming');
  const m = runMetrics(state, run);
  const es = expSummary(state, exp);
  const cmp = methodComparison(state);
  const tokTotal = TEAMS.reduce((a, t) => a + (Number(exp.limits.tokens[t]) || 0), 0);
  const canPause = run.status === 'active' || run.status === 'paused';
  const unresolved = findings.filter((x) => x.status === 'unresolved');
  const prevRun = state.runs.find((r) => r.expId === run.expId && r.index === run.index - 1);

  const bigLabel = (
    <span className="lbl lbl-lg" style={{ background: st.bg }}>
      {run.status === 'paused'
        ? <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="4.5" y="3.5" width="2.5" height="9" rx="0.5" fill="#FFFFFF" /><rect x="9" y="3.5" width="2.5" height="9" rx="0.5" fill="#FFFFFF" /></svg>
        : <Icon name={run.status === 'completed' ? 'check' : run.status === 'failed' ? 'x' : run.status === 'stopped' ? 'alert' : 'clock'} color="#FFFFFF" />}
      {st.text}
    </span>
  );

  const banners = [];
  if (openPrs.length) {
    banners.push(
      <Flash key="pr" icon="pr" action={<Button size="sm" href={'#/pr/' + openPrs[0].id}>Review pull request</Button>}>
        <span className="strong">{plural(openPrs.length, 'pull request')}</span>{openPrs.length === 1 ? ' is' : ' are'} waiting for your review
      </Flash>,
    );
  }
  if (run.status === 'stopped') {
    banners.push(
      <Flash key="stop" tone="danger" iconColor="#D1242F">
        <span className="strong">{run.statusNote}.</span>{' The run stopped and saved its evidence. '}
        {unresolved.length ? <>Unresolved: {unresolved.map((x, i) => <React.Fragment key={x.id}>{i ? ', ' : ''}<a href={'#/evidence/' + x.id}>{lc(x.kind)}</a></React.Fragment>)}.</> : null}
      </Flash>,
    );
  }
  if (run.status === 'failed') {
    banners.push(<Flash key="fail" tone="danger" iconColor="#D1242F"><span className="strong">{run.statusNote || 'Run failed'}.</span>{' Nothing was attacked or changed. '}{exp.cancelledNote || ''}</Flash>);
  }
  if (run.status === 'completed') {
    banners.push(
      <Flash key="done" tone="success" icon="check" iconColor="#1A7F37">
        <span className="strong">Run finished.</span>{' ' + m.repaired + ' of ' + m.findings + ' findings repaired, ' + m.merged + ' merged. '}
        {unresolved.length ? <>Unresolved: {unresolved.map((x, i) => <React.Fragment key={x.id}>{i ? ', ' : ''}<a href={'#/evidence/' + x.id}>{lc(x.kind)}</a></React.Fragment>)}.</> : null}
      </Flash>,
    );
  }
  if (run.status === 'queued') {
    banners.push(
      <Flash key="queued" tone="info" icon="clock" iconColor="#0969DA" action={<Button size="sm" icon="play" onClick={() => api.startRun(run.id)}>Start now</Button>}>
        <span className="strong">Queued.</span>{prevRun ? ' Starts when ' + runTitle(state, prevRun) + ' finishes.' : ' Waiting to start.'}
      </Flash>,
    );
  }

  const teamRow = (t) => {
    const pick = exp.models[t];
    const used = f ? f.usage[t] || 0 : 0;
    const lim = Number(exp.limits.tokens[t]) || 0;
    const p = lim ? Math.round((used / lim) * 100) : 0;
    const [text, tone] = teams[t];
    return (
      <div className="team-row" key={t}>
        <div className="team-info">
          <div className="row-flex">
            <Dot color={TEAM[t].dot} />
            <span className="strong">{TEAM[t].name}</span>
            <Label tone={tone}>{text}</Label>
          </div>
          <span className="small muted" style={{ paddingLeft: 18 }}>{modelLine(state, pick)}</span>
        </div>
        <div className="team-usage">
          <div className="small muted" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Tokens</span>
            <span><span className="strong" style={{ color: '#1F2328' }}>{fmtNum(used)}</span>{' / ' + fmtNum(lim)}</span>
          </div>
          <Bar pct={p} color={TEAM[t].dot} label={p + '% of the ' + TEAM[t].name.toLowerCase() + ' token limit used'} />
        </div>
      </div>
    );
  };

  const main = (
    <div className="stack">
      <Box title="Teams" right={f ? 'Current vulnerability' : 'Whole run'}>
        {TEAMS.map(teamRow)}
      </Box>

      <Box
        title={f ? f.kind : (run.status === 'queued' ? 'Not started' : 'Finding vulnerabilities')}
        titleExtra={f && f.attempts > 0 ? <Label>{'Attempt ' + f.attempts + ' of ' + maxAttempts(exp)}</Label> : null}
        right={f ? fmtShort(f.timeMs) + ' of ' + limitText(exp.limits.time, exp.limits.unit) + ' used' : fmtShort(run.simMs) + ' elapsed'}
      >
        {jobs.map((j) => {
          const expanded = openJob === j.key;
          return (
            <div className="job" key={j.key}>
              <button type="button" className="job-btn" aria-expanded={expanded} onClick={() => setOpenKey(expanded ? null : j.key)}>
                <span className="job-chev" style={{ transform: expanded ? 'rotate(90deg)' : 'none' }}><Icon name="chevron" /></span>
                <StatusIcon kind={j.status === 'active' && run.status === 'paused' ? 'paused' : j.status} />
                <span className="job-name" style={{ fontWeight: j.status === 'active' ? 600 : 400 }}>{j.name}</span>
                <span className="job-owner">{j.owner}</span>
                <span className="job-time">{j.ms != null && (j.ms > 0 || j.status !== 'pending') ? fmtDur(j.ms) : '–'}</span>
              </button>
              {expanded ? (
                <div className="job-lines">
                  {j.lines.map(([t, tone], i) => <span key={i} style={{ color: LINE[tone] || LINE[''] }}>{t}</span>)}
                  {j.prId ? <a href={'#/pr/' + j.prId} style={{ fontFamily: 'inherit' }}>Open the pull request</a> : null}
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
              <thead>
                <tr><th scope="col">Finding</th><th scope="col">Endpoint</th><th scope="col" className="num">Attempts</th><th scope="col">Status</th></tr>
              </thead>
              <tbody>
                {findings.map((x) => {
                  const [text, tone] = FINDING_STATUS[x.status] || ['', 'default'];
                  const on = f && f.id === x.id && findings.length > 1;
                  return (
                    <tr key={x.id} className={'clickable' + (on ? ' focused' : '')} onClick={() => { setFocus(x.id); setOpenKey(undefined); }}>
                      <td className="lead strong">
                        <button type="button" onClick={(e) => { e.stopPropagation(); setFocus(x.id); setOpenKey(undefined); }} aria-pressed={!!on}
                          style={{ border: 0, padding: 0, background: 'none', font: 'inherit', fontWeight: 600, color: 'inherit', cursor: 'pointer', textAlign: 'left' }}>{x.kind}</button>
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
        ) : <Empty>{run.status === 'queued' ? 'No findings yet. The red team starts after the preflight.' : run.status === 'failed' ? 'No findings: the run stopped at the preflight.' : 'The red team is still looking.'}</Empty>}
      </Box>

      <Box title="Results" titleExtra={<Label tone="accent">Simulated</Label>} right={isFinished(run) ? 'Final' : 'So far'}>
        <div className="metrics">
          {[
            ['Repair success', fmtPct(m.repairRate), m.findings ? m.repaired + ' of ' + m.findings + ' findings' : 'No findings yet'],
            ['Functional success', fmtPct(m.functionalRate), m.validations ? 'across ' + plural(m.validations, 'validation') : 'No validations yet'],
            ['Regressions', String(m.regressions), 'fixes that broke a feature'],
            ['Time', fmtShort(m.timeMs), 'simulated run time'],
            ['Tokens', fmtNum(m.tokens), 'all three teams'],
            ['Cost', fmtCost(m.cost), 'at sample prices'],
          ].map(([l, v, sub]) => (
            <div className="metric" key={l}><span className="metric-l">{l}</span><span className="metric-v">{v}</span><span className="metric-l">{sub}</span></div>
          ))}
        </div>
        <div className="row small muted" style={{ borderTop: '1px solid #D1D9E0' }}>
          {exp.name + ' · '}
          {es.n ? plural(es.n, 'finished run') + ': repair success ' + fmtPct(es.repairRate) + ', functional success ' + fmtPct(es.functionalRate) + ', ' + fmtShort(es.timeMs) + ' and ' + fmtNum(es.tokens) + ' tokens on average.' : 'no finished runs yet.'}
        </div>
      </Box>

      <Box title="Single-pass vs iterative" titleExtra={<Label tone="accent">Simulated</Label>} right="Average per finished run">
        <div className="table-wrap">
          <table className="table stacked">
            <thead><tr><th scope="col">Method</th><th scope="col" className="num">Runs</th><th scope="col" className="num">Repair success</th><th scope="col" className="num">Functional success</th><th scope="col" className="num">Regressions</th><th scope="col" className="num">Time</th><th scope="col" className="num">Tokens</th><th scope="col" className="num">Cost</th></tr></thead>
            <tbody>
              {cmp.map((c) => (
                <tr key={c.method} className={exp.method === c.method ? 'focused' : ''}>
                  <td className="lead strong">{c.label}</td>
                  <td data-label="Runs" className="num">{c.n + (c.running ? ' (+' + c.running + ' running)' : '')}</td>
                  <td data-label="Repair success" className="num">{fmtPct(c.repairRate)}</td>
                  <td data-label="Functional success" className="num">{fmtPct(c.functionalRate)}</td>
                  <td data-label="Regressions" className="num">{c.regressions == null ? '–' : c.regressions.toFixed(1)}</td>
                  <td data-label="Time" className="num">{c.timeMs == null ? '–' : fmtShort(c.timeMs)}</td>
                  <td data-label="Tokens" className="num">{c.tokens == null ? '–' : fmtNum(c.tokens)}</td>
                  <td data-label="Cost" className="num">{fmtCost(c.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Box>
    </div>
  );

  const aside = (
    <Side>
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
          ['Tokens', fmtNum(tokTotal)],
          ['Fix attempts', String(maxAttempts(exp))],
        ]} />
      </SideSection>
      <SideSection title="Simulation" right={<Label tone="accent">Simulated</Label>}>
        <div className="stack-8">
          <label htmlFor="sim-speed" className="small muted">Clock speed for every simulated run</label>
          <Select id="sim-speed" value={String(state.settings.speed)} onChange={(e) => dispatch({ type: 'settings/set', key: 'speed', value: Number(e.target.value) })}>
            <option value="60">1 second = 1 minute</option>
            <option value="300">1 second = 5 minutes</option>
            <option value="1200">1 second = 20 minutes</option>
          </Select>
          <p className="hint">No real model is called and nothing is attacked. Results use seeded randomness, so the same settings replay the same way.</p>
        </div>
      </SideSection>
    </Side>
  );

  return (
    <main className="main">
      <PageHead
        crumbs={[['Runs', '#/runs'], [exp.name]]}
        title={runTitle(state, run)}
        titleExtra={bigLabel}
        sub={<>
          <span><span className="strong" style={{ color: '#1F2328' }}>{exp.name}</span>{' on ' + exp.appName + ' · ' + runWhen(run)}</span>
          <DataLabel sample={run.sample} simulated={!run.sample} />
        </>}
        actions={<>
          {canPause ? (
            <Button onClick={() => (run.status === 'paused' ? api.resumeRun(run.id) : api.pauseRun(run.id))} style={{ boxShadow: 'none' }}>
              {run.status === 'paused' ? 'Resume run' : 'Pause run'}
            </Button>
          ) : null}
          <Button href={'#/run/' + run.id + '/settings'} icon="gear">Run settings</Button>
        </>}
      />
      {banners.length ? <div className="banner-wrap">{banners}</div> : null}
      <Layout main={main} aside={aside} />
    </main>
  );
}
