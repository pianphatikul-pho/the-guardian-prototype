// Small formatting helpers shared by pages.
export const fmtNum = (n) => Math.round(n || 0).toLocaleString('en-US');
const pad = (n) => String(n).padStart(2, '0');

// "2m 04s", "12m 31s", "1h 05m"
export function fmtDur(ms) {
  const s = Math.max(0, Math.round((ms || 0) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (h > 0) return h + 'h ' + pad(m) + 'm';
  return m + 'm ' + pad(sec) + 's';
}
// "55m", "2h 05m"
export function fmtShort(ms) {
  const m = Math.floor((ms || 0) / 60000);
  if (m >= 60) return Math.floor(m / 60) + 'h ' + pad(m % 60) + 'm';
  return m + 'm';
}
export const fmtClock = (at) => { const d = new Date(at); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtDay(at) {
  const d = new Date(at), now = new Date();
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff === 0) return 'today';
  if (diff === 1) return 'yesterday';
  if (diff === -1) return 'tomorrow';
  return d.getDate() + ' ' + MONTHS[d.getMonth()];
}
export const fmtWhen = (at) => fmtDay(at) + ' at ' + fmtClock(at);
export const fmtPct = (x) => (x == null || isNaN(x) ? '–' : Math.round(x * 100) + '%');
export const fmtCost = (x) => (x == null ? '–' : '$' + (x < 10 ? x.toFixed(2) : Math.round(x).toLocaleString('en-US')));
export const plural = (n, one, many) => n + ' ' + (n === 1 ? one : (many || one + 's'));
export const limitText = (time, unit) => time + (unit === 'hours' ? 'h' : 'm');
export const limitMs = (lim) => (Number(lim.time) || 0) * (lim.unit === 'hours' ? 3600000 : 60000);
