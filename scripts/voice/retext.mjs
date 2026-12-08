/* Swap the game's dialogue for the words the voices say (VOICE-PLAN.md).

     node scripts/voice/retext.mjs          report what would change
     node scripts/voice/retext.mjs --write  change index.html

   Every line in lines.mjs with a `now:` names the text index.html shows for
   it today. That text is found inside its string literal (however the
   literal spells an apostrophe or a dash, and across a 'a' + 'b' join) and
   replaced with the line's subtitle, written for the same quotes. A line
   whose text is already its subtitle is left alone; one that cannot be found
   at all is reported and nothing is written. The same words in two tables
   (ROOT's commands are in two) are both changed. */
import fs from 'node:fs';
import { lines, subOf } from './lines.mjs';

const FILE = new URL('../../index.html', import.meta.url);
const write = process.argv.includes('--write');
let src = fs.readFileSync(FILE, 'utf8');

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// one character of the shown text, as a literal might spell it
function charRe(ch) {
  if (ch === '—') return '(?:—|\\\\u2014)';
  if (ch === '’' || ch === "'") return "(?:'|\\\\'|’|\\\\u2019)";
  if (ch === '"') return '(?:"|\\\\")';
  if (ch === '…') return '(?:…|\\\\u2026)';
  return esc(ch);
}
const JOIN = "(?:['\"`]\\s*\\+\\s*['\"`])?";
// every place the text is a whole string literal (a comment quoting it, or a
// longer string with it inside, is not the line)
function find(text) {
  const chars = [...text];
  for (const join of ['', JOIN]) {
    const re = new RegExp(chars.map(charRe).join(join), 'g');
    const hits = [...src.matchAll(re)].filter(h => {
      const q = src[h.index - 1];
      return (q === "'" || q === '"' || q === '`') && src[h.index + h[0].length] === q;
    });
    if (hits.length) return hits;
  }
  return [];
}
// done by hand: the same words stand for another line in the same table
// (opo.since3), or the line is put together in code (hubAsleepLine, out.tut6*)
const BY_HAND = new Set(['opo.since3', 'out.tut6b', 'out.tut6c', 'out.tut6d', 'out.tut6e']);
// what the game shows for a line, where that is not the whole subtitle
function shown(L) {
  const sub = subOf(L.sub || L.say);
  // THE RECORD shows its quote ('Bullet glow.') apart from the remark
  if (L.id.startsWith('opo.rec.')) return sub.replace(/^'[^']*'\s*/, '');
  return sub;
}
function literal(text, q) {
  let t = text.replace(/\\/g, '\\\\');
  if (q === "'") t = t.replace(/'/g, "\\'");
  else if (q === '"') t = t.replace(/"/g, '\\"');
  else t = t.replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  return t;
}

const todo = [], bad = [];
for (const L of lines()) {
  if (!L.now || BY_HAND.has(L.id)) continue;
  const sub = shown(L);
  if (L.now === sub) continue;
  const hits = find(L.now);
  if (!hits.length) {
    if (find(sub).length) continue;          // done already
    bad.push(`${L.id}: not found: ${JSON.stringify(L.now)}`); continue;
  }
  for (const h of hits) todo.push({ id: L.id, at: h.index, len: h[0].length, from: h[0], to: sub });
}
// later first, so earlier positions stay put
todo.sort((a, b) => b.at - a.at);
for (const t of todo) {
  const q = src[t.at - 1];   // a whole literal: its opening quote is just before it
  src = src.slice(0, t.at) + literal(t.to, q) + src.slice(t.at + t.len);
}
for (const t of todo.slice().reverse()) console.log(`${t.id}\n   - ${t.from}\n   + ${t.to}`);
console.log(`${todo.length} to change, ${bad.length} not found`);
for (const b of bad) console.log('  ' + b);
if (write) {
  if (bad.length) { console.log('not written: fix the lines above first'); process.exit(1); }
  fs.writeFileSync(FILE, src);
  console.log('index.html written');
}
