import React, { useState } from 'react';
import { useStore } from '../store/store.jsx';
import { getRun, getExp, runFindings, runGuidance, runTitle, sortedRuns, lc } from '../store/selectors.js';
import { Box, Button, Counter, DataLabel, Dot, Empty, FilterTabs, Flash, Label, Layout, PageHead, Select, Side, SideSection, SourceLabel } from '../components/ui.jsx';
import Icon, { StatusIcon } from '../components/Icon.jsx';
import { fmtWhen } from '../format.js';

const PATCH_LABEL = { passed: ['Passed', 'success'], failed: ['Failed', 'danger'], fixing: ['Writing', 'accent'], validating: ['Validating', 'accent'], stopped: ['Stopped', 'attention'] };
const when = (at) => (Date.now() - at < 60000 && Date.now() >= at ? 'just now' : fmtWhen(at));

function versionMeta(g) {
  const parts = ['Version ' + g.n];
  if (g.scope) parts.push('for ' + g.scope);
  if (g.source === 'reviewer') parts.push('from reviewer feedback' + (g.prNumber ? ' on pull request #' + g.prNumber : ''));
  if (g.source === 'self_refine') parts.push('refined by the agent after a failed attempt');
  if (g.source === 'restore' && g.restoredFrom) parts.push('restored from version ' + g.restoredFrom);
  parts.push(g.source === 'manual' || g.source === 'restore' ? 'saved ' + when(g.at) : when(g.at));
  return parts.join(' · ');
}

function Editor({ runId, versions, api, agent, remote, canSave }) {
  const latest = versions[0];
  const [text, setText] = useState(latest ? latest.text : '');
  const [note, setNote] = useState('');
  const [tab, setTab] = useState('write');
  const [restoredFrom, setRestoredFrom] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const unchanged = !latest || text.trim() === latest.text.trim();
  const nextN = versions.reduce((a, g) => Math.max(a, g.n), 0) + 1;
  const save = async () => {
    if (unchanged || !canSave) return;
    setSaving(true); setError('');
    try { await api.saveGuidance(runId, text, note.trim(), agent, restoredFrom); } catch (e) { setError(e.message || String(e)); setSaving(false); }
  };
  const who = agent === 'red' ? 'red team' : 'blue team';
  return (
    <div className="stack">
      <Box
        title={agent === 'red' ? 'Testing instructions' : 'Repair guidance'}
        titleExtra={<Label>{'Version ' + (latest ? latest.n : 1)}</Label>}
        right={latest ? (latest.source === 'default' ? 'Created ' : 'Edited ') + when(latest.at) : ''}
        footer={<><Icon name="lock" size={14} />Tests, policy and limits are locked</>}
      >
        <div style={{ padding: 16 }} className="stack-16" >
          <div className="editor">
            <div role="tablist" aria-label="Editor" className="tabs">
              <button type="button" role="tab" className="tab" aria-selected={tab === 'write'} onClick={() => setTab('write')}>Write</button>
              <button type="button" role="tab" className="tab" aria-selected={tab === 'preview'} onClick={() => setTab('preview')}>Preview</button>
            </div>
            {tab === 'write' ? (
              <>
                <label htmlFor="guidance" className="sr-only">{'Instructions for the ' + who}</label>
                <textarea id="guidance" rows="7" value={text} onChange={(e) => setText(e.target.value)} />
              </>
            ) : <div className="preview">{text}</div>}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 8 }}>
            <div className="field" style={{ flex: '1 1 280px' }}>
              <label htmlFor="rev-note" className="field-label">Revision note</label>
              <input id="rev-note" type="text" className="input" placeholder="What changed and why?" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <Button variant="primary" onClick={save} disabled={unchanged || saving || !canSave}>{saving ? 'Saving…' : 'Save as version ' + nextN}</Button>
          </div>
          {error ? <Flash tone="danger" iconColor="var(--red-text)">{'Not saved: ' + error}</Flash> : null}
          <p className="hint" style={{ marginTop: -8 }}>{!canSave ? 'This run has not started yet, so it has no instructions to edit.' : 'The ' + who + ' uses the newest version on its next ' + (agent === 'red' ? 'request' : 'fix attempt') + (remote ? ' (saved on the backend).' : '.')}</p>
        </div>
      </Box>
      <Box title="Version history" titleExtra={<Counter>{versions.length}</Counter>}>
        {versions.map((g, i) => (
          <div className="version" key={g.id}>
            <Icon name="history" />
            <div className="version-body">
              <div className="row-flex">
                <span className="strong">{g.title}</span>
                {i === 0 ? <Label tone="success">Current</Label> : null}
              </div>
              <span className="small muted">{versionMeta(g)}</span>
            </div>
            {i > 0 ? <Button size="sm" style={{ boxShadow: 'none' }} onClick={() => { setText(g.text); setNote('Restore version ' + g.n); setTab('write'); setRestoredFrom(g.n); }}>Restore</Button> : null}
          </div>
        ))}
      </Box>
    </div>
  );
}

export default function FeedbackLoop() {
  const { state, dispatch, api } = useStore();
  const [agent, setAgent] = useState('blue');
  const remote = !!(state.link && state.link.mode === 'guardian');
  const run = getRun(state, state.ui.currentRunId) || state.runs[0];
  if (!run) return <main className="main"><Empty>No runs yet.</Empty></main>;
  // Connected runs keep red and blue instructions; newest first (versions can repeat per finding).
  const versions = runGuidance(state, run.id).filter((g) => (g.agent || 'blue') === agent).sort((a, b) => b.at - a.at || b.n - a.n);
  const findings = runFindings(state, run.id).filter((f) => f.status !== 'confirming');
  const patches = state.patches.filter((p) => p.runId === run.id);
  const failures = [];
  patches.forEach((p) => {
    if (!p.checks) return;
    const f = findings.find((x) => x.id === p.findingId);
    p.checks.functional.filter((c) => !c.passed).forEach((c) => failures.push({ key: p.id + c.name, name: c.name, sub: (f ? f.short : '') + ' · attempt ' + p.attempt, id: p.id }));
    p.checks.variants.filter((c) => !c.blocked).forEach((c) => failures.push({ key: p.id + c.name, name: 'Variant got through: ' + c.name, sub: (f ? f.short : '') + ' · attempt ' + p.attempt, id: p.id }));
    (p.checks.originals || []).filter((c) => !c.blocked).forEach((c) => failures.push({ key: p.id + c.name, name: 'Exploit still works: ' + c.name, sub: (f ? f.short : '') + ' · attempt ' + p.attempt, id: p.id }));
    (p.checks.violations || []).forEach((v, i) => failures.push({ key: p.id + 'v' + i, name: v, sub: (f ? f.short : '') + ' · attempt ' + p.attempt, id: p.id }));
  });
  const options = sortedRuns(state).map((r) => [r.id, getExp(state, r).name + ' · ' + runTitle(state, r)]);
  const latest = versions[0];

  return (
    <main className="main">
      <PageHead
        title="Feedback loop"
        label={<SourceLabel item={run} />}
        below={remote ? <FilterTabs label="Agent" items={[['blue', 'Blue team · repair'], ['red', 'Red team · testing']]} value={agent} onChange={setAgent} /> : null}
        actions={
          <div className="toolbar-pick">
            <label htmlFor="fb-run">Run</label>
            <Select id="fb-run" value={run.id} onChange={(e) => dispatch({ type: 'ui/currentRun', runId: e.target.value })} style={{ width: 340, maxWidth: '100%' }}>
              {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </Select>
          </div>
        }
      />
      <Layout
        main={<Editor key={run.id + ':' + agent + ':' + (latest ? latest.id : 0)} runId={run.id} versions={versions} api={api} agent={agent} remote={remote} canSave={versions.length > 0} />}
        aside={
          <Side>
            <SideSection title="Confirmed findings" right={<Counter>{findings.length}</Counter>}>
              <ul className="list tight">
                {findings.map((f) => (
                  <li key={f.id}>
                    <Dot color="var(--red)" size={8} />
                    <a href={'#/evidence/' + f.id} className="grow" style={{ color: 'var(--label)' }}>{f.short}</a>
                    <code className="mono small muted">{f.endpoint}</code>
                  </li>
                ))}
                {findings.length === 0 ? <li className="muted">None yet</li> : null}
              </ul>
            </SideSection>
            <SideSection title="Test failures" right={<Counter>{failures.length}</Counter>}>
              <ul className="list tight">
                {failures.map((x) => (
                  <li key={x.key} style={{ alignItems: 'flex-start' }}>
                    <span style={{ marginTop: 3 }}><StatusIcon kind="failed" /></span>
                    <a href={'#/patch/' + x.id + '/tests'} className="col grow" style={{ color: 'var(--label)' }}>
                      <span>{x.name}</span>
                      <span className="small muted">{x.sub}</span>
                    </a>
                  </li>
                ))}
                {failures.length === 0 ? <li className="muted">None</li> : null}
              </ul>
            </SideSection>
            <SideSection title="Patches" right={<Counter>{patches.length}</Counter>}>
              <ul className="list">
                {patches.map((p) => {
                  const f = findings.find((x) => x.id === p.findingId);
                  const [text, tone] = PATCH_LABEL[p.stage] || ['', 'default'];
                  return (
                    <li key={p.id}>
                      <Icon name="file" />
                      <a href={'#/patch/' + p.id} className="col grow plain" style={{ minWidth: 0 }}>
                        <code className="mono small" style={{ color: 'var(--label)' }}>{p.file}</code>
                        <span className="small muted">{(f ? f.short : '') + ' · attempt ' + p.attempt}</span>
                      </a>
                      <Label tone={tone}>{text}</Label>
                    </li>
                  );
                })}
                {patches.length === 0 ? <li className="muted">None yet</li> : null}
              </ul>
            </SideSection>
            <a href="#/activity">View all activity</a>
          </Side>
        }
      />
    </main>
  );
}
