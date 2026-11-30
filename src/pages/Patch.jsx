import React from 'react';
import { useStore } from '../store/store.jsx';
import { getPatch, getRun, getExp, getFinding, runTitle, maxAttempts } from '../store/selectors.js';
import { Box, Button, Empty, KV, Label, Layout, PageHead, Side, SideSection, SourceLabel } from '../components/ui.jsx';
import { DiffView, ChecksView } from '../components/Review.jsx';
import { fmtNum, fmtDur } from '../format.js';

const STAGE = { passed: ['Passed', 'success'], failed: ['Failed', 'danger'], fixing: ['Writing', 'accent'], validating: ['Validating', 'accent'], stopped: ['Stopped', 'attention'] };

// One fix attempt: "View diff" and "Test results" from Activity open this page on the matching tab.
export default function Patch({ patchId, tab }) {
  const { state } = useStore();
  const p = getPatch(state, patchId);
  if (!p) return <main className="main"><Empty>This fix attempt no longer exists. <a href="#/activity">Back to activity</a></Empty></main>;
  const run = getRun(state, p.runId);
  const exp = getExp(state, run);
  const f = getFinding(state, p.findingId);
  const pr = state.prs.find((x) => x.patchId === p.id);
  const [stText, stTone] = STAGE[p.stage] || ['', 'default'];
  const base = '#/patch/' + p.id;
  return (
    <main className="main">
      <PageHead
        crumbs={[['Runs', '#/runs'], [runTitle(state, run), '#/run/' + run.id], ['Activity', '#/activity'], ['Fix attempt ' + p.attempt]]}
        title={'Fix attempt ' + p.attempt + ' · ' + f.kind}
        titleExtra={<Label tone={stTone}>{stText}</Label>}
        sub={<><span>{p.summary}</span><SourceLabel item={run} /></>}
        actions={pr ? <Button href={'#/pr/' + pr.id} icon="pr">{'Pull request #' + pr.number}</Button> : null}
      />
      <Layout
        main={
          <div className="stack">
            <Box>
              <div role="tablist" aria-label="Fix attempt" className="tabs" style={{ borderRadius: 6 }}>
                <a role="tab" className="tab plain" aria-selected={tab === 'diff'} href={base} style={{ color: 'var(--label)' }}>Diff</a>
                <a role="tab" className="tab plain" aria-selected={tab === 'tests'} href={base + '/tests'} style={{ color: 'var(--label)' }}>Test results</a>
              </div>
            </Box>
            {tab === 'tests' ? <ChecksView patch={p} title="Test results" /> : <DiffView patch={p} />}
            {p.feedback && p.feedback.length ? (
              <Box title="Feedback used">
                {p.feedback.map((x) => <div className="row" key={x}>{x}</div>)}
              </Box>
            ) : null}
          </div>
        }
        aside={
          <Side>
            <SideSection title="Attempt">
              <KV rows={[
                ['Attempt', p.attempt + (p.loop && exp.method !== 'single' ? ' · loop ' + p.loop + ' of ' + maxAttempts(exp) : ' of ' + maxAttempts(exp))],
                [run.remote ? 'Attempt time' : 'Fix time', p.fixMs != null ? fmtDur(p.fixMs) : '–'],
                ['Fix tokens', p.fixTokens != null ? fmtNum(p.fixTokens) : '–'],
                p.branch ? ['Branch', p.branch.split('/').pop()] : null,
                p.finalPassed != null ? ['Final evaluation', p.finalPassed ? 'Passed' : 'Failed'] : null,
                ['Validation time', p.valMs ? fmtDur(p.valMs) : '–'],
                ['Validation tokens', p.valTokens ? fmtNum(p.valTokens) : '–'],
              ]} />
            </SideSection>
            <SideSection title="Finding" right={<a href={'#/evidence/' + f.id} className="small">Evidence</a>}>
              <p className="p0 strong">{f.kind}</p>
              <p className="p0 mono small muted wrap-any" style={{ marginTop: 4 }}>{f.endpoint}</p>
            </SideSection>
          </Side>
        }
      />
    </main>
  );
}
