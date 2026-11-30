import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../store/store.jsx';
import { Box, Button, Card, Code, Dot, Field, Flash, Hr, KV, Layout, NumberStepper, PageHead, Select, Side, SideSection, Counter, Switch } from '../components/ui.jsx';
import Icon, { StatusIcon } from '../components/Icon.jsx';
import ModelPicker from '../components/ModelPicker.jsx';
import { settingsText, pickFromSettings, settingsChanged, settingsError } from '../store/selectors.js';
import { TEAMS, TEAM } from '../theme.js';
import { fmtNum } from '../format.js';

const STEP_NAMES = ['Setup', 'Models', 'Limits', 'Review'];
const STEP_ROUTES = ['#/new', '#/new/models', '#/new/limits', '#/new/review'];
const CHECKS = ['Isolated runner', 'Protected test suites', 'Red team model', 'Blue team model', 'Validation team model', 'Git repository'];
const METHODS = [
  ['single', 'runs', 'Single-pass AI', 'One attempt per finding'],
  ['iterative', 'sync', 'Iterative AI repair', 'Retries with feedback until the checks pass'],
];
// Arms the Guardian backend also offers (Chapter 3 compares them with the AI methods).
const BACKEND_METHODS = [
  ['unmodified', 'eye', 'Unmodified application', 'Measure only: no repair is attempted'],
  ['baseline', 'file', 'Non-AI baseline fix', 'Apply the registered baseline fix (a hook in the backend)'],
];
const ARM = { single: 'single_pass', iterative: 'loop', unmodified: 'unmodified', baseline: 'baseline' };
const METHOD_TEXT = { single: 'Single-pass AI', iterative: 'Iterative AI repair', unmodified: 'Unmodified application', baseline: 'Non-AI baseline fix' };
const num = (x) => { const n = Number(x); return isFinite(n) && n > 0 ? n : 0; };
const ok = (x) => num(x) > 0;

// Starting values. Opening a later step directly (as the design's artboards do) fills the earlier steps.
// Connected to the backend, the model menus always start empty: a filled-in menu could pick a real, paid
// model the researcher never chose. (Duplicate as new experiment still copies the run's own models.)
function initialDraft(state, start) {
  if (state.ui.draft) return state.ui.draft;
  const remote = !!(state.link && state.link.mode === 'guardian');
  const enabled = state.models.filter((m) => m.enabled).map((m) => m.id);
  const pick = (id, i) => (enabled.includes(id) ? id : enabled[i] || null);
  const filledModels = start >= 3 && !remote, filledLimits = start >= 4;
  return {
    appId: (state.applications[0] || {}).id, method: 'iterative', runs: '3',
    models: filledModels ? { red: pick('gpt6-sol', 0), blue: pick('opus', 1), validation: pick('sonnet', 2) } : { red: null, blue: null, validation: null },
    effort: { red: 'xhigh', blue: 'xhigh', validation: 'xhigh' },
    settings: { red: null, blue: null, validation: null }, // per-team model settings; null = the Chapter 3 values
    time: filledLimits ? '5' : '', unit: 'hours', evalMin: filledLimits ? '10' : '', attempts: filledLimits ? '3' : '',
    redTok: filledLimits ? '60000' : '', blueTok: filledLimits ? '120000' : '', valTok: filledLimits ? '60000' : '', totalTok: '', ask: true,
    simulate: true,
  };
}

export default function NewExperiment({ start }) {
  const { state, dispatch, api } = useStore();
  const [step, setStepState] = useState(start || 1);
  const [d, setD] = useState(() => initialDraft(state, start));
  const [open, setOpen] = useState(null);
  const [tried, setTried] = useState(false);
  const [checks, setChecks] = useState({ done: 0, checking: false, failed: {} });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const timer = useRef(null);
  const remote = !!(state.link && state.link.mode === 'guardian');
  const defaults = (state.meta && state.meta.limits) || null;

  useEffect(() => { if (state.ui.draft) dispatch({ type: 'ui/draft', draft: null }); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { setStepState(start || 1); setOpen(null); }, [start]);

  const setStep = (n) => {
    setStepState(n); setOpen(null);
    if (window.location.hash !== STEP_ROUTES[n - 1]) window.history.replaceState(null, '', STEP_ROUTES[n - 1]);
    window.scrollTo(0, 0);
  };
  const set = (k) => (e) => setD((x) => Object.assign({}, x, { [k]: e.target.value }));
  const patch = (obj) => setD((x) => Object.assign({}, x, obj));

  // ---- derived
  // Connected: every model the backend knows, unavailable ones greyed out; the mock model only for simulated runs.
  const pickable = (m) => m.enabled && (!m.mock || d.simulate);
  const listed = remote ? state.models.filter((m) => !(state.settings.hiddenModels || {})[m.id]) : state.models.filter((m) => m.enabled);
  const enabledModels = listed.filter(pickable);
  const model = (team) => enabledModels.find((m) => m.id === d.models[team]) || null;
  const chosen = { red: model('red'), blue: model('blue'), validation: model('validation') };
  const allModels = TEAMS.every((t) => chosen[t]);
  // Model settings can be edited in the demo; connected, they come from the backend's config/models.yaml.
  const editable = !remote;
  const settingsOf = (t) => { const v = (d.settings || {})[t]; return v && chosen[t] && v.modelId === chosen[t].id ? v : null; };
  const pickOf = (t) => (editable ? pickFromSettings(chosen[t], settingsOf(t)) : { id: chosen[t].id, effort: chosen[t].effort || null });
  const settingsBad = editable ? TEAMS.map((t) => (chosen[t] ? settingsError(chosen[t], settingsOf(t)) : '')).find(Boolean) || '' : '';
  const app = state.applications.find((a) => a.id === d.appId) || state.applications[0];
  const nRuns = Math.max(1, Math.min(20, Math.floor(Number(d.runs) || 1)));
  const nAtt = Math.floor(num(d.attempts));
  const limitsList = [d.time, d.evalMin, d.attempts, d.redTok, d.blueTok, d.valTok];
  const missing = limitsList.filter((x) => !ok(x)).length + (d.totalTok !== '' && d.totalTok != null && !ok(d.totalTok) ? 1 : 0);
  const r = num(d.redTok), b = num(d.blueTok), va = num(d.valTok), total = r + b + va;
  const pct = (x) => (total > 0 ? Math.round((x / total) * 1000) / 10 : 0);
  const invalid = (x) => step === 3 && tried && !ok(x);
  const methodText = METHOD_TEXT[d.method] || d.method;
  const modelName = (t) => (chosen[t] ? chosen[t].name : 'Not chosen');
  const note = (t) => (!chosen[t] ? '' : settingsText(chosen[t], pickOf(t)) + (settingsChanged(chosen[t], pickOf(t)) ? ' (changed)' : ''));
  const blocked = (step === 2 && (!allModels || !!settingsBad)) || (step === 3 && missing > 0);
  const blockText = step === 2 ? (!allModels ? 'Choose a model for each team to continue' : settingsBad) : missing === 1 ? '1 limit is still empty' : missing + ' limits are still empty';
  const allPassed = checks.done >= CHECKS.length && !Object.keys(checks.failed || {}).length;
  const ready = allModels && !settingsBad && missing === 0 && allPassed && !creating;
  const dash = '–';

  const next = () => {
    if (step === 3 && missing > 0) { setTried(true); return; }
    if (blocked) return;
    setStep(Math.min(4, step + 1));
  };
  const runChecks = async () => {
    clearTimeout(timer.current);
    setChecks({ done: 0, checking: true, failed: {} });
    if (!remote) { // demo: simulated checks
      const tick = (i) => { timer.current = setTimeout(() => { setChecks({ done: i, checking: i < CHECKS.length, failed: {} }); if (i < CHECKS.length) tick(i + 1); }, 450); };
      tick(1);
      return;
    }
    // connected: ask the backend
    const failed = {};
    const wait = () => new Promise((res) => { timer.current = setTimeout(res, 250); });
    const steps = [
      async () => { await api.health(); },
      async () => { const set = await api.requirements(app.requirementSet); if (!set.acceptance_tests || !set.acceptance_tests.length) throw new Error('no acceptance tests'); },
      ...TEAMS.map((t) => async () => { const m = chosen[t]; if (!m) throw new Error('not chosen'); if (!m.available && !d.simulate) throw new Error(m.availability || 'not available'); }),
      async () => { if (!d.simulate && !app.repo) throw new Error('no workspace configured'); },
    ];
    for (let i = 0; i < steps.length; i++) {
      try { await steps[i](); } catch (e) { failed[i] = e.message || 'failed'; }
      setChecks({ done: i + 1, checking: i + 1 < steps.length, failed: Object.assign({}, failed) });
      await wait();
    }
  };
  const create = async () => {
    if (!ready) return;
    setCreating(true); setError('');
    try {
      const ids = await api.createExperiment({
        appId: app.id, requirementSet: app.requirementSet, method: d.method, arm: ARM[d.method], nRuns, ask: d.ask, simulate: d.simulate,
        // Each team's model and the settings chosen for it (Chapter 3 values unless changed on the Models step).
        models: { red: pickOf('red'), blue: pickOf('blue'), validation: pickOf('validation') },
        limits: { time: num(d.time), unit: d.unit, evalMin: num(d.evalMin), attempts: nAtt, tokens: { red: r, blue: b, validation: va }, totalTokens: num(d.totalTok) || null },
      });
      window.location.hash = '#/run/' + ids.runIds[0];
    } catch (e) {
      setError(e.message || String(e));
      setCreating(false);
    }
  };

  // ---- step indicator
  const progress = (
    <nav aria-label="Progress">
      <ol className="steps">
        {STEP_NAMES.map((name, i) => {
          const n = i + 1;
          return (
            <li key={name}>
              <button type="button" className={'step-btn' + (n <= step ? ' reached' : '')} aria-current={n === step ? 'step' : undefined} onClick={() => setStep(n)}>
                {n < step ? <StatusIcon kind="done" size={20} /> : <span aria-hidden="true" className={'step-num ' + (n === step ? 'current' : 'todo')}>{n}</span>}
                <span className="step-name">{name}</span>
              </button>
              {n < 4 ? <Icon name="chevron" color="var(--label-3)" /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );

  // ---- step bodies
  const setup = (
    <Card>
      <Field label="Target application" htmlFor="app-profile">
        <Select id="app-profile" className="w-440" value={app ? app.id : ''} onChange={(e) => patch({ appId: e.target.value })}>
          {state.applications.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
        <p className="hint">{remote ? <>Base branch <Code>{app ? app.commit : dash}</Code>{app && app.baseUrl ? <>{' at '}<Code>{app.baseUrl}</Code></> : null}{' \u00b7 set in config/targets.yaml'}</> : <>Pinned to commit <Code>{app ? app.commit : dash}</Code>{' \u00b7 '}<a href="#/settings">Manage applications</a></>}</p>
      </Field>
      <Hr />
      <div className="stack-8">
        <h2 className="h2s">Requirements to keep</h2>
        <ul className="list tight" style={{ gap: 6 }}>
          {(app ? app.requirements : []).map((req) => <li key={req}><Icon name="check" color="var(--green-text)" />{req}</li>)}
          {app && app.requirements.length === 0 ? <li className="muted">None listed for this application</li> : null}
        </ul>
      </div>
      <Hr />
      <fieldset style={{ margin: 0, padding: 0, border: 0, minWidth: 0 }}>
        <legend className="strong" style={{ padding: 0, marginBottom: 4 }}>Repair method</legend>
        {(remote ? METHODS.concat(BACKEND_METHODS) : METHODS).map(([k, icon, title, sub]) => (
          <label className="choice" key={k}>
            <input type="radio" name="method" value={k} checked={d.method === k} onChange={() => patch({ method: k })} />
            <span style={{ flex: 'none', marginTop: 1 }}><Icon name={icon} /></span>
            <span className="col"><span className="strong">{title}</span><span className="small muted">{sub}</span></span>
          </label>
        ))}
      </fieldset>
      <Hr />
      <Field label="Independent runs" htmlFor="runs" start hint={remote && defaults ? 'Chapter 3 uses ' + defaults.repetitions + ' runs; local models get seeds ' + (defaults.local_seeds || []).join(', ') + '.' : null}>
        <NumberStepper id="runs" value={d.runs} onChange={set('runs')} decLabel="Fewer runs" incLabel="More runs"
          onDec={() => patch({ runs: String(Math.max(1, nRuns - 1)) })} onInc={() => patch({ runs: String(Math.min(20, nRuns + 1)) })} />
      </Field>
      {remote ? (
        <>
          <Hr />
          <div className="row-flex" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <span className="col grow">
              <span className="strong">Use the simulated target</span>
              <span className="small muted">Runs against the backend's simulated application, so no Docker or Juice Shop checkout is needed. Real models are still called unless you pick the mock model.</span>
            </span>
            <Switch checked={d.simulate} onChange={() => patch({ simulate: !d.simulate })} label="Use the simulated target" />
          </div>
        </>
      ) : null}
    </Card>
  );

  const modelsStep = (
    <Box title="Team models" right={enabledModels.length + ' models available'}>
      {TEAMS.map((t) => (
        <ModelPicker key={t} team={t} models={listed} isDisabled={(m) => !pickable(m)} value={chosen[t] ? chosen[t].id : null}
          open={open === t} onToggle={() => setOpen(open === t ? null : t)} onClose={() => setOpen(null)}
          onPick={(id) => { patch({ models: Object.assign({}, d.models, { [t]: id }), settings: Object.assign({}, d.settings, { [t]: null }) }); setOpen(null); }}
          editable={editable} settings={settingsOf(t)} onSettings={(v) => patch({ settings: Object.assign({}, d.settings, { [t]: Object.assign({}, v, { modelId: chosen[t].id }) }) })} />
      ))}
      {chosen.blue && chosen.validation && chosen.blue.id === chosen.validation.id ? (
        <div role="status" className="row-flex" style={{ flexWrap: 'nowrap', padding: '12px 16px', borderTop: '1px solid color-mix(in srgb, var(--yellow) 45%, transparent)', background: 'color-mix(in srgb, var(--yellow) 16%, var(--card))', borderRadius: '0 0 6px 6px' }}>
          <Icon name="alert" color="var(--orange-text)" style={{ flex: 'none' }} />
          Validation uses the same model as the blue team.
        </div>
      ) : null}
      {remote ? <p className="hint" style={{ padding: '0 16px 14px' }}>Red runs the assessment, blue writes and refines patches, validation writes the extra exploit variants every patch is re-tested against. Effort and sampling come from config/models.yaml.</p>
        : <p className="hint" style={{ padding: '0 16px 14px' }}>Each model starts with its planned settings. Change them for this experiment if you need to; the run records exactly what was used.</p>}
    </Box>
  );

  const tokenRow = (team, id, value, key, placeholder) => (
    <div className="row" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px 16px' }}>
      <span className="row-flex" style={{ flexWrap: 'nowrap', minWidth: 0 }}>
        <Dot color={TEAM[team].dot} />
        <label htmlFor={id} className="strong" style={{ whiteSpace: 'nowrap' }}>{TEAM[team].name}</label>
        <span className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{modelName(team)}</span>
      </span>
      <div className={'input-group w-240' + (invalid(value) ? ' invalid' : '')}>
        <input id={id} type="number" min="1" className="right" placeholder={placeholder} value={value} onChange={set(key)} />
        <span className="addon">tokens</span>
      </div>
    </div>
  );

  const limitsStep = (
    <Card>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px 32px' }}>
        <Field label="Repair time" htmlFor="time" className="f-240">
          <div className={'input-group' + (invalid(d.time) ? ' invalid' : '')} style={{ maxWidth: 260 }}>
            <input id="time" type="number" min="1" placeholder="e.g. 5" value={d.time} onChange={set('time')} />
            <span className="addon-select">
              <label htmlFor="time-unit" className="sr-only">Time unit</label>
              <select id="time-unit" value={d.unit} onChange={set('unit')}>
                <option value="hours">hours</option>
                <option value="minutes">minutes</option>
              </select>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="caret"><path d="M4.75 6.5h6.5L8 10z" fill="var(--label-2)" /></svg>
            </span>
          </div>
        </Field>
        <Field label="Final evaluation time" htmlFor="eval" className="f-240">
          <div className={'input-group' + (invalid(d.evalMin) ? ' invalid' : '')} style={{ maxWidth: 260 }}>
            <input id="eval" type="number" min="1" placeholder="e.g. 10" value={d.evalMin} onChange={set('evalMin')} />
            <span className="addon">minutes</span>
          </div>
        </Field>
      </div>
      <p className="hint" style={{ marginTop: 8 }}>Repair time is counted per vulnerability. Token limits are for the whole run.</p>
      <Hr />
      <Box title="Token limits" right="For the whole run">
        {tokenRow('red', 'tok-red', d.redTok, 'redTok', 'e.g. 60000')}
        {tokenRow('blue', 'tok-blue', d.blueTok, 'blueTok', 'e.g. 120000')}
        {tokenRow('validation', 'tok-val', d.valTok, 'valTok', 'e.g. 60000')}
        <div className="stack-8" style={{ padding: '12px 16px', borderTop: '0.5px solid var(--sep)', background: 'var(--fill-2)', borderRadius: '0 0 6px 6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span className="strong">Total</span>
            <span><span className="strong">{total > 0 ? fmtNum(total) : '0'}</span> tokens</span>
          </div>
          <span role="img" aria-label={'Red ' + Math.round(pct(r)) + '%, blue ' + Math.round(pct(b)) + '%, validation ' + Math.round(pct(va)) + '%'} className="split">
            <span style={{ width: pct(r) + '%', background: TEAM.red.dot }} />
            <span style={{ width: pct(b) + '%', background: TEAM.blue.dot }} />
            <span style={{ width: pct(va) + '%', background: TEAM.validation.dot }} />
          </span>
        </div>
        <div className="row" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px 16px' }}>
          <span className="col">
            <label htmlFor="tok-total" className="strong">All teams together <span className="muted small">(optional)</span></label>
            <span className="small muted">Total experiment budget for the run. The run stops when the three teams together reach it.</span>
          </span>
          <div className={'input-group w-240' + (step === 3 && tried && d.totalTok !== '' && !ok(d.totalTok) ? ' invalid' : '')}>
            <input id="tok-total" type="number" min="1" className="right" placeholder="No total budget" value={d.totalTok || ''} onChange={set('totalTok')} />
            <span className="addon">tokens</span>
          </div>
        </div>
      </Box>
      <Hr />
      <Field label="Repair loops" htmlFor="attempts" start hint={d.method === 'single'
        ? 'Single-pass AI makes one repair pass; this applies to iterative runs.'
        : 'For the whole run, not per vulnerability. In each loop the blue team fixes every vulnerability that is still open and the validation team re-tests every fix; failed fixes go into the next loop with their test feedback.'}>
        <NumberStepper id="attempts" value={d.attempts} onChange={set('attempts')} placeholder={dash} invalid={invalid(d.attempts)} decLabel="Fewer loops" incLabel="More loops"
          onDec={() => patch({ attempts: String(Math.max(1, (nAtt || 1) - 1)) })} onInc={() => patch({ attempts: String(Math.min(20, (nAtt || 0) + 1)) })} />
      </Field>
      <Hr />
      <label className="choice" style={{ padding: 0 }}>
        <input type="checkbox" checked={d.ask} onChange={() => patch({ ask: !d.ask })} />
        <span className="col">
          <span className="strong">Ask before switching a capped cloud model</span>
          <span className="small muted">If a cloud model reaches its usage limit, the run waits for you before switching to its smaller model (Opus → Sonnet → Haiku, GPT-6 Sol → Luna). Off: it switches automatically. When any token or time limit is reached the run stops and saves its evidence.</span>
        </span>
      </label>
    </Card>
  );

  const editBtn = (n) => <Button size="sm" icon="pencil" iconColor="var(--label-2)" onClick={() => setStep(n)} style={{ boxShadow: 'none' }}>Edit</Button>;
  const teamDd = (t) => (
    <span className="row-flex">
      <Dot color={TEAM[t].dot} />
      <span className="strong">{modelName(t)}</span>
      <span className="small muted">{note(t)}</span>
    </span>
  );
  const dl = (rows) => (
    <dl className="dl">{rows.map(([k, v]) => <div className="dl-row" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
  );
  const reviewStep = (
    <div className="stack-16">
      <Box title="Setup" right={editBtn(1)}>
        {dl([
          ['Target', <>{app ? app.name : dash}<Code>{app ? app.commit : dash}</Code></>],
          ['Requirements to keep', app && app.requirements.length ? app.requirements.map((x, i) => (i ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(', ') : dash],
          ['Repair method', methodText],
          ['Independent runs', String(nRuns)],
        ])}
      </Box>
      <Box title="Team models" right={editBtn(2)}>
        {dl(TEAMS.map((t) => [TEAM[t].name, teamDd(t)]))}
      </Box>
      <Box title="Limits" right={editBtn(3)}>
        {dl([
          ['Repair time', (ok(d.time) ? d.time + (d.unit === 'hours' ? (num(d.time) === 1 ? ' hour' : ' hours') : (num(d.time) === 1 ? ' minute' : ' minutes')) : dash) + ' per vulnerability'],
          ['Final evaluation time', ok(d.evalMin) ? d.evalMin + ' minutes' : dash],
          ['Token limits', <>{(total > 0 ? fmtNum(total) : dash) + ' for the run '}<span className="muted">{'· red ' + (r ? fmtNum(r) : dash) + ' · blue ' + (b ? fmtNum(b) : dash) + ' · validation ' + (va ? fmtNum(va) : dash)}</span></>],
          ['Total budget', ok(d.totalTok) ? fmtNum(num(d.totalTok)) + ' for the run, all teams' : 'None'],
          ['Repair loops', d.method === 'single' ? '1 (single pass)' : (ok(d.attempts) ? String(nAtt) : dash) + ' for the whole run'],
          ['Capped cloud model', d.ask ? 'Ask before switching' : 'Switch automatically'],
        ])}
      </Box>
    </div>
  );

  // ---- sidebar
  const sumVal = (filled, text) => [text, { fg: filled ? 'var(--label)' : 'var(--label-2)', fw: filled ? 600 : 400 }];
  const summary = (
    <Side openBottom>
      <SideSection title="Target">
        <p className="p0 strong">{app ? app.name : dash}</p>
        <p className="p0" style={{ marginTop: 4 }}>{methodText + ' · ' + nRuns + (nRuns === 1 ? ' run' : ' runs')}</p>
      </SideSection>
      <SideSection title="Team models">
        <ul className="list">
          {TEAMS.map((t) => (
            <li key={t} style={{ alignItems: 'flex-start' }}>
              <span style={{ marginTop: 6 }}><Dot color={TEAM[t].dot} /></span>
              <span className="grow col">
                <span>{TEAM[t].name}</span>
                <span>
                  <span style={{ fontWeight: chosen[t] ? 600 : 400, color: chosen[t] ? 'var(--label)' : 'var(--label-2)' }}>{modelName(t)}</span>
                  <span className="small muted" style={{ marginLeft: 6 }}>{note(t)}</span>
                </span>
              </span>
            </li>
          ))}
        </ul>
      </SideSection>
      <SideSection title="Limits">
        <KV plain rows={[
          ['Repair time', ...sumVal(ok(d.time), ok(d.time) ? d.time + (d.unit === 'hours' ? ' h' : ' min') : 'Not set')],
          ['Final evaluation', ...sumVal(ok(d.evalMin), ok(d.evalMin) ? d.evalMin + ' min' : 'Not set')],
          ['Tokens', ...sumVal(total > 0, total > 0 ? fmtNum(total) : 'Not set')],
          ['Repair loops', ...sumVal(ok(d.attempts), ok(d.attempts) ? String(nAtt) : 'Not set')],
        ]} />
      </SideSection>
    </Side>
  );
  const readiness = (
    <Side>
      <SideSection title="Readiness" right={<Counter>{checks.done + '/' + CHECKS.length}</Counter>}>
        <ul className="list">
          {CHECKS.map((name, i) => {
            const bad = (checks.failed || {})[i];
            const passed = i < checks.done && !bad, now = checks.checking && i === checks.done;
            return (
              <li key={name} title={bad || undefined}>
                <StatusIcon kind={bad ? 'failed' : passed ? 'done' : now ? 'checking' : 'pending'} />
                <span className="grow">{name}{bad ? <span className="small muted" style={{ display: 'block' }}>{bad}</span> : null}</span>
                <span className="small" style={{ color: bad ? 'var(--red-text)' : passed ? 'var(--green-text)' : 'var(--label-2)' }}>{bad ? 'Failed' : passed ? 'Passed' : now ? 'Checking…' : 'Not checked'}</span>
              </li>
            );
          })}
        </ul>
      </SideSection>
      <div className="stack-8" style={{ paddingTop: 16, borderTop: '0.5px solid var(--sep)' }}>
        <Button block onClick={runChecks} disabled={checks.checking} style={{ boxShadow: 'none' }}>{checks.checking ? 'Checking…' : checks.done > 0 ? 'Run checks again' : 'Run checks'}</Button>
        <p className="hint">{Object.keys(checks.failed || {}).length ? 'Fix the failed checks, then run them again.' : allPassed ? (allModels && missing === 0 ? 'All checks passed. You can create the run.' : 'All checks passed, but some settings are missing.') : 'Run the checks before creating the run.'} <span>{remote ? 'Checked against the Guardian backend.' : 'Checks are simulated.'}</span></p>
      </div>
    </Side>
  );

  return (
    <main className="main">
      <PageHead crumbs={[['Runs', '#/runs'], ['New experiment']]} title="New experiment" below={progress} />
      <Layout
        main={
          <>
            {step === 1 ? setup : null}
            {step === 2 ? modelsStep : null}
            {step === 3 ? limitsStep : null}
            {step === 4 ? reviewStep : null}
            <div className="actions-bar">
              {blocked ? <span role="status" className="block-note"><Icon name="alert" size={14} />{blockText}</span> : null}
              {step === 4 && !allModels ? <span role="status" className="block-note"><Icon name="alert" size={14} />Choose a model for each team first</span> : null}
              {step === 4 && allModels && missing > 0 ? <span role="status" className="block-note"><Icon name="alert" size={14} />Fill in every limit first</span> : null}
              {error ? <span role="alert" className="block-note error-note"><Icon name="alert" size={14} color="var(--red-text)" />{'The backend refused: ' + error}</span> : null}
              <Button variant="invisible" href="#/runs">Cancel</Button>
              {step > 1 ? <Button variant="white" onClick={() => setStep(step - 1)}>Back</Button> : null}
              {step < 4 ? <Button variant="primary" onClick={next} disabled={blocked && step === 2} blocked={blocked}>Continue</Button> : null}
              {step === 4 ? <Button variant="primary" onClick={create} disabled={!ready}>{creating ? 'Creating…' : remote ? 'Create runs on the backend' : 'Create run'}</Button> : null}
            </div>
          </>
        }
        aside={step === 4 ? readiness : summary}
      />
    </main>
  );
}
