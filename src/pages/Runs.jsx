import React, { useState } from 'react';
import { useStore } from '../store/store.jsx';
import { sortedRuns, getExp, getModel, runStatus, runWhen, runCounts, runTitle } from '../store/selectors.js';
import { Box, Button, DataLabel, Dot, Empty, FilterTabs, Flash, Label, PageHead, SearchInput } from '../components/ui.jsx';
import Icon, { StatusIcon } from '../components/Icon.jsx';
import { TEAMS, TEAM } from '../theme.js';

export default function Runs() {
  const { state } = useStore();
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const runs = sortedRuns(state).map((r) => {
    const exp = getExp(state, r);
    const models = TEAMS.map((t) => ({ dot: TEAM[t].dot, name: (getModel(state, exp.models[t].id) || { name: 'Unknown model' }).name }));
    return { run: r, exp, models, st: runStatus(r), counts: runCounts(state, r), app: exp.appName };
  });
  const inTab = (x, k) => k === 'all' || x.st.tab === k;
  const q = query.trim().toLowerCase();
  const matches = (x) => !q || [x.exp.name, runTitle(state, x.run), x.app, ...x.models.map((m) => m.name)].join(' ').toLowerCase().includes(q);
  const tabs = [['all', 'All'], ['active', 'Active'], ['completed', 'Completed'], ['failed', 'Failed']].map(([k, label]) => [k, label, runs.filter((x) => inTab(x, k)).length]);
  const rows = runs.filter((x) => inTab(x, filter) && matches(x));
  const hasSample = state.runs.some((r) => r.sample);
  const link = state.link || {};
  const remote = link.mode === 'guardian';

  return (
    <main className="main">
      <PageHead
        title="Runs"
        label={remote ? <DataLabel remote /> : <DataLabel sample={hasSample} simulated={!hasSample} />}
        actions={<Button variant="primary" href="#/new" icon="plus">New experiment</Button>}
      />
      {remote && link.status === 'error' ? <div className="banner-wrap"><Flash tone="danger" iconColor="var(--red-text)" action={<Button size="sm" href="#/settings">Runner settings</Button>}>{'The Guardian backend is not reachable (' + link.error + '). Start it with guardian serve, or switch back to the demo.'}</Flash></div> : null}
      <Box>
        <div className="box-hd">
          <FilterTabs label="Filter runs" items={tabs} value={filter} onChange={setFilter} />
          <SearchInput id="run-search" label="Filter runs" placeholder="Filter runs" value={query} onChange={(e) => setQuery(e.target.value)} className="w-260" />
        </div>
        {rows.map(({ run, exp, models, st, counts, app }) => (
          <div className="run-row" key={run.id}>
            <span style={{ flex: 'none', display: 'flex', alignSelf: 'flex-start', marginTop: 2 }}><StatusIcon kind={st.icon} /></span>
            <div className="run-main">
              <div className="row-flex" style={{ gap: '4px 8px' }}>
                <a href={'#/run/' + run.id} className="run-title">{exp.name}</a>
                <Label tone={st.tone}>{st.text}</Label>
              </div>
              <span className="small muted">{runTitle(state, run) + ' · ' + app + ' · ' + runWhen(run)}</span>
              <div className="models-line">
                {models.map((m, i) => <span key={i}><Dot color={m.dot} size={8} />{m.name}</span>)}
              </div>
            </div>
            {counts.found > 0 ? (
              <div className="run-counts">
                <span><Icon name="bug" size={14} />{counts.found + ' found'}</span>
                <span><Icon name="check" size={14} />{counts.fixed + ' fixed'}</span>
                {counts.toReview > 0 ? <span style={{ color: 'var(--orange-text)' }}><Icon name="pr" size={14} color="var(--orange-text)" />{counts.toReview + ' to review'}</span> : null}
              </div>
            ) : null}
          </div>
        ))}
        {rows.length === 0 ? <Empty>{runs.length ? 'No runs match' : remote ? (link.status === 'ok' ? <>No runs on the backend yet. <a href="#/new">Start an experiment</a>.</> : 'Connecting to the Guardian backend…') : 'No runs yet'}</Empty> : null}
      </Box>
      <p className="foot-note">{rows.length + ' of ' + runs.length + ' runs'}</p>
    </main>
  );
}
