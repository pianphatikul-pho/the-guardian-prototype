import React from 'react';
import Icon from './Icon.jsx';
import { Counter, Dot } from './ui.jsx';
import { useStore } from '../store/store.jsx';
import { runEvents } from '../store/selectors.js';

// section: 'runs' | 'activity' | 'feedback' | 'settings'
export default function Header({ section }) {
  const { state } = useStore();
  const activityCount = runEvents(state, state.ui.currentRunId).length;
  const items = [
    ['runs', '#/runs', 'runs', 'Runs', state.runs.length],
    ['activity', '#/activity', 'activity', 'Activity', activityCount],
    ['feedback', '#/feedback', 'sync', 'Feedback loop', null],
    ['settings', '#/settings', 'gear', 'Settings', null],
  ];
  return (
    <header className="hdr">
      <div className="hdr-in">
        <a href="#/runs" className="brand plain">
          <Icon name="shield" size={22} color="#1F2328" />
          <span className="brand-text">The Guardian</span>
        </a>
        <nav aria-label="Main" className="nav">
          {items.map(([key, href, icon, label, count]) => (
            <a key={key} href={href} aria-current={section === key ? 'page' : undefined}>
              <Icon name={icon} />
              {label}
              {count != null ? <Counter>{count}</Counter> : null}
            </a>
          ))}
        </nav>
        <div className="hdr-right">
          <span className="runner" title="Simulated runner: no real models are called and nothing is attacked.">
            <Dot color="#1A7F37" size={8} />
            <span className="runner-text">Runner connected</span>
          </span>
          <a href="#/new" className="btn btn-sm btn-primary" aria-label="New experiment">
            <Icon name="plus" color="currentColor" />
            <span className="hide-xs">New experiment</span>
          </a>
        </div>
      </div>
    </header>
  );
}
