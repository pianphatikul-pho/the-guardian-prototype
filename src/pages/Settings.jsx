import React, { useEffect, useState } from 'react';
import { useStore } from '../store/store.jsx';
import { settingsText } from '../store/selectors.js';
import { Box, Button, Code, DataLabel, Dialog, Field, FilterTabs, Flash, Label, PageHead, Select, Switch } from '../components/ui.jsx';
import Icon from '../components/Icon.jsx';

const SECTIONS = [['runner', 'server', 'Runner'], ['models', 'cpu', 'Models'], ['connections', 'plug', 'Connections'], ['applications', 'app', 'Applications'], ['git', 'branch', 'Git and review'], ['demo', 'reset', 'Demo data']];
const VIA = { 'Codex CLI': 'OpenAI', 'Claude Code': 'Anthropic', Ollama: 'Qwen', 'OpenAI-compatible API': 'Z.ai' };
const slug = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';

function SecHead({ title, children }) {
  return <div className="sec-hd"><h2 className="h2l">{title}</h2>{children}</div>;
}

function ModelDialog({ onClose, onSave, existing }) {
  const [f, setF] = useState({ name: '', via: 'Claude Code', provider: 'Anthropic', local: false, sampling: 'Temp 0.2 · top-p 0.9', price: '' });
  const [tried, setTried] = useState(false);
  const set = (k) => (e) => setF(Object.assign({}, f, { [k]: e.target.value }));
  const dup = existing.some((m) => m.name.toLowerCase() === f.name.trim().toLowerCase());
  const valid = f.name.trim() && !dup && f.provider.trim();
  const save = () => {
    setTried(true);
    if (!valid) return;
    // Chapter 3: Codex and Claude Code models run at Extra High effort; API models keep their default settings.
    const agentic = f.via === 'Codex CLI' || f.via === 'Claude Code';
    onSave({
      id: slug(f.name) + '-' + Date.now().toString(36), name: f.name.trim(), provider: f.provider.trim(), via: f.via, local: f.local,
      effort: !f.local && agentic ? 'xhigh' : undefined, sampling: f.local ? f.sampling : agentic ? undefined : 'Default settings', price: f.local ? 0 : Number(f.price) || 0,
    });
  };
  return (
    <Dialog title="Add model" onClose={onClose} footer={<><Button variant="white" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Add model</Button></>}>
      <Field label="Model name" htmlFor="m-name" hint={tried && !f.name.trim() ? 'Enter a name' : dup ? 'A model with this name already exists' : null}>
        <input id="m-name" className={'input' + (tried && (!f.name.trim() || dup) ? ' invalid' : '')} value={f.name} onChange={set('name')} placeholder="e.g. Claude Opus 5.5" />
      </Field>
      <Field label="Runs through" htmlFor="m-via">
        <Select id="m-via" value={f.via} onChange={(e) => { const via = e.target.value; setF(Object.assign({}, f, { via, provider: VIA[via] || f.provider, local: via === 'Ollama' })); }}>
          <option>Codex CLI</option><option>Claude Code</option><option>Ollama</option><option>OpenAI-compatible API</option>
        </Select>
      </Field>
      <Field label="Provider" htmlFor="m-provider">
        <input id="m-provider" className="input" value={f.provider} onChange={set('provider')} />
      </Field>
      <label className="choice" style={{ padding: 0 }}>
        <input type="checkbox" checked={f.local} onChange={() => setF(Object.assign({}, f, { local: !f.local }))} />
        <span className="col"><span className="strong">Runs locally</span><span className="small muted">Local models use fixed sampling settings. Codex and Claude Code models run at Extra High effort (Chapter 3).</span></span>
      </label>
      {f.local ? (
        <Field label="Sampling settings" htmlFor="m-sampling"><input id="m-sampling" className="input" value={f.sampling} onChange={set('sampling')} /></Field>
      ) : (
        <Field label="Price per million tokens (USD)" htmlFor="m-price" hint="Used only for the simulated cost metric.">
          <input id="m-price" type="number" min="0" step="0.1" className="input" value={f.price} onChange={set('price')} placeholder="e.g. 6" />
        </Field>
      )}
    </Dialog>
  );
}

function AppDialog({ app, onClose, onSave }) {
  const [f, setF] = useState(app ? { name: app.name, short: app.short, commit: app.commit, repo: app.repo || '', reqs: app.requirements.join('\n') } : { name: '', short: '', commit: '', repo: '', reqs: '' });
  const [tried, setTried] = useState(false);
  const set = (k) => (e) => setF(Object.assign({}, f, { [k]: e.target.value }));
  const commitOk = /^[0-9a-f]{7,40}$/i.test(f.commit.trim());
  const valid = f.name.trim() && commitOk;
  const save = () => {
    setTried(true);
    if (!valid) return;
    onSave({
      id: app ? app.id : slug(f.name) + '-' + Date.now().toString(36), name: f.name.trim(), short: f.short.trim() || f.name.trim().split(' ').slice(0, 2).join(' '),
      commit: f.commit.trim(), repo: f.repo.trim(), requirements: f.reqs.split('\n').map((x) => x.trim()).filter(Boolean),
    });
  };
  return (
    <Dialog title={app ? 'Edit application' : 'New application'} onClose={onClose} footer={<><Button variant="white" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{app ? 'Save changes' : 'Add application'}</Button></>}>
      <Field label="Name" htmlFor="a-name" hint={tried && !f.name.trim() ? 'Enter a name' : null}>
        <input id="a-name" className={'input' + (tried && !f.name.trim() ? ' invalid' : '')} value={f.name} onChange={set('name')} placeholder="e.g. OWASP Juice Shop v20.2.0" />
      </Field>
      <Field label="Short name" htmlFor="a-short" hint="Used in experiment names, for example “Juice Shop · iterative repair”.">
        <input id="a-short" className="input" value={f.short} onChange={set('short')} placeholder="e.g. Juice Shop" />
      </Field>
      <Field label="Pinned commit" htmlFor="a-commit" hint={tried && !commitOk ? 'Enter a commit hash (7 to 40 hex characters)' : 'Runs always start from this commit.'}>
        <input id="a-commit" className={'input mono' + (tried && !commitOk ? ' invalid' : '')} value={f.commit} onChange={set('commit')} placeholder="e.g. 5658473" />
      </Field>
      <Field label="Repository" htmlFor="a-repo">
        <input id="a-repo" className="input mono" value={f.repo} onChange={set('repo')} placeholder="e.g. juice-shop" />
      </Field>
      <Field label="Requirements to keep" htmlFor="a-reqs" hint="One per line. The validation team checks these still work after every fix.">
        <textarea id="a-reqs" className="input" rows="4" value={f.reqs} onChange={set('reqs')} />
      </Field>
      <p className="hint">Applications run only inside the isolated runner. Nothing here is contacted from the browser.</p>
    </Dialog>
  );
}

// Settings → Runner: where the dashboard gets its data.
function RunnerConnection() {
  const { state, local, dispatch, api } = useStore();
  const conn = local.settings.connection || { mode: 'demo', baseUrl: '' };
  const [url, setUrl] = useState(conn.baseUrl || '');
  const [test, setTest] = useState(null); // { ok, text }
  const [testing, setTesting] = useState(false);
  const link = state.link || {};
  const save = (mode, baseUrl) => dispatch({ type: 'settings/set', key: 'connection', value: { mode, baseUrl: baseUrl.trim().replace(/\/+$/, '') } });
  const check = async () => {
    setTesting(true); setTest(null);
    try {
      await api.health(url.trim().replace(/\/+$/, ''));
      const meta = await api.meta(url.trim().replace(/\/+$/, ''));
      const ready = (meta.models || []).filter((m) => m.available).length;
      const missing = ['team_models', 'pause', 'manual_prompts', 'limit_overrides'].filter((f) => !(meta.features || {})[f]);
      setTest({ ok: true, text: 'Connected: ' + ready + ' of ' + (meta.models || []).length + ' models available, ' + (meta.targets || []).length + ' target(s).' + (missing.length ? ' This backend is older and lacks: ' + missing.join(', ') + '.' : '') });
    } catch (e) {
      setTest({ ok: false, text: 'Not reachable: ' + (e.message || e) + '. Is `guardian serve` running?' });
    }
    setTesting(false);
  };
  return (
    <Box>
      <div className="set-row">
        <span className="set-key">Data source</span>
        <span className="set-val">
          <FilterTabs label="Data source" items={[['demo', 'Demo simulation'], ['guardian', 'Guardian backend']]} value={conn.mode} onChange={(m) => save(m, url)} />
        </span>
      </div>
      <div className="set-row">
        <label className="set-key" htmlFor="backend-url">Backend address</label>
        <span className="set-val">
          <input id="backend-url" className="input mono" style={{ width: 300, maxWidth: '100%', fontSize: 13 }} placeholder="Same address as the dashboard" value={url} onChange={(e) => setUrl(e.target.value)} />
          <Button size="sm" onClick={check} disabled={testing}>{testing ? 'Testing…' : 'Test'}</Button>
          {url !== (conn.baseUrl || '') ? <Button size="sm" variant="primary" onClick={() => save(conn.mode, url)}>Save</Button> : null}
        </span>
      </div>
      {test ? <div className="row small" style={{ color: test.ok ? 'var(--green-text)' : 'var(--red-text)' }}>{test.text}</div> : null}
      <div className="set-row">
        <span className="set-key">Status</span>
        <span className="set-val">
          {conn.mode === 'demo' ? <><Label tone="accent">Demo</Label>A seeded simulation runs in this browser. No model is called and nothing is attacked.</> : null}
          {conn.mode === 'guardian' && link.status === 'ok' ? <><Label tone="success">Live</Label>Reading from the Guardian backend every 2 seconds.</> : null}
          {conn.mode === 'guardian' && link.status === 'connecting' ? <><Label>Connecting</Label>Waiting for the backend…</> : null}
          {conn.mode === 'guardian' && link.status === 'error' ? <><Label tone="danger">Offline</Label>{link.error}</> : null}
        </span>
      </div>
      <div className="row">
        <p className="hint">Leave the address empty when using <code className="mono">npm run dev</code>: it passes <code className="mono">/api</code> to <code className="mono">http://127.0.0.1:8000</code> (change with <code className="mono">GUARDIAN_URL</code>). With another address, add it to the backend's <code className="mono">GUARDIAN_CORS_ORIGINS</code>. Start the backend with <code className="mono">guardian serve</code>.</p>
      </div>
    </Box>
  );
}

export default function Settings() {
  const { state, dispatch, api } = useStore();
  const remote = !!(state.link && state.link.mode === 'guardian');
  const [active, setActive] = useState('runner');
  const [dialog, setDialog] = useState(null);
  const [prefix, setPrefix] = useState(state.settings.branchPrefix);
  const [checks, setChecks] = useState({}); // model id -> { busy, ok, text, flags }
  const [confirmCheck, setConfirmCheck] = useState(null);
  const nameOf = (id) => { const x = state.models.find((m) => m.id === id); return x ? x.name : id; };
  // One small REAL request through the backend's token meter (guardian meter-check).
  const runCheck = async (m) => {
    setConfirmCheck(null);
    setChecks((c) => Object.assign({}, c, { [m.id]: { busy: true } }));
    let out;
    try {
      const r = await api.checkModel(m.id);
      const me = r.measurement || {};
      if (!r.available) out = { ok: false, text: r.message || 'Not available' };
      else if (r.error) out = { ok: false, text: 'The call failed: ' + r.error };
      else {
        out = {
          ok: !!r.ok, simulated: me.usage_source === 'simulated',
          text: (me.input_tokens || 0).toLocaleString('en-US') + ' in, ' + (me.output_tokens || 0).toLocaleString('en-US') + ' out · ' + (me.usage_source || 'unknown') + ' usage'
            + (me.reported_model ? ' · reported model ' + me.reported_model : '') + (r.message ? ' · ' + r.message : ''),
          flags: r.flags || [],
        };
      }
    } catch (e) { out = { ok: false, text: e.message || String(e) }; }
    setChecks((c) => Object.assign({}, c, { [m.id]: out }));
  };
  const hidden = state.settings.hiddenModels || {};
  const shown = (m) => (remote ? m.available && !hidden[m.id] : m.enabled);
  const enabled = state.models.filter(shown).length;

  // highlight the section in view
  useEffect(() => {
    const onScroll = () => {
      let cur = SECTIONS[0][0];
      SECTIONS.forEach(([id]) => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < 160) cur = id; });
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) cur = SECTIONS[SECTIONS.length - 1][0];
      setActive(cur);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const go = (id) => { setActive(id); const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const savePrefix = (v) => { setPrefix(v); dispatch({ type: 'settings/set', key: 'branchPrefix', value: v }); };
  const connLabel = (c) => (c.status === 'ok' ? <Label tone="success">Connected</Label> : c.status === 'failed' ? <Label tone="danger">Failed</Label> : c.status === 'checking' ? <Label tone="attention">Checking…</Label> : <Label>Not checked</Label>);
  const fromConfig = (file) => <p className="foot-note">{'Managed by the backend: edit '}<code className="mono">{file}</code>{' and restart guardian serve.'}</p>;
  // connected: one row per model connection type, with what the backend reports
  const providers = remote ? Object.values(state.models.reduce((acc, m) => {
    const k = m.via;
    if (!acc[k]) acc[k] = { name: m.via, desc: m.provider + ' models', ok: false, why: m.availability, models: 0 };
    acc[k].models += 1;
    if (m.available) { acc[k].ok = true; acc[k].why = m.availability; }
    return acc;
  }, {})) : [];

  return (
    <main className="main">
      <PageHead title="Settings" label={remote ? <DataLabel remote /> : <DataLabel sample />} />
      <div className="settings">
        <div className="snav-wrap">
          <nav aria-label="Settings sections" className="snav">
            {SECTIONS.map(([id, icon, label]) => (
              <button key={id} type="button" aria-current={active === id ? 'true' : undefined} onClick={() => go(id)}>
                <Icon name={icon} />{label}
              </button>
            ))}
          </nav>
        </div>
        <div style={{ minWidth: 0 }}>
          <section id="runner" className="sec">
            <SecHead title="Runner" />
            <RunnerConnection />
            <Box style={{ marginTop: 14 }}>
              <div className="set-row"><span className="set-key">Engine</span><span className="set-val">Docker, isolated container per run</span></div>
              <div className="set-row"><span className="set-key">Network</span><span className="set-val">Loopback and private addresses only<Icon name="lock" size={14} /></span></div>
              <div className="set-row"><span className="set-key">Protected from edits</span><span className="set-val">Tests, policy, evaluation limits<Icon name="lock" size={14} /></span></div>
              {!remote ? (
                <div className="set-row">
                  <label className="set-key" htmlFor="speed">Simulation speed</label>
                  <span className="set-val">
                    <Select id="speed" value={String(state.settings.speed)} onChange={(e) => dispatch({ type: 'settings/set', key: 'speed', value: Number(e.target.value) })} style={{ width: 240, maxWidth: '100%' }}>
                      <option value="60">1 second = 1 minute</option>
                      <option value="300">1 second = 5 minutes</option>
                      <option value="1200">1 second = 20 minutes</option>
                    </Select>
                  </span>
                </div>
              ) : null}
            </Box>
          </section>

          <section id="models" className="sec" aria-labelledby="set-models">
            <SecHead title="Models">{remote ? null : <Button icon="plus" onClick={() => setDialog({ kind: 'model' })}>Add model</Button>}</SecHead>
            <Box title="Available to teams" right={enabled + ' of ' + state.models.length + (remote ? ' shown in menus' : ' enabled')}>
              {state.models.map((m) => (
                <div className="set-row" key={m.id}>
                  <div className="set-row-body" style={{ flexBasis: 280, gap: 2 }}>
                    <div className="row-flex">
                      <span className="strong" style={{ color: shown(m) ? 'var(--label)' : 'var(--label-2)' }}>{m.name}</span>
                      <Label>{m.mock ? 'Simulation' : m.local ? 'Local' : 'Cloud'}</Label>
                      {remote ? <Label tone={m.available ? 'success' : 'danger'}>{m.available ? 'Available' : 'Not available'}</Label> : null}
                    </div>
                    <span className="small muted">{m.provider + ' · ' + m.via}{' · ' + settingsText(m)}{remote && m.availability ? ' · ' + m.availability : ''}</span>
                    {m.downgradeTo ? <span className="small muted">{'At its usage limit: switches to ' + nameOf(m.downgradeTo)}</span> : null}
                    {checks[m.id] ? (
                      <span className="small" style={{ color: checks[m.id].busy || checks[m.id].simulated ? 'var(--label-2)' : checks[m.id].ok ? 'var(--green-text)' : 'var(--red-text)' }}>
                        {checks[m.id].busy ? 'Checking…' : (checks[m.id].ok ? 'Meter check passed: ' : 'Meter check: ') + checks[m.id].text}
                        {checks[m.id].flags && checks[m.id].flags.length ? ' · flagged: ' + checks[m.id].flags.join(', ') : ''}
                      </span>
                    ) : null}
                  </div>
                  {remote && m.available ? <Button size="sm" disabled={checks[m.id] && checks[m.id].busy} onClick={() => setConfirmCheck(m)}>Check meter</Button> : null}
                  {remote
                    ? <Switch checked={m.available && !hidden[m.id]} disabled={!m.available} onChange={() => dispatch({ type: 'models/hide', id: m.id })} label={'Show ' + m.name + ' in the model menus'} stateText={!m.available ? 'Off' : hidden[m.id] ? 'Hidden' : 'Shown'} />
                    : <Switch checked={m.enabled} onChange={() => dispatch({ type: 'models/toggle', id: m.id })} label={'Enable ' + m.name} stateText={m.enabled ? 'On' : 'Off'} />}
                </div>
              ))}
              {remote && !state.models.length ? <p className="empty">Waiting for the backend…</p> : null}
            </Box>
            {remote ? fromConfig('config/models.yaml') : <p className="foot-note">Switched-off models disappear from the model menus in New experiment. Runs already using one fail their preflight.</p>}
          </section>

          <section id="connections" className="sec">
            <SecHead title="Connections" />
            {remote ? (
              <Box>
                {providers.map((c) => (
                  <div className="set-row" key={c.name}>
                    <Icon name="plug" />
                    <div className="set-row-body">
                      <span className="strong">{c.name}</span>
                      <span className="small muted">{c.desc + ' · ' + c.models + (c.models === 1 ? ' model' : ' models')}{c.why ? ' · ' + c.why : ''}</span>
                    </div>
                    <Label tone={c.ok ? 'success' : 'danger'}>{c.ok ? 'Connected' : 'Not available'}</Label>
                    <Button size="sm" onClick={() => api.refresh()}>Check again</Button>
                  </div>
                ))}
              </Box>
            ) : (
              <Box>
                {state.connections.map((c) => (
                  <div className="set-row" key={c.id}>
                    <Icon name="plug" />
                    <div className="set-row-body">
                      <span className="strong">{c.name}</span>
                      <span className="small muted">{c.desc}{c.address ? <>{' · '}<code className="mono">{c.address}</code></> : null}</span>
                      {c.result ? <span className="small" style={{ color: c.status === 'ok' ? 'var(--green-text)' : 'var(--red-text)' }}>{c.result}</span> : null}
                    </div>
                    {connLabel(c)}
                    <Button size="sm" onClick={() => api.testConnection(c)} disabled={c.status === 'checking'}>Test</Button>
                  </div>
                ))}
              </Box>
            )}
            <p className="foot-note">{remote ? 'Reported by the backend (guardian models). Run guardian meter-check <model> on the experiment computer to confirm tokens are reported.' : 'Tests are simulated in demo mode: the browser never contacts a model provider.'}</p>
          </section>

          <section id="applications" className="sec">
            <SecHead title="Applications">{remote ? null : <Button icon="plus" onClick={() => setDialog({ kind: 'app' })}>New application</Button>}</SecHead>
            <Box>
              {state.applications.map((a) => (
                <div className="set-row" key={a.id}>
                  <Icon name="app" />
                  <div className="set-row-body" style={{ flexBasis: 260 }}>
                    <span className="strong">{a.name}</span>
                    <span className="small muted">{remote ? 'Branch ' : 'Commit '}<code className="mono">{a.commit}</code>{remote && a.baseUrl ? <>{' · '}<code className="mono">{a.baseUrl}</code></> : null}{' · ' + a.requirements.length + (a.requirements.length === 1 ? ' requirement' : ' requirements') + ' to keep'}</span>
                  </div>
                  {remote ? null : <Button size="sm" icon="pencil" onClick={() => setDialog({ kind: 'app', app: a })}>Edit</Button>}
                </div>
              ))}
            </Box>
            {remote ? fromConfig('config/targets.yaml') : <p className="foot-note">These are the choices for Target application in New experiment.</p>}
          </section>

          <section id="git" className="sec">
            <SecHead title="Git and review" />
            <Box>
              <div className="set-row"><span className="set-key">Repository</span><span className="set-val">{remote ? (state.applications[0] || {}).repo || 'workspaces/' : state.settings.repo + ' '}<span className="muted">{' · local'}</span></span></div>
              <div className="set-row">
                <label className="set-key" htmlFor="branch-prefix">{remote ? 'Branch names' : 'Branch prefix'}</label>
                <span className="set-val">
                  {remote ? <><Code>{'guardian/run-<run>/finding-<n>/attempt-<n>'}</Code><span className="small muted">set by the backend</span></> : (
                    <>
                      <input id="branch-prefix" type="text" className="input mono" value={prefix} onChange={(e) => savePrefix(e.target.value)} style={{ width: 220, maxWidth: '100%', fontSize: 12 }} />
                      <span className="small muted">New pull requests: <Code>{prefix + 'fix-sqli-login'}</Code></span>
                    </>
                  )}
                </span>
              </div>
              <div className="set-row"><span className="set-key">Merging</span><span className="set-val">Human approval required<Icon name="lock" size={14} /></span></div>
            </Box>
          </section>

          <section id="demo" className="sec">
            <SecHead title="Demo data" />
            <Box>
              <div className="set-row">
                <div className="set-row-body">
                  <span className="strong">Reset demo data</span>
                  <span className="small muted">Deletes every demo experiment, run, review and setting made in this browser and brings back the starting sample data. Backend records are not affected.</span>
                </div>
                <Button className="btn-danger" icon="reset" iconColor="var(--red-text)" onClick={() => setDialog({ kind: 'reset' })}>Reset demo data</Button>
              </div>
            </Box>
          </section>
        </div>
      </div>

      {dialog && dialog.kind === 'model' ? (
        <ModelDialog existing={state.models} onClose={() => setDialog(null)} onSave={(model) => { dispatch({ type: 'models/add', model }); setDialog(null); }} />
      ) : null}
      {dialog && dialog.kind === 'app' ? (
        <AppDialog app={dialog.app} onClose={() => setDialog(null)} onSave={(app) => { dispatch({ type: dialog.app ? 'apps/update' : 'apps/add', app }); setDialog(null); }} />
      ) : null}
      {dialog && dialog.kind === 'reset' ? (
        <Dialog title="Reset demo data?" onClose={() => setDialog(null)} footer={<><Button variant="white" onClick={() => setDialog(null)}>Cancel</Button><Button className="btn-danger-solid" onClick={() => { dispatch({ type: 'reset' }); setDialog(null); setPrefix('guardian/'); window.location.hash = '#/runs'; }}>Reset demo data</Button></>}>
          <p className="p0">Everything you created or changed in demo mode in this browser will be replaced by the starting sample data. This cannot be undone. The Guardian backend's records are not touched.</p>
        </Dialog>
      ) : null}
      {confirmCheck ? (
        <Dialog title={'Check ' + confirmCheck.name + '?'} onClose={() => setConfirmCheck(null)} footer={<>
          <Button variant="white" onClick={() => setConfirmCheck(null)}>Cancel</Button>
          <Button variant="primary" onClick={() => runCheck(confirmCheck)}>Send one request</Button>
        </>}>
          <p className="p0">{confirmCheck.mock
            ? 'The backend sends one request to the mock model through its token meter. No real model is called; the numbers are simulated.'
            : 'The backend sends one short, real request to ' + confirmCheck.name + ' through its token meter and shows what the provider reported. It costs a few tokens and is not saved in the research ledger.'}</p>
        </Dialog>
      ) : null}
    </main>
  );
}
