# The Guardian – dashboard (React + Vite)

All nine pages of The Guardian dashboard as one small web app, in the grey and white theme.
It looks the same as the design board, and everything you can click works: dropdowns, tabs,
filters, the four-step new-experiment flow, Pause/Resume, expanding run steps, switches.
All data is sample data.

## Build the working prototype with Claude Code
1. Unzip this folder and open it in Claude Code: the Code tab in the Claude desktop app, or `cd` into it and run `claude`.
2. Claude Code reads `CLAUDE.md` automatically. Then ask it, for example:
   > Read docs/PROTOTYPE_BRIEF.md and build step 1. Run the build and check the pages against docs/design before moving on.
3. Carry on step by step through the brief.

## Put it in Figma as a code layer
1. Unzip this folder.
2. In Figma Design, press **B** (or pick **Code** in the toolbar) to add a code layer.
3. In the right sidebar, under **Code layer**, click **Upload folder…** and choose this folder
   (the one with `package.json` in it). Don't add `node_modules` or `dist`; Figma installs and builds it.
4. Click through it on the canvas. To get editable Figma layers from it, use **Extract designs**:
   *Current state* copies the page as it looks now, and *Record a flow* turns your clicks into a set of frames.

## Run it on your computer
```
npm install
npm run dev        # opens a local preview
npm run build      # production build into dist/
```

## Pages
| Route | Page |
|---|---|
| `#/runs` | Runs (start page) |
| `#/new` | New experiment, step 1: Setup |
| `#/new/models` | Step 2: Choose models |
| `#/new/limits` | Step 3: Set limits |
| `#/new/review` | Step 4: Review |
| `#/run` | Run overview (Run 1 of 3) |
| `#/activity` | Activity |
| `#/feedback` | Feedback loop |
| `#/settings` | Settings |

## Where to edit
- `src/pages/*.jsx`: one file per page. In each, `renderVals()` holds the data and behaviour
  (what happens on each click), and `render()` holds the markup with its styles.
- `src/index.css`: shared hover and focus rules.
- `src/App.jsx` and `src/link.js`: the routes and how links map to them.
- Theme colours used throughout: page `#F2F4F7`, cards `#FFFFFF` with border `#D1D9E0` and 6 px corners,
  text `#1F2328`, secondary text `#59636E`, links `#0969DA`, primary button `#1F883D`.
