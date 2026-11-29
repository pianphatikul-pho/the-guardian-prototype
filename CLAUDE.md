# The Guardian – dashboard prototype

The Guardian is a senior project at MUIC (AI-assisted security testing and application hardening).
AI agents attack a live web app, patch what they find, re-test the patch, and send passing patches to a
human for review. This repo is the **researcher's dashboard** for configuring and watching those experiments.

Right now it is a clickable front end with sample data. The job is to turn it into a **working prototype**:
see `docs/PROTOTYPE_BRIEF.md` for what to build, in priority order.

## Commands
- `npm install`: install dependencies
- `npm run dev`: local dev server (Vite)
- `npm run build`: production build into `dist/`. Run this after every change; it must pass.
- `npm run preview`: serve the production build

## Stack
- React 18 + Vite 5, plain JavaScript (`.jsx`). No TypeScript, no CSS framework, no router library.
- Routing: hash routes in `src/App.jsx` (`#/runs`, `#/new`, `#/new/models`, `#/new/limits`, `#/new/review`,
  `#/run`, `#/activity`, `#/feedback`, `#/settings`). `src/link.js` maps old page file names to routes.

## How the code is laid out
- `src/pages/*.jsx`: one class component per page.
  - `renderVals()` holds the page's data and behaviour: sample data, derived values, and click handlers that call `this.setState`.
  - `render()` holds the markup, with inline styles, reading everything from `v = this.renderVals()`.
- `NewExperiment.jsx` is the four-step flow (Setup → Choose models → Set limits → Review). The `start` prop picks the opening step.
- `src/index.css` holds only the shared hover and focus rules.
- The pages were generated from design files, so markup repeats a lot (header, buttons, labels, cards).
  Pulling it out into shared components is welcome, but the pages **must look exactly the same** afterwards.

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
