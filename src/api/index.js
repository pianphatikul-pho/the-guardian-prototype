// The runner API the dashboard calls. Today every call is handled by the in-browser simulation
// (src/api/simulator.js) through the store's reducer: nothing leaves the browser, no model is called,
// nothing is attacked. To connect a real runner later, keep these function names, send the calls over
// HTTP instead, and turn the runner's progress messages into the same store actions ('runner/…').
export const RUNNER = { name: 'Simulated runner', simulated: true };

let n = 0;
const uid = (p) => p + '-' + Date.now().toString(36) + (n++).toString(36);

export function createApi(dispatch) {
  return {
    // cfg: { appId, method, nRuns, models: {red:{id,effort}, blue, validation}, limits, ask } → { expId, runIds }
    createExperiment(cfg) {
      const ids = { expId: uid('exp'), runIds: Array.from({ length: cfg.nRuns }, () => uid('run')) };
      dispatch({ type: 'runner/createExperiment', cfg, ids, now: Date.now() });
      return ids;
    },
    pauseRun: (runId) => dispatch({ type: 'runner/pause', runId, now: Date.now() }),
    resumeRun: (runId) => dispatch({ type: 'runner/resume', runId, now: Date.now() }),
    startRun: (runId) => dispatch({ type: 'runner/start', runId, now: Date.now() }),
    // decision: 'approve' | 'changes'
    reviewPullRequest: (prId, decision, comment) => dispatch({ type: 'runner/review', prId, decision, comment, now: Date.now() }),
    // Simulated connection test: always answers after a short delay and says so.
    testConnection(conn) {
      dispatch({ type: 'conn/testStart', id: conn.id });
      const ms = 60 + ((conn.id.length * 37) % 140);
      setTimeout(() => dispatch({ type: 'conn/testResult', id: conn.id, ok: true, result: 'Simulated check passed in ' + ms + ' ms', now: Date.now() }), 700 + ms);
    },
  };
}
