import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Dot, Label, Select, Switch } from './ui.jsx';
import { TEAM } from '../theme.js';
import { settingsText, defaultSettings, pickFromSettings, settingsChanged, settingsError } from '../store/selectors.js';

const PARAMS = [['temperature', 'Temperature', '0.05', 'e.g. 0.2'], ['top_p', 'Top-p', '0.05', 'e.g. 0.9'], ['top_k', 'Top-k', '1', 'Default']];

// The chosen model's settings, editable. They start at the planned (Chapter 3) values; "Reset" puts them back.
function SettingsEditor({ team, model, value, onChange }) {
  const t = TEAM[team];
  const v = value || defaultSettings(model);
  const set = (k) => (e) => onChange(Object.assign({}, v, { [k]: e.target.value }));
  const changed = settingsChanged(model, pickFromSettings(model, v));
  const error = settingsError(model, v);
  const reset = () => onChange(defaultSettings(model));
  return (
    <div className="pick-settings" role="group" aria-label={t.name + ' model settings'}>
      {model.effort ? (
        <label className="pset">
          <span>Reasoning effort</span>
          <Select id={team + '-effort'} value={v.effort || model.effort} onChange={set('effort')} style={{ width: 150 }}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="xhigh">Extra high</option>
          </Select>
        </label>
      ) : null}
      {model.params ? PARAMS.map(([k, label, step, ph]) => (
        <label className="pset" key={k}>
          <span>{label}</span>
          <input id={team + '-' + k} type="number" step={step} min={k === 'top_k' ? 1 : 0} max={k === 'temperature' ? 2 : k === 'top_p' ? 1 : undefined}
            className={'input pset-in' + (error && error.toLowerCase().startsWith(label.toLowerCase()) ? ' invalid' : '')}
            placeholder={model.params[k] == null ? 'Default' : ph} value={v[k] == null ? '' : v[k]} onChange={set(k)} />
        </label>
      )) : null}
      {model.canThink ? (
        <span className="pset">
          <span>Thinking</span>
          <Switch checked={!!v.think} onChange={() => onChange(Object.assign({}, v, { think: !v.think }))} label={t.name + ' thinking'} stateText={v.think ? 'On' : 'Off'} />
        </span>
      ) : null}
      {changed ? (
        <span className="pset-state">
          <Label tone="attention">Changed</Label>
          <button type="button" className="link-btn" onClick={reset}>Reset</button>
        </span>
      ) : null}
      {error ? <span className="pset-error" role="alert">{error}</span> : null}
    </div>
  );
}

// One row of the "Team models" box: team name, model dropdown (grouped, filterable), and the model's settings.
// editable: the settings can be changed here (demo); connected, they come from the backend's config/models.yaml.
export default function ModelPicker({ team, models, value, open, onToggle, onClose, onPick, isDisabled, editable, settings, onSettings }) {
  const t = TEAM[team];
  const [query, setQuery] = useState('');
  const ref = useRef(null);
  const model = models.find((m) => m.id === value) || null;

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const q = query.trim().toLowerCase();
  const groups = [];
  models.filter((m) => !q || (m.name + ' ' + m.provider + ' ' + m.via).toLowerCase().includes(q)).forEach((m) => {
    const label = m.provider + ' · ' + m.via;
    let g = groups.find((x) => x.label === label);
    if (!g) { g = { label, items: [] }; groups.push(g); }
    g.items.push(m);
  });

  return (
    <div className="pick-row">
      <div className="pick-team">
        <span style={{ marginTop: 5 }}><Dot color={t.dot} /></span>
        <span className="col">
          <span className="strong">{t.name}</span>
          <span className="small muted">{t.role}</span>
        </span>
      </div>
      <div className="pick-model" ref={ref}>
        <span id={team + '-model-label'} className="sr-only">{t.name + ' model'}</span>
        <button type="button" className="trigger" aria-haspopup="true" aria-expanded={open ? 'true' : 'false'} aria-labelledby={team + '-model-label ' + team + '-model-value'} onClick={onToggle}>
          <Icon name="cpu" style={{ flex: 'none' }} />
          <span id={team + '-model-value'} className="trigger-name" style={{ fontWeight: model ? 500 : 400, color: model ? 'var(--label)' : 'var(--label-2)' }}>{model ? model.name : 'Select a model'}</span>
          <span className="trigger-sub">{model ? model.provider + ' · ' + model.via + (model.role ? ' · ' + model.role : '') + (model.local ? ' · Local' : '') : ''}</span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ flex: 'none' }}><path d="M4.75 6.5h6.5L8 10z" fill="var(--label-2)" /></svg>
        </button>
        {open ? (
          <div className="menu">
            <div className="menu-hd">
              <span>Select a model</span>
              <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="x" /></button>
            </div>
            <div className="menu-filter">
              <span className="search">
                <Icon name="search" />
                <label htmlFor={team + '-search'} className="sr-only">Filter models</label>
                <input id={team + '-search'} type="search" className="input" style={{ paddingLeft: 32 }} placeholder="Filter models" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
              </span>
            </div>
            <fieldset className="menu-list">
              <legend className="sr-only">{t.name + ' model'}</legend>
              {groups.map((g) => (
                <React.Fragment key={g.label}>
                  <div className="menu-group">{g.label}</div>
                  {g.items.map((m) => {
                    const off = isDisabled ? isDisabled(m) : false;
                    return (
                    <label className={'menu-item' + (off ? ' off' : '')} key={m.id} title={off ? (m.mock ? 'The mock model only works with the simulated target' : m.availability || 'Not available') : undefined}>
                      <input type="radio" name={team + '-model'} value={m.id} checked={m.id === value} disabled={off} onChange={() => !off && onPick(m.id)} onClick={() => !off && onPick(m.id)} />
                      <span style={{ flex: 'none', width: 16, height: 16, display: 'flex' }}>{m.id === value ? <Icon name="check" color="var(--label)" /> : null}</span>
                      <span className="grow" style={{ fontWeight: m.id === value ? 600 : 400 }}>{m.name}</span>
                      <span className="small muted" style={{ flex: 'none' }}>{off ? 'Not available' : m.mock ? 'Simulation' : (m.role ? m.role + ' · ' : '') + (m.local ? 'Local' : 'Cloud')}</span>
                    </label>
                    );
                  })}
                </React.Fragment>
              ))}
              {groups.length === 0 ? <p className="p0 muted" style={{ padding: 16 }}>No models found</p> : null}
            </fieldset>
          </div>
        ) : null}
      </div>
      <div className="pick-extra">
        {!model ? <span className="small muted">Pick a model first</span>
          : editable ? <span className="small muted">{settingsText(model, pickFromSettings(model, settings))}</span>
            : <span className="small muted" title="Set in the backend's config/models.yaml">{settingsText(model)}</span>}
      </div>
      {model && editable ? <SettingsEditor team={team} model={model} value={settings} onChange={onSettings} /> : null}
    </div>
  );
}
