# The Guardian – dashboard prototype

The Guardian is a senior project at MUIC (AI-assisted security testing and application hardening).
AI agents attack a live web app, patch what they find, re-test the patch, and send passing patches to a
human for review. This repo is the **researcher's dashboard** for configuring and watching those experiments.

It is a **working prototype** with two data sources, chosen in Settings → Runner:
- **Demo simulation**: a seeded, in-browser simulation (nothing leaves the browser).
- **Guardian backend**: the main Guardian project (a separate `guardian/` repository; `guardian serve`, FastAPI on port 8000). The dashboard
  polls it every 2 s and sends actions (create runs, pause, stop, review, save instructions) to its API.
It follows Apple's design language (macOS look, light and dark) and is responsive from 320 px phones to wide monitors.

## Commands
- `npm install`: install dependencies
- `npm run dev`: local dev server (Vite)
- `npm run build`: production build into `dist/`. Run this after every change; it must pass.
- The scripts call `node node_modules/vite/bin/vite.js` directly because the project folder path contains a
  colon (`UX:UI`), which breaks npm's `.bin` PATH lookup. Keep them that way.
- `npm run preview`: serve the production build

## Stack
- React 18 + Vite 5, plain JavaScript (`.jsx`). No TypeScript, no CSS framework, no router library.
- Routing: hash routes in `src/App.jsx` (`#/runs`, `#/new`, `#/new/models`, `#/new/limits`, `#/new/review`,
  `#/run/:id`, `#/run/:id/settings`, `#/pr/:id`, `#/patch/:id[/tests]`, `#/evidence/:id`, `#/activity`, `#/tokens`,
  `#/feedback`, `#/settings`).
- `vite.config.js` proxies `/api` to `GUARDIAN_URL` (default `http://127.0.0.1:8000`) for `npm run dev` and `npm run preview`.

## How the code is laid out
- `src/pages/*.jsx`: one function component per page, reading from the store with `useStore()`.
- `src/components/`: shared pieces. `ui.jsx` (Button, Label, Counter, Box, Side/SideSection, KV, DL, PageHead,
  Layout, Select, SearchInput, NumberStepper, Switch, FilterTabs (segmented control), Bar, Flash, Dialog,
  DataLabel/SourceLabel), `Header.jsx` (glass sidebar, phone top bar and tab bar), `ModelPicker.jsx`,
  `Review.jsx` (diff and test evidence), `Icon.jsx`.
- `src/theme.js`: team metadata, colours as CSS variables. `src/styles.css`: all styles as classes, light and dark
  (prefers-color-scheme), with the responsive rules. Breakpoints: 480, 640, 768 (phone layout below), 1100 (icon
  sidebar below), 1240 (page sidebars) and 1800 px. Prefer classes and CSS variables over inline hex colours.
- `src/store/`: `store.jsx` (context + reducer, saved to `localStorage`, `{type:'reset'}` restores the seed; in
  connected mode it polls the backend and exposes its data in the same shape), `seed.js` (starting sample data,
  bump `VERSION` when its shape changes), `selectors.js` (labels, metrics, job lists).
- `src/api/`: `index.js` is the API the pages call (demo or backend); `guardian.js` is the HTTP client and the
  translation from backend records to the dashboard's shape; `simulator.js` is the seeded demo simulation, including
  a token ledger and the usage-limit model switch (`pickOf(run, exp, team)` is the model a team uses now);
  `catalog.js` holds the sample vulnerabilities and diffs.

## Chapter 3 rules shown in the dashboard
- Repair time 5 hours per vulnerability; final evaluation 10 minutes, kept apart from repair time, as are review
  and approval waits. Repair-rate target 70%, checked over 3 runs (`REPAIR_TARGET`, `MIN_REPETITIONS` in selectors).
- Token budgets are for the whole run (3.3.6, 3.4.3 "in a run"): each team's own budget plus an optional total
  experiment budget, accumulating across every vulnerability and loop (a vulnerability has sub-cases, so a
  per-vulnerability budget would not fit). Repair time, fixes and cost stay per vulnerability.
- A cloud model at its usage limit switches to its `downgradeTo` model (Opus → Sonnet → Haiku, GPT-6 Sol → Luna).
  With *Ask before switching* the run status is `approval` until the researcher answers.
- Unnecessary blocking is counted per policy (affected / unaffected / unresolved, provisional while a run is open).
- Each run keeps a configuration record (computer, software versions, every model setting, model switches).

## Design rules (keep these)
- Apple Human Interface Guidelines, macOS look: a glass sidebar and a glass content panel on a soft gradient
  backdrop; iOS-style top bar and bottom tab bar on phones. Light and dark follow the system setting.
- Colours are Apple system colours through CSS variables (`--accent`, `--green`, `--red`, `--orange`, `--label`,
  `--label-2`, `--sep`, `--fill` …). Status text uses the darker `--*-text` variants in light mode.
- Team colours: red team `--red` (systemRed), blue team `--blue` (systemBlue), validation team `--purple` (systemPurple).
  "You" (the researcher) is `--teal`. Green is kept for status: done, passed, open, live.
- Font: the system stack (SF Pro on Apple devices), 14px body, large titles 28px bold.
- Controls are 30px tall with 8px corners; cards have 12px corners and hairline separators; labels are tinted capsules;
  filters and tabs are segmented controls.
- `docs/design/` shows the earlier Primer-style design: layouts and flows still apply, the colours and chrome do not.
- Label data honestly: "Sample data" / "Simulated" in demo mode, "Guardian backend" (and "Simulated target")
  for backend data.

## Product rules (from the advisors)
- The user picks the model for each team (red, blue, validation) and sets the token and time limits; nothing is predefined.
- Models and their settings follow Chapter 3, section 3.4.2: GPT-6 Sol and Luna (Codex) and Claude Opus, Sonnet and
  Haiku 5.5 (Claude Code) at Extra High effort, fixed; the local Qwen and DeepSeek models with fixed sampling; GLM-5.4
  with its default settings. These are the starting values: on the Models step (demo) each team's settings can be
  changed (effort, or temperature / top-p / top-k), and the run records what was used; "Changed" marks any
  difference from Chapter 3. Connected, the settings come from the backend's `config/models.yaml`.
- Iterative repair: the user sets the maximum number of **repair loops for the whole run** (not per
  vulnerability). In loop n the blue team fixes every open vulnerability and the validation team re-tests each
  fix; failures carry their feedback into loop n + 1. Single-pass is one loop. (`exp.limits.attempts` holds it.)
- Models are chosen on their own step **before** limits: Setup → Choose models → Set limits → Review.
- Model pickers are dropdowns, because more models will be added.
- The run page shows a short activity summary; the Activity page has the full detail.

## Safety
- The browser app never calls models or attacks anything itself. Real work happens in the Guardian backend, which
  only targets loopback or private addresses. Demo mode is a clearly labelled simulation.
- When testing against the backend, use the mock model with the simulated target, and point the backend at a
  scratch database (`GUARDIAN_DATABASE_URL`) so research records in `data/guardian.db` are not touched.

## Docs
- `docs/PROTOTYPE_BRIEF.md`: what to build next, with acceptance checks.
- `docs/every-press.csv`: every button on every screen and the screen it leads to.
- `docs/design/`: screenshots of the agreed design.
