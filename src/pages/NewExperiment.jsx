import React from 'react';
import { link } from '../link.js';

export default class NewExperiment extends React.Component {
  static defaultProps = {"openDropdown": "none"};

  componentWillUnmount() { if (this._timer) clearTimeout(this._timer); }
  renderVals() {
    const START = this.props.start || 1;
    const s = this.state || {};
    const step = s.step ?? START;
    const go = (n) => () => this.setState({ step: n, open: null });
    // ---- registry (add a model here and it appears in every team's menu)
    const Q14 = 'Temp 0.2 · top-p 0.9 · top-k 40', Q30 = 'Thinking · temp 0.6 · top-p 0.95';
    const MODELS = [
      { id: 'gpt6-astra', name: 'GPT-6 Astra', provider: 'OpenAI', via: 'Codex CLI', local: false },
      { id: 'gpt6-luna', name: 'GPT-6 Luna', provider: 'OpenAI', via: 'Codex CLI', local: false },
      { id: 'opus', name: 'Claude Opus 5.5', provider: 'Anthropic', via: 'Claude Code', local: false },
      { id: 'sonnet', name: 'Claude Sonnet 5.5', provider: 'Anthropic', via: 'Claude Code', local: false },
      { id: 'haiku', name: 'Claude Haiku 5.5', provider: 'Anthropic', via: 'Claude Code', local: false },
      { id: 'qwen-14b', name: 'Qwen2.5 14B Instruct', provider: 'Qwen', via: 'Ollama', local: true, sampling: Q14 },
      { id: 'qwen-coder-14b', name: 'Qwen2.5 Coder 14B Instruct', provider: 'Qwen', via: 'Ollama', local: true, sampling: Q14 },
      { id: 'qwen3-30b', name: 'Qwen3 30B A3B', provider: 'Qwen', via: 'Ollama', local: true, sampling: Q30 }
    ];
    const EFFORT = { low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra high' };
    // ---- what this artboard starts with: earlier steps already filled, its own step and later ones left to the user
    const filledModels = START >= 3, filledLimits = START >= 4;
    const chosen = s.models ?? (filledModels ? { red: 'gpt6-astra', blue: 'opus', validation: 'sonnet' } : { red: null, blue: null, validation: null });
    const v = (k, d) => (s[k] ?? d);
    // ---- setup
    const method = v('method', 'iterative');
    const runs = v('runs', '3');
    const nRuns = Math.max(1, Math.floor(Number(runs) || 1));
    const opt = (key) => ({ checked: method === key, pick: () => this.setState({ method: key }) });
    // ---- models
    const demo = this.props.openDropdown ?? 'none';
    const open = s.open !== undefined ? s.open : (step === 2 && demo !== 'none' ? demo : null);
    const efforts = s.effort || {};
    const queries = s.query || {};
    const team = (key) => {
      const sel = chosen[key];
      const model = MODELS.find((m) => m.id === sel) || null;
      const query = queries[key] ?? '';
      const q = query.trim().toLowerCase();
      const groups = [];
      MODELS.filter((m) => !q || (m.name + ' ' + m.provider + ' ' + m.via).toLowerCase().indexOf(q) !== -1).forEach((m) => {
        const label = m.provider + ' · ' + m.via;
        let g = groups.find((x) => x.group === label);
        if (!g) { g = { group: label, items: [] }; groups.push(g); }
        const on = m.id === sel;
        g.items.push({ id: m.id, name: m.name, where: m.local ? 'Local' : 'Cloud', selected: on, fw: on ? '600' : '400',
          pick: () => this.setState({ models: Object.assign({}, chosen, { [key]: m.id }), open: null }) });
      });
      const isOpen = open === key;
      const effort = efforts[key] ?? 'xhigh';
      return {
        selectedId: sel, groups: groups, noResults: groups.length === 0,
        open: isOpen, expanded: isOpen ? 'true' : 'false',
        triggerBd: isOpen ? '#0969DA' : '#D1D9E0',
        toggle: () => this.setState({ open: isOpen ? null : key }),
        query: query,
        setQuery: (e) => { const cur = (this.state && this.state.query) || {}; this.setState({ query: Object.assign({}, cur, { [key]: e.target.value }) }); },
        modelName: model ? model.name : 'Select a model',
        nameFw: model ? '500' : '400', nameFg: model ? '#25292E' : '#59636E',
        provider: model ? model.provider + ' · ' + model.via + (model.local ? ' · Local' : '') : '',
        isNone: !model, isLocal: !!model && model.local, isCloud: !!model && !model.local,
        sampling: model && model.sampling ? model.sampling : '',
        effort: effort,
        note: !model ? '' : (model.local ? 'Local' : EFFORT[effort]),
        setEffort: (e) => { const cur = (this.state && this.state.effort) || {}; this.setState({ effort: Object.assign({}, cur, { [key]: e.target.value }) }); }
      };
    };
    const red = team('red'), blue = team('blue'), validation = team('validation');
    const allModels = !!(chosen.red && chosen.blue && chosen.validation);
    // ---- limits
    const time = v('time', filledLimits ? '12' : ''), unit = v('unit', 'hours'), evalMin = v('evalMin', filledLimits ? '10' : ''), attempts = v('attempts', filledLimits ? '3' : '');
    const redTok = v('redTok', filledLimits ? '40000' : ''), blueTok = v('blueTok', filledLimits ? '60000' : ''), valTok = v('valTok', filledLimits ? '20000' : ''), ask = v('ask', true);
    const num = (x) => { const n = Number(x); return isFinite(n) && n > 0 ? n : 0; };
    const ok = (x) => num(x) > 0;
    const bd = (x) => (ok(x) || step !== 3 || !s.triedLimits ? '#D1D9E0' : '#D1242F');
    const r = num(redTok), b = num(blueTok), va = num(valTok);
    const total = r + b + va;
    const pct = (x) => (total > 0 ? Math.round((x / total) * 1000) / 10 : 0);
    const nAtt = Math.floor(num(attempts));
    const missing = [time, evalMin, attempts, redTok, blueTok, valTok].filter((x) => !ok(x)).length;
    const set = (k) => (e) => this.setState({ [k]: e.target.value });
    const fmt = (n) => n.toLocaleString('en-US');
    const dash = '–';
    const timeText = ok(time) ? time + (unit === 'hours' ? (num(time) === 1 ? ' hour' : ' hours') : (num(time) === 1 ? ' minute' : ' minutes')) : dash;
    // ---- readiness (simulated in this prototype)
    const CHECKS = ['Isolated runner', 'Protected test suites', 'Red team model', 'Blue team model', 'Validation team model', 'Git repository'];
    const done = s.checks ?? 0;
    const checking = !!s.checking;
    const checks = CHECKS.map((name, i) => {
      const passed = i < done, now = checking && i === done;
      return { name: name, passed: passed, checking: now, pending: !passed && !now,
        statusText: passed ? 'Passed' : (now ? 'Checking…' : 'Not checked'), fg: passed ? '#1A7F37' : '#59636E' };
    });
    const allPassed = done >= CHECKS.length;
    const runChecks = () => {
      if (this._timer) clearTimeout(this._timer);
      this.setState({ checks: 0, checking: true });
      const tick = (i) => { this._timer = setTimeout(() => { this.setState({ checks: i, checking: i < CHECKS.length }); if (i < CHECKS.length) tick(i + 1); }, 450); };
      tick(1);
    };
    // ---- navigation
    const NAMES = ['Setup', 'Models', 'Limits', 'Review'];
    const steps = NAMES.map((name, i) => {
      const n = i + 1;
      return { n: String(n), name: name, isDone: n < step, isCurrent: n === step, isTodo: n > step, hasSep: n < 4,
        ariaCurrent: n === step ? 'step' : false, fg: n <= step ? '#1F2328' : '#59636E', fw: n === step ? '600' : '400', go: go(n) };
    });
    const blocked = (step === 2 && !allModels) || (step === 3 && missing > 0);
    const blockText = step === 2 ? 'Choose a model for each team to continue' : (missing === 1 ? '1 limit is still empty' : missing + ' limits are still empty');
    const next = () => {
      if (step === 3 && missing > 0) { this.setState({ triedLimits: true }); return; }
      if (blocked) return;
      this.setState({ step: Math.min(4, step + 1), open: null });
    };
    const modelLine = (t) => (t.isNone ? 'Not chosen' : t.modelName);
    return {
      steps: steps, s1: step === 1, s2: step === 2, s3: step === 3, s4: step === 4, notReview: step !== 4,
      single: opt('single'), iterative: opt('iterative'),
      runs: runs, setRuns: set('runs'),
      decRuns: () => this.setState({ runs: String(Math.max(1, nRuns - 1)) }),
      incRuns: () => this.setState({ runs: String(Math.min(20, nRuns + 1)) }),
      red: red, blue: blue, validation: validation, modelCount: MODELS.length,
      valSameAsBlue: !!chosen.blue && chosen.validation === chosen.blue,
      time: time, unit: unit, evalMin: evalMin, attempts: attempts, redTok: redTok, blueTok: blueTok, valTok: valTok, ask: ask,
      setTime: set('time'), setUnit: set('unit'), setEval: set('evalMin'), setAttempts: set('attempts'),
      setRedTok: set('redTok'), setBlueTok: set('blueTok'), setValTok: set('valTok'),
      decAtt: () => this.setState({ attempts: String(Math.max(1, (nAtt || 1) - 1)) }),
      incAtt: () => this.setState({ attempts: String(Math.min(20, (nAtt || 0) + 1)) }),
      toggleAsk: () => this.setState({ ask: !ask }),
      timeBd: bd(time), evalBd: bd(evalMin), attBd: bd(attempts), redBd: bd(redTok), blueBd: bd(blueTok), valBd: bd(valTok),
      totalTok: total > 0 ? fmt(total) : '0',
      redPct: pct(r), bluePct: pct(b), valPct: pct(va),
      splitLabel: 'Red ' + Math.round(pct(r)) + '%, blue ' + Math.round(pct(b)) + '%, validation ' + Math.round(pct(va)) + '%',
      checks: checks, checking: checking, checksCount: done + '/' + CHECKS.length, runChecks: runChecks,
      runLabel: checking ? 'Checking…' : (done > 0 ? 'Run checks again' : 'Run checks'),
      readyHint: allPassed ? 'All checks passed. You can create the run.' : 'Run the checks before creating the run.',
      goSetup: go(1), goModels: go(2), goLimits: go(3),
      hasBack: step > 1, back: go(Math.max(1, step - 1)),
      showNext: step < 4, next: next, nextDisabled: blocked && step === 2,
      nextBg: blocked ? '#94D3A2' : '#1F883D', nextCursor: blocked ? 'not-allowed' : 'pointer',
      hasBlock: blocked, blockText: blockText,
      canCreate: step === 4 && allPassed, cannotCreate: step === 4 && !allPassed,
      sum: {
        method: method === 'iterative' ? 'Iterative AI repair' : 'Single-pass AI', runs: nRuns + (nRuns === 1 ? ' run' : ' runs'),
        red: modelLine(red), redNote: red.note, redFg: red.isNone ? '#59636E' : '#1F2328', redFw: red.isNone ? '400' : '600',
        blue: modelLine(blue), blueNote: blue.note, blueFg: blue.isNone ? '#59636E' : '#1F2328', blueFw: blue.isNone ? '400' : '600',
        val: modelLine(validation), valNote: validation.note, valFg: validation.isNone ? '#59636E' : '#1F2328', valFw: validation.isNone ? '400' : '600',
        time: ok(time) ? time + (unit === 'hours' ? ' h' : ' min') : 'Not set', eval: ok(evalMin) ? evalMin + ' min' : 'Not set',
        tokens: total > 0 ? fmt(total) : 'Not set', attempts: ok(attempts) ? String(nAtt) : 'Not set',
        timeFg: ok(time) ? '#1F2328' : '#59636E', timeFw: ok(time) ? '600' : '400', evalFg: ok(evalMin) ? '#1F2328' : '#59636E', evalFw: ok(evalMin) ? '600' : '400',
        tokensFg: total > 0 ? '#1F2328' : '#59636E', tokensFw: total > 0 ? '600' : '400', attemptsFg: ok(attempts) ? '#1F2328' : '#59636E', attemptsFw: ok(attempts) ? '600' : '400'
      },
      rv: {
        method: method === 'iterative' ? 'Iterative AI repair' : 'Single-pass AI', runs: String(nRuns),
        red: modelLine(red), redNote: red.note, blue: modelLine(blue), blueNote: blue.note, val: modelLine(validation), valNote: validation.note,
        time: timeText, eval: ok(evalMin) ? evalMin + ' minutes' : dash,
        tokens: total > 0 ? fmt(total) : dash,
        split: 'red ' + (r ? fmt(r) : dash) + ' · blue ' + (b ? fmt(b) : dash) + ' · validation ' + (va ? fmt(va) : dash),
        attempts: ok(attempts) ? String(nAtt) : dash, ask: ask ? 'Ask before switching' : 'Switch automatically'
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
                  {"New experiment"}
                </span>
              </nav>
              <h1 style={{ margin: "0", fontSize: "24px", lineHeight: "1.25", fontWeight: "600" }}>
                {"New experiment"}
              </h1>
              <nav aria-label="Progress">
                <ol style={{ listStyle: "none", margin: "0", padding: "0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px" }}>
                  {(v.steps || []).map((st, st_i) => (
                    <React.Fragment key={st_i}>
                      <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <button type="button" onClick={st.go} aria-current={st.ariaCurrent} style={{ display: "inline-flex", alignItems: "center", gap: "8px", height: "32px", padding: "0 4px", border: "0", borderRadius: "6px", background: "transparent", font: "inherit", fontSize: "14px", color: `${st.fg}`, fontWeight: `${st.fw}`, cursor: "pointer" }}>
                          {st.isDone ? (
                            <>
                              <svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true">
                                <circle cx="8" cy="8" r="7" fill="#1A7F37" />
                                <path d="M4.75 8.25l2.25 2.25 4.25-4.5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </>
                          ) : null}
                          {st.isCurrent ? (
                            <>
                              <span aria-hidden="true" style={{ width: "20px", height: "20px", borderRadius: "50%", background: "#0969DA", color: "#FFFFFF", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: "600" }}>
                                {`${st.n}`}
                              </span>
                            </>
                          ) : null}
                          {st.isTodo ? (
                            <>
                              <span aria-hidden="true" style={{ width: "20px", height: "20px", borderRadius: "50%", border: "1px solid #D1D9E0", boxSizing: "border-box", color: "#59636E", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "12px" }}>
                                {`${st.n}`}
                              </span>
                            </>
                          ) : null}
                          {`
                ${st.name}
              `}
                        </button>
                        {st.hasSep ? (
                          <>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#8C959F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M6 3.5L10.5 8 6 12.5" />
                            </svg>
                          </>
                        ) : null}
                      </li>
                    </React.Fragment>
                  ))}
                </ol>
              </nav>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "24px 32px", alignItems: "flex-start" }}>
            <div style={{ flex: "999 1 600px", minWidth: "0" }}>
              {v.s1 ? (
                <>
                  <div style={{ background: "#FFFFFF", border: "1px solid #D1D9E0", borderRadius: "6px", padding: "20px" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      <label htmlFor="app-profile" style={{ fontSize: "14px", fontWeight: "600" }}>
                        {"Target application"}
                      </label>
                      <span style={{ position: "relative", display: "block", width: "100%", maxWidth: "440px" }}>
                        <select id="app-profile" style={{ width: "100%", boxSizing: "border-box", height: "32px", border: "1px solid #D1D9E0", borderRadius: "6px", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", padding: "5px 36px 5px 12px", appearance: "none", WebkitAppearance: "none", background: "#F6F8FA", cursor: "pointer" }}>
                          <option value="juice-shop-20.2.0">
                            {"OWASP Juice Shop v20.2.0"}
                          </option>
                        </select>
                        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                          <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                        </svg>
                      </span>
                      <p style={{ margin: "0", fontSize: "12px", color: "#59636E" }}>
                        {"Pinned to commit "}
                        <code style={{ fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", padding: "2px 6px", borderRadius: "6px", background: "rgba(129, 139, 152, 0.12)", color: "#1F2328" }}>
                          {"5658473"}
                        </code>
                      </p>
                    </div>
                    <hr style={{ margin: "24px 0", border: "0", borderTop: "1px solid #D1D9E0" }} />
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                        {"Requirements to keep"}
                      </h2>
                      <ul style={{ listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <li style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#1A7F37" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3 8.5l3 3 7-7" />
                          </svg>
                          {"Custom authentication"}
                        </li>
                        <li style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#1A7F37" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3 8.5l3 3 7-7" />
                          </svg>
                          {"Bot-login prevention"}
                        </li>
                      </ul>
                    </div>
                    <hr style={{ margin: "24px 0", border: "0", borderTop: "1px solid #D1D9E0" }} />
                    <fieldset style={{ margin: "0", padding: "0", border: "0", minWidth: "0" }}>
                      <legend style={{ padding: "0", marginBottom: "4px", fontSize: "14px", fontWeight: "600" }}>
                        {"Repair method"}
                      </legend>
                      <label style={{ display: "flex", gap: "8px", alignItems: "flex-start", padding: "8px 0", cursor: "pointer" }}>
                        <input type="radio" name="method" value="single" checked={v.single.checked} onChange={v.single.pick} style={{ margin: "3px 0 0", width: "16px", height: "16px", accentColor: "#0969DA", flex: "none" }} />
                        <span style={{ flex: "none", marginTop: "1px" }}>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="8" cy="8" r="6.25" />
                            <path d="M6.75 5.6v4.8L10.6 8z" />
                          </svg>
                        </span>
                        <span style={{ display: "flex", flexDirection: "column" }}>
                          <span style={{ fontSize: "14px", fontWeight: "600" }}>
                            {"Single-pass AI"}
                          </span>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {"One attempt per finding"}
                          </span>
                        </span>
                      </label>
                      <label style={{ display: "flex", gap: "8px", alignItems: "flex-start", padding: "8px 0", cursor: "pointer" }}>
                        <input type="radio" name="method" value="iterative" checked={v.iterative.checked} onChange={v.iterative.pick} style={{ margin: "3px 0 0", width: "16px", height: "16px", accentColor: "#0969DA", flex: "none" }} />
                        <span style={{ flex: "none", marginTop: "1px" }}>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M13.25 8A5.25 5.25 0 0 1 3.9 11.3M2.75 8A5.25 5.25 0 0 1 12.1 4.7" />
                            <path d="M12.4 2v2.9H9.5M3.6 14v-2.9h2.9" />
                          </svg>
                        </span>
                        <span style={{ display: "flex", flexDirection: "column" }}>
                          <span style={{ fontSize: "14px", fontWeight: "600" }}>
                            {"Iterative AI repair"}
                          </span>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {"Retries with feedback until the checks pass"}
                          </span>
                        </span>
                      </label>
                    </fieldset>
                    <hr style={{ margin: "24px 0", border: "0", borderTop: "1px solid #D1D9E0" }} />
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-start" }}>
                      <label htmlFor="runs" style={{ fontSize: "14px", fontWeight: "600" }}>
                        {"Independent runs"}
                      </label>
                      <div style={{ display: "inline-flex", alignItems: "stretch", border: "1px solid #D1D9E0", borderRadius: "6px", overflow: "hidden" }}>
                        <button type="button" aria-label="Fewer runs" onClick={v.decRuns} style={{ width: "32px", height: "30px", border: "0", background: "#F6F8FA", color: "#1F2328", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", borderRight: "1px solid #D1D9E0" }}>
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#1F2328" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3 8h10" />
                          </svg>
                        </button>
                        <input id="runs" type="number" min="1" max="20" value={v.runs} onChange={v.setRuns} style={{ width: "56px", height: "30px", padding: "0", border: "0", textAlign: "center", font: "inherit", fontSize: "14px", color: "#1F2328", background: "#FFFFFF" }} />
                        <button type="button" aria-label="More runs" onClick={v.incRuns} style={{ width: "32px", height: "30px", border: "0", background: "#F6F8FA", color: "#1F2328", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", borderLeft: "1px solid #D1D9E0" }}>
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#1F2328" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M8 3v10M3 8h10" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : null}
              {v.s2 ? (
                <>
                  <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                      <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                        {"Team models"}
                      </h2>
                      <span style={{ fontSize: "12px", color: "#59636E" }}>
                        {`${v.modelCount} models available`}
                      </span>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "16px" }}>
                      <div style={{ flex: "1 1 170px", minWidth: "0", display: "flex", alignItems: "flex-start", gap: "8px" }}>
                        <span style={{ marginTop: "5px" }}>
                          <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#CF222E" }} />
                        </span>
                        <span style={{ display: "flex", flexDirection: "column" }}>
                          <span style={{ fontSize: "14px", fontWeight: "600" }}>
                            {"Red team"}
                          </span>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {"Finds vulnerabilities"}
                          </span>
                        </span>
                      </div>
                      <div style={{ flex: "3 1 280px", minWidth: "0", position: "relative" }}>
                        <span id="red-model-label" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                          {"Red team model"}
                        </span>
                        <button type="button" aria-haspopup="true" aria-expanded={v.red.expanded} aria-labelledby="red-model-label red-model-value" onClick={v.red.toggle} style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%", height: "32px", padding: "0 10px 0 12px", boxSizing: "border-box", border: `1px solid ${v.red.triggerBd}`, borderRadius: "6px", background: "#F6F8FA", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)", font: "inherit", fontSize: "14px", color: "#25292E", textAlign: "left", cursor: "pointer" }}>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="4" y="4" width="8" height="8" rx="1" />
                            <path d="M6 1.5v2.5M10 1.5v2.5M6 12v2.5M10 12v2.5M1.5 6h2.5M1.5 10h2.5M12 6h2.5M12 10h2.5" />
                          </svg>
                          <span id="red-model-value" style={{ flex: "none", fontWeight: `${v.red.nameFw}`, color: `${v.red.nameFg}` }}>
                            {`${v.red.modelName}`}
                          </span>
                          <span style={{ flex: "1", minWidth: "0", fontSize: "12px", color: "#59636E", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {`${v.red.provider}`}
                          </span>
                          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                          </svg>
                        </button>
                        {v.red.open ? (
                          <>
                            <div style={{ position: "absolute", top: "calc(100% + 4px)", left: "0", width: "100%", minWidth: "300px", zIndex: "20", background: "#FFFFFF", border: "1px solid #D1D9E0", borderRadius: "12px", boxShadow: "0 8px 24px rgba(140, 149, 159, 0.2)", overflow: "hidden" }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 8px 8px 16px", borderBottom: "1px solid #D1D9E0" }}>
                                <span style={{ fontSize: "14px", fontWeight: "600" }}>
                                  {"Select a model"}
                                </span>
                                <button type="button" aria-label="Close" onClick={v.red.toggle} style={{ width: "32px", height: "32px", border: "0", borderRadius: "6px", background: "transparent", color: "#59636E", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M4 4l8 8M12 4l-8 8" />
                                  </svg>
                                </button>
                              </div>
                              <div style={{ padding: "8px", borderBottom: "1px solid #D1D9E0" }}>
                                <span style={{ position: "relative", display: "block" }}>
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                                    <circle cx="7" cy="7" r="4.75" />
                                    <path d="M10.5 10.5l3.75 3.75" />
                                  </svg>
                                  <label htmlFor="red-search" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                                    {"Filter models"}
                                  </label>
                                  <input id="red-search" type="search" placeholder="Filter models" value={v.red.query} onChange={v.red.setQuery} style={{ width: "100%", boxSizing: "border-box", height: "32px", padding: "5px 12px", border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", paddingLeft: "32px" }} />
                                </span>
                              </div>
                              <fieldset style={{ margin: "0", padding: "0", border: "0", maxHeight: "300px", overflowY: "auto" }}>
                                <legend style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                                  {"Red team model"}
                                </legend>
                                {(v.red.groups || []).map((g, g_i) => (
                                  <React.Fragment key={g_i}>
                                    <div style={{ padding: "4px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", fontSize: "12px", fontWeight: "600", color: "#59636E" }}>
                                      {`${g.group}`}
                                    </div>
                                    {(g.items || []).map((m, m_i) => (
                                      <React.Fragment key={m_i}>
                                        <label style={{ position: "relative", display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px", borderBottom: "1px solid #EBEEF1", cursor: "pointer" }}>
                                          <input type="radio" name="red-model" value={m.id} checked={m.selected} onChange={m.pick} onClick={m.pick} style={{ position: "absolute", opacity: "0", width: "1px", height: "1px", margin: "0" }} />
                                          <span style={{ flex: "none", width: "16px", height: "16px", display: "flex" }}>
                                            {m.selected ? (
                                              <>
                                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#1F2328" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                  <path d="M3 8.5l3 3 7-7" />
                                                </svg>
                                              </>
                                            ) : null}
                                          </span>
                                          <span style={{ flex: "1", minWidth: "0", fontSize: "14px", fontWeight: `${m.fw}` }}>
                                            {`${m.name}`}
                                          </span>
                                          <span style={{ flex: "none", fontSize: "12px", color: "#59636E" }}>
                                            {`${m.where}`}
                                          </span>
                                        </label>
                                      </React.Fragment>
                                    ))}
                                  </React.Fragment>
                                ))}
                                {v.red.noResults ? (
                                  <>
                                    <p style={{ margin: "0", padding: "16px", fontSize: "14px", color: "#59636E" }}>
                                      {"No models found"}
                                    </p>
                                  </>
                                ) : null}
                              </fieldset>
                            </div>
                          </>
                        ) : null}
                      </div>
                      <div style={{ flex: "1 1 150px", minWidth: "0" }}>
                        {v.red.isCloud ? (
                          <>
                            <label htmlFor="red-effort" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                              {"Red team reasoning effort"}
                            </label>
                            <span style={{ position: "relative", display: "block", width: "100%" }}>
                              <select id="red-effort" value={v.red.effort} onChange={v.red.setEffort} style={{ width: "100%", boxSizing: "border-box", height: "32px", border: "1px solid #D1D9E0", borderRadius: "6px", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", padding: "5px 36px 5px 12px", appearance: "none", WebkitAppearance: "none", background: "#F6F8FA", cursor: "pointer" }}>
                                <option value="low">
                                  {"Low effort"}
                                </option>
                                <option value="medium">
                                  {"Medium effort"}
                                </option>
                                <option value="high">
                                  {"High effort"}
                                </option>
                                <option value="xhigh">
                                  {"Extra high effort"}
                                </option>
                              </select>
                              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                                <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                              </svg>
                            </span>
                          </>
                        ) : null}
                        {v.red.isLocal ? (
                          <>
                            <span style={{ fontSize: "12px", color: "#59636E" }}>
                              {`${v.red.sampling}`}
                            </span>
                          </>
                        ) : null}
                        {v.red.isNone ? (
                          <>
                            <span style={{ fontSize: "12px", color: "#59636E" }}>
                              {"Pick a model first"}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>
                    <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "16px" }}>
                      <div style={{ flex: "1 1 170px", minWidth: "0", display: "flex", alignItems: "flex-start", gap: "8px" }}>
                        <span style={{ marginTop: "5px" }}>
                          <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#0969DA" }} />
                        </span>
                        <span style={{ display: "flex", flexDirection: "column" }}>
                          <span style={{ fontSize: "14px", fontWeight: "600" }}>
                            {"Blue team"}
                          </span>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {"Writes fixes"}
                          </span>
                        </span>
                      </div>
                      <div style={{ flex: "3 1 280px", minWidth: "0", position: "relative" }}>
                        <span id="blue-model-label" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                          {"Blue team model"}
                        </span>
                        <button type="button" aria-haspopup="true" aria-expanded={v.blue.expanded} aria-labelledby="blue-model-label blue-model-value" onClick={v.blue.toggle} style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%", height: "32px", padding: "0 10px 0 12px", boxSizing: "border-box", border: `1px solid ${v.blue.triggerBd}`, borderRadius: "6px", background: "#F6F8FA", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)", font: "inherit", fontSize: "14px", color: "#25292E", textAlign: "left", cursor: "pointer" }}>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="4" y="4" width="8" height="8" rx="1" />
                            <path d="M6 1.5v2.5M10 1.5v2.5M6 12v2.5M10 12v2.5M1.5 6h2.5M1.5 10h2.5M12 6h2.5M12 10h2.5" />
                          </svg>
                          <span id="blue-model-value" style={{ flex: "none", fontWeight: `${v.blue.nameFw}`, color: `${v.blue.nameFg}` }}>
                            {`${v.blue.modelName}`}
                          </span>
                          <span style={{ flex: "1", minWidth: "0", fontSize: "12px", color: "#59636E", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {`${v.blue.provider}`}
                          </span>
                          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                          </svg>
                        </button>
                        {v.blue.open ? (
                          <>
                            <div style={{ position: "absolute", top: "calc(100% + 4px)", left: "0", width: "100%", minWidth: "300px", zIndex: "20", background: "#FFFFFF", border: "1px solid #D1D9E0", borderRadius: "12px", boxShadow: "0 8px 24px rgba(140, 149, 159, 0.2)", overflow: "hidden" }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 8px 8px 16px", borderBottom: "1px solid #D1D9E0" }}>
                                <span style={{ fontSize: "14px", fontWeight: "600" }}>
                                  {"Select a model"}
                                </span>
                                <button type="button" aria-label="Close" onClick={v.blue.toggle} style={{ width: "32px", height: "32px", border: "0", borderRadius: "6px", background: "transparent", color: "#59636E", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M4 4l8 8M12 4l-8 8" />
                                  </svg>
                                </button>
                              </div>
                              <div style={{ padding: "8px", borderBottom: "1px solid #D1D9E0" }}>
                                <span style={{ position: "relative", display: "block" }}>
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                                    <circle cx="7" cy="7" r="4.75" />
                                    <path d="M10.5 10.5l3.75 3.75" />
                                  </svg>
                                  <label htmlFor="blue-search" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                                    {"Filter models"}
                                  </label>
                                  <input id="blue-search" type="search" placeholder="Filter models" value={v.blue.query} onChange={v.blue.setQuery} style={{ width: "100%", boxSizing: "border-box", height: "32px", padding: "5px 12px", border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", paddingLeft: "32px" }} />
                                </span>
                              </div>
                              <fieldset style={{ margin: "0", padding: "0", border: "0", maxHeight: "300px", overflowY: "auto" }}>
                                <legend style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                                  {"Blue team model"}
                                </legend>
                                {(v.blue.groups || []).map((g, g_i) => (
                                  <React.Fragment key={g_i}>
                                    <div style={{ padding: "4px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", fontSize: "12px", fontWeight: "600", color: "#59636E" }}>
                                      {`${g.group}`}
                                    </div>
                                    {(g.items || []).map((m, m_i) => (
                                      <React.Fragment key={m_i}>
                                        <label style={{ position: "relative", display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px", borderBottom: "1px solid #EBEEF1", cursor: "pointer" }}>
                                          <input type="radio" name="blue-model" value={m.id} checked={m.selected} onChange={m.pick} onClick={m.pick} style={{ position: "absolute", opacity: "0", width: "1px", height: "1px", margin: "0" }} />
                                          <span style={{ flex: "none", width: "16px", height: "16px", display: "flex" }}>
                                            {m.selected ? (
                                              <>
                                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#1F2328" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                  <path d="M3 8.5l3 3 7-7" />
                                                </svg>
                                              </>
                                            ) : null}
                                          </span>
                                          <span style={{ flex: "1", minWidth: "0", fontSize: "14px", fontWeight: `${m.fw}` }}>
                                            {`${m.name}`}
                                          </span>
                                          <span style={{ flex: "none", fontSize: "12px", color: "#59636E" }}>
                                            {`${m.where}`}
                                          </span>
                                        </label>
                                      </React.Fragment>
                                    ))}
                                  </React.Fragment>
                                ))}
                                {v.blue.noResults ? (
                                  <>
                                    <p style={{ margin: "0", padding: "16px", fontSize: "14px", color: "#59636E" }}>
                                      {"No models found"}
                                    </p>
                                  </>
                                ) : null}
                              </fieldset>
                            </div>
                          </>
                        ) : null}
                      </div>
                      <div style={{ flex: "1 1 150px", minWidth: "0" }}>
                        {v.blue.isCloud ? (
                          <>
                            <label htmlFor="blue-effort" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                              {"Blue team reasoning effort"}
                            </label>
                            <span style={{ position: "relative", display: "block", width: "100%" }}>
                              <select id="blue-effort" value={v.blue.effort} onChange={v.blue.setEffort} style={{ width: "100%", boxSizing: "border-box", height: "32px", border: "1px solid #D1D9E0", borderRadius: "6px", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", padding: "5px 36px 5px 12px", appearance: "none", WebkitAppearance: "none", background: "#F6F8FA", cursor: "pointer" }}>
                                <option value="low">
                                  {"Low effort"}
                                </option>
                                <option value="medium">
                                  {"Medium effort"}
                                </option>
                                <option value="high">
                                  {"High effort"}
                                </option>
                                <option value="xhigh">
                                  {"Extra high effort"}
                                </option>
                              </select>
                              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                                <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                              </svg>
                            </span>
                          </>
                        ) : null}
                        {v.blue.isLocal ? (
                          <>
                            <span style={{ fontSize: "12px", color: "#59636E" }}>
                              {`${v.blue.sampling}`}
                            </span>
                          </>
                        ) : null}
                        {v.blue.isNone ? (
                          <>
                            <span style={{ fontSize: "12px", color: "#59636E" }}>
                              {"Pick a model first"}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>
                    <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", padding: "16px" }}>
                      <div style={{ flex: "1 1 170px", minWidth: "0", display: "flex", alignItems: "flex-start", gap: "8px" }}>
                        <span style={{ marginTop: "5px" }}>
                          <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#1A7F37" }} />
                        </span>
                        <span style={{ display: "flex", flexDirection: "column" }}>
                          <span style={{ fontSize: "14px", fontWeight: "600" }}>
                            {"Validation team"}
                          </span>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {"Re-tests fixes"}
                          </span>
                        </span>
                      </div>
                      <div style={{ flex: "3 1 280px", minWidth: "0", position: "relative" }}>
                        <span id="validation-model-label" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                          {"Validation team model"}
                        </span>
                        <button type="button" aria-haspopup="true" aria-expanded={v.validation.expanded} aria-labelledby="validation-model-label validation-model-value" onClick={v.validation.toggle} style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%", height: "32px", padding: "0 10px 0 12px", boxSizing: "border-box", border: `1px solid ${v.validation.triggerBd}`, borderRadius: "6px", background: "#F6F8FA", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.04)", font: "inherit", fontSize: "14px", color: "#25292E", textAlign: "left", cursor: "pointer" }}>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="4" y="4" width="8" height="8" rx="1" />
                            <path d="M6 1.5v2.5M10 1.5v2.5M6 12v2.5M10 12v2.5M1.5 6h2.5M1.5 10h2.5M12 6h2.5M12 10h2.5" />
                          </svg>
                          <span id="validation-model-value" style={{ flex: "none", fontWeight: `${v.validation.nameFw}`, color: `${v.validation.nameFg}` }}>
                            {`${v.validation.modelName}`}
                          </span>
                          <span style={{ flex: "1", minWidth: "0", fontSize: "12px", color: "#59636E", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {`${v.validation.provider}`}
                          </span>
                          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                            <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                          </svg>
                        </button>
                        {v.validation.open ? (
                          <>
                            <div style={{ position: "absolute", top: "calc(100% + 4px)", left: "0", width: "100%", minWidth: "300px", zIndex: "20", background: "#FFFFFF", border: "1px solid #D1D9E0", borderRadius: "12px", boxShadow: "0 8px 24px rgba(140, 149, 159, 0.2)", overflow: "hidden" }}>
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 8px 8px 16px", borderBottom: "1px solid #D1D9E0" }}>
                                <span style={{ fontSize: "14px", fontWeight: "600" }}>
                                  {"Select a model"}
                                </span>
                                <button type="button" aria-label="Close" onClick={v.validation.toggle} style={{ width: "32px", height: "32px", border: "0", borderRadius: "6px", background: "transparent", color: "#59636E", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M4 4l8 8M12 4l-8 8" />
                                  </svg>
                                </button>
                              </div>
                              <div style={{ padding: "8px", borderBottom: "1px solid #D1D9E0" }}>
                                <span style={{ position: "relative", display: "block" }}>
                                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                                    <circle cx="7" cy="7" r="4.75" />
                                    <path d="M10.5 10.5l3.75 3.75" />
                                  </svg>
                                  <label htmlFor="validation-search" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                                    {"Filter models"}
                                  </label>
                                  <input id="validation-search" type="search" placeholder="Filter models" value={v.validation.query} onChange={v.validation.setQuery} style={{ width: "100%", boxSizing: "border-box", height: "32px", padding: "5px 12px", border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", paddingLeft: "32px" }} />
                                </span>
                              </div>
                              <fieldset style={{ margin: "0", padding: "0", border: "0", maxHeight: "300px", overflowY: "auto" }}>
                                <legend style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                                  {"Validation team model"}
                                </legend>
                                {(v.validation.groups || []).map((g, g_i) => (
                                  <React.Fragment key={g_i}>
                                    <div style={{ padding: "4px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", fontSize: "12px", fontWeight: "600", color: "#59636E" }}>
                                      {`${g.group}`}
                                    </div>
                                    {(g.items || []).map((m, m_i) => (
                                      <React.Fragment key={m_i}>
                                        <label style={{ position: "relative", display: "flex", alignItems: "center", gap: "8px", padding: "8px 16px", borderBottom: "1px solid #EBEEF1", cursor: "pointer" }}>
                                          <input type="radio" name="validation-model" value={m.id} checked={m.selected} onChange={m.pick} onClick={m.pick} style={{ position: "absolute", opacity: "0", width: "1px", height: "1px", margin: "0" }} />
                                          <span style={{ flex: "none", width: "16px", height: "16px", display: "flex" }}>
                                            {m.selected ? (
                                              <>
                                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#1F2328" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                  <path d="M3 8.5l3 3 7-7" />
                                                </svg>
                                              </>
                                            ) : null}
                                          </span>
                                          <span style={{ flex: "1", minWidth: "0", fontSize: "14px", fontWeight: `${m.fw}` }}>
                                            {`${m.name}`}
                                          </span>
                                          <span style={{ flex: "none", fontSize: "12px", color: "#59636E" }}>
                                            {`${m.where}`}
                                          </span>
                                        </label>
                                      </React.Fragment>
                                    ))}
                                  </React.Fragment>
                                ))}
                                {v.validation.noResults ? (
                                  <>
                                    <p style={{ margin: "0", padding: "16px", fontSize: "14px", color: "#59636E" }}>
                                      {"No models found"}
                                    </p>
                                  </>
                                ) : null}
                              </fieldset>
                            </div>
                          </>
                        ) : null}
                      </div>
                      <div style={{ flex: "1 1 150px", minWidth: "0" }}>
                        {v.validation.isCloud ? (
                          <>
                            <label htmlFor="validation-effort" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                              {"Validation team reasoning effort"}
                            </label>
                            <span style={{ position: "relative", display: "block", width: "100%" }}>
                              <select id="validation-effort" value={v.validation.effort} onChange={v.validation.setEffort} style={{ width: "100%", boxSizing: "border-box", height: "32px", border: "1px solid #D1D9E0", borderRadius: "6px", boxShadow: "inset 0 1px 0 rgba(208, 215, 222, 0.2)", font: "inherit", fontSize: "14px", lineHeight: "20px", color: "#1F2328", padding: "5px 36px 5px 12px", appearance: "none", WebkitAppearance: "none", background: "#F6F8FA", cursor: "pointer" }}>
                                <option value="low">
                                  {"Low effort"}
                                </option>
                                <option value="medium">
                                  {"Medium effort"}
                                </option>
                                <option value="high">
                                  {"High effort"}
                                </option>
                                <option value="xhigh">
                                  {"Extra high effort"}
                                </option>
                              </select>
                              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                                <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                              </svg>
                            </span>
                          </>
                        ) : null}
                        {v.validation.isLocal ? (
                          <>
                            <span style={{ fontSize: "12px", color: "#59636E" }}>
                              {`${v.validation.sampling}`}
                            </span>
                          </>
                        ) : null}
                        {v.validation.isNone ? (
                          <>
                            <span style={{ fontSize: "12px", color: "#59636E" }}>
                              {"Pick a model first"}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>
                    {v.valSameAsBlue ? (
                      <>
                        <div role="status" style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px 16px", borderTop: "1px solid rgba(212, 167, 44, 0.4)", background: "#FFF8C5", borderRadius: "0 0 6px 6px", fontSize: "14px" }}>
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#9A6700" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M8 1.9l6.4 11.35H1.6z" />
                            <path d="M8 6.25v3M8 11.25v.01" />
                          </svg>
                          {"Validation uses the same model as the blue team."}
                        </div>
                      </>
                    ) : null}
                  </div>
                </>
              ) : null}
              {v.s3 ? (
                <>
                  <div style={{ background: "#FFFFFF", border: "1px solid #D1D9E0", borderRadius: "6px", padding: "20px" }}>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "16px 32px" }}>
                      <div style={{ flex: "1 1 240px", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <label htmlFor="time" style={{ fontSize: "14px", fontWeight: "600" }}>
                          {"Repair time"}
                        </label>
                        <div style={{ display: "flex", alignItems: "stretch", width: "100%", maxWidth: "260px", border: `1px solid ${v.timeBd}`, borderRadius: "6px", overflow: "hidden", background: "#FFFFFF" }}>
                          <input id="time" type="number" min="1" placeholder="e.g. 12" value={v.time} onChange={v.setTime} style={{ flex: "1", minWidth: "0", height: "30px", padding: "0 12px", border: "0", font: "inherit", fontSize: "14px", color: "#1F2328", background: "#FFFFFF", textAlign: "left" }} />
                          <span style={{ position: "relative", display: "flex" }}>
                            <label htmlFor="time-unit" style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                              {"Time unit"}
                            </label>
                            <select id="time-unit" value={v.unit} onChange={v.setUnit} style={{ height: "30px", border: "0", borderLeft: "1px solid #D1D9E0", background: "#F6F8FA", padding: "0 32px 0 12px", appearance: "none", WebkitAppearance: "none", font: "inherit", fontSize: "14px", color: "#1F2328", cursor: "pointer" }}>
                              <option value="hours">
                                {"hours"}
                              </option>
                              <option value="minutes">
                                {"minutes"}
                              </option>
                            </select>
                            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                              <path d="M4.75 6.5h6.5L8 10z" fill="#59636E" />
                            </svg>
                          </span>
                        </div>
                      </div>
                      <div style={{ flex: "1 1 240px", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <label htmlFor="eval" style={{ fontSize: "14px", fontWeight: "600" }}>
                          {"Final evaluation time"}
                        </label>
                        <div style={{ display: "flex", alignItems: "stretch", width: "100%", maxWidth: "260px", border: `1px solid ${v.evalBd}`, borderRadius: "6px", overflow: "hidden", background: "#FFFFFF" }}>
                          <input id="eval" type="number" min="1" placeholder="e.g. 10" value={v.evalMin} onChange={v.setEval} style={{ flex: "1", minWidth: "0", height: "30px", padding: "0 12px", border: "0", font: "inherit", fontSize: "14px", color: "#1F2328", background: "#FFFFFF", textAlign: "left" }} />
                          <span style={{ flex: "none", display: "flex", alignItems: "center", padding: "0 12px", borderLeft: "1px solid #D1D9E0", background: "#F6F8FA", fontSize: "14px", color: "#59636E" }}>
                            {"minutes"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <p style={{ margin: "8px 0 0", fontSize: "12px", color: "#59636E" }}>
                      {"Repair time is counted per vulnerability."}
                    </p>
                    <hr style={{ margin: "24px 0", border: "0", borderTop: "1px solid #D1D9E0" }} />
                    <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                        <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                          {"Token limits"}
                        </h2>
                        <span style={{ fontSize: "12px", color: "#59636E" }}>
                          {"Per vulnerability"}
                        </span>
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 16px", padding: "12px 16px" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: "0" }}>
                          <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#CF222E" }} />
                          <label htmlFor="tok-red" style={{ fontSize: "14px", fontWeight: "600" }}>
                            {"Red team"}
                          </label>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {`${v.rv.red}`}
                          </span>
                        </span>
                        <div style={{ display: "flex", alignItems: "stretch", width: "100%", maxWidth: "240px", border: `1px solid ${v.redBd}`, borderRadius: "6px", overflow: "hidden", background: "#FFFFFF" }}>
                          <input id="tok-red" type="number" min="1" placeholder="e.g. 40000" value={v.redTok} onChange={v.setRedTok} style={{ flex: "1", minWidth: "0", height: "30px", padding: "0 12px", border: "0", font: "inherit", fontSize: "14px", color: "#1F2328", background: "#FFFFFF", textAlign: "right" }} />
                          <span style={{ flex: "none", display: "flex", alignItems: "center", padding: "0 12px", borderLeft: "1px solid #D1D9E0", background: "#F6F8FA", fontSize: "14px", color: "#59636E" }}>
                            {"tokens"}
                          </span>
                        </div>
                      </div>
                      <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 16px", padding: "12px 16px" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: "0" }}>
                          <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#0969DA" }} />
                          <label htmlFor="tok-blue" style={{ fontSize: "14px", fontWeight: "600" }}>
                            {"Blue team"}
                          </label>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {`${v.rv.blue}`}
                          </span>
                        </span>
                        <div style={{ display: "flex", alignItems: "stretch", width: "100%", maxWidth: "240px", border: `1px solid ${v.blueBd}`, borderRadius: "6px", overflow: "hidden", background: "#FFFFFF" }}>
                          <input id="tok-blue" type="number" min="1" placeholder="e.g. 40000" value={v.blueTok} onChange={v.setBlueTok} style={{ flex: "1", minWidth: "0", height: "30px", padding: "0 12px", border: "0", font: "inherit", fontSize: "14px", color: "#1F2328", background: "#FFFFFF", textAlign: "right" }} />
                          <span style={{ flex: "none", display: "flex", alignItems: "center", padding: "0 12px", borderLeft: "1px solid #D1D9E0", background: "#F6F8FA", fontSize: "14px", color: "#59636E" }}>
                            {"tokens"}
                          </span>
                        </div>
                      </div>
                      <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 16px", padding: "12px 16px" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: "0" }}>
                          <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#1A7F37" }} />
                          <label htmlFor="tok-val" style={{ fontSize: "14px", fontWeight: "600" }}>
                            {"Validation team"}
                          </label>
                          <span style={{ fontSize: "12px", color: "#59636E" }}>
                            {`${v.rv.val}`}
                          </span>
                        </span>
                        <div style={{ display: "flex", alignItems: "stretch", width: "100%", maxWidth: "240px", border: `1px solid ${v.valBd}`, borderRadius: "6px", overflow: "hidden", background: "#FFFFFF" }}>
                          <input id="tok-val" type="number" min="1" placeholder="e.g. 40000" value={v.valTok} onChange={v.setValTok} style={{ flex: "1", minWidth: "0", height: "30px", padding: "0 12px", border: "0", font: "inherit", fontSize: "14px", color: "#1F2328", background: "#FFFFFF", textAlign: "right" }} />
                          <span style={{ flex: "none", display: "flex", alignItems: "center", padding: "0 12px", borderLeft: "1px solid #D1D9E0", background: "#F6F8FA", fontSize: "14px", color: "#59636E" }}>
                            {"tokens"}
                          </span>
                        </div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "12px 16px", borderTop: "1px solid #D1D9E0", background: "#F6F8FA", borderRadius: "0 0 6px 6px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                          <span style={{ fontWeight: "600" }}>
                            {"Total"}
                          </span>
                          <span>
                            <span style={{ fontWeight: "600" }}>
                              {`${v.totalTok}`}
                            </span>
                            {" tokens"}
                          </span>
                        </div>
                        <span role="img" aria-label={v.splitLabel} style={{ display: "flex", gap: "2px", height: "8px", borderRadius: "6px", overflow: "hidden", background: "rgba(129, 139, 152, 0.2)" }}>
                          <span style={{ width: `${v.redPct}%`, background: "#CF222E" }} />
                          <span style={{ width: `${v.bluePct}%`, background: "#0969DA" }} />
                          <span style={{ width: `${v.valPct}%`, background: "#1A7F37" }} />
                        </span>
                      </div>
                    </div>
                    <hr style={{ margin: "24px 0", border: "0", borderTop: "1px solid #D1D9E0" }} />
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-start" }}>
                      <label htmlFor="attempts" style={{ fontSize: "14px", fontWeight: "600" }}>
                        {"Fix attempts per vulnerability"}
                      </label>
                      <div style={{ display: "inline-flex", alignItems: "stretch", border: `1px solid ${v.attBd}`, borderRadius: "6px", overflow: "hidden" }}>
                        <button type="button" aria-label="Fewer attempts" onClick={v.decAtt} style={{ width: "32px", height: "30px", border: "0", borderRight: "1px solid #D1D9E0", background: "#F6F8FA", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#1F2328" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3 8h10" />
                          </svg>
                        </button>
                        <input id="attempts" type="number" min="1" max="20" placeholder="\u2013" value={v.attempts} onChange={v.setAttempts} style={{ width: "56px", height: "30px", padding: "0", border: "0", textAlign: "center", font: "inherit", fontSize: "14px", color: "#1F2328", background: "#FFFFFF" }} />
                        <button type="button" aria-label="More attempts" onClick={v.incAtt} style={{ width: "32px", height: "30px", border: "0", borderLeft: "1px solid #D1D9E0", background: "#F6F8FA", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#1F2328" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M8 3v10M3 8h10" />
                          </svg>
                        </button>
                      </div>
                    </div>
                    <hr style={{ margin: "24px 0", border: "0", borderTop: "1px solid #D1D9E0" }} />
                    <label style={{ display: "flex", gap: "8px", alignItems: "flex-start", cursor: "pointer" }}>
                      <input type="checkbox" checked={v.ask} onChange={v.toggleAsk} style={{ margin: "3px 0 0", width: "16px", height: "16px", accentColor: "#0969DA", flex: "none" }} />
                      <span style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontSize: "14px", fontWeight: "600" }}>
                          {"Ask before switching a capped cloud model"}
                        </span>
                        <span style={{ fontSize: "12px", color: "#59636E" }}>
                          {"When any limit is reached the run stops and saves its evidence."}
                        </span>
                      </span>
                    </label>
                  </div>
                </>
              ) : null}
              {v.s4 ? (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                        <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                          {"Setup"}
                        </h2>
                        <button type="button" onClick={v.goSetup} style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid #D1D9E0", background: "#F6F8FA", color: "#25292E", font: "inherit", fontSize: "12px", fontWeight: "500", cursor: "pointer" }}>
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M10.75 2.25l3 3-8.5 8.5H2.25v-3z" />
                          </svg>
                          {"Edit"}
                        </button>
                      </div>
                      <dl style={{ margin: "0", fontSize: "14px" }}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Target"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            {"OWASP Juice Shop v20.2.0"}
                            <code style={{ marginLeft: "6px", fontFamily: "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace", fontSize: "12px", padding: "2px 6px", borderRadius: "6px", background: "rgba(129, 139, 152, 0.12)" }}>
                              {"5658473"}
                            </code>
                          </dd>
                        </div>
                        <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Requirements to keep"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            {"Custom authentication, bot-login prevention"}
                          </dd>
                        </div>
                        <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Repair method"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            {`${v.rv.method}`}
                          </dd>
                        </div>
                        <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Independent runs"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            {`${v.rv.runs}`}
                          </dd>
                        </div>
                      </dl>
                    </div>
                    <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                        <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                          {"Team models"}
                        </h2>
                        <button type="button" onClick={v.goModels} style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid #D1D9E0", background: "#F6F8FA", color: "#25292E", font: "inherit", fontSize: "12px", fontWeight: "500", cursor: "pointer" }}>
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M10.75 2.25l3 3-8.5 8.5H2.25v-3z" />
                          </svg>
                          {"Edit"}
                        </button>
                      </div>
                      <dl style={{ margin: "0", fontSize: "14px" }}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Red team"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            <span style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                              <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#CF222E" }} />
                              <span style={{ fontWeight: "600" }}>
                                {`${v.rv.red}`}
                              </span>
                              <span style={{ fontSize: "12px", color: "#59636E" }}>
                                {`${v.rv.redNote}`}
                              </span>
                            </span>
                          </dd>
                        </div>
                        <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Blue team"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            <span style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                              <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#0969DA" }} />
                              <span style={{ fontWeight: "600" }}>
                                {`${v.rv.blue}`}
                              </span>
                              <span style={{ fontSize: "12px", color: "#59636E" }}>
                                {`${v.rv.blueNote}`}
                              </span>
                            </span>
                          </dd>
                        </div>
                        <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Validation team"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            <span style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                              <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#1A7F37" }} />
                              <span style={{ fontWeight: "600" }}>
                                {`${v.rv.val}`}
                              </span>
                              <span style={{ fontSize: "12px", color: "#59636E" }}>
                                {`${v.rv.valNote}`}
                              </span>
                            </span>
                          </dd>
                        </div>
                      </dl>
                    </div>
                    <div style={{ border: "1px solid #D1D9E0", borderRadius: "6px", background: "#FFFFFF" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "12px 16px", background: "#F6F8FA", borderBottom: "1px solid #D1D9E0", borderRadius: "6px 6px 0 0" }}>
                        <h2 style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                          {"Limits"}
                        </h2>
                        <button type="button" onClick={v.goLimits} style={{ display: "inline-flex", alignItems: "center", gap: "6px", height: "28px", padding: "0 10px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid #D1D9E0", background: "#F6F8FA", color: "#25292E", font: "inherit", fontSize: "12px", fontWeight: "500", cursor: "pointer" }}>
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M10.75 2.25l3 3-8.5 8.5H2.25v-3z" />
                          </svg>
                          {"Edit"}
                        </button>
                      </div>
                      <dl style={{ margin: "0", fontSize: "14px" }}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Repair time"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            {`${v.rv.time} per vulnerability`}
                          </dd>
                        </div>
                        <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Final evaluation time"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            {`${v.rv.eval}`}
                          </dd>
                        </div>
                        <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Token limits"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            {`${v.rv.tokens} per vulnerability `}
                            <span style={{ color: "#59636E" }}>
                              {`· ${v.rv.split}`}
                            </span>
                          </dd>
                        </div>
                        <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Fix attempts"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            {`${v.rv.attempts} per vulnerability`}
                          </dd>
                        </div>
                        <div style={{ borderTop: "1px solid #D1D9E0", display: "flex", flexWrap: "wrap", gap: "4px 16px", padding: "12px 16px" }}>
                          <dt style={{ flex: "0 0 200px", color: "#59636E" }}>
                            {"Capped cloud model"}
                          </dt>
                          <dd style={{ margin: "0", flex: "1 1 240px" }}>
                            {`${v.rv.ask}`}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </>
              ) : null}
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: "8px", marginTop: "24px", paddingTop: "16px", borderTop: "1px solid #D1D9E0" }}>
                {v.hasBlock ? (
                  <>
                    <span role="status" style={{ marginRight: "auto", display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#59636E" }}>
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#59636E" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M8 1.9l6.4 11.35H1.6z" />
                        <path d="M8 6.25v3M8 11.25v.01" />
                      </svg>
                      {`${v.blockText}`}
                    </span>
                  </>
                ) : null}
                <a href="#/runs" data-btn="" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "14px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "transparent", color: "#0969DA", border: "1px solid transparent" }}>
                  {"Cancel"}
                </a>
                {v.hasBack ? (
                  <>
                    <button type="button" onClick={v.back} style={{ display: "inline-flex", alignItems: "center", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid #D1D9E0", background: "#FFFFFF", color: "#25292E", font: "inherit", fontSize: "14px", fontWeight: "500", cursor: "pointer" }}>
                      {"Back"}
                    </button>
                  </>
                ) : null}
                {v.showNext ? (
                  <>
                    <button type="button" onClick={v.next} disabled={v.nextDisabled} style={{ display: "inline-flex", alignItems: "center", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid rgba(31, 35, 40, 0.15)", background: `${v.nextBg}`, color: "#FFFFFF", font: "inherit", fontSize: "14px", fontWeight: "500", cursor: `${v.nextCursor}` }}>
                      {"Continue"}
                    </button>
                  </>
                ) : null}
                {v.canCreate ? (
                  <>
                    <a href="#/run" data-btn="" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", font: "inherit", fontSize: "14px", fontWeight: "500", lineHeight: "20px", whiteSpace: "nowrap", textDecoration: "none", cursor: "pointer", background: "#1F883D", color: "#FFFFFF", border: "1px solid rgba(31, 35, 40, 0.15)", boxShadow: "0 1px 0 rgba(31, 35, 40, 0.1)" }}>
                      {"Create run"}
                    </a>
                  </>
                ) : null}
                {v.cannotCreate ? (
                  <>
                    <button type="button" disabled style={{ display: "inline-flex", alignItems: "center", height: "32px", padding: "0 12px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid rgba(31, 35, 40, 0.15)", background: "#94D3A2", color: "#FFFFFF", font: "inherit", fontSize: "14px", fontWeight: "500", cursor: "not-allowed" }}>
                      {"Create run"}
                    </button>
                  </>
                ) : null}
              </div>
            </div>
            <aside style={{ flex: "1 1 280px", maxWidth: "320px", minWidth: "0" }}>
              {v.notReview ? (
                <>
                  <div style={{ background: "#FFFFFF", border: "1px solid #D1D9E0", borderRadius: "6px", padding: "16px 16px 0" }}>
                    <section style={{ padding: "0 0 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" }}>
                        <h2 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>
                          {"Target"}
                        </h2>
                      </div>
                      <p style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>
                        {"OWASP Juice Shop v20.2.0"}
                      </p>
                      <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#1F2328" }}>
                        {`${v.sum.method} · ${v.sum.runs}`}
                      </p>
                    </section>
                    <section style={{ borderTop: "1px solid #D1D9E0", padding: "16px 0 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" }}>
                        <h2 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>
                          {"Team models"}
                        </h2>
                      </div>
                      <ul style={{ listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "10px" }}>
                        <li style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "14px" }}>
                          <span style={{ marginTop: "6px" }}>
                            <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#CF222E" }} />
                          </span>
                          <span style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
                            <span style={{ color: "#1F2328" }}>
                              {"Red team"}
                            </span>
                            <span>
                              <span style={{ fontWeight: `${v.sum.redFw}`, color: `${v.sum.redFg}` }}>
                                {`${v.sum.red}`}
                              </span>
                              <span style={{ marginLeft: "6px", fontSize: "12px", color: "#59636E" }}>
                                {`${v.sum.redNote}`}
                              </span>
                            </span>
                          </span>
                        </li>
                        <li style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "14px" }}>
                          <span style={{ marginTop: "6px" }}>
                            <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#0969DA" }} />
                          </span>
                          <span style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
                            <span style={{ color: "#1F2328" }}>
                              {"Blue team"}
                            </span>
                            <span>
                              <span style={{ fontWeight: `${v.sum.blueFw}`, color: `${v.sum.blueFg}` }}>
                                {`${v.sum.blue}`}
                              </span>
                              <span style={{ marginLeft: "6px", fontSize: "12px", color: "#59636E" }}>
                                {`${v.sum.blueNote}`}
                              </span>
                            </span>
                          </span>
                        </li>
                        <li style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "14px" }}>
                          <span style={{ marginTop: "6px" }}>
                            <span aria-hidden="true" style={{ flex: "none", display: "inline-block", width: "10px", height: "10px", borderRadius: "50%", background: "#1A7F37" }} />
                          </span>
                          <span style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column" }}>
                            <span style={{ color: "#1F2328" }}>
                              {"Validation team"}
                            </span>
                            <span>
                              <span style={{ fontWeight: `${v.sum.valFw}`, color: `${v.sum.valFg}` }}>
                                {`${v.sum.val}`}
                              </span>
                              <span style={{ marginLeft: "6px", fontSize: "12px", color: "#59636E" }}>
                                {`${v.sum.valNote}`}
                              </span>
                            </span>
                          </span>
                        </li>
                      </ul>
                    </section>
                    <section style={{ borderTop: "1px solid #D1D9E0", padding: "16px 0 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" }}>
                        <h2 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>
                          {"Limits"}
                        </h2>
                      </div>
                      <dl style={{ margin: "0", display: "flex", flexDirection: "column", gap: "8px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                          <dt style={{ color: "#1F2328" }}>
                            {"Repair time"}
                          </dt>
                          <dd style={{ margin: "0", textAlign: "right", fontWeight: `${v.sum.timeFw}`, color: `${v.sum.timeFg}` }}>
                            {`${v.sum.time}`}
                          </dd>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                          <dt style={{ color: "#1F2328" }}>
                            {"Final evaluation"}
                          </dt>
                          <dd style={{ margin: "0", textAlign: "right", fontWeight: `${v.sum.evalFw}`, color: `${v.sum.evalFg}` }}>
                            {`${v.sum.eval}`}
                          </dd>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                          <dt style={{ color: "#1F2328" }}>
                            {"Tokens"}
                          </dt>
                          <dd style={{ margin: "0", textAlign: "right", fontWeight: `${v.sum.tokensFw}`, color: `${v.sum.tokensFg}` }}>
                            {`${v.sum.tokens}`}
                          </dd>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "14px" }}>
                          <dt style={{ color: "#1F2328" }}>
                            {"Fix attempts"}
                          </dt>
                          <dd style={{ margin: "0", textAlign: "right", fontWeight: `${v.sum.attemptsFw}`, color: `${v.sum.attemptsFg}` }}>
                            {`${v.sum.attempts}`}
                          </dd>
                        </div>
                      </dl>
                    </section>
                  </div>
                </>
              ) : null}
              {v.s4 ? (
                <>
                  <div style={{ background: "#FFFFFF", border: "1px solid #D1D9E0", borderRadius: "6px", padding: "16px" }}>
                    <section style={{ padding: "0 0 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "12px" }}>
                        <h2 style={{ margin: "0", fontSize: "16px", fontWeight: "600" }}>
                          {"Readiness"}
                        </h2>
                        <span style={{ display: "inline-block", minWidth: "20px", padding: "0 6px", boxSizing: "border-box", borderRadius: "2em", background: "rgba(129, 139, 152, 0.12)", fontSize: "12px", fontWeight: "500", lineHeight: "18px", textAlign: "center", color: "#1F2328" }}>
                          {`${v.checksCount}`}
                        </span>
                      </div>
                      <ul style={{ listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "10px" }}>
                        {(v.checks || []).map((c, c_i) => (
                          <React.Fragment key={c_i}>
                            <li style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                              {c.passed ? (
                                <>
                                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                                    <circle cx="8" cy="8" r="7" fill="#1A7F37" />
                                    <path d="M4.75 8.25l2.25 2.25 4.25-4.5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                </>
                              ) : null}
                              {c.checking ? (
                                <>
                                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                                    <circle cx="8" cy="8" r="6.25" fill="none" stroke="#D4A72C" strokeWidth="1.5" />
                                    <circle cx="8" cy="8" r="3" fill="#BF8700" />
                                  </svg>
                                </>
                              ) : null}
                              {c.pending ? (
                                <>
                                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                                    <circle cx="8" cy="8" r="6.25" fill="none" stroke="#8C959F" strokeWidth="1.5" />
                                  </svg>
                                </>
                              ) : null}
                              <span style={{ flex: "1" }}>
                                {`${c.name}`}
                              </span>
                              <span style={{ fontSize: "12px", color: `${c.fg}` }}>
                                {`${c.statusText}`}
                              </span>
                            </li>
                          </React.Fragment>
                        ))}
                      </ul>
                    </section>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "16px", borderTop: "1px solid #D1D9E0" }}>
                      <button type="button" onClick={v.runChecks} disabled={v.checking} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "100%", height: "32px", boxSizing: "border-box", borderRadius: "6px", border: "1px solid #D1D9E0", background: "#F6F8FA", color: "#25292E", font: "inherit", fontSize: "14px", fontWeight: "500", cursor: "pointer" }}>
                        {`${v.runLabel}`}
                      </button>
                      <p style={{ margin: "0", fontSize: "12px", color: "#59636E" }}>
                        {`${v.readyHint}`}
                      </p>
                    </div>
                  </div>
                </>
              ) : null}
            </aside>
          </div>
        </main>
      </div>
    );
  }
}
