# The Guardian – dashboard prototype

The Guardian is a senior project at MUIC (AI-assisted security testing and application hardening).
AI agents attack a live web app, patch what they find, re-test the patch, and send passing patches to a
human for review. This repo is the **researcher's dashboard** for configuring and watching those experiments.

It is a **working prototype**: one shared store, a simulated runner, human review of pull requests, and
settings that drive the app (all of `docs/PROTOTYPE_BRIEF.md`). It is responsive from 320 px phones to wide monitors.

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
  `#/run/:id`, `#/run/:id/settings`, `#/pr/:id`, `#/patch/:id[/tests]`, `#/evidence/:id`, `#/activity`, `#/feedback`, `#/settings`).

## How the code is laid out
- `src/pages/*.jsx`: one function component per page, reading from the store with `useStore()`.
- `src/components/`: shared pieces. `ui.jsx` (Button, Label, Counter, Box, Side/SideSection, KV, DL, PageHead,
  Layout, Select, SearchInput, NumberStepper, Switch, FilterTabs, Bar, Flash, Dialog), `Header.jsx`,
  `ModelPicker.jsx`, `Review.jsx` (diff and test evidence), `Icon.jsx`.
- `src/theme.js`: colours and team metadata. `src/styles.css`: all styles as classes, with the responsive rules.
  Desktop values match `docs/design/` at 1440 px; breakpoints are 480, 640, 768, 1012 and 1800 px.
  Prefer classes in `styles.css` over inline styles: media queries cannot reach inline styles.
- `src/store/`: `store.jsx` (context + reducer, saved to `localStorage`, `{type:'reset'}` restores the seed),
  `seed.js` (starting sample data, bump `VERSION` when its shape changes), `selectors.js` (labels, metrics, job lists).
- `src/api/`: the runner. `index.js` is the API the pages call; `simulator.js` is the seeded, timer-driven
  simulation (pure functions on a cloned state); `catalog.js` holds the sample vulnerabilities and diffs.

## Design rules (keep these)
- Page background `#F2F4F7`. Content sits on white cards (`#FFFFFF`, 1px border `#D1D9E0`, 6px corners). The header is white.
- Text `#1F2328`; secondary text `#59636E`; links/accent `#0969DA`; primary button `#1F883D`;
  success `#1A7F37`; attention `#9A6700`; danger `#D1242F`.
- Team colours: red team `#CF222E`, blue team `#0969DA`, validation team `#1A7F37`.
- Font: system stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif`), 14px body.
- Controls are 32px tall. Dropdowns use a custom caret 10px from the right edge.
- Look and feel follows GitHub's Primer style: compact, practical, little decoration, no gradients.
- Reference screenshots of every page and every state are in `docs/design/` (`pages/`, `cases/`, `flow-map.png`).
  Compare against them when changing any screen.
- Invented data shows a "Sample data" label. Keep that honest: label anything simulated.

## Product rules (from the advisors)
- The user picks the model for each team (red, blue, validation) and sets the token and time limits; nothing is predefined.
- Models are chosen on their own step **before** limits: Setup → Choose models → Set limits → Review.
- Model pickers are dropdowns, because more models will be added.
- The run page shows a short activity summary; the Activity page has the full detail.

## Safety
- The browser app must never call real models or attack anything. Real work happens in a separate runner,
  reached later through an API. Until then, use a clearly labelled simulation.

## Docs
- `docs/PROTOTYPE_BRIEF.md`: what to build next, with acceptance checks.
- `docs/every-press.csv`: every button on every screen and the screen it leads to.
- `docs/design/`: screenshots of the agreed design.
