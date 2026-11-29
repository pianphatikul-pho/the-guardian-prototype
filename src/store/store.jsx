// One data store for the whole dashboard: React context + reducer, saved to localStorage.
// "Reset demo data" (Settings) dispatches { type: 'reset' } and brings back src/store/seed.js.
import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { buildSeed, VERSION } from './seed.js';
import * as sim from '../api/simulator.js';
import { createApi } from '../api/index.js';

const KEY = 'the-guardian-dashboard';

function load() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.version === VERSION) return s;
    }
  } catch (e) { /* fall through to the seed */ }
  return buildSeed();
}

const clone = (x) => (typeof structuredClone === 'function' ? structuredClone(x) : JSON.parse(JSON.stringify(x)));

function reducer(state, a) {
  if (a.type === 'reset') return buildSeed();
  if (a.type === 'runner/tick' && !state.runs.some((r) => r.status === 'active')) return state;
  const s = clone(state);
  switch (a.type) {
    /* ---- runner (simulated; see src/api) ---- */
    case 'runner/tick': sim.advance(s, a.dt * (s.settings.speed || 60)); break;
    case 'runner/createExperiment': sim.createExperiment(s, a.cfg, a.ids, a.now); s.ui.currentRunId = a.ids.runIds[0]; break;
    case 'runner/pause': sim.pauseRun(s, a.runId, a.now); break;
    case 'runner/resume': sim.resumeRun(s, a.runId, a.now); break;
    case 'runner/start': sim.startQueuedRun(s, a.runId, a.now); break;
    case 'runner/review': sim.reviewPr(s, a.prId, a.decision, a.comment, a.now); break;

    /* ---- feedback loop ---- */
    case 'guidance/save': {
      const g = sim.latestGuidance(s, a.runId);
      s.guidance.push({ id: 'g-' + (++s.seq), runId: a.runId, n: g ? g.n + 1 : 1, title: a.note || 'Updated guidance', text: a.text, at: a.now, source: a.restoredFrom ? 'restore' : 'manual', restoredFrom: a.restoredFrom || null });
      break;
    }

    /* ---- settings ---- */
    case 'models/toggle': { const m = s.models.find((x) => x.id === a.id); if (m) m.enabled = !m.enabled; break; }
    case 'models/add': s.models.push(Object.assign({ enabled: true, price: 0 }, a.model)); break;
    case 'settings/set': s.settings[a.key] = a.value; break;
    case 'conn/testStart': { const c = s.connections.find((x) => x.id === a.id); if (c) { c.status = 'checking'; c.result = ''; } break; }
    case 'conn/testResult': {
      const c = s.connections.find((x) => x.id === a.id);
      if (c) { c.status = a.ok ? 'ok' : 'failed'; c.result = a.result; c.checkedAt = a.now; }
      break;
    }
    case 'apps/add': s.applications.push(a.app); break;
    case 'apps/update': { const i = s.applications.findIndex((x) => x.id === a.app.id); if (i >= 0) s.applications[i] = a.app; break; }

    /* ---- ui ---- */
    case 'ui/currentRun': if (s.ui.currentRunId === a.runId) return state; s.ui.currentRunId = a.runId; break;
    case 'ui/draft': s.ui.draft = a.draft; break;
    default: return state;
  }
  return s;
}

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, load);
  const ref = useRef(state);
  ref.current = state;

  // Save after every change (debounced a little; the clock ticks twice a second).
  useEffect(() => {
    const t = setTimeout(() => { try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ } }, 250);
    return () => clearTimeout(t);
  }, [state]);

  // The simulation clock. Pausing a run simply leaves it out of the tick.
  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(2000, now - last);
      last = now;
      if (ref.current.runs.some((r) => r.status === 'active')) dispatch({ type: 'runner/tick', dt });
    }, 500);
    return () => clearInterval(id);
  }, []);

  const api = useMemo(() => createApi(dispatch), []);
  const value = useMemo(() => ({ state, dispatch, api }), [state, api]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
