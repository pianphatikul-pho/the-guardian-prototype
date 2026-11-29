import React, { useState } from 'react';
import { useStore } from '../store/store.jsx';
import { getPr, getRun, getExp, getFinding, getPatch, getModel, runTitle, maxAttempts, lc } from '../store/selectors.js';
import { Box, Button, Code, DataLabel, Empty, Field, Flash, KV, Label, Layout, PageHead, Side, SideSection } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { DiffView, ChecksView } from '../components/Review.jsx';
import { fmtNum, fmtDur, fmtWhen } from '../format.js';

// Human review of one pull request: the diff, the test evidence, and Approve and merge / Request changes.
export default function PullRequest({ prId }) {
  const { state, api } = useStore();
  const [mode, setMode] = useState(null); // null | 'changes'
  const [comment, setComment] = useState('');
  const [tried, setTried] = useState(false);
  const pr = getPr(state, prId);
  if (!pr) return <main className="main"><Empty>This pull request no longer exists. <a href="#/runs">Back to runs</a></Empty></main>;
  const run = getRun(state, pr.runId);
  const exp = getExp(state, run);
  const f = getFinding(state, pr.findingId);
  const p = getPatch(state, pr.patchId);
  const blue = getModel(state, exp.models.blue.id);
  const open = pr.status === 'open';
  const attemptsLeft = maxAttempts(exp) - f.attempts;
  const ended = run.status === 'completed' || run.status === 'stopped' || run.status === 'failed';
  const STATUS = { open: ['Open', '#1F883D', 'pr'], merged: ['Merged', '#8250DF', 'merged'], changes: ['Changes requested', '#D1242F', 'x'] };
  const [stText, stBg, stIcon] = STATUS[pr.status];

  const approve = () => api.reviewPullRequest(pr.id, 'approve', '');
  const requestChanges = () => {
    setTried(true);
    if (!comment.trim()) return;
    api.reviewPullRequest(pr.id, 'changes', comment.trim());
    setMode(null);
  };

  const reviewBox = open ? (
    <Box title="Your review" right={<Label tone="accent">Simulated merge</Label>}>
      <div style={{ padding: 16 }} className="stack-16">
        {mode === 'changes' ? (
          <>
            <Field label="What should change?" htmlFor="review-comment" hint={tried && !comment.trim() ? 'Write a comment: it becomes repair guidance for the next fix attempt.' : 'Saved as a new feedback-loop guidance version and used by the next fix attempt.'}>
              <textarea id="review-comment" className={'input' + (tried && !comment.trim() ? ' invalid' : '')} rows="4" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="e.g. Keep the email lookup case-insensitive." autoFocus />
            </Field>
            {ended || attemptsLeft <= 0 ? (
              <Flash iconColor="#9A6700">{ended ? 'This run has ended, so ' : 'All ' + maxAttempts(exp) + ' fix attempts are used, so '}{lc(f.kind)} will be reported unresolved.</Flash>
            ) : null}
            <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
              <Button variant="white" onClick={() => { setMode(null); setTried(false); }}>Cancel</Button>
              <Button className="btn-danger-solid" onClick={requestChanges}>Request changes</Button>
            </div>
          </>
        ) : (
          <>
            <p className="p0">Approving merges <Code>{pr.branch}</Code> into <Code>main</Code> and marks {lc(f.kind)} fixed. Only human-approved changes are merged.</p>
            <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
              <Button icon="comment" onClick={() => setMode('changes')}>Request changes</Button>
              <Button variant="primary" icon="merged" onClick={approve}>Approve and merge</Button>
            </div>
          </>
        )}
      </div>
    </Box>
  ) : (
    <Flash tone={pr.status === 'merged' ? 'success' : 'danger'} icon={pr.status === 'merged' ? 'merged' : 'comment'} iconColor={pr.status === 'merged' ? '#1A7F37' : '#D1242F'}
      action={<Button size="sm" href={'#/run/' + run.id}>Back to the run</Button>}>
      {pr.status === 'merged'
        ? <><span className="strong">Approved and merged</span>{' ' + fmtWhen(pr.closedAt) + '. ' + f.kind + ' is fixed.'}</>
        : <><span className="strong">Changes requested</span>{' ' + fmtWhen(pr.closedAt) + ': “' + pr.comment + '” ' + (f.status === 'unresolved' ? 'The finding is reported unresolved.' : 'The next fix attempt uses this comment.')}</>}
    </Flash>
  );

  return (
    <main className="main">
      <PageHead
        crumbs={[['Runs', '#/runs'], [exp.name + ' · ' + runTitle(state, run), '#/run/' + run.id], ['Pull request #' + pr.number]]}
        title={<>{pr.title} <span className="muted" style={{ fontWeight: 400 }}>{'#' + pr.number}</span></>}
        titleExtra={<span className="lbl lbl-lg" style={{ background: stBg }}><Icon name={stIcon} color="#FFFFFF" />{stText}</span>}
        sub={<>
          <span><Code>{pr.branch}</Code>{' → '}<Code>main</Code>{' · fix attempt ' + p.attempt + ' by the blue team · opened ' + fmtWhen(pr.openedAt)}</span>
          <DataLabel sample={run.sample} simulated={!run.sample} />
        </>}
      />
      <Layout
        main={<div className="stack">{reviewBox}<DiffView patch={p} /><ChecksView patch={p} /></div>}
        aside={
          <Side>
            <SideSection title="Finding" right={<a href={'#/evidence/' + f.id} className="small">Evidence</a>}>
              <p className="p0 strong">{f.kind}</p>
              <p className="p0 mono small muted wrap-any" style={{ marginTop: 4 }}>{f.endpoint}</p>
            </SideSection>
            <SideSection title="This fix">
              <KV rows={[
                ['Attempt', p.attempt + ' of ' + maxAttempts(exp)],
                ['Blue team', blue ? blue.name : '–'],
                ['Fix time', fmtDur(p.fixMs)],
                ['Fix tokens', fmtNum(p.fixTokens)],
                ['Validation time', fmtDur(p.valMs)],
                ['Validation tokens', fmtNum(p.valTokens)],
              ]} />
            </SideSection>
            <SideSection title="Run" right={<a href={'#/run/' + run.id} className="small">Open</a>}>
              <p className="p0">{exp.name}</p>
              <p className="p0 small muted">{runTitle(state, run) + ' · ' + exp.appName}</p>
            </SideSection>
          </Side>
        }
      />
    </main>
  );
}
