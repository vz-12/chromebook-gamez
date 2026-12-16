# KHEPRI: THE FUSION, the art

The art for the fusion (KHEPRI-FUSION.md). `fusion.js` fills `KH_ART`, the fusion's art hooks. A hook it leaves out, or one
that throws, falls back to its stand-in in `KH_STAND`. `lift.mjs` copies it into index.html (below); `.assetsignore` keeps
this folder off the public site.

| File | What it is |
|---|---|
| `fusion.js` | The art (`KHA`, `kha*`), written to be lifted into index.html after `KH_STAND`. It reads the game only: `P`, `P.kh`, `enemies`, the camera. It keeps its memory in its own bag (`khaG`) and draws with the game's glow sprites, MOTION and the skin's beetle helpers (`btlKh*`, `btlShade`, `btlPlates`). |
| `stage.js` | The board's stages: small worlds that each fly a KHEPRI on the game's own fusion physics, with stand-in bodies, a puppet pilot and the stand-ins a run would have (shake, banners, floating text, the stock bursts). |
| `board.html` | The board page. Add `?focus=moments:hit&t=0.5` (kinds: `moments`, `moves`, `sun`) to show one cell, full size, held at `t` seconds. |
| `lift.mjs` | The lift: `node khepri-art/lift.mjs` checks, `--write` puts the art into index.html. |
| `build.mjs` | `node khepri-art/build.mjs [outDir]` writes `kh-bundle.js` and `board.html` (default `khepri-art/_preview/`, which git ignores). It slices the helpers, MOTION, the fusion's physics and its stand-ins out of index.html, and adds the skin's art from beetle-art/. |

## The hooks

`floor`, `under`, `hull`, `over` and `screen` are new: index.html calls them from the floor pass, at the top of
`khDrawWorld`, in `drawPlayer` before the skin's guard, in the additive pass after FUSION CORE's stars, and in the screen pass
after FUSION CORE's screen. The rest are the fusion's own: `sun`, `chain`, `flung`, `brood`, `wings`, `fuse`, `swallow`, `hud`
and `fx`. The sounds, banners and words in `fx` are the stand-ins' own.

## Rules it keeps

- The sun's disc is a true circle at exactly `s.r`. Speed shows in the trail, the limb and the ghosts, never in a stretch.
- Nothing here touches time or the simulation. Runs are replayed and played in lockstep, so there is no hit pause.
- No `shadowBlur`, no reads of the canvas, particle pools capped.

## Seeing it

Serve the repo locally (`node scripts/testserver.mjs <port>`) and open `/khepri-art/_preview/board.html`.

## Lifting it into the game

```
node khepri-art/lift.mjs           # check: lifts it in memory, writes nothing
node khepri-art/lift.mjs --write   # puts it into index.html
```

It goes in as one block between its two markers, at the end of the KHEPRI: THE FUSION block, after `KH_STAND`. Lifting
again replaces it. Edit `fusion.js` and lift again; never edit the block in index.html. `npm run test:fusion` checks the
lifted art: every hook draws in a run and none throws, the stand-ins still draw with the art taken out, and the run is the
same run.
