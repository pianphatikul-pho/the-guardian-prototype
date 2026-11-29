import React, { useEffect, useState } from 'react';
import Runs from './pages/Runs.jsx';
import NewExperiment from './pages/NewExperiment.jsx';
import RunOverview from './pages/RunOverview.jsx';
import Activity from './pages/Activity.jsx';
import FeedbackLoop from './pages/FeedbackLoop.jsx';
import Settings from './pages/Settings.jsx';

// One route per page. The new-experiment flow is one page that opens on a given step.
const ROUTES = {
  '/runs': () => <Runs />,
  '/new': () => <NewExperiment key="1" start={1} />,
  '/new/models': () => <NewExperiment key="2" start={2} />,
  '/new/limits': () => <NewExperiment key="3" start={3} />,
  '/new/review': () => <NewExperiment key="4" start={4} />,
  '/run': () => <RunOverview />,
  '/activity': () => <Activity />,
  '/feedback': () => <FeedbackLoop />,
  '/settings': () => <Settings />,
};

const current = () => (window.location.hash.startsWith('#/') ? window.location.hash.slice(1) : null);

export default function App() {
  const [route, setRoute] = useState(current() || '/runs');
  useEffect(() => {
    const onHash = () => {
      const r = current();
      if (r) { setRoute(r); window.scrollTo(0, 0); }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const Page = ROUTES[route] || ROUTES['/runs'];
  return <Page />;
}
