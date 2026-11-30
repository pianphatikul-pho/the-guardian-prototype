// One data store for the whole dashboard: React context + reducer, saved to localStorage.
// "Reset demo data" (Settings) dispatches { type: 'reset' } and brings back src/store/seed.js.
//
// In connected mode (Settings → Runner → Guardian backend) the experiments, runs, findings and
// so on come from the backend instead: they are polled every two seconds and translated by
// src/api/guardian.js. Local settings and the demo data stay in the browser either way.
import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { buildSeed, VERSION } from './seed.js';
import * as sim from '../api/simulator.js';
import { createApi } from '../api/index.js';
import { adapt, fetchSnapshot } from '../api/guardian.js';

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
  if (a.type === 'reset') {
    const fresh = buildSeed();
    fresh.settings.connection = state.settings.connection; // keep the connection choice
    return fresh;
  }
  if (a.type === 'runner/tick' && !state.runs.some((r) => r.status === 'active')) return state;
  const s = clone(state);
  switch (a.type) {
    /* ---- demo runner (src/api/simulator.js) ---- */
    case 'runner/tick': sim.advance(s, a.dt * (s.settings.speed || 60)); break;
    case 'runner/createExperiment': sim.createExperiment(s, a.cfg, a.ids, a.now); s.ui.currentRunId = a.ids.runIds[0]; break;
    case 'runner/pause': sim.pauseRun(s, a.runId, a.now); break;
    case 'runner/resume': sim.resumeRun(s, a.runId, a.now); break;
    case 'runner/stop': sim.stopByUser(s, a.runId, a.now); break;
    case 'runner/start': sim.startQueuedRun(s, a.runId, a.now); break;
    case 'runner/review': sim.reviewPr(s, a.prId, a.decision, a.comment, a.now); break;
    case 'runner/downgrade': sim.decideDowngrade(s, a.runId, a.decision, a.now); break;

    /* ---- feedback loop (demo) ---- */
    case 'guidance/save': {
      const g = sim.latestGuidance(s, a.runId);
      s.guidance.push({ id: 'g-' + (++s.seq), runId: a.runId, n: g ? g.n + 1 : 1, title: a.note || 'Updated guidance', text: a.text, at: a.now, source: a.restoredFrom ? 'restore' : 'manual', restoredFrom: a.restoredFrom || null });
      break;
    }

    /* ---- settings ---- */
    case 'models/toggle': { const m = s.models.find((x) => x.id === a.id); if (m) m.enabled = !m.enabled; break; }
    case 'models/hide': s.settings.hiddenModels = Object.assign({}, s.settings.hiddenModels, { [a.id]: !(s.settings.hiddenModels || {})[a.id] }); break;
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
const EMPTY = { experiments: [], runs: [], findings: [], patches: [], prs: [], events: [], guidance: [], models: [], applications: [], usage: [] };

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, load);
  const [remote, setRemote] = useState({ status: 'idle', snap: null, error: '' });
  const ref = useRef(state);
  ref.current = state;
  const conn = state.settings.connection || { mode: 'demo', baseUrl: '' };
  const mode = conn.mode === 'guardian' ? 'guardian' : 'demo';
  const base = conn.baseUrl || '';
  const ctx = useRef({ mode, base, refresh: () => {} });
  ctx.current.mode = mode;
  ctx.current.base = base;

  // Save after every change (debounced a little; the demo clock ticks twice a second).
  useEffect(() => {
    const t = setTimeout(() => { try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ } }, 250);
    return () => clearTimeout(t);
  }, [state]);

  // Demo clock. It stops while the dashboard is connected to the backend.
  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = Math.min(2000, now - last);
      last = now;
      if (ctx.current.mode === 'demo' && ref.current.runs.some((r) => r.status === 'active')) dispatch({ type: 'runner/tick', dt });
    }, 500);
    return () => clearInterval(id);
  }, []);

  // Backend sync: poll every two seconds; actions call refresh() for an immediate update.
  useEffect(() => {
    if (mode !== 'guardian') { setRemote({ status: 'idle', snap: null, error: '' }); ctx.current.refresh = () => {}; return undefined; }
    let alive = true, timer = null, busy = false, again = false, prev = null;
    setRemote((r) => ({ status: r.snap ? r.status : 'connecting', snap: r.snap, error: '' }));
    const tick = async () => {
      busy = true;
      try {
        const snap = await fetchSnapshot(base, prev);
        prev = snap;
        if (alive) setRemote({ status: 'ok', snap, error: '' });
      } catch (e) {
        if (alive) setRemote((r) => ({ status: 'error', snap: r.snap, error: e.message || String(e) }));
      }
      busy = false;
      if (!alive) return;
      if (again) { again = false; tick(); } else timer = setTimeout(tick, 2000);
    };
    ctx.current.refresh = () => { if (busy) { again = true; return; } clearTimeout(timer); tick(); };
    tick();
    return () => { alive = false; clearTimeout(timer); };
  }, [mode, base]);

  const api = useMemo(() => createApi(dispatch, ctx), []);
  // What the pages read: the local store, or the backend's data in the same shape.
  const view = useMemo(() => {
    const link = { mode, base, status: mode === 'guardian' ? remote.status : 'demo', error: remote.error, syncedAt: remote.snap ? remote.snap.syncedAt : null };
    if (mode !== 'guardian') return Object.assign({}, state, { link });
    const data = remote.snap ? adapt(remote.snap, state) : EMPTY;
    return Object.assign({}, state, data, { link, meta: remote.snap ? remote.snap.meta : null });
  }, [state, remote, mode, base]);
  const value = useMemo(() => ({ state: view, local: state, dispatch, api }), [view, state, api]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
