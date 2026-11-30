import React, { useEffect, useRef } from 'react';
import Icon, { Caret } from './Icon.jsx';

const cx = (...a) => a.filter(Boolean).join(' ');

/* ---------- buttons ---------- */
// variant: default | primary | invisible | white | danger;  size: md | sm.  Pass href for a link button.
export function Button({ variant = 'default', size = 'md', href, icon, iconColor, block, blocked, className, children, ...rest }) {
  const cls = cx('btn', size === 'sm' && 'btn-sm', variant !== 'default' && 'btn-' + variant, block && 'btn-block', blocked && 'is-blocked', className);
  const ic = icon ? <Icon name={icon} color={iconColor || (variant === 'primary' ? 'currentColor' : 'var(--label-2)')} size={size === 'sm' && variant !== 'primary' ? 14 : 16} /> : null;
  if (href) return <a href={href} className={cls} {...rest}>{ic}{children}</a>;
  return <button type="button" className={cls} {...rest}>{ic}{children}</button>;
}

/* ---------- labels ---------- */
export function Label({ tone = 'default', children, title, large, icon }) {
  return <span className={cx('lbl', 'tone-' + tone, large && 'lbl-lg')} title={title}>{icon ? <Icon name={icon} size={large ? 15 : 12} color="currentColor" /> : null}{children}</span>;
}
export const Counter = ({ children }) => <span className="ctr">{children}</span>;
export const Dot = ({ color, size = 10, style }) => <span aria-hidden="true" className="dot" style={{ width: size, height: size, background: color, ...style }} />;
export const Code = ({ children }) => <code className="code">{children}</code>;
// Honest data labels (CLAUDE.md): "Sample data" for invented data, "Simulated" for runner output.
export const DataLabel = ({ sample = true, simulated, remote, simulatedTarget }) => (
  <span className="row-flex" style={{ gap: 6 }}>
    {remote ? <Label tone="success" icon="link" title="Read from the Guardian backend (guardian serve).">Guardian backend</Label> : null}
    {remote && simulatedTarget ? <Label tone="accent" title="This run used the backend's simulated target application.">Simulated target</Label> : null}
    {!remote && sample ? <Label>Sample data</Label> : null}
    {!remote && simulated ? <Label tone="accent" title="Produced by the in-browser demo simulation. No real model or attack was used.">Simulated</Label> : null}
  </span>
);
// The right label for a run, experiment or page: backend data, sample data or demo simulation.
export const SourceLabel = ({ item }) => (item && item.remote
  ? <DataLabel remote simulatedTarget={item.simulatedTarget} />
  : <DataLabel sample={!!(item && item.sample)} simulated={!(item && item.sample)} />);

/* ---------- boxes and cards ---------- */
export function Box({ title, titleExtra, right, children, footer, className, style, id }) {
  return (
    <div className={cx('box', className)} style={style} id={id}>
      {title !== undefined ? (
        <div className="box-hd">
          <div className="box-hd-l">{typeof title === 'string' ? <h2 className="h2s">{title}</h2> : title}{titleExtra}</div>
          {right !== undefined ? (typeof right === 'string' ? <span className="small muted">{right}</span> : right) : null}
        </div>
      ) : null}
      {children}
      {footer ? <div className="box-ft">{footer}</div> : null}
    </div>
  );
}
export const Card = ({ children, className, style }) => <div className={cx('card', className)} style={style}>{children}</div>;
export const Hr = () => <hr className="hr" />;
export const Empty = ({ children }) => <p className="empty">{children}</p>;

/* sidebar card with sections */
export const Side = ({ children, openBottom }) => <div className={cx('side', openBottom && 'open-bottom')}>{children}</div>;
export function SideSection({ title, right, children }) {
  return (
    <section className="side-sec">
      <div className="side-sec-hd"><h2 className="h2m">{title}</h2>{right}</div>
      {children}
    </section>
  );
}
// rows: [[label, value, {fg, fw}]]
export function KV({ rows, plain }) {
  return (
    <dl className={cx('kv', plain && 'plain')}>
      {rows.filter(Boolean).map(([k, val, opt = {}], i) => (
        <div key={i}><dt>{k}</dt><dd style={{ color: opt.fg, fontWeight: opt.fw }}>{val}</dd></div>
      ))}
    </dl>
  );
}
// Two-column definition table rows used on Review and Run settings.
export function DL({ rows }) {
  return (
    <dl className="dl">
      {rows.filter(Boolean).map(([k, val], i) => (
        <div className="dl-row" key={i}><dt>{k}</dt><dd>{val}</dd></div>
      ))}
    </dl>
  );
}

/* ---------- page frame ---------- */
export function PageHead({ crumbs, title, titleExtra, sub, label, actions, below }) {
  return (
    <div className="phead">
      <div className="phead-l">
        {crumbs ? (
          <nav aria-label="Breadcrumb" className="crumbs">
            {crumbs.map((c, i) => (
              <React.Fragment key={i}>
                {i > 0 ? <span aria-hidden="true">/</span> : null}
                {c[1] ? <a href={c[1]}>{c[0]}</a> : <span>{c[0]}</span>}
              </React.Fragment>
            ))}
          </nav>
        ) : null}
        <div className="title-line"><h1 className="h1">{title}</h1>{titleExtra}</div>
        {sub ? <p className="subline">{sub}</p> : null}
        {label ? <p className="p0">{label}</p> : null}
        {below}
      </div>
      {actions ? <div className="phead-actions">{actions}</div> : null}
    </div>
  );
}
export const Layout = ({ main, aside }) => (
  <div className="layout">
    <div style={{ minWidth: 0 }}>{main}</div>
    {aside ? <aside style={{ minWidth: 0 }}>{aside}</aside> : null}
  </div>
);

export function Flash({ tone, icon = 'alert', iconColor = 'var(--orange-text)', children, action }) {
  return (
    <div role="status" className={cx('flash', tone)}>
      <span className="flash-l"><Icon name={icon} color={iconColor} /><span>{children}</span></span>
      {action}
    </div>
  );
}

/* ---------- form controls ---------- */
export function Select({ id, value, onChange, children, width, className, style, ...rest }) {
  return (
    <span className={cx('select-wrap', className)} style={{ width, ...style }}>
      <select id={id} className="select" value={value} onChange={onChange} {...rest}>{children}</select>
      <Caret />
    </span>
  );
}
export function SearchInput({ id, label, value, onChange, placeholder, className, autoFocus }) {
  return (
    <span className={cx('search', className)}>
      <Icon name="search" />
      <label htmlFor={id} className="sr-only">{label}</label>
      <input id={id} type="search" className="input" placeholder={placeholder} value={value} onChange={onChange} autoFocus={autoFocus} />
    </span>
  );
}
export function NumberStepper({ id, value, onChange, onDec, onInc, decLabel, incLabel, invalid, placeholder, min = 1, max = 20 }) {
  return (
    <div className={cx('stepper', invalid && 'invalid')}>
      <button type="button" aria-label={decLabel} onClick={onDec}><Icon name="minus" size={14} color="var(--label)" /></button>
      <input id={id} type="number" min={min} max={max} placeholder={placeholder} value={value} onChange={onChange} />
      <button type="button" aria-label={incLabel} onClick={onInc}><Icon name="plus" size={14} color="var(--label)" /></button>
    </div>
  );
}
export function Field({ label, htmlFor, children, hint, start, className }) {
  return (
    <div className={cx('field', start && 'start', className)}>
      {label ? <label htmlFor={htmlFor} className="field-label">{label}</label> : null}
      {children}
      {hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}
export function Switch({ checked, onChange, label, stateText, disabled }) {
  return (
    <label className="switch" style={disabled ? { cursor: 'not-allowed' } : null}>
      {stateText ? <span className="small muted" style={{ minWidth: 22, textAlign: 'right' }}>{stateText}</span> : null}
      <span className="sr-only">{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={onChange} disabled={disabled} />
      <span aria-hidden="true" className="switch-track"><span className="switch-knob" /></span>
    </label>
  );
}

/* filter buttons with counters (Runs, Activity) */
// Apple segmented control. items: [key, text, count?]
export function FilterTabs({ label, items, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="filters">
      {items.map(([key, text, count]) => (
        <button key={key} type="button" className="filter" aria-pressed={value === key} onClick={() => onChange(key)}>
          {text}{count != null ? <Counter>{count}</Counter> : null}
        </button>
      ))}
    </div>
  );
}

export const Bar = ({ pct, color, label }) => (
  <span role="img" aria-label={label} className="bar">
    <span style={{ width: Math.max(0, Math.min(100, pct)) + '%', background: color }} />
  </span>
);

/* ---------- dialog ---------- */
export function Dialog({ title, onClose, children, footer, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const el = ref.current && ref.current.querySelector('input, select, textarea, button:not([aria-label=Close])');
    if (el) el.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; if (prev && prev.focus) prev.focus(); };
  }, []);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={cx('dialog', wide && 'wide')} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="dialog-hd">
          <h2 className="h2s">{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="x" /></button>
        </div>
        <div className="dialog-bd">{children}</div>
        {footer ? <div className="dialog-ft">{footer}</div> : null}
      </div>
    </div>
  );
}
