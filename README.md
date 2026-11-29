# The Guardian – dashboard (React + Vite)

A working prototype of The Guardian researcher dashboard, in the grey and white theme.
Everything is connected through one data store: creating an experiment adds its runs, a **simulated runner**
moves each run through its steps, pull requests can be reviewed, and settings change the rest of the app.
Nothing calls a real model or attacks anything. Simulated and invented data are labelled on every page.

The layout is responsive: it works from 320 px phones through tablets to wide monitors
(the agreed design in `docs/design/` is the 1440 px desktop view).

## Run it on your computer
```
npm install
npm run dev        # opens a local preview
npm run build      # production build into dist/
```
The npm scripts call Vite through `node node_modules/vite/bin/vite.js`, so they also work when the folder
path contains a colon (for example `UX:UI`), which breaks npm's usual `node_modules/.bin` lookup on macOS.

## Try the whole flow
1. **Runs → New experiment.** Pick the target, method and number of runs; choose a model for each team;
   set time, token and attempt limits; on Review press **Run checks**, then **Create run**.
2. **Run overview** opens on run 1 and updates live. **Pause run** stops the clock; **Resume run** continues it.
   Use the *Simulation* box in the sidebar to speed the clock up (1 second = 1, 5 or 20 minutes).
3. A passing fix opens a pull request. **Review pull request** shows the diff and the test evidence:
   **Approve and merge** marks the finding fixed; **Request changes** asks for a comment, saves it as a new
   Feedback loop guidance version, and the next fix attempt uses it.
4. Set a low token limit (for example 15,000 for the blue team) to see a run stop with its unresolved findings listed.
5. **Activity** shows every event, with *Open pull request*, *Test results*, *View diff* and *Evidence* screens.
6. **Settings**: switch models off (they leave the model menus), add a model, test connections (simulated),
   add or edit applications (they feed *Target application*), change the branch prefix (used in new pull
   request names), change the simulation speed, and **Reset demo data**.

Everything is saved in the browser (`localStorage`), so refreshing keeps your work.

## Pages
| Route | Page |
|---|---|
| `#/runs` | Runs (start page) |
| `#/new`, `#/new/models`, `#/new/limits`, `#/new/review` | New experiment, steps 1–4 |
| `#/run/:id` (`#/run` = last opened) | Run overview, with results and the single-pass vs iterative comparison |
| `#/run/:id/settings` | Run settings (read-only), with *Duplicate as new experiment* |
| `#/pr/:id` | Pull request review |
| `#/patch/:id`, `#/patch/:id/tests` | One fix attempt: diff / test results |
| `#/evidence/:findingId` | Attack evidence for a finding |
| `#/activity` | Activity for the selected run |
| `#/feedback` | Feedback loop (repair guidance versions) |
| `#/settings` | Settings |

## Where to edit
- `src/theme.js` and `src/styles.css`: colours, shared classes and every responsive breakpoint.
- `src/components/`: shared pieces (`ui.jsx` buttons, labels, boxes, form controls, dialog; `Header.jsx`;
  `ModelPicker.jsx`; `Review.jsx` diff and test evidence; `Icon.jsx`).
- `src/store/`: the store (`store.jsx`), the starting sample data (`seed.js`) and derived values (`selectors.js`).
- `src/api/`: the runner. `index.js` is the API the pages call; `simulator.js` is today's in-browser simulation;
  `catalog.js` holds the sample vulnerabilities. Replace `index.js` with HTTP calls to connect a real runner.
- `src/pages/*.jsx`: one file per page.

## Put it in Figma as a code layer
1. In Figma Design, press **B** (or pick **Code** in the toolbar) to add a code layer.
2. In the right sidebar, under **Code layer**, click **Upload folder…** and choose this folder
   (the one with `package.json` in it). Don't add `node_modules` or `dist`; Figma installs and builds it.
3. Resize the code layer to any width: the dashboard reflows like it does in a browser.
