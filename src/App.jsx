import React, { useEffect, useState } from 'react';
import { StoreProvider } from './store/store.jsx';
import Header from './components/Header.jsx';
import Runs from './pages/Runs.jsx';
import NewExperiment from './pages/NewExperiment.jsx';
import RunOverview from './pages/RunOverview.jsx';
import RunSettings from './pages/RunSettings.jsx';
import Activity from './pages/Activity.jsx';
import FeedbackLoop from './pages/FeedbackLoop.jsx';
import Settings from './pages/Settings.jsx';
import PullRequest from './pages/PullRequest.jsx';
import Patch from './pages/Patch.jsx';
import Evidence from './pages/Evidence.jsx';
import TokenUsage from './pages/TokenUsage.jsx';

// Hash routes:
//   #/runs  #/new  #/new/models  #/new/limits  #/new/review
//   #/run (current run)  #/run/:id  #/run/:id/settings
//   #/activity  #/tokens  #/feedback  #/settings
//   #/pr/:id  #/patch/:id  #/patch/:id/tests  #/evidence/:findingId
const STEPS = { models: 2, limits: 3, review: 4 };

function parse() {
  const h = window.location.hash.startsWith('#/') ? window.location.hash.slice(1) : '/runs';
  return h.split('?')[0].split('/').filter(Boolean);
}

function route(parts) {
  const [a, b, c] = parts;
  switch (a) {
    case 'new': return { section: 'runs', page: <NewExperiment key="new" start={STEPS[b] || 1} /> };
    case 'run': return c === 'settings'
      ? { section: 'runs', page: <RunSettings key={'rs' + b} runId={b} /> }
      : { section: 'runs', page: <RunOverview key={'run' + (b || '')} runId={b} /> };
    case 'activity': return { section: 'activity', page: <Activity /> };
    case 'tokens': return { section: 'tokens', page: <TokenUsage /> };
    case 'feedback': return { section: 'feedback', page: <FeedbackLoop /> };
    case 'settings': return { section: 'settings', page: <Settings /> };
    case 'pr': return { section: 'runs', page: <PullRequest key={'pr' + b} prId={b} /> };
    case 'patch': return { section: 'runs', page: <Patch key={'patch' + b} patchId={b} tab={c === 'tests' ? 'tests' : 'diff'} /> };
    case 'evidence': return { section: 'runs', page: <Evidence key={'ev' + b} findingId={b} /> };
    default: return { section: 'runs', page: <Runs /> };
  }
}

export default function App() {
  const [parts, setParts] = useState(parse);
  useEffect(() => {
    const onHash = () => {
      if (!window.location.hash.startsWith('#/')) return; // in-page anchors
      const next = parse();
      setParts((prev) => {
        if (prev.join('/') !== next.join('/') && !(prev[0] === 'new' && next[0] === 'new')) window.scrollTo(0, 0);
        return next;
      });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const { section, page } = route(parts);
  return (
    <StoreProvider>
      <div className="app">
        <Header section={section} />
        <div className="content glass">{page}</div>
      </div>
    </StoreProvider>
  );
}
