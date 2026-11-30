import React, { useState } from 'react';
import { useStore } from '../store/store.jsx';
import { getPr, getRun, getExp, getFinding, getPatch, getModel, runTitle, maxAttempts, lc } from '../store/selectors.js';
import { Box, Button, Code, Empty, Field, Flash, KV, Label, Layout, PageHead, Side, SideSection, SourceLabel } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';
import { DiffView, ChecksView } from '../components/Review.jsx';
import { fmtNum, fmtDur, fmtWhen } from '../format.js';

// Human review of one pull request: the diff, the test evidence, and Approve and merge / Request changes.
export default function PullRequest({ prId }) {
  const { state, api } = useStore();
  const [mode, setMode] = useState(null); // null | 'changes'
  const [comment, setComment] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pr = getPr(state, prId);
  if (!pr) return <main className="main"><Empty>This pull request no longer exists. <a href="#/runs">Back to runs</a></Empty></main>;
  const run = getRun(state, pr.runId);
  const exp = getExp(state, run);
  const f = getFinding(state, pr.findingId);
  const p = getPatch(state, pr.patchId);
  const blue = getModel(state, exp.models.blue.id);
  const open = pr.status === 'open';
  // Loops count for the whole run: a rejected fix is tried again in this loop (if this vulnerability has not had
  // its fix yet) or in the next one; with no loop left it is reported unresolved.
  const loop = run.loop || 1;
  const retryLoop = f.attempts < loop ? loop : loop < maxAttempts(exp) ? loop + 1 : null;
  const ended = run.status === 'completed' || run.status === 'stopped' || run.status === 'failed';
  const STATUS = { open: ['Open', 'var(--green)', 'pr'], merged: ['Merged', 'var(--purple)', 'merged'], changes: ['Changes requested', 'var(--red-text)', 'x'] };
  const [stText, stBg, stIcon] = STATUS[pr.status];

  const send = async (decision, text) => {
    setBusy(true); setError('');
    try { await api.reviewPullRequest(pr.id, decision, text); setMode(null); } catch (e) { setError(e.message || String(e)); }
    setBusy(false);
  };
  const approve = () => send('approve', '');
  const requestChanges = () => {
    setTried(true);
    if (!comment.trim()) return;
    send('changes', comment.trim());
  };
  const dur = (x) => (x == null ? '\u2013' : fmtDur(x));
  const num = (x) => (x == null ? '\u2013' : fmtNum(x));

  const reviewBox = open ? (
    <Box title="Your review" right={run.remote ? <Label tone={run.simulatedTarget ? 'accent' : 'attention'}>{run.simulatedTarget ? 'Merges into the simulated target' : 'Merges into the target repository'}</Label> : <Label tone="accent">Simulated merge</Label>}>
      <div style={{ padding: 16 }} className="stack-16">
        {error ? <Flash tone="danger" iconColor="var(--red-text)">{'The backend refused: ' + error}</Flash> : null}
        {mode === 'changes' ? (
          <>
            <Field label="What should change?" htmlFor="review-comment" hint={tried && !comment.trim() ? 'Write a comment: it becomes repair guidance for the next fix attempt.' : 'Saved as a new feedback-loop guidance version and used by the next fix attempt.'}>
              <textarea id="review-comment" className={'input' + (tried && !comment.trim() ? ' invalid' : '')} rows="4" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="e.g. Keep the email lookup case-insensitive." autoFocus />
            </Field>
            {ended || !retryLoop ? (
              <Flash iconColor="var(--orange-text)">{ended ? 'This run has ended, so ' : 'All ' + maxAttempts(exp) + (maxAttempts(exp) === 1 ? ' repair loop is' : ' repair loops are') + ' used, so '}{lc(f.kind)} will be reported unresolved.</Flash>
            ) : <p className="hint p0">{'The blue team writes a new fix in loop ' + retryLoop + ' of ' + maxAttempts(exp) + ', using your comment.'}</p>}
            <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
              <Button variant="white" onClick={() => { setMode(null); setTried(false); }}>Cancel</Button>
              <Button className="btn-danger-solid" onClick={requestChanges} disabled={busy}>{busy ? 'Sending\u2026' : 'Request changes'}</Button>
            </div>
          </>
        ) : (
          <>
            <p className="p0">Approving merges <Code>{pr.branch}</Code> into <Code>main</Code> and marks {lc(f.kind)} fixed. Only human-approved changes are merged.</p>
            <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
              <Button icon="comment" onClick={() => setMode('changes')} disabled={busy}>Request changes</Button>
              <Button variant="primary" icon="merged" onClick={approve} disabled={busy}>{busy ? 'Sending\u2026' : 'Approve and merge'}</Button>
            </div>
          </>
        )}
      </div>
    </Box>
  ) : (
    <Flash tone={pr.status === 'merged' ? 'success' : 'danger'} icon={pr.status === 'merged' ? 'merged' : 'comment'} iconColor={pr.status === 'merged' ? 'var(--green-text)' : 'var(--red-text)'}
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
          <SourceLabel item={run} />
          {pr.url ? <a href={pr.url} target="_blank" rel="noreferrer">Open on GitHub</a> : null}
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
                ['Attempt', p.attempt + (p.loop && exp.method !== 'single' ? ' · loop ' + p.loop + ' of ' + maxAttempts(exp) : ' of ' + maxAttempts(exp))],
                ['Blue team', blue ? blue.name : '–'],
                [run.remote ? 'Attempt time' : 'Fix time', dur(p.fixMs)],
                ['Fix tokens', num(p.fixTokens != null ? p.fixTokens : f.usage && f.usage.blue)],
                run.remote ? ['Final evaluation', p.finalPassed == null ? '\u2013' : p.finalPassed ? 'Passed' : 'Failed'] : ['Validation time', dur(p.valMs)],
                ['Validation tokens', num(p.valTokens != null ? p.valTokens : f.usage && f.usage.validation)],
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
