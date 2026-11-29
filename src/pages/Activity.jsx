import React, { useState } from 'react';
import { useStore } from '../store/store.jsx';
import { getRun, getExp, getModel, runEvents, runFindings, runTitle, sortedRuns } from '../store/selectors.js';
import { Box, Button, DataLabel, Empty, FilterTabs, Label, PageHead, Select } from '../components/ui.jsx';
import { TEAM } from '../theme.js';
import { fmtClock, fmtDay } from '../format.js';

const ACTION = { pr: ['Open pull request', (id) => '#/pr/' + id], tests: ['Test results', (id) => '#/patch/' + id + '/tests'], diff: ['View diff', (id) => '#/patch/' + id], evidence: ['Evidence', (id) => '#/evidence/' + id] };

export default function Activity() {
  const { state, dispatch } = useStore();
  const [team, setTeam] = useState('all');
  const [finding, setFinding] = useState('all');
  const run = getRun(state, state.ui.currentRunId) || state.runs[0];
  if (!run) return <main className="main"><Empty>No runs yet.</Empty></main>;
  const exp = getExp(state, run);
  const all = runEvents(state, run.id);
  const findings = runFindings(state, run.id);
  const byFinding = all.filter((e) => finding === 'all' || e.findingId === finding);
  const teamKey = (e) => (e.team === 'you' ? 'system' : e.team);
  const count = (k) => byFinding.filter((e) => k === 'all' || teamKey(e) === k).length;
  const chips = [['all', 'All'], ['red', 'Red team'], ['blue', 'Blue team'], ['validation', 'Validation team'], ['system', 'System']].map(([k, l]) => [k, l, count(k)]);
  const events = byFinding.filter((e) => team === 'all' || teamKey(e) === team);
  const today = fmtDay(Date.now());
  const who = (e) => {
    if (e.team === 'you') return 'You';
    const t = TEAM[e.team] || TEAM.system;
    if (e.team === 'system') return t.name;
    const m = getModel(state, exp.models[e.team].id);
    return t.name + (m ? ' · ' + m.name : '');
  };
  const pickRun = (id) => { dispatch({ type: 'ui/currentRun', runId: id }); setFinding('all'); };
  const groups = [];
  sortedRuns(state).forEach((r) => {
    const e = getExp(state, r);
    let g = groups.find((x) => x.id === e.id);
    if (!g) { g = { id: e.id, name: e.name, runs: [] }; groups.push(g); }
    g.runs.push(r);
  });

  return (
    <main className="main">
      <PageHead
        crumbs={[['Runs', '#/runs'], [runTitle(state, run), '#/run/' + run.id], ['Activity']]}
        title="Activity"
        label={<DataLabel sample={run.sample} simulated={!run.sample} />}
        actions={
          <div className="toolbar-pick">
            <label htmlFor="run-pick">Run</label>
            <Select id="run-pick" value={run.id} onChange={(e) => pickRun(e.target.value)} style={{ width: 180, maxWidth: '100%' }} title={exp.name + ' · ' + runTitle(state, run)}>
              {groups.map((g) => (
                <optgroup key={g.id} label={g.name}>
                  {g.runs.map((r) => <option key={r.id} value={r.id}>{runTitle(state, r)}</option>)}
                </optgroup>
              ))}
            </Select>
          </div>
        }
      />
      <Box>
        <div className="box-hd">
          <FilterTabs label="Filter by team" items={chips} value={team} onChange={setTeam} />
          <div className="toolbar-pick">
            <label htmlFor="finding-pick" className="sr-only">Finding</label>
            <Select id="finding-pick" value={finding} onChange={(e) => setFinding(e.target.value)} style={{ width: 220 }}>
              <option value="all">All findings</option>
              {findings.map((x) => <option key={x.id} value={x.id}>{x.kind}</option>)}
            </Select>
          </div>
        </div>
        {events.map((e) => {
          const t = TEAM[e.team] || TEAM.system;
          const f = e.findingId && findings.find((x) => x.id === e.findingId);
          const day = fmtDay(e.at);
          const act = e.action && ACTION[e.action.kind];
          return (
            <div className="event" key={e.id}>
              <span aria-hidden="true" className="dot" style={{ width: 10, height: 10, marginTop: 6, background: t.dot }} />
              <div className="event-body">
                <div className="row-flex" style={{ gap: '4px 8px' }}>
                  <span className="strong">{e.title}</span>
                  {f ? <Label>{f.kind}</Label> : null}
                </div>
                <span className="muted">{e.detail}</span>
                <span className="small muted">{[who(e), (day === today ? '' : day + ' ') + fmtClock(e.at), e.meta].filter(Boolean).join(' · ')}</span>
              </div>
              {act ? <div className="event-action"><Button size="sm" href={act[1](e.action.id)} style={{ boxShadow: 'none' }}>{act[0]}</Button></div> : null}
            </div>
          );
        })}
        {events.length === 0 ? <Empty>{all.length ? 'No activity matches these filters' : 'No activity yet for this run'}</Empty> : null}
      </Box>
      <p className="foot-note">{'Showing ' + events.length + ' of ' + all.length + ' events'}</p>
    </main>
  );
}
