import React from 'react';
import { link } from '../link.js';

export default class Activity extends React.Component {

  renderVals() {
    const s = this.state || {};
    const team = s.team ?? 'all';
    const finding = s.finding ?? 'all';
    const TEAMS = {
      red: { name: 'Red team', model: 'GPT-6 Astra', dot: '#CF222E' },
      blue: { name: 'Blue team', model: 'Claude Opus 5.5', dot: '#0969DA' },
      validation: { name: 'Validation team', model: 'Claude Sonnet 5.5', dot: '#1A7F37' },
      system: { name: 'System', model: '', dot: '#8C959F' }
    };
    const EVENTS = [
      { time: '14:32', team: 'blue', finding: 'Broken access control', title: 'Started fix attempt 2', detail: 'Using validation feedback from attempt 1: block other users\u2019 baskets while keeping checkout working for signed-in users.', meta: 'In progress' },
      { time: '14:28', team: 'validation', finding: 'Broken access control', title: 'Fix attempt 1 failed', detail: 'Original exploit and new variants blocked. Functional check \u201ccheckout as a signed-in user\u201d failed.', meta: '5,200 tokens · 9m 02s', action: 'Test results' },
      { time: '14:05', team: 'blue', finding: 'Broken access control', title: 'Proposed fix attempt 1', detail: 'Added an owner check before a basket is returned. 1 file changed: routes/basket.ts.', meta: '12,600 tokens · 23m 10s', action: 'View diff' },
      { time: '13:41', team: 'system', finding: 'SQL injection', title: 'Pull request opened', detail: 'Branch guardian/fix-sqli-login with test evidence attached. Waiting for approval before merge.', meta: '', action: 'Open pull request' },
      { time: '13:40', team: 'validation', finding: 'SQL injection', title: 'Fix attempt 1 passed', detail: 'Original exploit and 3 new variants blocked. All functional and held-out checks passed.', meta: '6,800 tokens · 11m 15s', action: 'Test results' },
      { time: '13:12', team: 'blue', finding: 'SQL injection', title: 'Proposed fix attempt 1', detail: 'Replaced the string-built login query with a parameterised query. 1 file changed: routes/login.ts.', meta: '9,400 tokens · 18m 40s', action: 'View diff' },
      { time: '12:58', team: 'red', finding: 'Path traversal', title: 'Confirmed path traversal', detail: 'Files outside the /ftp folder can be downloaded. Exploit reproduced and evidence saved.', meta: '6,100 tokens · 14m 05s', action: 'Evidence' },
      { time: '12:44', team: 'red', finding: 'Broken access control', title: 'Confirmed broken access control', detail: 'Another user\u2019s basket can be read by changing the basket ID. Exploit reproduced and evidence saved.', meta: '7,900 tokens · 12m 31s', action: 'Evidence' },
      { time: '12:30', team: 'red', finding: 'SQL injection', title: 'Confirmed SQL injection', detail: 'Login bypass with a crafted email value. Exploit reproduced and evidence saved.', meta: '8,300 tokens · 15m 20s', action: 'Evidence' },
      { time: '12:15', team: 'system', finding: '', title: 'Preflight passed', detail: 'Isolated runner, protected test suites, model access for all three teams and Git access checked.', meta: '2m 04s' },
      { time: '12:13', team: 'system', finding: '', title: 'Run created', detail: 'Settings saved: three team models, 12-hour repair limit, 120,000 tokens and 3 fix attempts per vulnerability.', meta: '' }
    ];
    const byFinding = EVENTS.filter((e) => finding === 'all' || e.finding === finding);
    const countFor = (k) => byFinding.filter((e) => k === 'all' || e.team === k).length;
    const chips = [['all', 'All'], ['red', 'Red team'], ['blue', 'Blue team'], ['validation', 'Validation team'], ['system', 'System']].map(([key, lab]) => {
      const on = team === key;
      return { label: lab, count: String(countFor(key)), pressed: on, fg: on ? '#1F2328' : '#59636E', weight: on ? '600' : '400', pick: () => this.setState({ team: key }) };
    });
    const events = byFinding.filter((e) => team === 'all' || e.team === team).map((e, i) => {
      const t = TEAMS[e.team];
      const who = t.model ? t.name + ' · ' + t.model : t.name;
      return {
        bt: i === 0 ? 'none' : '1px solid #D1D9E0', dot: t.dot, title: e.title, detail: e.detail,
        finding: e.finding, hasFinding: !!e.finding,
        metaLine: [who, e.time, e.meta].filter(Boolean).join(' · '),
        action: e.action || '', hasAction: !!e.action
      };
    });
    return {
      chips: chips, events: events, noEvents: events.length === 0,
      finding: finding, setFinding: (ev) => this.setState({ finding: ev.target.value }),
      shownLabel: 'Showing ' + events.length + ' of ' + EVENTS.length + ' events'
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
              <a href="#/runs" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "56px", padding: "0 4px", boxSizing: "border-box", borderBottom: "2px solid transparent", color: "#59636E", fontSize: "14px", fontWeight: "400", textDecoration: "none", whiteSpace: "nowrap" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="8" cy="8" r="6.25" />
                  <path d="M6.75 5.6v4.8L10.6 8z" />
                </svg>
                {"Runs "}
                <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                  {"7"}
                </span>
              </a>
              <a href="#/activity" aria-current="page" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "56px", padding: "0 4px", boxSizing: "border-box", borderBottom: "2px solid #1F2328", color: "#1F2328", fontSize: "14px", fontWeight: "600", textDecoration: "none", whiteSpace: "nowrap" }}>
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
              <nav aria-label="Breadcrumb" style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", color: "#59636E" }}>
                <a href="#/runs" style={{ color: "#59636E" }}>
                  {"Runs"}
                </a>
                <span aria-hidden="true">
                  {"/"}
                </span>
                <a href="#/run" style={{ color: "#59636E" }}>
                  {"Run 1 of 3"}
                </a>
                <span aria-hidden="true">
                  {"/"}
                </span>
                <span>
                  {"Activity"}
                </span>
              </nav>
              <h1 style={{ margin: "0", fontSize: "24px", lineHeight: "1.25", fontWeight: "600" }}>
                {"Activity"}
              </h1>
              <p style={{ margin: "0" }}>
                <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                  {"Sample data"}
                </span>
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <label htmlFor="run-pick" style={{ fontSize: "14px", color: "#59636E" }}>
                {"Run"}
              </label>
              <span style={{ position: "relative", display: "block", width: "180px" }}>
                <select id="run-pick" style={{ width: "100%", boxSizing: "border-box", height: "32px", border: "1px solid #D1D9E0", borderRadius: "6px", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", padding: "5px 36px 5px 12px", appearance: "none", WebkitAppearance: "none", background: "#F6F8FA", cursor: "pointer" }}>
                  <option value="1">
                    {"Run 1 of 3"}
                  </option>
                  <option value="2">
                    {"Run 2 of 3"}
                  </option>
                  <option value="3">
                    {"Run 3 of 3"}
                  </option>
                </select>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                  <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                </svg>
              </span>
            </div>
          </div>
          <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
              <div role="group" aria-label="Filter by team" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 16px" }}>
                {(v.chips || []).map((c, c_i) => (
                  <React.Fragment key={c_i}>
                    <button type="button" aria-pressed={c.pressed} onClick={c.pick} style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "32px", padding: "0", border: "0", background: "transparent", font: "inherit", fontSize: "14px", color: `${c.fg}`, fontWeight: `${c.weight}`, cursor: "pointer" }}>
                      {`${c.label}`}
                      <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                        {`${c.count}`}
                      </span>
                    </button>
                  </React.Fragment>
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <label htmlFor="finding-pick" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                  {"Finding"}
                </label>
                <span style={{ position: "relative", display: "block", width: "220px" }}>
                  <select id="finding-pick" value={v.finding} onChange={v.setFinding} style={{ width: "100%", boxSizing: "border-box", height: "32px", border: "1px solid #D1D9E0", borderRadius: "6px", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", padding: "5px 36px 5px 12px", appearance: "none", WebkitAppearance: "none", background: "#F6F8FA", cursor: "pointer" }}>
                    <option value="all">
                      {"All findings"}
                    </option>
                    <option value="SQL injection">
                      {"SQL injection"}
                    </option>
                    <option value="Broken access control">
                      {"Broken access control"}
                    </option>
                    <option value="Path traversal">
                      {"Path traversal"}
                    </option>
                  </select>
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                    <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                  </svg>
                </span>
              </div>
            </div>
            {(v.events || []).map((e, e_i) => (
              <React.Fragment key={e_i}>
                <div style={{ borderTop: `${e.bt}`, display: "flex", gap: "12px", padding: "12px 16px" }}>
                  <span aria-hidden="true" style={{ flex: "none", width: "10px", height: "10px", marginTop: "6px", borderRadius: "50%", background: `${e.dot}` }} />
                  <div style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column", gap: "2px" }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px" }}>
                      <span style={{ fontSize: "14px", fontWeight: "600" }}>
                        {`${e.title}`}
                      </span>
                      {e.hasFinding ? (
                        <>
                          <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                            {`${e.finding}`}
                          </span>
                        </>
                      ) : null}
                    </div>
                    <span style={{ fontSize: "14px", color: "#59636E" }}>
                      {`${e.detail}`}
                    </span>
                    <span style={{ fontSize: "12px", color: "#59636E" }}>
                      {`${e.metaLine}`}
                    </span>
                  </div>
                  {e.hasAction ? (
                    <>
                      <a href="#" data-btn="" style={{ flex: "none", alignSelf: "center", display: "inline-flex", alignItems: "center", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid #D1D9E0", background: "#F6F8FA", color: "#25292E", fontSize: "12px", fontWeight: "500", textDecoration: "none", whiteSpace: "nowrap" }}>
                        {`${e.action}`}
                      </a>
                    </>
                  ) : null}
                </div>
              </React.Fragment>
            ))}
            {v.noEvents ? (
              <>
                <p style={{ margin: "0", padding: "32px 16px", textAlign: "center", fontSize: "14px", color: "#59636E" }}>
                  {"No activity matches these filters"}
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
