import React from 'react';
import Icon from './Icon.jsx';
import { Dot } from './ui.jsx';
import { useStore } from '../store/store.jsx';
import { runEvents, sortedRuns, getExp, runTitle, runStatus } from '../store/selectors.js';

// macOS-style window chrome: a glass sidebar on laptops and desktops (icons only on tablets),
// a top bar and an iOS-style tab bar on phones. section: runs | activity | tokens | feedback | settings
const NAV = [
  ['runs', '#/runs', 'runs', 'Runs'],
  ['activity', '#/activity', 'activity', 'Activity'],
  ['tokens', '#/tokens', 'gauge', 'Token usage'],
  ['feedback', '#/feedback', 'sync', 'Feedback loop'],
  ['settings', '#/settings', 'gear', 'Settings'],
];
const STATUS_DOT = { active: 'var(--orange)', review: 'var(--orange)', paused: 'var(--gray)', queued: 'var(--label-3)', completed: 'var(--green)', stopped: 'var(--orange)', failed: 'var(--red)' };

function ago(at) {
  if (!at) return '';
  const s = Math.max(0, Math.round((Date.now() - at) / 1000));
  return s < 5 ? 'just now' : s < 60 ? s + 's ago' : Math.round(s / 60) + 'm ago';
}

export function RunnerStatus() {
  const { state } = useStore();
  const link = state.link || { mode: 'demo' };
  if (link.mode !== 'guardian') return <><span className="sb-mode demo">Demo</span><span className="sb-status">Simulated in the browser</span></>;
  if (link.status === 'error') return <><span className="sb-mode err">Offline</span><span className="sb-status" title={link.error}>Backend not reachable</span></>;
  if (link.status !== 'ok') return <><span className="sb-mode">Live</span><span className="sb-status">Connecting…</span></>;
  return <><span className="sb-mode">Live</span><span className="sb-status">Synced {ago(link.syncedAt)}</span></>;
}

const Logo = () => <span className="sb-logo"><Icon name="shield" size={19} color="#FFFFFF" /></span>;

export default function Header({ section }) {
  const { state } = useStore();
  const counts = { runs: state.runs.length, activity: runEvents(state, state.ui.currentRunId).length };
  const open = sortedRuns(state).filter((r) => ['active', 'paused', 'review'].includes(r.status)).slice(0, 5);
  const reviews = state.prs.filter((p) => p.status === 'open').length;
  return (
    <>
      <aside className="sidebar glass" aria-label="The Guardian">
        <a href="#/runs" className="sb-brand plain">
          <Logo />
          <div className="col"><span className="sb-title">The Guardian</span><span className="sb-sub">Researcher dashboard</span></div>
        </a>
        <div className="sb-scroll">
          <div className="sb-sec">
            <a href="#/new" className="sb-link sb-new plain" title="New experiment"><Icon name="plus" color="var(--accent)" /><span className="sb-text">New experiment</span></a>
          </div>
          <nav className="sb-sec" aria-label="Main">
            <div className="sb-sec-title">Dashboard</div>
            {NAV.map(([key, href, icon, label]) => (
              <a key={key} href={href} className="sb-link plain" aria-current={section === key ? 'page' : undefined} title={label}>
                <Icon name={icon} color={section === key ? 'var(--accent)' : 'var(--label-2)'} />
                <span className="sb-text">{label}</span>
                {counts[key] != null ? <span className="sb-badge">{counts[key]}</span> : null}
              </a>
            ))}
          </nav>
          {reviews ? (
            <div className="sb-sec">
              <div className="sb-sec-title">Needs you</div>
              <a href={'#/pr/' + state.prs.find((p) => p.status === 'open').id} className="sb-link plain" title="Pull requests to review">
                <Icon name="pr" color="var(--orange-text)" /><span className="sb-text">Review pull requests</span><span className="sb-badge on">{reviews}</span>
              </a>
            </div>
          ) : null}
          {open.length ? (
            <div className="sb-sec sb-recent">
              <div className="sb-sec-title">Running now</div>
              {open.map((r) => {
                const exp = getExp(state, r);
                return (
                  <a key={r.id} href={'#/run/' + r.id} className="sb-link sb-run plain" title={runStatus(r).text}>
                    <Dot color={STATUS_DOT[r.status]} size={8} />
                    <span className="sb-text">{(exp ? exp.name.split(' · ').pop() : 'Run') + ' · ' + runTitle(state, r).replace('Run ', '#')}</span>
                  </a>
                );
              })}
            </div>
          ) : null}
        </div>
        <div className="sb-foot">
          <RunnerStatus />
          <a href="#/settings" className="icon-btn plain" aria-label="Settings" title="Runner and settings"><Icon name="gear" /></a>
        </div>
      </aside>

      <header className="topbar glass">
        <Logo />
        <span className="sb-title">The Guardian</span>
        <a href="#/new" className="btn btn-sm btn-primary" aria-label="New experiment"><Icon name="plus" color="currentColor" />New</a>
      </header>
      <nav className="tabbar glass" aria-label="Main">
        {NAV.map(([key, href, icon, label]) => (
          <a key={key} href={href} aria-current={section === key ? 'page' : undefined}>
            <Icon name={icon} size={22} color={section === key ? 'var(--accent)' : 'var(--label-2)'} />
            {label === 'Feedback loop' ? 'Feedback' : label === 'Token usage' ? 'Tokens' : label}
          </a>
        ))}
      </nav>
    </>
  );
}
