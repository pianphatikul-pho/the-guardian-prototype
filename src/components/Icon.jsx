import React from 'react';

// Stroke icons, 16x16 grid, 1.5px stroke (the same paths the design used).
const PATHS = {
  shield: <path d="M8 1.5l5.25 2v4c0 3.2-2.2 5.7-5.25 6.75C4.95 13.2 2.75 10.7 2.75 7.5v-4z" />,
  runs: <><circle cx="8" cy="8" r="6.25" /><path d="M6.75 5.6v4.8L10.6 8z" /></>,
  activity: <path d="M1.75 8h2.5l1.75-4.25 3 8.5 1.75-4.25h3.5" />,
  sync: <><path d="M13.25 8A5.25 5.25 0 0 1 3.9 11.3M2.75 8A5.25 5.25 0 0 1 12.1 4.7" /><path d="M12.4 2v2.9H9.5M3.6 14v-2.9h2.9" /></>,
  gear: <><circle cx="8" cy="8" r="2" /><path d="M8 1.75v1.5M8 12.75v1.5M14.25 8h-1.5M3.25 8h-1.5M12.4 3.6l-1.06 1.06M4.66 11.34L3.6 12.4M12.4 12.4l-1.06-1.06M4.66 4.66L3.6 3.6" /><circle cx="8" cy="8" r="4.25" /></>,
  plus: <path d="M8 3v10M3 8h10" />,
  minus: <path d="M3 8h10" />,
  search: <><circle cx="7" cy="7" r="4.75" /><path d="M10.5 10.5l3.75 3.75" /></>,
  chevron: <path d="M6 3.5L10.5 8 6 12.5" />,
  check: <path d="M3 8.5l3 3 7-7" />,
  x: <path d="M4 4l8 8M12 4l-8 8" />,
  pencil: <path d="M10.75 2.25l3 3-8.5 8.5H2.25v-3z" />,
  cpu: <><rect x="4" y="4" width="8" height="8" rx="1" /><path d="M6 1.5v2.5M10 1.5v2.5M6 12v2.5M10 12v2.5M1.5 6h2.5M1.5 10h2.5M12 6h2.5M12 10h2.5" /></>,
  alert: <><path d="M8 1.9l6.4 11.35H1.6z" /><path d="M8 6.25v3M8 11.25v.01" /></>,
  lock: <><rect x="3.25" y="7" width="9.5" height="7" rx="1.5" /><path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" /></>,
  history: <><path d="M2.25 8a5.75 5.75 0 1 0 1.7-4.1" /><path d="M2 2.5v2.75h2.75M8 5v3.25l2 1.25" /></>,
  file: <><path d="M3.75 1.75h5.5l3 3v9.5h-8.5z" /><path d="M9 1.75v3.25h3.25" /></>,
  pr: <><circle cx="4" cy="3.5" r="1.75" /><circle cx="4" cy="12.5" r="1.75" /><circle cx="12" cy="12.5" r="1.75" /><path d="M4 5.25v5.5M12 10.75V6.5a2 2 0 0 0-2-2H7.5" /><path d="M9 3l-1.5 1.5L9 6" /></>,
  merged: <><circle cx="4" cy="3.5" r="1.75" /><circle cx="4" cy="12.5" r="1.75" /><circle cx="12" cy="8.5" r="1.75" /><path d="M4 5.25v5.5M4 5.25c0 2.5 2.5 3.25 6.25 3.25" /></>,
  clock: <><circle cx="8" cy="8" r="6.25" /><path d="M8 4.75V8l2.25 1.5" /></>,
  bug: <><path d="M5.5 5.5h5v4a2.5 2.5 0 0 1-5 0z" /><path d="M6 3.5l-1-1.5M10 3.5l1-1.5M5.5 7.5h-3M10.5 7.5h3M5.5 10.5l-2.5 1.5M10.5 10.5l2.5 1.5M6 5.5a2 2 0 0 1 4 0" /></>,
  plug: <><path d="M6 1.75v3M10 1.75v3M4.25 4.75h7.5v2.5a3.75 3.75 0 0 1-7.5 0z" /><path d="M8 11v3.25" /></>,
  app: <><rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.5" /><path d="M1.75 5.75h12.5" /></>,
  server: <><rect x="2" y="2.5" width="12" height="4.5" rx="1" /><rect x="2" y="9" width="12" height="4.5" rx="1" /><path d="M4.5 4.75h.01M4.5 11.25h.01" /></>,
  branch: <><circle cx="4.5" cy="3.5" r="1.75" /><circle cx="4.5" cy="12.5" r="1.75" /><circle cx="11.5" cy="5.5" r="1.75" /><path d="M4.5 5.25v5.5M11.5 7.25c0 2.5-2.5 2.75-5.5 3.5" /></>,
  reset: <><path d="M2.75 8a5.25 5.25 0 1 0 1.6-3.75" /><path d="M2.5 2.25v2.5H5" /></>,
  play: <path d="M5 3.5v9l7-4.5z" />,
  comment: <path d="M2.25 3.25h11.5v7.5H7.5l-3 2.5v-2.5H2.25z" />,
  eye: <><path d="M1.5 8s2.5-4.75 6.5-4.75S14.5 8 14.5 8s-2.5 4.75-6.5 4.75S1.5 8 1.5 8z" /><circle cx="8" cy="8" r="2" /></>,
  beaker: <path d="M6 1.75h4M6.5 1.75v4L2.75 12.5a1.25 1.25 0 0 0 1.1 1.75h8.3a1.25 1.25 0 0 0 1.1-1.75L9.5 5.75v-4M4.5 9.5h7" />,
  chart: <path d="M2 13.5h12M4 11V7.5M7 11V4.5M10 11V8.5M13 11V6" />,
  download: <path d="M8 2v8.5M4.5 7L8 10.5 11.5 7M2.75 13.5h10.5" />,
  gauge: <><path d="M2.5 11.5a5.5 5.5 0 1 1 11 0" /><path d="M8 11.5l2.75-3.25" /></>,
  stop: <rect x="4" y="4" width="8" height="8" rx="1.5" />,
  pause: <path d="M6 4v8M10 4v8" />,
  link: <><path d="M6.5 9.5l3-3" /><path d="M7 4.75l1-1a2.5 2.5 0 0 1 3.5 3.5l-1 1M9 11.25l-1 1a2.5 2.5 0 0 1-3.5-3.5l1-1" /></>,
  sidebar: <><rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.5" /><path d="M6 2.75v10.5" /></>,
};

// Old hex colours from the first design map onto the theme's variables (light and dark).
const COLOR = {
  '#59636E': 'var(--label-2)', '#1F2328': 'var(--label)', '#8C959F': 'var(--label-3)', '#9A6700': 'var(--orange-text)',
  '#D1242F': 'var(--red-text)', '#1A7F37': 'var(--green-text)', '#0969DA': 'var(--accent)', '#FFFFFF': '#FFFFFF',
};

export default function Icon({ name, size = 16, color = 'var(--label-2)', style, className }) {
  const stroke = COLOR[color] || color;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={Object.assign({ stroke }, style)} className={className}>
      {PATHS[name] || null}
    </svg>
  );
}

// Filled dropdown caret, 10px from the right edge of its field.
export function Caret({ className = 'caret' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d="M5 6.25L8 9.5l3-3.25" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--label-2)' }} />
    </svg>
  );
}

// Status circles used for runs, steps and checks.
export function StatusIcon({ kind, size = 16 }) {
  if (kind === 'done' || kind === 'passed' || kind === 'completed') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ flex: 'none' }}>
        <circle cx="8" cy="8" r="7" style={{ fill: 'var(--green)' }} />
        <path d="M4.75 8.25l2.25 2.25 4.25-4.5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === 'failed') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ flex: 'none' }}>
        <circle cx="8" cy="8" r="7" style={{ fill: 'var(--red)' }} />
        <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'active' || kind === 'checking') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ flex: 'none' }}>
        <circle cx="8" cy="8" r="6.25" fill="none" strokeWidth="1.5" style={{ stroke: 'var(--orange)' }} />
        <circle cx="8" cy="8" r="3" style={{ fill: 'var(--orange)' }} />
      </svg>
    );
  }
  if (kind === 'paused') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ flex: 'none' }}>
        <circle cx="8" cy="8" r="6.25" fill="none" strokeWidth="1.5" style={{ stroke: 'var(--label-3)' }} />
        <path d="M6.5 5.75v4.5M9.5 5.75v4.5" strokeWidth="1.5" strokeLinecap="round" style={{ stroke: 'var(--label-2)' }} />
      </svg>
    );
  }
  if (kind === 'stopped') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ flex: 'none' }}>
        <circle cx="8" cy="8" r="7" style={{ fill: 'var(--orange)' }} />
        <path d="M8 4.5v4M8 11v.01" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ flex: 'none' }}>
      <circle cx="8" cy="8" r="6.25" fill="none" strokeWidth="1.5" style={{ stroke: 'var(--label-3)' }} />
    </svg>
  );
}
