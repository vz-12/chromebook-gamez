/* The SQL behind `npm run bugs` (scripts/bugs.mjs), kept apart so the test
   (scripts/bug-test.mjs) runs exactly what the tool would send, and what it
   prints. The list is the Worker's own query (listQuery in src/bug.js), its
   parameters written in: wrangler takes one plain line, so every value is
   held to a plain form first, and none can carry a double quote or a
   percent sign. */
import { BUG_SCHEMA, listQuery, STATUSES, NOTE_MAX, cleanText, shown } from '../../src/bug.js';

const DAY = 86400000;
const lit = v => typeof v === 'number' ? String(Math.floor(v)) : "'" + String(v).replace(/'/g, "''") + "'";
const fill = (sql, params) => sql.replace(/\?(\d+)/g, (m, i) => lit(params[Number(i) - 1]));
const LINE_SAFE = /^[^"%\u0000-\u001f\u007f]*$/;
const BY = /^[A-Za-z0-9 _.@-]{1,32}$/;

export function idOf(v) {
  const n = Number(String(v || '').replace(/^#/, ''));
  if (!Number.isInteger(n) || n < 1 || n > 1e9) throw new Error(`"${v}" is not a report's number (12, or #12)`);
  return n;
}
const sinceOf = (days, now) => { const d = Math.floor(Number(days)); return d > 0 ? now - Math.min(d, 3650) * DAY : 0; };

// the reports: one status (or all), the last `days` (0: all), the words in `find`
export function listSql({ status = 'open', days = 0, find = '', limit = 50, now = Date.now() } = {}) {
  if (status !== 'all' && !STATUSES.includes(status)) throw new Error(`"${status}" is not one of ${STATUSES.join(', ')} or all`);
  if (find && (!LINE_SAFE.test(find) || find.length > 80)) throw new Error('the words to find: up to 80, and no double quote or percent sign');
  const Q = listQuery({ status, since: sinceOf(days, now), q: find, limit });
  return `${BUG_SCHEMA}\n${fill(Q.sql, Q.params)};`;
}
// how many stand at each status, in the same window
export function countsSql({ days = 0, now = Date.now() } = {}) {
  return `${BUG_SCHEMA}\nSELECT status, COUNT(*) AS n FROM bug_reports WHERE at >= ${sinceOf(days, now)} GROUP BY status;`;
}
export const oneSql = id => `${BUG_SCHEMA}\nSELECT * FROM bug_reports WHERE id = ${idOf(id)};`;

/* A report marked (open, fixed, wontfix or dupe) and/or its note changed,
   as the page does it: `by` stands where the page puts the admin's name. */
export function markSql(id, { status, note, by = 'npm run bugs', now = Date.now() } = {}) {
  const n = idOf(id), sets = [];
  if (status !== undefined) {
    if (!STATUSES.includes(status)) throw new Error(`"${status}" is not one of ${STATUSES.join(', ')}`);
    if (!BY.test(by)) throw new Error(`"${by}" is not a plain name`);
    sets.push(`status = ${lit(status)}`, `done_at = ${Math.floor(now)}`, `done_by = ${lit(by)}`);
  }
  if (note !== undefined) {
    const t = cleanText(String(note)).slice(0, NOTE_MAX).replace(/\n/g, ' ');
    if (!LINE_SAFE.test(t)) throw new Error('a note cannot hold a double quote or a percent sign here (the page takes them)');
    sets.push(`note = ${lit(t)}`);
  }
  if (!sets.length) throw new Error('nothing to change');
  return `${BUG_SCHEMA}\nUPDATE bug_reports SET ${sets.join(', ')} WHERE id = ${n};\nSELECT * FROM bug_reports WHERE id = ${n};`;
}
export const deleteSql = id => `${BUG_SCHEMA}\nDELETE FROM bug_reports WHERE id = ${idOf(id)};`;

/* ------------------------------ what is printed ------------------------------ */
const NAME = { open: 'OPEN', fixed: 'FIXED', wontfix: "WON'T FIX", dupe: 'DUPLICATE' };
const utc = t => new Date(t).toISOString().replace('T', ' ').slice(0, 16);
function whereOf(r) {
  const c = r.ctx || {};
  return [r.pilot && r.pilot.toUpperCase(), r.mode, r.sector, c.wave ? 'wave ' + c.wave : '', c.boss,
          r.ver ? 'v' + r.ver + (r.beta ? ' beta' : '') : '', r.device].filter(Boolean).join(' · ');
}
// a report on one line
export function line(row) {
  const r = row.ctx && typeof row.ctx === 'object' ? row : shown(row);
  const said = r.text.replace(/\s+/g, ' ');
  return ('#' + r.id).padEnd(7) + (NAME[r.status] || r.status).padEnd(11) + r.kind.padEnd(10) + utc(r.at) + '  '
    + (whereOf(r) || '-') + '\n       ' + (said.length > 100 ? said.slice(0, 100) + '…' : said);
}
// a report whole
export function detail(row) {
  const r = row.ctx && typeof row.ctx === 'object' ? row : shown(row), c = r.ctx || {};
  const out = ['#' + r.id + '  ' + (NAME[r.status] || r.status) + '  ' + r.kind + '  ' + utc(r.at) + ' UTC  player ' + r.who.slice(0, 6)
               + (c.signedIn ? ' (signed in)' : ' (guest)'), ''];
  for (const l of r.text.split('\n')) out.push('  ' + l);
  out.push('');
  const run = c.run === 'now' ? 'in a run' : c.run === 'last' ? 'after a run' : 'off a run';
  out.push('  where:  ' + [run, whereOf(r), c.level ? 'level ' + c.level : '', c.time ? Math.floor(c.time / 60) + ':' + String(c.time % 60).padStart(2, '0') : '',
                           c.seed ? 'seed ' + c.seed : '', c.coop ? 'co-op' : '', c.hard ? 'escalated' : '', c.died ? 'died' : '',
                           r.screen ? 'sent from ' + r.screen : ''].filter(Boolean).join(' · '));
  out.push('  on:     ' + [c.browser, c.size, c.fps ? c.fps + ' fps' : '', c.fx].filter(Boolean).join(' · '));
  if (c.errors && c.errors.length) { out.push('  errors:'); for (const e of c.errors) out.push('    ' + e); }
  if (r.note) out.push('  note:   ' + r.note);
  if (r.status !== 'open' && r.doneAt) out.push('  marked: ' + (NAME[r.status] || r.status) + ' by ' + (r.doneBy || '?') + ', ' + utc(r.doneAt) + ' UTC');
  return out.join('\n');
}
// the counts' line: 3 open · 1 fixed · ...
export function countsLine(rows) {
  const n = { open: 0, fixed: 0, wontfix: 0, dupe: 0 };
  for (const r of rows || []) if (r.status in n) n[r.status] = r.n;
  return STATUSES.map(s => n[s] + ' ' + NAME[s].toLowerCase()).join(' · ');
}
