import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { Dot, Select } from './ui.jsx';
import { TEAM } from '../theme.js';

// One row of the "Team models" box: team name, model dropdown (grouped, filterable), and effort or sampling.
export default function ModelPicker({ team, models, value, effort, open, onToggle, onClose, onPick, onEffort, isDisabled, fixedEffort }) {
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
          <span className="trigger-sub">{model ? model.provider + ' · ' + model.via + (model.local ? ' · Local' : '') : ''}</span>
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
                      <span className="small muted" style={{ flex: 'none' }}>{off ? 'Not available' : m.mock ? 'Simulation' : m.local ? 'Local' : 'Cloud'}</span>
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
        {model && !model.local && fixedEffort ? <span className="small muted">{({ low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra high' })[model.effort] || 'Default'} effort</span> : null}
        {model && !model.local && !fixedEffort ? (
          <>
            <label htmlFor={team + '-effort'} className="sr-only">{t.name + ' reasoning effort'}</label>
            <Select id={team + '-effort'} value={effort} onChange={(e) => onEffort(e.target.value)}>
              <option value="low">Low effort</option>
              <option value="medium">Medium effort</option>
              <option value="high">High effort</option>
              <option value="xhigh">Extra high effort</option>
            </Select>
          </>
        ) : null}
        {model && model.local ? <span className="small muted">{model.sampling || 'Fixed sampling settings'}</span> : null}
        {!model ? <span className="small muted">Pick a model first</span> : null}
      </div>
    </div>
  );
}
