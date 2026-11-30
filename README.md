# The Guardian – dashboard (React + Vite)

The researcher dashboard for The Guardian, in Apple's design language (macOS look, light and dark mode).
It works in two ways, chosen in **Settings → Runner**:

- **Demo simulation** (default): a seeded simulation in the browser. Nothing calls a model or attacks anything.
- **Guardian backend**: connects to the main Guardian project (`guardian serve`). Experiments, runs, findings,
  pull requests, prompt versions and the token meter's ledger come from the backend, and creating runs, pausing,
  stopping, reviewing and saving instructions go to its API.

The layout is responsive: a glass sidebar on desktops, an icon sidebar on tablets and small laptops, and an iOS-style
tab bar on phones (320 px and up).

## Run it on your computer
```
npm install
npm run dev        # opens a local preview
npm run build      # production build into dist/
```
The npm scripts call Vite through `node node_modules/vite/bin/vite.js`, so they also work when the folder
path contains a colon (for example `UX:UI`), which breaks npm's usual `node_modules/.bin` lookup on macOS.

## Connect to the Guardian backend
1. Start the backend in the `guardian` project (it needs the dashboard API additions: per-team models, run limits,
   pause and resume, saving instructions, and the Chapter 3 additions: total budget, model-switch approval, ledger
   calls and budgets, meter check, blocking per policy):
   ```
   venv/bin/guardian serve
   ```
   It listens on `http://127.0.0.1:8000`. To try things without touching your research records, give it a scratch
   database, for example `GUARDIAN_DATABASE_URL=sqlite:////tmp/guardian-try.db venv/bin/guardian serve`.
2. Start the dashboard with `npm run dev`. It passes `/api` to the backend, so no CORS setup is needed
   (point it elsewhere with `GUARDIAN_URL=http://host:port npm run dev`).
3. Open **Settings → Runner**, choose **Guardian backend**, and press **Test**. The sidebar shows **Live**.

Connected, the dashboard shows only what the backend supports: its models (unavailable ones greyed out), its target
applications and requirement sets (edit them in `config/*.yaml`), its four methods (single-pass, iterative,
unmodified, non-AI baseline), and a **Use the simulated target** switch. Pick the **mock model** with the simulated
target to try a full run without calling any real model. Real models are called only if you choose them.

## Try the whole flow
1. **Runs → New experiment.** Pick the target, method and number of runs; choose a model for each team and, if
   you need to, change its settings (reasoning effort, or temperature / top-p / top-k); each starts at its Chapter 3
   value and **Reset** puts it back. Set time, token and loop limits; on Review press
   **Run checks**, then **Create run**.
   **Repair loops** count for the whole run: in each loop the blue team fixes every vulnerability that is still
   open and the validation team re-tests every fix; failed fixes go into the next loop with their feedback.
2. **Run overview** opens on run 1 and updates live. **Pause run** stops the clock; **Resume run** continues it.
   Use the *Simulation* box in the sidebar to speed the clock up (1 second = 1, 5 or 20 minutes).
3. A passing fix opens a pull request. **Review pull request** shows the diff and the test evidence:
   **Approve and merge** marks the finding fixed; **Request changes** asks for a comment, saves it as a new
   Feedback loop guidance version, and the next fix attempt uses it.
4. Set a low token limit (for example 15,000 for the blue team), or a low **All teams together** total, to see a run
   stop with its unresolved findings listed. Token limits are for the whole run; repair time is per vulnerability.
5. Some simulated runs hit a cloud model's usage limit during their first fix (Chapter 3). With **Ask before
   switching** on, the run shows **Needs approval**: **Switch to …** moves the team to its smaller model, **Try the
   same model** retries, **Stop run** ends the run. Switches are listed on the run and in Run settings. Against the
   backend, give a team the `mock-capped` model to see the same thing.
6. **Activity** shows every event, with *Open pull request*, *Test results*, *View diff* and *Evidence* screens.
7. **Token usage** shows what the token meter recorded, in three views: **Totals** (grouped by model, method, run,
   round, step, team, provider, reported model, usage source or stop reason, filtered by team and flag, with tokens
   per verified repair), **Calls** (single calls with what the provider reported) and **Budgets** (the run's token
   budgets, then repair time, fixes and cost per vulnerability). CSV export. Run overview has a live **Token meter** per team and for the total budget.
8. **Run overview → Results** shows the Chapter 3 measures: repair success against the 70% target (checked after
   3 runs, mean ± SD), functional success, attack success before → after, unnecessary blocking per policy, new
   weaknesses, and final-evaluation, review and approval time kept apart from repair time.
9. **Settings**: switch models off (they leave the model menus), add a model, test connections (simulated),
   add or edit applications (they feed *Target application*), change the branch prefix (used in new pull
   request names), change the simulation speed, and **Reset demo data**. Connected, **Check meter** sends one small
   real request to a model through the backend's token meter (it asks first; the mock models cost nothing).

Everything is saved in the browser (`localStorage`), so refreshing keeps your work.

## Pages
| Route | Page |
|---|---|
| `#/runs` | Runs (start page) |
| `#/new`, `#/new/models`, `#/new/limits`, `#/new/review` | New experiment, steps 1–4 |
| `#/run/:id` (`#/run` = last opened) | Run overview, with results and the single-pass vs iterative comparison |
| `#/run/:id/settings` | Run settings (read-only) and the configuration record, with *Duplicate as new experiment* |
| `#/pr/:id` | Pull request review |
| `#/patch/:id`, `#/patch/:id/tests` | One fix attempt: diff / test results |
| `#/evidence/:findingId` | Attack evidence for a finding |
| `#/activity` | Activity for the selected run |
| `#/tokens` | Token usage (the token meter's ledger: totals, single calls, budgets) |
| `#/feedback` | Feedback loop (repair guidance versions) |
| `#/settings` | Settings |

## Where to edit
- `src/theme.js` and `src/styles.css`: Apple system colours (light and dark), shared classes and every breakpoint.
- `src/components/`: shared pieces (`ui.jsx` buttons, labels, boxes, form controls, dialog; `Header.jsx`;
  `ModelPicker.jsx`; `Review.jsx` diff and test evidence; `Icon.jsx`).
- `src/store/`: the store (`store.jsx`), the starting sample data (`seed.js`) and derived values (`selectors.js`).
- `src/api/`: `index.js` is the API the pages call (demo or backend); `guardian.js` talks to the Guardian backend
  and translates its records; `simulator.js` is the demo simulation; `catalog.js` holds the sample vulnerabilities.
- `src/pages/*.jsx`: one file per page.

## Put it in Figma as a code layer
1. In Figma Design, press **B** (or pick **Code** in the toolbar) to add a code layer.
2. In the right sidebar, under **Code layer**, click **Upload folder…** and choose this folder
   (the one with `package.json` in it). Don't add `node_modules` or `dist`; Figma installs and builds it.
3. Resize the code layer to any width: the dashboard reflows like it does in a browser.
