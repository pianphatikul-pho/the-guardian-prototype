// Theme values as CSS variables (defined in styles.css for light and dark mode).
// Apple system colours: red team = systemRed, blue team = systemBlue, validation team = systemGreen.
export const C = {
  label: 'var(--label)',
  muted: 'var(--label-2)',
  faint: 'var(--label-3)',
  accent: 'var(--accent)',
  success: 'var(--green-text)',
  attention: 'var(--orange-text)',
  danger: 'var(--red-text)',
  red: 'var(--red)',
  blue: 'var(--blue)',
  validation: 'var(--green)',
  system: 'var(--gray)',
};

export const TEAM = {
  red: { key: 'red', name: 'Red team', dot: C.red, role: 'Finds vulnerabilities' },
  blue: { key: 'blue', name: 'Blue team', dot: C.blue, role: 'Writes fixes' },
  validation: { key: 'validation', name: 'Validation team', dot: C.validation, role: 'Re-tests fixes' },
  system: { key: 'system', name: 'System', dot: C.system, role: '' },
  you: { key: 'you', name: 'You', dot: 'var(--purple)', role: '' },
};
export const TEAMS = ['red', 'blue', 'validation'];

export const MONO = "ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace";
