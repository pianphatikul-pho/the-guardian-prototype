// Theme colours and fonts from CLAUDE.md. styles.css mirrors these as CSS variables.
export const C = {
  page: '#F2F4F7',
  card: '#FFFFFF',
  subtle: '#F6F8FA',
  border: '#D1D9E0',
  borderMuted: '#EBEEF1',
  text: '#1F2328',
  muted: '#59636E',
  link: '#0969DA',
  primary: '#1F883D',
  primaryDisabled: '#94D3A2',
  success: '#1A7F37',
  attention: '#9A6700',
  danger: '#D1242F',
  neutral: '#8C959F',
  // team colours
  red: '#CF222E',
  blue: '#0969DA',
  validation: '#1A7F37',
  system: '#8C959F',
};

export const TEAM = {
  red: { key: 'red', name: 'Red team', dot: C.red, role: 'Finds vulnerabilities' },
  blue: { key: 'blue', name: 'Blue team', dot: C.blue, role: 'Writes fixes' },
  validation: { key: 'validation', name: 'Validation team', dot: C.validation, role: 'Re-tests fixes' },
  system: { key: 'system', name: 'System', dot: C.system, role: '' },
  you: { key: 'you', name: 'You', dot: C.neutral, role: '' },
};
export const TEAMS = ['red', 'blue', 'validation'];

// Label tones: [text colour, border colour]
export const TONE = {
  default: ['#59636E', '#D1D9E0'],
  success: ['#1A7F37', '#4AC26B'],
  attention: ['#9A6700', '#D4A72C'],
  danger: ['#D1242F', '#FF8182'],
  accent: ['#0969DA', '#54AEFF'],
};

export const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif";
export const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";
