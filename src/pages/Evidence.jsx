import React from 'react';
import { useStore } from '../store/store.jsx';
import { getFinding, getRun, getExp, getModel, runTitle, FINDING_STATUS, maxAttempts, findingInfo } from '../store/selectors.js';
import { Box, Button, Empty, KV, Label, Layout, PageHead, Side, SideSection, SourceLabel } from '../components/ui.jsx';
import Icon, { StatusIcon } from '../components/Icon.jsx';
import { fmtNum, fmtDur, fmtWhen } from '../format.js';

// The red team's attack evidence for one finding.
export default function Evidence({ findingId }) {
  const { state } = useStore();
  const f = getFinding(state, findingId);
  if (!f) return <main className="main"><Empty>This finding no longer exists. <a href="#/activity">Back to activity</a></Empty></main>;
  const run = getRun(state, f.runId);
  const exp = getExp(state, run);
  const v = findingInfo(f);
  const red = getModel(state, exp.models.red.id);
  const [stText, stTone] = FINDING_STATUS[f.status] || ['', 'default'];
  const prs = state.prs.filter((p) => p.findingId === f.id);
  const patches = state.patches.filter((p) => p.findingId === f.id).sort((a, b) => a.attempt - b.attempt);
  const confirmed = !!f.find;
  return (
    <main className="main">
      <PageHead
        crumbs={[['Runs', '#/runs'], [runTitle(state, run), '#/run/' + run.id], ['Activity', '#/activity'], ['Evidence']]}
        title={f.kind}
        titleExtra={<Label tone={stTone}>{stText}</Label>}
        sub={<><code className="mono">{f.endpoint}</code><span>{' · ' + exp.appName}</span><SourceLabel item={run} /></>}
      />
      <Layout
        main={
          <div className="stack">
            <Box title="Exploit" right={confirmed ? 'Reproduced' : 'Not confirmed yet'}>
              <div className="row">{v.exploit}</div>
              {v.confirmLines.map((x) => <div className="row check" key={x}><StatusIcon kind={confirmed ? 'done' : 'pending'} />{x}</div>)}
            </Box>
            {v.request ? (
              <Box title="Request">
                <div style={{ padding: 16 }}><pre className="pre">{v.request}</pre></div>
              </Box>
            ) : null}
            {v.response ? (
              <Box title={run.remote ? 'Check results' : 'Response'}>
                <div style={{ padding: 16 }}><pre className="pre">{v.response}</pre></div>
              </Box>
            ) : null}
            <Box title="Exploit variants" right="Re-tried against every fix">
              {(v.variants || []).map((x) => <div className="row" key={x}><code className="mono small wrap-any">{x}</code></div>)}
              {!(v.variants || []).length ? <p className="empty">No verified variants.</p> : null}
              {(v.variantAttempts || []).length ? (
                <div className="row small muted">{'Generation attempts: ' + v.variantAttempts.map((a) => '#' + a.attempt + (a.valid ? ' kept' : ' rejected' + (a.reason ? ' (' + a.reason + ')' : ''))).join('; ')}</div>
              ) : null}
            </Box>
            {run.remote ? null : (
              <Box title="Screenshot">
                <div className="empty"><Icon name="eye" /> The runner saves a screenshot with the evidence. Screenshots are not part of this simulation.</div>
              </Box>
            )}
          </div>
        }
        aside={
          <Side>
            <SideSection title="Found by">
              <KV rows={[
                ['Red team', red ? red.name : '–'],
                ['Time', f.find && f.find.ms != null ? fmtDur(f.find.ms) : '–'],
                ['Tokens', f.find ? fmtNum(f.find.tokens) : fmtNum(f.usage.red)],
                ['Confirmed', f.foundAt ? fmtWhen(f.foundAt) : '–'],
              ]} />
            </SideSection>
            <SideSection title="Repair">
              <KV rows={[
                ['Fix attempts', f.attempts + (exp.method === 'single' ? ' (single pass)' : ' in ' + maxAttempts(exp) + ' repair loops')],
                ['Status', stText],
              ]} />
              <ul className="list" style={{ marginTop: 12 }}>
                {patches.map((p) => <li key={p.id}><Icon name="file" /><a href={'#/patch/' + p.id} className="grow">{'Fix attempt ' + p.attempt}</a><span className="small muted">{p.stage}</span></li>)}
                {prs.map((p) => <li key={p.id}><Icon name="pr" /><a href={'#/pr/' + p.id} className="grow">{'Pull request #' + p.number}</a><span className="small muted">{p.status === 'changes' ? 'changes requested' : p.status}</span></li>)}
              </ul>
            </SideSection>
            <Button block href={'#/run/' + run.id}>Back to the run</Button>
          </Side>
        }
      />
    </main>
  );
}
