// Build the ElevenLabs generation batches from lines.mjs (VOICE-PLAN.md).
//
//   node scripts/voice/make.mjs [out.json] [--after earlier.json]
//
// --after leaves out the lines an earlier batch file already holds and
// numbers on from it, so a run can be finished without regenerating.
// One batch is one generation: a run of one voice's lines, each on its own
// line with a blank line between, so the take can be cut back into clips at
// the word timings ElevenLabs returns (cut.py). A block longer than MAX_CHARS
// or MAX_LINES is split. Prints what each batch costs, at ElevenLabs' rate of
// a credit a character a take (tags count), and the total.
import { readFileSync, writeFileSync } from 'node:fs';
import { VOICES, lines } from './lines.mjs';

// ElevenLabs leaves the word timings off a take much past a minute, so a
// batch stays well under that
const MAX_CHARS = 640, MAX_LINES = 26, TAKES = 2;
const args = process.argv.slice(2);
const ai = args.indexOf('--after');
const earlier = ai >= 0 ? JSON.parse(readFileSync(args[ai + 1], 'utf8')) : [];
const done = new Set(earlier.flatMap(B => B.ids));

const all = lines();
const seen = new Set();
for (const L of all) {
  if (seen.has(L.id)) throw new Error('duplicate id ' + L.id);
  seen.add(L.id);
  if (!VOICES[L.who]) throw new Error('no voice for ' + L.id);
}

// group by block, in order
const blocks = [];
for (const L of all) {
  if (done.has(L.id)) continue;
  let b = blocks[blocks.length - 1];
  if (!b || b.name !== L.block || b.who !== L.who) blocks.push(b = { name: L.block, who: L.who, tag: L.tag, lines: [] });
  b.lines.push(L);
}

const batches = [];
for (const b of blocks) {
  const V = VOICES[b.who];
  const head = [V.pre, b.tag].filter(Boolean).join(' ');
  // as few batches as the limits allow, the lines shared evenly between them
  const chars = b.lines.reduce((a, L) => a + L.say.length + 2, head.length);
  const parts = Math.max(Math.ceil(b.lines.length / MAX_LINES), Math.ceil(chars / MAX_CHARS));
  const per = Math.ceil(b.lines.length / parts);
  for (let i = 0; i < b.lines.length; i += per) {
    const run = b.lines.slice(i, i + per);
    // the first line carries the voice's and the block's direction
    const prompt = run.map((L, k) => (k === 0 && head ? head + ' ' : '') + L.say).join('\n\n');
    batches.push({ bid: '', who: b.who, voice: V.voice, block: b.name, prompt,
                   ids: run.map(L => L.id), says: run.map(L => L.say) });
  }
}
batches.forEach((B, i) => { B.bid = 'b' + String(i + 1 + earlier.length).padStart(2, '0'); B.chars = B.prompt.length; });

const total = batches.reduce((a, B) => a + B.chars, 0);
for (const B of batches) console.log(B.bid, B.who.padEnd(9), String(B.ids.length).padStart(3), 'lines', String(B.chars).padStart(5), 'chars ', B.block);
console.log(`${batches.length} batches, ${all.length} lines, ${total} characters, about ${total * TAKES} credits at ${TAKES} takes`);

const out = args[0] && !args[0].startsWith('--') ? args[0] : null;
if (out) {
  writeFileSync(out, JSON.stringify(batches, null, 1));
  // the subtitles, for cut.py's manifest
  writeFileSync(out.replace(/\.json$/, '') + '-subs.json', JSON.stringify(Object.fromEntries(all.map(L => [L.id, L.sub])), null, 0));
}
