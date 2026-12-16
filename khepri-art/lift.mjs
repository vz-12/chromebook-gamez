#!/usr/bin/env node
/* Lifts KHEPRI: THE FUSION's art into index.html (khepri-art/README.md):
     node khepri-art/lift.mjs           check: lifts it in memory, writes nothing
     node khepri-art/lift.mjs --write   puts it into index.html
   fusion.js goes in whole, between its two markers, at the end of the
   KHEPRI: THE FUSION block (after KH_STAND, which it falls back to). Lifting
   again replaces it. The page's scripts must still parse, and every kha*
   the art calls must be defined in it. index.html keeps its CRLF. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const file = path.join(root, 'index.html'), write = process.argv.includes('--write');
const fail = m => { console.error('lift: ' + m + ' (nothing written)'); process.exit(1); };

let html = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const art = fs.readFileSync(path.join(here, 'fusion.js'), 'utf8').replace(/\r\n/g, '\n').trimEnd() + '\n';
const BEGIN = "/* ======== KHEPRI: THE FUSION's art: lifted from khepri-art/fusion.js by khepri-art/lift.mjs. Edit it there, never here. ======== */\n";
const END = "/* ======== end of KHEPRI: THE FUSION's art ======== */\n";
const block = BEGIN + art + END;

const at = html.indexOf(BEGIN);
if (at >= 0) {
  const e = html.indexOf(END, at);
  if (e < 0) fail('the art\'s start marker is there but not its end');
  html = html.slice(0, at) + block + html.slice(e + END.length);
} else {
  const anchor = '/* ======================= end of KHEPRI: THE FUSION ======================= */\n';
  if (html.split(anchor).length - 1 !== 1) fail('the end of KHEPRI: THE FUSION is not where it was');
  if (html.indexOf('const KH_STAND = {') < 0 || html.indexOf('const KH_STAND = {') > html.indexOf(anchor)) fail('KH_STAND is not before the block\'s end');
  html = html.replace(anchor, block + anchor);
}

// the scripts must still parse
const scripts = [...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(s => s.trim());
for (const [i, s] of scripts.entries()) {
  try { new Function(s); } catch (e) { fail(`script ${i + 1} no longer parses: ${e.message}`); }
}
// every kha* the art calls is defined in it, and nothing else in the page uses the names
const calls = new Set([...art.matchAll(/\bkha[A-Z]\w*(?=\()/g)].map(m => m[0]));
const defs = new Set([...art.matchAll(/(?:function |const )(kha[A-Z]\w*)/g)].map(m => m[1]));
const missing = [...calls].filter(c => !defs.has(c));
if (missing.length) fail('called but never defined: ' + missing.join(', '));
const outside = html.slice(0, html.indexOf(BEGIN)) + html.slice(html.indexOf(END) + END.length);
const clash = [...defs, 'KHA'].filter(n => new RegExp('(?:function |const |let |var )' + n + '\\b').test(outside));
if (clash.length) fail('already defined elsewhere in index.html: ' + clash.join(', '));

if (write) fs.writeFileSync(file, html.replace(/\n/g, '\r\n'));
console.log(`lift: the art ${at >= 0 ? 'replaced' : 'added'} (${block.split('\n').length} lines), ${scripts.length} scripts parse, ${defs.size} kha* defined${write ? '; written' : '; checked only'}`);
