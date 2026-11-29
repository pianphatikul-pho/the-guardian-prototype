// Old page file names -> app routes. Anything else ("#", "#models") is left alone.
const ROUTES = {
  "Runs.dc.html": "#/runs",
  "Main.dc.html": "#/new",
  "Models.dc.html": "#/new/models",
  "Limits.dc.html": "#/new/limits",
  "Review.dc.html": "#/new/review",
  "Overview.dc.html": "#/run",
  "Activity.dc.html": "#/activity",
  "Feedback.dc.html": "#/feedback",
  "Settings.dc.html": "#/settings"
};

export const link = (href) => ROUTES[href] || href;
