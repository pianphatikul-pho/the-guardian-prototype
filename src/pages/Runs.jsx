import React from 'react';
import { link } from '../link.js';

export default class Runs extends React.Component {

  renderVals() {
    const s = this.state || {};
    const filter = s.filter ?? 'all';
    const query = s.query ?? '';
    const team = (a, b, c) => [{ name: a, dot: '#CF222E' }, { name: b, dot: '#0969DA' }, { name: c, dot: '#1A7F37' }];
    const LABEL = { active: ['#9A6700', '#D4A72C'], queued: ['#59636E', '#D1D9E0'], completed: ['#1A7F37', '#4AC26B'], failed: ['#D1242F', '#FF8182'] };
    const RUNS = [
      { exp: 'Juice Shop · iterative repair', run: 'Run 1 of 3', models: team('GPT-6 Astra', 'Claude Opus 5.5', 'Claude Sonnet 5.5'), status: 'active', statusLabel: 'In progress', findings: '3', fixed: '1', started: 'started today at 12:13', href: 'Overview.dc.html' },
      { exp: 'Juice Shop · iterative repair', run: 'Run 2 of 3', models: team('GPT-6 Astra', 'Claude Opus 5.5', 'Claude Sonnet 5.5'), status: 'queued', statusLabel: 'Queued', findings: '–', fixed: '–', started: 'not started', href: '#' },
      { exp: 'Juice Shop · iterative repair', run: 'Run 3 of 3', models: team('GPT-6 Astra', 'Claude Opus 5.5', 'Claude Sonnet 5.5'), status: 'queued', statusLabel: 'Queued', findings: '–', fixed: '–', started: 'not started', href: '#' },
      { exp: 'Juice Shop · single-pass', run: 'Run 3 of 3', models: team('GPT-6 Astra', 'Claude Sonnet 5.5', 'Claude Haiku 5.5'), status: 'completed', statusLabel: 'Completed', findings: '3', fixed: '1', started: 'finished 26 Nov at 17:52', href: '#' },
      { exp: 'Juice Shop · single-pass', run: 'Run 2 of 3', models: team('GPT-6 Astra', 'Claude Sonnet 5.5', 'Claude Haiku 5.5'), status: 'completed', statusLabel: 'Completed', findings: '3', fixed: '2', started: 'finished 26 Nov at 14:20', href: '#' },
      { exp: 'Juice Shop · single-pass', run: 'Run 1 of 3', models: team('GPT-6 Astra', 'Claude Sonnet 5.5', 'Claude Haiku 5.5'), status: 'completed', statusLabel: 'Completed', findings: '3', fixed: '1', started: 'finished 26 Nov at 10:31', href: '#' },
      { exp: 'Juice Shop · local Qwen', run: 'Run 1 of 3', models: team('Qwen3 30B A3B', 'Qwen2.5 Coder 14B', 'Qwen2.5 14B'), status: 'failed', statusLabel: 'Preflight failed', findings: '–', fixed: '–', started: 'failed 25 Nov at 18:20', href: '#' }
    ];
    const inTab = (r, k) => k === 'all' || (k === 'active' ? (r.status === 'active' || r.status === 'queued') : r.status === k);
    const q = query.trim().toLowerCase();
    const matches = (r) => !q || (r.exp + ' ' + r.run + ' ' + r.models.map((m) => m.name).join(' ')).toLowerCase().indexOf(q) !== -1;
    const tabs = [['all', 'All'], ['active', 'Active'], ['completed', 'Completed'], ['failed', 'Failed']].map(([key, lab]) => {
      const on = filter === key;
      return { label: lab, count: String(RUNS.filter((r) => inTab(r, key)).length), pressed: on, fg: on ? '#1F2328' : '#59636E', weight: on ? '600' : '400', pick: () => this.setState({ filter: key }) };
    });
    const rows = RUNS.filter((r) => inTab(r, filter) && matches(r)).map((r, i) => Object.assign({}, r, {
      bt: i === 0 ? 'none' : '1px solid #D1D9E0',
      hasCounts: r.findings !== '–',
      isActive: r.status === 'active', isQueued: r.status === 'queued', isDone: r.status === 'completed', isFailed: r.status === 'failed',
      labelFg: LABEL[r.status][0], labelBd: LABEL[r.status][1]
    }));
    return {
      tabs: tabs, rows: rows, empty: rows.length === 0,
      query: query, setQuery: (e) => this.setState({ query: e.target.value }),
      shownLabel: rows.length + ' of ' + RUNS.length + ' runs'
    };
  }

  render() {
    const v = this.renderVals();
    return (
      <div style={{ minHeight: "100vh", background: "#F2F4F7", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif", fontSize: "14px", lineHeight: "1.5", color: "#1F2328" }}>
        <header style={{ background: "#FFFFFF", borderBottom: "1px solid #D1D9E0" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0 32px", minHeight: "56px", padding: "0 24px" }}>
            <a href="#/runs" style={{ display: "flex", alignItems: "center", gap: "8px", color: "#1F2328", fontSize: "15px", fontWeight: "600", textDecoration: "none" }}>
              <svg width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="#1F2328" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 1.5l5.25 2v4c0 3.2-2.2 5.7-5.25 6.75C4.95 13.2 2.75 10.7 2.75 7.5v-4z" />
              </svg>
              {"The Guardian"}
            </a>
            <nav aria-label="Main" style={{ display: "flex", gap: "24px", overflowX: "auto" }}>
              <a href="#/runs" aria-current="page" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "56px", padding: "0 4px", boxSizing: "border-box", borderBottom: "2px solid #1F2328", color: "#1F2328", fontSize: "14px", fontWeight: "600", textDecoration: "none", whiteSpace: "nowrap" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="8" cy="8" r="6.25" />
                  <path d="M6.75 5.6v4.8L10.6 8z" />
                </svg>
                {"Runs "}
                <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                  {"7"}
                </span>
              </a>
              <a href="#/activity" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "56px", padding: "0 4px", boxSizing: "border-box", borderBottom: "2px solid transparent", color: "#59636E", fontSize: "14px", fontWeight: "400", textDecoration: "none", whiteSpace: "nowrap" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M1.75 8h2.5l1.75-4.25 3 8.5 1.75-4.25h3.5" />
                </svg>
                {"Activity "}
                <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                  {"11"}
                </span>
              </a>
              <a href="#/feedback" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "56px", padding: "0 4px", boxSizing: "border-box", borderBottom: "2px solid transparent", color: "#59636E", fontSize: "14px", fontWeight: "400", textDecoration: "none", whiteSpace: "nowrap" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M13.25 8A5.25 5.25 0 0 1 3.9 11.3M2.75 8A5.25 5.25 0 0 1 12.1 4.7" />
                  <path d="M12.4 2v2.9H9.5M3.6 14v-2.9h2.9" />
                </svg>
                {"Feedback loop"}
              </a>
              <a href="#/settings" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "56px", padding: "0 4px", boxSizing: "border-box", borderBottom: "2px solid transparent", color: "#59636E", fontSize: "14px", fontWeight: "400", textDecoration: "none", whiteSpace: "nowrap" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="8" cy="8" r="2" />
                  <path d="M8 1.75v1.5M8 12.75v1.5M14.25 8h-1.5M3.25 8h-1.5M12.4 3.6l-1.06 1.06M4.66 11.34L3.6 12.4M12.4 12.4l-1.06-1.06M4.66 4.66L3.6 3.6" />
                  <circle cx="8" cy="8" r="4.25" />
                </svg>
                {"Settings"}
              </a>
            </nav>
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "16px", padding: "8px 0" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#59636E" }}>
                <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "#1A7F37" }} />
                {"Runner connected"}
              </span>
              <a href="#/new" data-btn="" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "12px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#1F883D", color: "#FFFFFF", border: "1px solid rgba(31, 35, 40, 0.15)", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.1)" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 3v10M3 8h10" />
                </svg>
                {"New experiment"}
              </a>
            </div>
          </div>
        </header>
        <main style={{ maxWidth: "1280px", margin: "0 auto", padding: "24px 32px 48px", boxSizing: "border-box" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "16px", paddingBottom: "16px", marginBottom: "24px", borderBottom: "1px solid #D1D9E0" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", minWidth: "0" }}>
              <h1 style={{ margin: "0", fontSize: "24px", lineHeight: "1.25", fontWeight: "600" }}>
                {"Runs"}
              </h1>
              <p style={{ margin: "0" }}>
                <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                  {"Sample data"}
                </span>
              </p>
            </div>
            <a href="#/new" data-btn="" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "14px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#1F883D", color: "#FFFFFF", border: "1px solid rgba(31, 35, 40, 0.15)", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.1)" }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 3v10M3 8h10" />
              </svg>
              {"New experiment"}
            </a>
          </div>
          <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
              <div role="group" aria-label="Filter runs" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 16px" }}>
                {(v.tabs || []).map((t, t_i) => (
                  <React.Fragment key={t_i}>
                    <button type="button" aria-pressed={t.pressed} onClick={t.pick} style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "32px", padding: "0", border: "0", background: "transparent", font: "inherit", fontSize: "14px", color: `${t.fg}`, fontWeight: `${t.weight}`, cursor: "pointer" }}>
                      {`${t.label}`}
                      <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                        {`${t.count}`}
                      </span>
                    </button>
                  </React.Fragment>
                ))}
              </div>
              <span style={{ position: "relative", display: "block", width: "260px", maxWidth: "100%" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                  <circle cx="7" cy="7" r="4.75" />
                  <path d="M10.5 10.5l3.75 3.75" />
                </svg>
                <label htmlFor="run-search" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                  {"Filter runs"}
                </label>
                <input id="run-search" type="search" placeholder="Filter runs" value={v.query} onChange={v.setQuery} style={{ width: "100%", boxSizing: "border-box", height: "32px", padding: "5px 12px", border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", paddingLeft: "34px" }} />
              </span>
            </div>
            {(v.rows || []).map((r, r_i) => (
              <React.Fragment key={r_i}>
                <div style={{ borderTop: `${r.bt}`, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                  <span style={{ flex: "none", display: "flex", alignSelf: "flex-start", marginTop: "2px" }}>
                    {r.isActive ? (
                      <>
                        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                          <circle cx="8" cy="8" r="6.25" fill="none" stroke="#D4A72C" strokeWidth="1.5" />
                          <circle cx="8" cy="8" r="3" fill="#BF8700" />
                        </svg>
                      </>
                    ) : null}
                    {r.isQueued ? (
                      <>
                        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                          <circle cx="8" cy="8" r="6.25" fill="none" stroke="#8C959F" strokeWidth="1.5" />
                        </svg>
                      </>
                    ) : null}
                    {r.isDone ? (
                      <>
                        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                          <circle cx="8" cy="8" r="7" fill="#1A7F37" />
                          <path d="M4.75 8.25l2.25 2.25 4.25-4.5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </>
                    ) : null}
                    {r.isFailed ? (
                      <>
                        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                          <circle cx="8" cy="8" r="7" fill="#D1242F" />
                          <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                      </>
                    ) : null}
                  </span>
                  <div style={{ flex: "1 1 380px", minWidth: "0", display: "flex", flexDirection: "column", gap: "4px" }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px" }}>
                      <a href={link(r.href)} style={{ fontSize: "16px", fontWeight: "600", color: "#1F2328" }}>
                        {`${r.exp}`}
                      </a>
                      <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: `1px solid ${r.labelBd}`, borderRadius: "2em", fontSize: "12px", fontWeight: "500", color: `${r.labelFg}`, whiteSpace: "nowrap" }}>
                        {`${r.statusLabel}`}
                      </span>
                    </div>
                    <span style={{ fontSize: "12px", color: "#59636E" }}>
                      {`${r.run} · OWASP Juice Shop v20.2.0 · ${r.started}`}
                    </span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px" }}>
                      {(r.models || []).map((m, m_i) => (
                        <React.Fragment key={m_i}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#59636E", whiteSpace: "nowrap" }}>
                            <span aria-hidden="true" style={{ width: "8px", height: "8px", borderRadius: "50%", background: `${m.dot}` }} />
                            {`${m.name}`}
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                  {r.hasCounts ? (
                    <>
                      <div style={{ flex: "none", display: "flex", gap: "16px", fontSize: "12px", color: "#59636E" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M5.5 5.5h5v4a2.5 2.5 0 0 1-5 0z" />
                            <path d="M6 3.5l-1-1.5M10 3.5l1-1.5M5.5 7.5h-3M10.5 7.5h3M5.5 10.5l-2.5 1.5M10.5 10.5l2.5 1.5M6 5.5a2 2 0 0 1 4 0" />
                          </svg>
                          {`${r.findings} found`}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3 8.5l3 3 7-7" />
                          </svg>
                          {`${r.fixed} fixed`}
                        </span>
                      </div>
                    </>
                  ) : null}
                </div>
              </React.Fragment>
            ))}
            {v.empty ? (
              <>
                <p style={{ margin: "0", padding: "32px 16px", textAlign: "center", fontSize: "14px", color: "#59636E" }}>
                  {"No runs match"}
                </p>
              </>
            ) : null}
          </div>
          <p style={{ margin: "12px 0 0", fontSize: "12px", color: "#59636E" }}>
            {`${v.shownLabel}`}
          </p>
        </main>
      </div>
    );
  }
}
