# Brief: make The Guardian dashboard a working prototype

## What The Guardian is
From the project proposal:

- **Target:** a vulnerable web app run in isolation, here a fixed copy of OWASP Juice Shop v20.2.0. Requirements
  the app must keep: custom authentication and bot-login prevention.
- **Red team (AI):** finds and confirms vulnerabilities, producing attack evidence and exploit variants.
  Classes in scope: SQL injection, broken access control, authentication flaws, path traversal.
- **Blue team (AI):** proposes code or configuration fixes for each confirmed vulnerability.
- **Validation team (AI):** re-tests each candidate fix against the original exploit, several new variants, and
  functional checks, so required features must still work.
- **Repair loop:** failed checks or reviewer feedback guide further repair attempts within set limits. Patches
  that pass are submitted as Git pull requests with test evidence. Only human-approved changes are merged.
  A cycle ends when a patch is approved and merged, or when the repair budget runs out and the unresolved
  issues are reported.
- **Methods compared:** unmodified app, non-AI baseline, single-pass AI, and iterative AI repair, each over
  several independent runs.
- **Models:**
  - Cloud, via Codex CLI: GPT-6 Astra and GPT-6 Luna.
  - Cloud, via Claude Code: Claude Opus 5.5, Sonnet 5.5 and Haiku 5.5. Reasoning effort is Extra High by default.
  - Local, via Ollama: Qwen2.5 14B Instruct, Qwen2.5 Coder 14B Instruct, and Qwen3 30B A3B. Local models
    have fixed sampling settings instead of an effort setting.
- **Metrics:** attack success rate, repair success rate, functional success rate, functional regressions,
  unnecessary blocking rate, new weaknesses, and repair time, tokens and cost.

## Where the code is now
- Nine pages, matching the agreed design pixel for pixel (`docs/design/`).
- Everything clickable works inside each page: dropdowns, tabs, filters, the four-step flow with validation,
  Run checks, Pause/Resume, expanding steps, saving and restoring guidance, and switches.
- **But each page has its own hard-coded sample data, and nothing is shared.** Creating a run doesn't add it to
  Runs; models chosen in the flow don't appear on Run overview; Settings doesn't affect the model menus.
- Some presses have no screen yet (see 6 below).

## What to build, in order
Run `npm run build` after each step. Check the pages against `docs/design/` before moving on.

1. **Shared components, same look.** Extract repeated markup into components: header, button variants, label,
   counter, dropdown, model picker, text inputs, stepper, card/box, summary card, step indicator, and so on.
   Also add a small theme file with the colours from `CLAUDE.md`. Nothing should change visually.
2. **One data store.** Add a store (React context + reducer, saved to `localStorage`, with a "Reset demo data"
   action). It holds:
   - experiments and their runs;
   - findings, events, patches and pull requests;
   - feedback-guidance versions;
   - the model catalogue with each model's enabled flag;
   - applications and settings.
   Seed it with the current sample data and make every page read from it.
3. **New experiment creates real records.** Create run makes an experiment with N independent runs, using the
   chosen method, models, effort or sampling, limits, and the ask-before-switching setting. The runs appear
   at the top of Runs, and Create run opens Run overview for run 1. The Runs list's found/fixed counts come
   from the store.
4. **Simulated runner.** Put it behind `src/api/`, so a real runner API can replace it later.
   - Each run moves through: Preflight → Find and confirm → Fix attempt n → Validate attempt n → … → Human review.
   - Use a timer and seeded randomness, so demos repeat.
   - It produces events (shown in Activity and Recent activity), findings, and per-team token use and
     elapsed time, counted against the run's limits.
   - Pause/Resume stops and restarts the clock.
   - Hitting a limit ends the run with its unresolved findings listed.
   - A passing patch opens a pull request and moves to "Awaiting review".
   - Label everything as simulated.
5. **Human review.** Review pull request opens a review screen with the diff and the test evidence (original
   exploit blocked, new variants blocked, functional checks). It has two actions:
   - Approve and merge marks the finding fixed.
   - Request changes asks for a comment. The comment is saved as feedback-loop guidance and used by the
     next fix attempt.
6. **Screens for presses that go nowhere yet:**
   - opening a queued, completed or failed run;
   - Activity's Open pull request, Test results, View diff and Evidence;
   - Settings' Add model (dialog), Test (connection result), New application and Edit application.
   Match the existing look.
7. **Settings drive the app.** Switched-off models disappear from the model menus. The branch prefix is used in
   pull request names. The applications list feeds Setup's Target application.
8. **Results.** Compute per-run and per-experiment metrics from the store (repair success rate, functional
   success rate, regressions, time, tokens, cost). Show them on Run overview, plus a simple comparison of
   single-pass and iterative runs.

## Done when
- From Runs → New experiment you can configure everything, create the experiment, and watch run 1 progress
  on Run overview, with matching entries appearing in Activity.
- Pausing stops progress, and resuming continues it.
- Reaching the token or time limit ends the run with unresolved issues listed.
- A passing patch can be reviewed. Approving it updates Runs and the findings, and requesting changes feeds
  the next fix attempt.
- Refreshing the browser keeps everything, and "Reset demo data" brings back the starting sample data.
- Every press in `docs/every-press.csv` leads somewhere sensible.
- The screens still match `docs/design/`, and `npm run build` passes.
