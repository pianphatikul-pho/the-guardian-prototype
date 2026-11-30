// The runner API every page calls. Two back ends, chosen in Settings → Runner:
//   demo      the in-browser simulation (src/api/simulator.js). Nothing leaves the browser.
//   guardian  the main Guardian project over HTTP (src/api/guardian.js, `guardian serve`).
// Demo calls change the store directly; backend calls go to the API and then refresh the data.
import { client, apiUrl } from './guardian.js';

export const RUNNER = { demo: 'Demo simulation', guardian: 'Guardian backend' };

let n = 0;
const uid = (p) => p + '-' + Date.now().toString(36) + (n++).toString(36);

// ctx.current = { mode, base, refresh }
export function createApi(dispatch, ctx) {
  const remote = () => ctx.current.mode === 'guardian';
  const base = () => ctx.current.base;
  const call = async (fn) => {
    const result = await fn(base());
    ctx.current.refresh();
    return result;
  };
  const id = (runId) => Number(runId);

  return {
    isRemote: remote,
    url: (path) => apiUrl(base(), path),

    // cfg: { appId, requirementSet, method, arm, nRuns, models: {red:{id,effort}, blue, validation}, limits, ask, simulate }
    async createExperiment(cfg) {
      if (!remote()) {
        const ids = { expId: uid('exp'), runIds: Array.from({ length: cfg.nRuns }, () => uid('run')) };
        dispatch({ type: 'runner/createExperiment', cfg, ids, now: Date.now() });
        return ids;
      }
      const t = cfg.limits.tokens;
      const budgets = {};
      ['red', 'blue', 'validation'].forEach((k) => { if (Number(t[k]) > 0) budgets[k] = Math.round(Number(t[k])); });
      const res = await call((b) => client.startRuns(b, {
        target: cfg.appId, requirement_set: cfg.requirementSet, arm: cfg.arm, repetitions: cfg.nRuns, simulate: !!cfg.simulate,
        team_models: { red: cfg.models.red.id, blue: cfg.models.blue.id, validation: cfg.models.validation.id },
        limits: {
          ...(Number(cfg.limits.totalTokens) > 0 ? { total_token_budget: Math.round(Number(cfg.limits.totalTokens)) } : {}),
          wall_seconds_per_vulnerability: Number(cfg.limits.time) * (cfg.limits.unit === 'hours' ? 3600 : 60),
          final_evaluation_seconds: Number(cfg.limits.evalMin) * 60,
          max_attempts_per_vulnerability: Math.max(1, Math.round(Number(cfg.limits.attempts) || 1)),
          team_token_budgets: budgets,
        },
        options: { ask_before_switching: !!cfg.ask },
      }));
      return { expId: 'gx-' + res.experiment_id, runIds: res.run_ids.map(String) };
    },

    pauseRun: (runId) => (remote() ? call((b) => client.pause(b, id(runId))) : dispatch({ type: 'runner/pause', runId, now: Date.now() })),
    resumeRun: (runId) => (remote() ? call((b) => client.resume(b, id(runId))) : dispatch({ type: 'runner/resume', runId, now: Date.now() })),
    stopRun: (runId) => (remote() ? call((b) => client.stop(b, id(runId))) : dispatch({ type: 'runner/stop', runId, now: Date.now() })),
    startRun: (runId) => dispatch({ type: 'runner/start', runId, now: Date.now() }), // demo only: the backend starts runs itself

    // decision: 'approve' | 'changes'
    reviewPullRequest: (prId, decision, comment) => (remote()
      ? call((b) => client.review(b, Number(prId), decision === 'approve', comment || ''))
      : dispatch({ type: 'runner/review', prId, decision, comment, now: Date.now() })),

    saveGuidance: (runId, text, note, agent, restoredFrom) => (remote()
      ? call((b) => client.savePrompt(b, id(runId), agent || 'blue', text, note || ''))
      : dispatch({ type: 'guidance/save', runId, text, note, now: Date.now(), restoredFrom })),

    tokens: (by, runId, includeSimulated, filters) => client.tokens(base(), by, runId ? id(runId) : null, includeSimulated, filters),
    calls: (runId, includeSimulated, filters, limit, offset) => client.calls(base(), runId ? id(runId) : null, includeSimulated, filters, limit, offset),
    budgets: (runId) => client.budgets(base(), id(runId)),
    // One small REAL call through the backend's meter (guardian meter-check). Costs a few tokens.
    checkModel: (key) => client.checkModel(base(), key),
    summary: (includeSimulated) => client.summary(base(), includeSimulated),
    // When a model hit its usage limit and the run asks first. decision: approve | retry | stop
    decideDowngrade: (runId, decision) => (remote()
      ? call((b) => client.downgrade(b, id(runId), decision))
      : dispatch({ type: 'runner/downgrade', runId, decision, now: Date.now() })),
    health: (b) => client.health(b === undefined ? base() : b),
    meta: (b) => client.meta(b === undefined ? base() : b),
    requirements: (setId) => client.requirements(base(), setId),
    refresh: () => ctx.current.refresh(),

    // Demo: a simulated connection test that says so.
    testConnection(conn) {
      dispatch({ type: 'conn/testStart', id: conn.id });
      const ms = 60 + ((conn.id.length * 37) % 140);
      setTimeout(() => dispatch({ type: 'conn/testResult', id: conn.id, ok: true, result: 'Simulated check passed in ' + ms + ' ms', now: Date.now() }), 700 + ms);
    },
  };
}
