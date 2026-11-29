import React from 'react';
import { link } from '../link.js';

export default class Settings extends React.Component {

  renderVals() {
    const s = this.state || {};
    const off = s.off || {};
    const MODELS = [
      { id: 'gpt6-astra', name: 'GPT-6 Astra', provider: 'OpenAI', via: 'Codex CLI', where: 'Cloud' },
      { id: 'gpt6-luna', name: 'GPT-6 Luna', provider: 'OpenAI', via: 'Codex CLI', where: 'Cloud' },
      { id: 'opus', name: 'Claude Opus 5.5', provider: 'Anthropic', via: 'Claude Code', where: 'Cloud' },
      { id: 'sonnet', name: 'Claude Sonnet 5.5', provider: 'Anthropic', via: 'Claude Code', where: 'Cloud' },
      { id: 'haiku', name: 'Claude Haiku 5.5', provider: 'Anthropic', via: 'Claude Code', where: 'Cloud' },
      { id: 'qwen-14b', name: 'Qwen2.5 14B Instruct', provider: 'Qwen', via: 'Ollama', where: 'Local' },
      { id: 'qwen-coder-14b', name: 'Qwen2.5 Coder 14B Instruct', provider: 'Qwen', via: 'Ollama', where: 'Local' },
      { id: 'qwen3-30b', name: 'Qwen3 30B A3B', provider: 'Qwen', via: 'Ollama', where: 'Local' }
    ];
    const models = MODELS.map((m, i) => {
      const on = !off[m.id];
      return Object.assign({}, m, {
        bt: i === 0 ? 'none' : '1px solid #D1D9E0',
        on: on, stateText: on ? 'On' : 'Off',
        fg: on ? '#1F2328' : '#59636E',
        track: on ? '#0969DA' : '#E6EAEF', trackBd: on ? '#0969DA' : '#D1D9E0',
        knobBd: on ? '#0969DA' : '#D1D9E0', side: on ? 'flex-end' : 'flex-start',
        toggle: () => { const cur = (this.state && this.state.off) || {}; this.setState({ off: Object.assign({}, cur, { [m.id]: on }) }); }
      });
    });
    return {
      models: models,
      enabledLabel: models.filter((m) => m.on).length + ' of ' + MODELS.length + ' enabled',
      prefix: s.prefix ?? 'guardian/',
      setPrefix: (e) => this.setState({ prefix: e.target.value })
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
              <a href="#/feedback" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "56px", padding: "0 4px", boxSizing: "border-box", borderBottom: "2px solid transparent", color: "#59636E", fontSize: "14px", fontWeight: "400", textDecoration: "none", whiteSpace: "nowrap" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M13.25 8A5.25 5.25 0 0 1 3.9 11.3M2.75 8A5.25 5.25 0 0 1 12.1 4.7" />
                  <path d="M12.4 2v2.9H9.5M3.6 14v-2.9h2.9" />
                </svg>
                {"Feedback loop"}
              </a>
              <a href="#/settings" aria-current="page" style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "56px", padding: "0 4px", boxSizing: "border-box", borderBottom: "2px solid #1F2328", color: "#1F2328", fontSize: "14px", fontWeight: "600", textDecoration: "none", whiteSpace: "nowrap" }}>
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
                {"Settings"}
              </h1>
              <p style={{ margin: "0" }}>
                <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                  {"Sample data"}
                </span>
              </p>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "24px 32px", alignItems: "flex-start" }}>
            <div style={{ flex: "1 1 200px", maxWidth: "240px", minWidth: "0", paddingLeft: "8px" }}>
              <nav aria-label="Settings sections" style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                <a href="#models" aria-current="page" style={{ position: "relative", display: "flex", alignItems: "center", gap: "8px", height: "32px", padding: "0 8px", borderRadius: "6px", background: "#FFFFFF", boxShadow: "inset 0 0 0 1px #D1D9E0", color: "#1F2328", fontSize: "14px", fontWeight: "600", textDecoration: "none" }}>
                  <span aria-hidden="true" style={{ position: "absolute", left: "-8px", top: "6px", bottom: "6px", width: "4px", borderRadius: "6px", background: "#0969DA" }} />
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="4" y="4" width="8" height="8" rx="1" />
                    <path d="M6 1.5v2.5M10 1.5v2.5M6 12v2.5M10 12v2.5M1.5 6h2.5M1.5 10h2.5M12 6h2.5M12 10h2.5" />
                  </svg>
                  {"Models"}
                </a>
                <a href="#connections" style={{ position: "relative", display: "flex", alignItems: "center", gap: "8px", height: "32px", padding: "0 8px", borderRadius: "6px", background: "transparent", boxShadow: "none", color: "#1F2328", fontSize: "14px", fontWeight: "400", textDecoration: "none" }}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 1.75v3M10 1.75v3M4.25 4.75h7.5v2.5a3.75 3.75 0 0 1-7.5 0z" />
                    <path d="M8 11v3.25" />
                  </svg>
                  {"Connections"}
                </a>
                <a href="#applications" style={{ position: "relative", display: "flex", alignItems: "center", gap: "8px", height: "32px", padding: "0 8px", borderRadius: "6px", background: "transparent", boxShadow: "none", color: "#1F2328", fontSize: "14px", fontWeight: "400", textDecoration: "none" }}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.5" />
                    <path d="M1.75 5.75h12.5" />
                  </svg>
                  {"Applications"}
                </a>
                <a href="#runner" style={{ position: "relative", display: "flex", alignItems: "center", gap: "8px", height: "32px", padding: "0 8px", borderRadius: "6px", background: "transparent", boxShadow: "none", color: "#1F2328", fontSize: "14px", fontWeight: "400", textDecoration: "none" }}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2" y="2.5" width="12" height="4.5" rx="1" />
                    <rect x="2" y="9" width="12" height="4.5" rx="1" />
                    <path d="M4.5 4.75h.01M4.5 11.25h.01" />
                  </svg>
                  {"Runner"}
                </a>
                <a href="#git" style={{ position: "relative", display: "flex", alignItems: "center", gap: "8px", height: "32px", padding: "0 8px", borderRadius: "6px", background: "transparent", boxShadow: "none", color: "#1F2328", fontSize: "14px", fontWeight: "400", textDecoration: "none" }}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="4.5" cy="3.5" r="1.75" />
                    <circle cx="4.5" cy="12.5" r="1.75" />
                    <circle cx="11.5" cy="5.5" r="1.75" />
                    <path d="M4.5 5.25v5.5M11.5 7.25c0 2.5-2.5 2.75-5.5 3.5" />
                  </svg>
                  {"Git and review"}
                </a>
              </nav>
            </div>
            <div style={{ flex: "999 1 600px", minWidth: "0" }}>
              <section id="models" aria-labelledby="set-models">
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", paddingBottom: "8px", marginBottom: "16px", borderBottom: "1px solid #D1D9E0" }}>
                  <h2 style={{ margin: "0", fontSize: "20px", fontWeight: "600" }}>
                    {"Models"}
                  </h2>
                  <button type="button" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "14px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#F6F8FA", color: "#25292E", border: "1px solid #D1D9E0", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)" }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M8 3v10M3 8h10" />
                    </svg>
                    {"Add model"}
                  </button>
                </div>
                <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                    <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                      {"Available to teams"}
                    </h2>
                    <span style={{ fontSize: "12px", color: "#59636E" }}>
                      {`${v.enabledLabel}`}
                    </span>
                  </div>
                  {(v.models || []).map((m, m_i) => (
                    <React.Fragment key={m_i}>
                      <div style={{ borderTop: `${m.bt}`, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                        <div style={{ flex: "1 1 280px", minWidth: "0", display: "flex", flexDirection: "column", gap: "2px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ fontSize: "14px", fontWeight: "600", color: `${m.fg}` }}>
                              {`${m.name}`}
                            </span>
                            <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                              {`${m.where}`}
                            </span>
                          </div>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {`${m.provider} · ${m.via}`}
                          </span>
                        </div>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                          <span style={{ fontSize: "12px", color: "#59636E", minWidth: "22px", textAlign: "right" }}>
                            {`${m.stateText}`}
                          </span>
                          <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                            {`Enable ${m.name}`}
                          </span>
                          <input type="checkbox" role="switch" checked={m.on} onChange={m.toggle} style={{ position: "absolute", opacity: "0", width: "1px", height: "1px", margin: "0" }} />
                          <span aria-hidden="true" style={{ display: "flex", alignItems: "center", justifyContent: `${m.side}`, width: "40px", height: "24px", padding: "2px", boxSizing: "border-box", borderRadius: "6px", border: `1px solid ${m.trackBd}`, background: `${m.track}` }}>
                            <span style={{ width: "18px", height: "18px", borderRadius: "4px", background: "#FFFFFF", border: `1px solid ${m.knobBd}`, boxSizing: "border-box" }} />
                          </span>
                        </label>
                      </div>
                    </React.Fragment>
                  ))}
                </div>
              </section>
              <section id="connections" aria-labelledby="set-conn" style={{ marginTop: "40px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", paddingBottom: "8px", marginBottom: "16px", borderBottom: "1px solid #D1D9E0" }}>
                  <h2 style={{ margin: "0", fontSize: "20px", fontWeight: "600" }}>
                    {"Connections"}
                  </h2>
                </div>
                <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M6 1.75v3M10 1.75v3M4.25 4.75h7.5v2.5a3.75 3.75 0 0 1-7.5 0z" />
                      <path d="M8 11v3.25" />
                    </svg>
                    <div style={{ flex: "1 1 240px", minWidth: "0", display: "flex", flexDirection: "column" }}>
                      <span style={{ fontSize: "14px", fontWeight: "600" }}>
                        {"Codex CLI"}
                      </span>
                      <span style={{ fontSize: "12px", color: "#59636E" }}>
                        {"OpenAI models"}
                      </span>
                    </div>
                    <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                      {"Not checked"}
                    </span>
                    <button type="button" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "12px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#F6F8FA", color: "#25292E", border: "1px solid #D1D9E0", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)" }}>
                      {"Test"}
                    </button>
                  </div>
                  <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M6 1.75v3M10 1.75v3M4.25 4.75h7.5v2.5a3.75 3.75 0 0 1-7.5 0z" />
                      <path d="M8 11v3.25" />
                    </svg>
                    <div style={{ flex: "1 1 240px", minWidth: "0", display: "flex", flexDirection: "column" }}>
                      <span style={{ fontSize: "14px", fontWeight: "600" }}>
                        {"Claude Code"}
                      </span>
                      <span style={{ fontSize: "12px", color: "#59636E" }}>
                        {"Anthropic models"}
                      </span>
                    </div>
                    <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                      {"Not checked"}
                    </span>
                    <button type="button" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "12px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#F6F8FA", color: "#25292E", border: "1px solid #D1D9E0", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)" }}>
                      {"Test"}
                    </button>
                  </div>
                  <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M6 1.75v3M10 1.75v3M4.25 4.75h7.5v2.5a3.75 3.75 0 0 1-7.5 0z" />
                      <path d="M8 11v3.25" />
                    </svg>
                    <div style={{ flex: "1 1 240px", minWidth: "0", display: "flex", flexDirection: "column" }}>
                      <span style={{ fontSize: "14px", fontWeight: "600" }}>
                        {"Ollama"}
                      </span>
                      <span style={{ fontSize: "12px", color: "#59636E" }}>
                        {"Local Qwen models \u00b7 "}
                        <code style={{ fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace" }}>
                          {"127.0.0.1:11434"}
                        </code>
                      </span>
                    </div>
                    <span style={{ display: "inline-flex", alignItems: "center", height: "20px", padding: "0 7px", boxSizing: "border-box", border: "1px solid #D1D9E0", borderRadius: "2em", fontSize: "12px", fontWeight: "500", lineHeight: "18px", color: "#59636E", whiteSpace: "nowrap" }}>
                      {"Not checked"}
                    </span>
                    <button type="button" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "12px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#F6F8FA", color: "#25292E", border: "1px solid #D1D9E0", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)" }}>
                      {"Test"}
                    </button>
                  </div>
                </div>
              </section>
              <section id="applications" style={{ marginTop: "40px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", paddingBottom: "8px", marginBottom: "16px", borderBottom: "1px solid #D1D9E0" }}>
                  <h2 style={{ margin: "0", fontSize: "20px", fontWeight: "600" }}>
                    {"Applications"}
                  </h2>
                  <button type="button" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "14px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#F6F8FA", color: "#25292E", border: "1px solid #D1D9E0", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)" }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M8 3v10M3 8h10" />
                    </svg>
                    {"New application"}
                  </button>
                </div>
                <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.5" />
                      <path d="M1.75 5.75h12.5" />
                    </svg>
                    <div style={{ flex: "1 1 260px", minWidth: "0", display: "flex", flexDirection: "column" }}>
                      <span style={{ fontSize: "14px", fontWeight: "600" }}>
                        {"OWASP Juice Shop v20.2.0"}
                      </span>
                      <span style={{ fontSize: "12px", color: "#59636E" }}>
                        {"Commit "}
                        <code style={{ fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace" }}>
                          {"5658473"}
                        </code>
                        {" \u00b7 2 requirements to keep"}
                      </span>
                    </div>
                    <button type="button" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "12px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#F6F8FA", color: "#25292E", border: "1px solid #D1D9E0", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)" }}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M10.75 2.25l3 3-8.5 8.5H2.25v-3z" />
                      </svg>
                      {"Edit"}
                    </button>
                  </div>
                </div>
              </section>
              <section id="runner" style={{ marginTop: "40px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", paddingBottom: "8px", marginBottom: "16px", borderBottom: "1px solid #D1D9E0" }}>
                  <h2 style={{ margin: "0", fontSize: "20px", fontWeight: "600" }}>
                    {"Runner"}
                  </h2>
                </div>
                <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                    <span style={{ flex: "0 0 200px", fontSize: "14px", color: "#59636E" }}>
                      {"Engine"}
                    </span>
                    <span style={{ flex: "1 1 240px", display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                      {"Docker, isolated container per run"}
                    </span>
                  </div>
                  <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                    <span style={{ flex: "0 0 200px", fontSize: "14px", color: "#59636E" }}>
                      {"Network"}
                    </span>
                    <span style={{ flex: "1 1 240px", display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                      {"Loopback only"}
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3.25" y="7" width="9.5" height="7" rx="1.5" />
                        <path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" />
                      </svg>
                    </span>
                  </div>
                  <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                    <span style={{ flex: "0 0 200px", fontSize: "14px", color: "#59636E" }}>
                      {"Protected from edits"}
                    </span>
                    <span style={{ flex: "1 1 240px", display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                      {"Tests, policy, evaluation limits"}
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3.25" y="7" width="9.5" height="7" rx="1.5" />
                        <path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" />
                      </svg>
                    </span>
                  </div>
                </div>
              </section>
              <section id="git" style={{ marginTop: "40px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", paddingBottom: "8px", marginBottom: "16px", borderBottom: "1px solid #D1D9E0" }}>
                  <h2 style={{ margin: "0", fontSize: "20px", fontWeight: "600" }}>
                    {"Git and review"}
                  </h2>
                </div>
                <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                    <span style={{ flex: "0 0 200px", fontSize: "14px", color: "#59636E" }}>
                      {"Repository"}
                    </span>
                    <span style={{ flex: "1 1 240px", display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                      {"juice-shop "}
                      <span style={{ color: "#59636E" }}>
                        {"\u00b7 local"}
                      </span>
                    </span>
                  </div>
                  <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                    <span style={{ flex: "0 0 200px", fontSize: "14px", color: "#59636E" }}>
                      {"Branch prefix"}
                    </span>
                    <span style={{ flex: "1 1 240px", display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                      <label htmlFor="branch-prefix" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                        {"Branch prefix"}
                      </label>
                      <input id="branch-prefix" type="text" value={v.prefix} onChange={v.setPrefix} style={{ width: "220px", boxSizing: "border-box", height: "32px", padding: "5px 12px", border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", lineHeight: "20px", color: "#1F2328", fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px" }} />
                    </span>
                  </div>
                  <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "12px 16px" }}>
                    <span style={{ flex: "0 0 200px", fontSize: "14px", color: "#59636E" }}>
                      {"Merging"}
                    </span>
                    <span style={{ flex: "1 1 240px", display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                      {"Human approval required"}
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3.25" y="7" width="9.5" height="7" rx="1.5" />
                        <path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" />
                      </svg>
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </main>
      </div>
    );
  }
}
