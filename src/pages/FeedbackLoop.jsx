import React from 'react';
import { link } from '../link.js';

export default class FeedbackLoop extends React.Component {

  renderVals() {
    const s = this.state || {};
    const V1 = 'Repair the confirmed issue while keeping every stated requirement working. Do not change tests, protected policy or evaluation limits.';
    const V2 = V1 + '\n\nFor access-control fixes, keep checkout working for signed-in users.';
    const versions = s.versions ?? [
      { n: 2, title: 'Keep checkout working for signed-in users', meta: 'Version 2 · from reviewer feedback · today at 14:30', text: V2 },
      { n: 1, title: 'Default guidance', meta: 'Version 1 · today at 12:13', text: V1 }
    ];
    const latest = versions[0];
    const guidance = s.guidance ?? latest.text;
    const note = s.note ?? '';
    const tab = s.tab ?? 'write';
    const unchanged = guidance.trim() === latest.text.trim();
    const save = () => {
      if (unchanged) return;
      const n = latest.n + 1;
      const next = [{ n: n, title: note.trim() || 'Updated guidance', meta: 'Version ' + n + ' · saved just now', text: guidance }].concat(versions);
      this.setState({ versions: next, note: '', edited: 'Saved just now' });
    };
    return {
      guidance: guidance, setGuidance: (e) => this.setState({ guidance: e.target.value }),
      note: note, setNote: (e) => this.setState({ note: e.target.value }),
      writing: tab === 'write', previewing: tab === 'preview',
      showWrite: () => this.setState({ tab: 'write' }), showPreview: () => this.setState({ tab: 'preview' }),
      writeLine: tab === 'write' ? '#1F2328' : 'transparent', previewLine: tab === 'preview' ? '#1F2328' : 'transparent',
      writeFw: tab === 'write' ? '600' : '400', previewFw: tab === 'preview' ? '600' : '400',
      curN: String(latest.n), nextN: String(latest.n + 1),
      editedMeta: s.edited ?? 'Edited today at 14:30',
      unchanged: unchanged, save: save,
      saveBg: unchanged ? '#94D3A2' : '#1F883D', saveCursor: unchanged ? 'not-allowed' : 'pointer',
      versionCount: String(versions.length),
      versions: versions.map((v, i) => ({
        bt: i === 0 ? 'none' : '1px solid #D1D9E0', title: v.title, meta: v.meta,
        current: i === 0, older: i > 0,
        restore: () => this.setState({ guidance: v.text, note: 'Restore version ' + v.n, tab: 'write' })
      }))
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
              <a href="#/activity" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "56px", padding: "0 4px", boxSizing: "border-box", borderBottom: "2px solid transparent", color: "#59636E", fontSize: "14px", fontWeight: "400", textDecoration: "none", whiteSpace: "nowrap" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M1.75 8h2.5l1.75-4.25 3 8.5 1.75-4.25h3.5" />
                </svg>
                {"Activity "}
                <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                  {"11"}
                </span>
              </a>
              <a href="#/feedback" aria-current="page" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "56px", padding: "0 4px", boxSizing: "border-box", borderBottom: "2px solid #1F2328", color: "#1F2328", fontSize: "14px", fontWeight: "600", textDecoration: "none", whiteSpace: "nowrap" }}>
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
                {"Feedback loop"}
              </h1>
              <p style={{ margin: "0" }}>
                <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                  {"Sample data"}
                </span>
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <label htmlFor="fb-run" style={{ fontSize: "14px", color: "#59636E" }}>
                {"Run"}
              </label>
              <span style={{ position: "relative", display: "block", width: "340px" }}>
                <select id="fb-run" style={{ width: "100%", boxSizing: "border-box", height: "32px", border: "1px solid #D1D9E0", borderRadius: "6px", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", padding: "5px 36px 5px 12px", appearance: "none", WebkitAppearance: "none", background: "#F6F8FA", cursor: "pointer" }}>
                  <option value="1">
                    {"Juice Shop \u00b7 iterative repair \u00b7 Run 1 of 3"}
                  </option>
                  <option value="2">
                    {"Juice Shop \u00b7 single-pass \u00b7 Run 3 of 3"}
                  </option>
                </select>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                  <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                </svg>
              </span>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "24px 32px", alignItems: "flex-start" }}>
            <div style={{ flex: "999 1 600px", minWidth: "0" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                        {"Repair guidance"}
                      </h2>
                      <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                        {`Version ${v.curN}`}
                      </span>
                    </div>
                    <span style={{ fontSize: "12px", color: "#59636E" }}>
                      {`${v.editedMeta}`}
                    </span>
                  </div>
                  <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
                    <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", overflow: "hidden" }}>
                      <div role="tablist" aria-label="Editor" style={{ display: "flex", gap: "4px", padding: "0 8px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0" }}>
                        <button type="button" role="tab" aria-selected={v.writing} onClick={v.showWrite} style={{ display: "inline-flex", alignItems: "center", height: "40px", padding: "0 8px", border: "0", borderBottom: `2px solid ${v.writeLine}`, background: "transparent", font: "inherit", fontSize: "14px", fontWeight: `${v.writeFw}`, color: "#1F2328", cursor: "pointer" }}>
                          {"Write"}
                        </button>
                        <button type="button" role="tab" aria-selected={v.previewing} onClick={v.showPreview} style={{ display: "inline-flex", alignItems: "center", height: "40px", padding: "0 8px", border: "0", borderBottom: `2px solid ${v.previewLine}`, background: "transparent", font: "inherit", fontSize: "14px", fontWeight: `${v.previewFw}`, color: "#1F2328", cursor: "pointer" }}>
                          {"Preview"}
                        </button>
                      </div>
                      {v.writing ? (
                        <>
                          <label htmlFor="guidance" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                            {"Repair guidance for the blue team"}
                          </label>
                          <textarea id="guidance" rows="7" value={v.guidance} onChange={v.setGuidance} style={{ display: "block", width: "100%", boxSizing: "border-box", padding: "12px", border: "0", background: "#FFFFFF", font: "inherit", fontSize: "14px", lineHeight: "1.5", color: "#1F2328", resize: "vertical" }} />
                        </>
                      ) : null}
                      {v.previewing ? (
                        <>
                          <div style={{ minHeight: "154px", padding: "12px", fontSize: "14px", lineHeight: "1.5", whiteSpace: "pre-wrap" }}>
                            {`${v.guidance}`}
                          </div>
                        </>
                      ) : null}
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: "8px" }}>
                      <div style={{ flex: "1 1 280px", minWidth: "0", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <label htmlFor="rev-note" style={{ fontSize: "14px", fontWeight: "600" }}>
                          {"Revision note"}
                        </label>
                        <input id="rev-note" type="text" placeholder="What changed and why?" value={v.note} onChange={v.setNote} style={{ width: "100%", boxSizing: "border-box", height: "32px", padding: "5px 12px", border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328" }} />
                      </div>
                      <button type="button" onClick={v.save} disabled={v.unchanged} style={{ display: "inline-flex", alignItems: "center", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid rgba(31, 35, 40, 0.15)", background: `${v.saveBg}`, color: "#FFFFFF", font: "inherit", fontSize: "14px", fontWeight: "500", cursor: `${v.saveCursor}` }}>
                        {`Save as version ${v.nextN}`}
                      </button>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px 16px", borderTop: "1px solid #D1D9E0", background: "#F6F8FA", borderRadius: "0 0 6px 6px", fontSize: "12px", color: "#59636E" }}>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3.25" y="7" width="9.5" height="7" rx="1.5" />
                      <path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" />
                    </svg>
                    {"Tests, policy and limits are locked"}
                  </div>
                </div>
                <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                        {"Version history"}
                      </h2>
                      <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                        {`${v.versionCount}`}
                      </span>
                    </div>
                  </div>
                  {(v.versions || []).map((v, v_i) => (
                    <React.Fragment key={v_i}>
                      <div style={{ borderTop: `${v.bt}`, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M2.25 8a5.75 5.75 0 1 0 1.7-4.1" />
                          <path d="M2 2.5v2.75h2.75M8 5v3.25l2 1.25" />
                        </svg>
                        <div style={{ flex: "1 1 260px", minWidth: "0", display: "flex", flexDirection: "column", gap: "2px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ fontSize: "14px", fontWeight: "600" }}>
                              {`${v.title}`}
                            </span>
                            {v.current ? (
                              <>
                                <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #4AC26B", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#1A7F37", whiteSpace: "nowrap" }}>
                                  {"Current"}
                                </span>
                              </>
                            ) : null}
                          </div>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {`${v.meta}`}
                          </span>
                        </div>
                        {v.older ? (
                          <>
                            <button type="button" onClick={v.restore} style={{ display: "inline-flex", alignItems: "center", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid #D1D9E0", background: "#F6F8FA", color: "#25292E", font: "inherit", fontSize: "12px", fontWeight: "500", cursor: "pointer" }}>
                              {"Restore"}
                            </button>
                          </>
                        ) : null}
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>
            <aside style={{ flex: "1 1 280px", maxWidth: "320px", minWidth: "0" }}>
              <div style={{ background: "#FFFFFF", border: "1px solid #D1D9E0", borderRadius: "6px", padding: "16px" }}>
                <section style={{ padding: "0 0 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" }}>
                    <h2 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>
                      {"Confirmed findings"}
                    </h2>
                    <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                      {"3"}
                    </span>
                  </div>
                  <ul style={{ listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "8px" }}>
                    <li style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                      <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "#CF222E" }} />
                      <span style={{ flex: "1" }}>
                        {"SQL injection"}
                      </span>
                      <code style={{ fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", color: "#59636E" }}>
                        {"/rest/user/login"}
                      </code>
                    </li>
                    <li style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                      <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "#CF222E" }} />
                      <span style={{ flex: "1" }}>
                        {"Access control"}
                      </span>
                      <code style={{ fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", color: "#59636E" }}>
                        {"/rest/basket/:id"}
                      </code>
                    </li>
                    <li style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                      <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "8px", height: "8px", borderRadius: "50%", background: "#CF222E" }} />
                      <span style={{ flex: "1" }}>
                        {"Path traversal"}
                      </span>
                      <code style={{ fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", color: "#59636E" }}>
                        {"/ftp"}
                      </code>
                    </li>
                  </ul>
                </section>
                <section style={{ borderTop: "1px solid #D1D9E0", padding: "16px 0 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" }}>
                    <h2 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>
                      {"Test failures"}
                    </h2>
                    <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                      {"1"}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: "8px", fontSize: "14px" }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                      <circle cx="8" cy="8" r="7" fill="#D1242F" />
                      <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      <span>
                        {"Checkout as a signed-in user"}
                      </span>
                      <span style={{ fontSize: "12px", color: "#59636E" }}>
                        {"Broken access control \u00b7 attempt 1"}
                      </span>
                    </div>
                  </div>
                </section>
                <section style={{ borderTop: "1px solid #D1D9E0", padding: "16px 0 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" }}>
                    <h2 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>
                      {"Patches"}
                    </h2>
                    <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                      {"2"}
                    </span>
                  </div>
                  <ul style={{ listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "10px" }}>
                    <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3.75 1.75h5.5l3 3v9.5h-8.5z" />
                        <path d="M9 1.75v3.25h3.25" />
                      </svg>
                      <div style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
                        <code style={{ fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", color: "#1F2328" }}>
                          {"routes/login.ts"}
                        </code>
                        <span style={{ fontSize: "12px", color: "#59636E" }}>
                          {"SQL injection \u00b7 attempt 1"}
                        </span>
                      </div>
                      <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #4AC26B", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#1A7F37", whiteSpace: "nowrap" }}>
                        {"Passed"}
                      </span>
                    </li>
                    <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3.75 1.75h5.5l3 3v9.5h-8.5z" />
                        <path d="M9 1.75v3.25h3.25" />
                      </svg>
                      <div style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
                        <code style={{ fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", color: "#1F2328" }}>
                          {"routes/basket.ts"}
                        </code>
                        <span style={{ fontSize: "12px", color: "#59636E" }}>
                          {"Access control \u00b7 attempt 1"}
                        </span>
                      </div>
                      <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #FF8182", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#D1242F", whiteSpace: "nowrap" }}>
                        {"Failed"}
                      </span>
                    </li>
                  </ul>
                </section>
                <a href="#/activity" style={{ fontSize: "14px" }}>
                  {"View all activity"}
                </a>
              </div>
            </aside>
          </div>
        </main>
      </div>
    );
  }
}
