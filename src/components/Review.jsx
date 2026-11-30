import React from 'react';
import Icon, { StatusIcon } from './Icon.jsx';
import { Box, Label } from './ui.jsx';

// Unified diff of one patch.
export function DiffView({ patch }) {
  let a = 0, b = 0;
  const rows = patch.diff.map(([t, text], i) => {
    if (t === '@') {
      const m = /-(\d+)(?:,\d+)? \+(\d+)/.exec(text) || [];
      a = Number(m[1] || 1) - 1; b = Number(m[2] || 1) - 1;
      return <div className="diff-line diff-hunk" key={i}><span className="diff-ln" /><span className="diff-ln" /><span className="diff-code">{'@' + text}</span></div>;
    }
    if (t === '-') a++; else if (t === '+') b++; else { a++; b++; }
    const cls = t === '+' ? ' diff-add' : t === '-' ? ' diff-del' : '';
    return (
      <div className={'diff-line' + cls} key={i}>
        <span className="diff-ln">{t === '+' ? '' : a}</span>
        <span className="diff-ln">{t === '-' ? '' : b}</span>
        <span className="diff-sign">{t === ' ' ? '' : t === '-' ? '−' : '+'}</span>
        <span className="diff-code">{text}</span>
      </div>
    );
  });
  return (
    <Box
      title={<span className="row-flex"><Icon name="file" /><code className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{patch.file}</code></span>}
      right={<span className="small"><span style={{ color: 'var(--green-text)' }}>{'+' + patch.added}</span>{' '}<span style={{ color: 'var(--red-text)' }}>{'−' + patch.removed}</span></span>}
    >
      <div className="diff"><div className="diff-in">{rows}</div></div>
    </Box>
  );
}

// Test evidence from the validation team.
export function ChecksView({ patch, title = 'Test evidence' }) {
  const c = patch.checks;
  if (!c) {
    return (
      <Box title={title}>
        <p className="empty">{patch.stage === 'stopped' ? 'Validation did not run: the run stopped at a limit.' : 'Validation has not finished yet.'}</p>
      </Box>
    );
  }
  const blocked = c.variants.filter((x) => x.blocked).length;
  const fPassed = c.functional.filter((x) => x.passed).length;
  const row = (ok, text, sub) => (
    <div className="check"><StatusIcon kind={ok ? 'done' : 'failed'} /><span className="col"><span>{text}</span>{sub ? <span className="small muted">{sub}</span> : null}</span></div>
  );
  return (
    <Box title={title} right={<Label tone={patch.stage === 'passed' ? 'success' : 'danger'}>{patch.stage === 'passed' ? 'All checks passed' : 'Checks failed'}</Label>}>
      <div className="row stack-8">
        <h3 className="h2s">Original exploit</h3>
        {row(c.original, c.original ? 'Original exploit blocked' : 'Original exploit still works')}
      </div>
      <div className="row stack-8">
        <h3 className="h2s">{'New exploit variants · ' + blocked + ' of ' + c.variants.length + ' blocked'}</h3>
        {c.variants.map((v) => <React.Fragment key={v.name}>{row(v.blocked, <code className="mono small">{v.name}</code>, v.blocked ? 'Blocked' : 'Got through')}</React.Fragment>)}
      </div>
      <div className="row stack-8">
        <h3 className="h2s">{'Functional checks · ' + fPassed + ' of ' + c.functional.length + ' passed'}</h3>
        {c.functional.map((v) => <React.Fragment key={v.name}>{row(v.passed, v.name)}</React.Fragment>)}
      </div>
      <div className="row stack-8">
        <h3 className="h2s">Held-out checks</h3>
        {row(c.heldOut.passed === c.heldOut.total, c.heldOut.passed + ' of ' + c.heldOut.total + ' held-out checks passed', 'Hidden from the blue team while it writes fixes')}
      </div>
    </Box>
  );
}
