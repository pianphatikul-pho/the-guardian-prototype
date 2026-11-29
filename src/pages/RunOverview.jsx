import React from 'react';
import { link } from '../link.js';

export default class RunOverview extends React.Component {

  renderVals() {
    const s = this.state || {};
    const paused = !!s.paused;
    const open = s.open ?? 3;
    const OK = '#1A7F37', BAD = '#D1242F', TXT = '#1F2328';
    const JOBS = [
      { kind: 'done', name: 'Preflight', owner: 'System', time: '2m 04s', lines: [['Isolated runner ready', TXT], ['Protected test suites loaded', TXT], ['Model access confirmed for 3 teams', TXT]] },
      { kind: 'done', name: 'Find and confirm', owner: 'Red team', time: '12m 31s', lines: [['Exploit reproduced: another user\u2019s basket returned by ID', TXT], ['Evidence saved: request, response, screenshot', TXT]] },
      { kind: 'done', name: 'Fix attempt 1', owner: 'Blue team', time: '23m 10s', lines: [['routes/basket.ts  +6 \u22121', TXT], ['Owner check added before a basket is returned', TXT]] },
      { kind: 'failed', name: 'Validate attempt 1', owner: 'Validation team', time: '9m 02s', lines: [['\u2713 Original exploit blocked', OK], ['\u2713 3 new exploit variants blocked', OK], ['\u2717 Functional check: checkout as a signed-in user', BAD]] },
      { kind: 'active', name: 'Fix attempt 2', owner: 'Blue team', time: '4m 12s', lines: [['Using feedback from validate attempt 1', TXT], ['Editing routes/basket.ts', TXT]] },
      { kind: 'pending', name: 'Validate attempt 2', owner: 'Validation team', time: '\u2013', lines: [['Starts when fix attempt 2 is ready', TXT]] },
      { kind: 'pending', name: 'Human review', owner: 'You', time: '\u2013', lines: [['A pull request opens once every check passes', TXT]] }
    ];
    const jobs = JOBS.map((j, i) => ({
      bt: i === 0 ? 'none' : '1px solid #D1D9E0',
      name: j.name, owner: j.owner, time: j.time,
      done: j.kind === 'done', failed: j.kind === 'failed', active: j.kind === 'active', pending: j.kind === 'pending',
      fw: j.kind === 'active' ? '600' : '400',
      expanded: open === i, rot: open === i ? 90 : 0,
      toggle: () => this.setState({ open: open === i ? -1 : i }),
      lines: j.lines.map(([t, fg]) => ({ t: t, fg: fg }))
    }));
    const lab = (text, fg, bd) => ({ text: text, fg: fg, bd: bd });
    return {
      running: !paused, paused: paused,
      pauseLabel: paused ? 'Resume run' : 'Pause run',
      togglePause: () => this.setState({ paused: !paused }),
      jobs: jobs,
      st: {
        red: lab('Done', '#1A7F37', '#4AC26B'),
        blue: paused ? lab('Paused', '#59636E', '#D1D9E0') : lab('Working', '#9A6700', '#D4A72C'),
        val: lab('Waiting', '#59636E', '#D1D9E0')
      }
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
              <nav aria-label="Breadcrumb" style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", color: "#59636E" }}>
                <a href="#/runs" style={{ color: "#59636E" }}>
                  {"Runs"}
                </a>
                <span aria-hidden="true">
                  {"/"}
                </span>
                <span>
                  {"Juice Shop \u00b7 iterative repair"}
                </span>
              </nav>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 12px" }}>
                <h1 style={{ margin: "0", fontSize: "24px", lineHeight: "1.25", fontWeight: "600" }}>
                  {"Run 1 of 3"}
                </h1>
                {v.running ? (
                  <>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "2em", background: "#9A6700", color: "#FFFFFF", fontSize: "14px", fontWeight: "500" }}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="8" cy="8" r="6.25" />
                        <path d="M8 4.75V8l2.25 1.5" />
                      </svg>
                      {"In progress"}
                    </span>
                  </>
                ) : null}
                {v.paused ? (
                  <>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "2em", background: "#59636E", color: "#FFFFFF", fontSize: "14px", fontWeight: "500" }}>
                      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                        <rect x="4.5" y="3.5" width="2.5" height="9" rx="0.5" fill="#FFFFFF" />
                        <rect x="9" y="3.5" width="2.5" height="9" rx="0.5" fill="#FFFFFF" />
                      </svg>
                      {"Paused"}
                    </span>
                  </>
                ) : null}
              </div>
              <p style={{ margin: "0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px", fontSize: "14px", color: "#59636E" }}>
                <span>
                  <span style={{ color: "#1F2328", fontWeight: "600" }}>
                    {"Juice Shop \u00b7 iterative repair"}
                  </span>
                  {" on OWASP Juice Shop v20.2.0 \u00b7 started today at 12:13"}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                  {"Sample data"}
                </span>
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button type="button" onClick={v.togglePause} style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid #D1D9E0", background: "#F6F8FA", color: "#25292E", font: "inherit", fontSize: "14px", fontWeight: "500", cursor: "pointer" }}>
                {`${v.pauseLabel}`}
              </button>
              <a href="#/new/review" data-btn="" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "14px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#F6F8FA", color: "#25292E", border: "1px solid #D1D9E0", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="8" cy="8" r="2" />
                  <path d="M8 1.75v1.5M8 12.75v1.5M14.25 8h-1.5M3.25 8h-1.5M12.4 3.6l-1.06 1.06M4.66 11.34L3.6 12.4M12.4 12.4l-1.06-1.06M4.66 4.66L3.6 3.6" />
                  <circle cx="8" cy="8" r="4.25" />
                </svg>
                {"Run settings"}
              </a>
            </div>
          </div>
          <div style={{ marginBottom: "24px" }}>
            <div role="status" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 16px", padding: "16px", border: "1px solid rgba(212, 167, 44, 0.4)", borderRadius: "6px", background: "#FFF8C5" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9A6700" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="4" cy="3.5" r="1.75" />
                  <circle cx="4" cy="12.5" r="1.75" />
                  <circle cx="12" cy="12.5" r="1.75" />
                  <path d="M4 5.25v5.5M12 10.75V6.5a2 2 0 0 0-2-2H7.5" />
                  <path d="M9 3l-1.5 1.5L9 6" />
                </svg>
                <span>
                  <span style={{ fontWeight: "600" }}>
                    {"1 pull request"}
                  </span>
                  {" is waiting for your review"}
                </span>
              </span>
              <a href="#/activity" data-btn="" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "12px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#F6F8FA", color: "#25292E", border: "1px solid #D1D9E0", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)" }}>
                {"Review pull request"}
              </a>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "24px 32px", alignItems: "flex-start" }}>
            <div style={{ flex: "999 1 600px", minWidth: "0" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                    <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                      {"Teams"}
                    </h2>
                    <span style={{ fontSize: "12px", color: "#59636E" }}>
                      {"Current vulnerability"}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 24px", padding: "12px 16px" }}>
                    <div style={{ flex: "1 1 240px", minWidth: "0", display: "flex", flexDirection: "column", gap: "2px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#CF222E" }} />
                        <span style={{ fontSize: "14px", fontWeight: "600" }}>
                          {"Red team"}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: `1px solid ${v.st.red.bd}`, borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: `${v.st.red.fg}`, whiteSpace: "nowrap" }}>
                          {`${v.st.red.text}`}
                        </span>
                      </div>
                      <span style={{ paddingLeft: "18px", fontSize: "12px", color: "#59636E" }}>
                        {"GPT-6 Astra \u00b7 Codex CLI \u00b7 Extra high"}
                      </span>
                    </div>
                    <div style={{ flex: "0 1 280px", minWidth: "0", display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#59636E" }}>
                        <span>
                          {"Tokens"}
                        </span>
                        <span>
                          <span style={{ color: "#1F2328", fontWeight: "600" }}>
                            {"7,900"}
                          </span>
                          {" / 40,000"}
                        </span>
                      </div>
                      <span role="img" aria-label="20% of the red team token limit used" style={{ display: "block", height: "8px", borderRadius: "6px", background: "rgba(129, 139, 152, 0.2)", overflow: "hidden" }}>
                        <span style={{ display: "block", width: "20%", height: "100%", background: "#CF222E" }} />
                      </span>
                    </div>
                  </div>
                  <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 24px", padding: "12px 16px" }}>
                    <div style={{ flex: "1 1 240px", minWidth: "0", display: "flex", flexDirection: "column", gap: "2px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#0969DA" }} />
                        <span style={{ fontSize: "14px", fontWeight: "600" }}>
                          {"Blue team"}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: `1px solid ${v.st.blue.bd}`, borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: `${v.st.blue.fg}`, whiteSpace: "nowrap" }}>
                          {`${v.st.blue.text}`}
                        </span>
                      </div>
                      <span style={{ paddingLeft: "18px", fontSize: "12px", color: "#59636E" }}>
                        {"Claude Opus 5.5 \u00b7 Claude Code \u00b7 Extra high"}
                      </span>
                    </div>
                    <div style={{ flex: "0 1 280px", minWidth: "0", display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#59636E" }}>
                        <span>
                          {"Tokens"}
                        </span>
                        <span>
                          <span style={{ color: "#1F2328", fontWeight: "600" }}>
                            {"21,700"}
                          </span>
                          {" / 60,000"}
                        </span>
                      </div>
                      <span role="img" aria-label="36% of the blue team token limit used" style={{ display: "block", height: "8px", borderRadius: "6px", background: "rgba(129, 139, 152, 0.2)", overflow: "hidden" }}>
                        <span style={{ display: "block", width: "36%", height: "100%", background: "#0969DA" }} />
                      </span>
                    </div>
                  </div>
                  <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 24px", padding: "12px 16px" }}>
                    <div style={{ flex: "1 1 240px", minWidth: "0", display: "flex", flexDirection: "column", gap: "2px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#1A7F37" }} />
                        <span style={{ fontSize: "14px", fontWeight: "600" }}>
                          {"Validation team"}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: `1px solid ${v.st.val.bd}`, borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: `${v.st.val.fg}`, whiteSpace: "nowrap" }}>
                          {`${v.st.val.text}`}
                        </span>
                      </div>
                      <span style={{ paddingLeft: "18px", fontSize: "12px", color: "#59636E" }}>
                        {"Claude Sonnet 5.5 \u00b7 Claude Code \u00b7 Extra high"}
                      </span>
                    </div>
                    <div style={{ flex: "0 1 280px", minWidth: "0", display: "flex", flexDirection: "column", gap: "6px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#59636E" }}>
                        <span>
                          {"Tokens"}
                        </span>
                        <span>
                          <span style={{ color: "#1F2328", fontWeight: "600" }}>
                            {"5,200"}
                          </span>
                          {" / 20,000"}
                        </span>
                      </div>
                      <span role="img" aria-label="26% of the validation team token limit used" style={{ display: "block", height: "8px", borderRadius: "6px", background: "rgba(129, 139, 152, 0.2)", overflow: "hidden" }}>
                        <span style={{ display: "block", width: "26%", height: "100%", background: "#1A7F37" }} />
                      </span>
                    </div>
                  </div>
                </div>
                <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                        {"Broken access control"}
                      </h2>
                      <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                        {"Attempt 2 of 3"}
                      </span>
                    </div>
                    <span style={{ fontSize: "12px", color: "#59636E" }}>
                      {"55m of 12h used"}
                    </span>
                  </div>
                  {(v.jobs || []).map((j, j_i) => (
                    <React.Fragment key={j_i}>
                      <div style={{ borderTop: `${j.bt}` }}>
                        <button type="button" aria-expanded={j.expanded} onClick={j.toggle} style={{ display: "flex", alignItems: "center", gap: "10px", width: "100%", padding: "10px 16px", border: "0", background: "transparent", font: "inherit", color: "#1F2328", textAlign: "left", cursor: "pointer" }}>
                          <span style={{ display: "flex", transform: `rotate(${j.rot}deg)` }}>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M6 3.5L10.5 8 6 12.5" />
                            </svg>
                          </span>
                          {j.done ? (
                            <>
                              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                                <circle cx="8" cy="8" r="7" fill="#1A7F37" />
                                <path d="M4.75 8.25l2.25 2.25 4.25-4.5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </>
                          ) : null}
                          {j.failed ? (
                            <>
                              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                                <circle cx="8" cy="8" r="7" fill="#D1242F" />
                                <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
                              </svg>
                            </>
                          ) : null}
                          {j.active ? (
                            <>
                              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                                <circle cx="8" cy="8" r="6.25" fill="none" stroke="#D4A72C" strokeWidth="1.5" />
                                <circle cx="8" cy="8" r="3" fill="#BF8700" />
                              </svg>
                            </>
                          ) : null}
                          {j.pending ? (
                            <>
                              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                                <circle cx="8" cy="8" r="6.25" fill="none" stroke="#8C959F" strokeWidth="1.5" />
                              </svg>
                            </>
                          ) : null}
                          <span style={{ flex: "1", minWidth: "0", fontSize: "14px", fontWeight: `${j.fw}` }}>
                            {`${j.name}`}
                          </span>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {`${j.owner}`}
                          </span>
                          <span style={{ flex: "0 0 64px", textAlign: "right", fontSize: "12px", color: "#59636E" }}>
                            {`${j.time}`}
                          </span>
                        </button>
                        {j.expanded ? (
                          <>
                            <div style={{ margin: "0 16px 12px 58px", padding: "10px 12px", borderRadius: "6px", background: "#F6F8FA", display: "flex", flexDirection: "column", gap: "4px", fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", color: "#1F2328" }}>
                              {(j.lines || []).map((l, l_i) => (
                                <React.Fragment key={l_i}>
                                  <span style={{ color: `${l.fg}` }}>
                                    {`${l.t}`}
                                  </span>
                                </React.Fragment>
                              ))}
                            </div>
                          </>
                        ) : null}
                      </div>
                    </React.Fragment>
                  ))}
                </div>
                <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                        {"Findings"}
                      </h2>
                      <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                        {"3"}
                      </span>
                    </div>
                  </div>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", minWidth: "520px", borderCollapse: "collapse", fontSize: "14px" }}>
                      <thead>
                        <tr>
                          <th scope="col" style={{ textAlign: "left", padding: "8px 16px", fontSize: "12px", fontWeight: "600", color: "#59636E", borderBottom: "1px solid #D1D9E0" }}>
                            {"Finding"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "8px 16px", fontSize: "12px", fontWeight: "600", color: "#59636E", borderBottom: "1px solid #D1D9E0" }}>
                            {"Endpoint"}
                          </th>
                          <th scope="col" style={{ padding: "8px 16px", fontSize: "12px", fontWeight: "600", color: "#59636E", borderBottom: "1px solid #D1D9E0", textAlign: "right" }}>
                            {"Attempts"}
                          </th>
                          <th scope="col" style={{ textAlign: "left", padding: "8px 16px", fontSize: "12px", fontWeight: "600", color: "#59636E", borderBottom: "1px solid #D1D9E0" }}>
                            {"Status"}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td style={{ padding: "10px 16px", borderBottom: "1px solid #D1D9E0", fontWeight: "600" }}>
                            {"SQL injection"}
                          </td>
                          <td style={{ padding: "10px 16px", borderBottom: "1px solid #D1D9E0", fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", color: "#59636E" }}>
                            {"/rest/user/login"}
                          </td>
                          <td style={{ padding: "10px 16px", borderBottom: "1px solid #D1D9E0", textAlign: "right" }}>
                            {"1 of 3"}
                          </td>
                          <td style={{ padding: "10px 16px", borderBottom: "1px solid #D1D9E0" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D4A72C", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#9A6700", whiteSpace: "nowrap" }}>
                              {"Awaiting review"}
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: "10px 16px", borderBottom: "1px solid #D1D9E0", fontWeight: "600" }}>
                            {"Broken access control"}
                          </td>
                          <td style={{ padding: "10px 16px", borderBottom: "1px solid #D1D9E0", fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", color: "#59636E" }}>
                            {"/rest/basket/:id"}
                          </td>
                          <td style={{ padding: "10px 16px", borderBottom: "1px solid #D1D9E0", textAlign: "right" }}>
                            {"2 of 3"}
                          </td>
                          <td style={{ padding: "10px 16px", borderBottom: "1px solid #D1D9E0" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #54AEFF", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#0969DA", whiteSpace: "nowrap" }}>
                              {"Repairing"}
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: "10px 16px", fontWeight: "600" }}>
                            {"Path traversal"}
                          </td>
                          <td style={{ padding: "10px 16px", fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", color: "#59636E" }}>
                            {"/ftp"}
                          </td>
                          <td style={{ padding: "10px 16px", textAlign: "right" }}>
                            {"0 of 3"}
                          </td>
                          <td style={{ padding: "10px 16px" }}>
                            <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                              {"Queued"}
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
            <aside style={{ flex: "1 1 280px", maxWidth: "320px", minWidth: "0" }}>
              <div style={{ background: "#FFFFFF", border: "1px solid #D1D9E0", borderRadius: "6px", padding: "16px" }}>
                <section style={{ padding: "0 0 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" }}>
                    <h2 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>
                      {"Summary"}
                    </h2>
                  </div>
                  <dl style={{ margin: "0", display: "flex", flexDirection: "column", gap: "8px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                      <dt style={{ color: "#59636E" }}>
                        {"Findings confirmed"}
                      </dt>
                      <dd style={{ margin: "0", fontWeight: "600", textAlign: "right" }}>
                        {"3"}
                      </dd>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                      <dt style={{ color: "#59636E" }}>
                        {"Fixes proposed"}
                      </dt>
                      <dd style={{ margin: "0", fontWeight: "600", textAlign: "right" }}>
                        {"2"}
                      </dd>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                      <dt style={{ color: "#59636E" }}>
                        {"Passed validation"}
                      </dt>
                      <dd style={{ margin: "0", fontWeight: "600", textAlign: "right" }}>
                        {"1 of 2"}
                      </dd>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                      <dt style={{ color: "#59636E" }}>
                        {"Awaiting review"}
                      </dt>
                      <dd style={{ margin: "0", fontWeight: "600", textAlign: "right" }}>
                        {"1"}
                      </dd>
                    </div>
                  </dl>
                </section>
                <section style={{ borderTop: "1px solid #D1D9E0", padding: "16px 0 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" }}>
                    <h2 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>
                      {"Recent activity"}
                    </h2>
                    <a href="#/activity" style={{ fontSize: "12px" }}>
                      {"View all"}
                    </a>
                  </div>
                  <ul style={{ listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "10px" }}>
                    <li style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "14px" }}>
                      <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "#0969DA" }} />
                      <span style={{ flex: "1" }}>
                        {"Fix attempt 2 started"}
                      </span>
                      <span style={{ fontSize: "12px", color: "#59636E" }}>
                        {"14:32"}
                      </span>
                    </li>
                    <li style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "14px" }}>
                      <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "#1A7F37" }} />
                      <span style={{ flex: "1" }}>
                        {"Fix attempt 1 failed"}
                      </span>
                      <span style={{ fontSize: "12px", color: "#59636E" }}>
                        {"14:28"}
                      </span>
                    </li>
                    <li style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "14px" }}>
                      <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "#8C959F" }} />
                      <span style={{ flex: "1" }}>
                        {"Pull request opened"}
                      </span>
                      <span style={{ fontSize: "12px", color: "#59636E" }}>
                        {"13:41"}
                      </span>
                    </li>
                  </ul>
                </section>
                <section style={{ borderTop: "1px solid #D1D9E0", padding: "16px 0 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" }}>
                    <h2 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>
                      {"Limits"}
                    </h2>
                    <a href="#/new/review" style={{ fontSize: "12px" }}>
                      {"Settings"}
                    </a>
                  </div>
                  <dl style={{ margin: "0", display: "flex", flexDirection: "column", gap: "8px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                      <dt style={{ color: "#59636E" }}>
                        {"Repair time"}
                      </dt>
                      <dd style={{ margin: "0", fontWeight: "600", textAlign: "right" }}>
                        {"12 h"}
                      </dd>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                      <dt style={{ color: "#59636E" }}>
                        {"Tokens"}
                      </dt>
                      <dd style={{ margin: "0", fontWeight: "600", textAlign: "right" }}>
                        {"120,000"}
                      </dd>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                      <dt style={{ color: "#59636E" }}>
                        {"Fix attempts"}
                      </dt>
                      <dd style={{ margin: "0", fontWeight: "600", textAlign: "right" }}>
                        {"3"}
                      </dd>
                    </div>
                  </dl>
                </section>
              </div>
            </aside>
          </div>
        </main>
      </div>
    );
  }
}
