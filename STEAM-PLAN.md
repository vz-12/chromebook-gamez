# VOIDRUNNER on Steam: the full port

**Status:** proposal for review (9 Dec 2026). Nothing is built yet. The
user's answers of the same day are folded in:
- Patreon is gone from the Steam game.
- The 3D hulls exist.
- The profile shows a hull and a pilot you can turn, and pilots get
  customization.
- The ship in flight becomes a small 3D render.

And then:
- The game launches on Windows and macOS (and Linux, for the Steam Deck).
- The user commits the 3D models when the work reaches them.
- Profiles are shared between the web and Steam.

The decisions still open are at the end (§13).

The brief (the user, 9 Dec 2026): "With the steam release being the next
thing on our radar it's time to take our browser game and make it more pc
ready, this will probably require us to rebuild the game almost entirely
(code wise) ... (no, web view is not an option) this rebuild will help us
reach higher specs and better game design in general since we're not working
with a volatile browser." Then: "pick what's best for us, the web keeps
running, steam is ... the early access that has the 3d customization ahead of
time and will get other important updates first in the future too. I want to
launch it as a full port with the 3d customization that we promised. It will
be 5 dollars on steam but free to play on the browser but with low priority
for large updates."

---

## 1. What we are making

| | Steam | The web |
| --- | --- | --- |
| Price | $4.99 | free |
| The game | all of it, ported: every pilot, sector, boss, finale, mode and look | the game as it is today |
| 3D (§6): THE GARAGE, the profile's hull and pilot, pilot customization, the hull in flight | at launch | THE GARAGE and the profile later, free (as the menu already promises); flight stays 2D |
| Updates | first | large updates later, on a lower priority |
| Platforms | Windows, macOS, Linux (Steam Deck) | any browser |
| Code | a new codebase (this plan) | this repo, as now |

- **A full release, not Steam's Early Access label.** It is a complete game.
  "Steam first" means Steam gets updates first, not that it is unfinished.
- **What the two share:** the server in this repo. That covers accounts and
  the profile (§8), looks, VOID CREDITS, packs, titles, awards, surveys and
  bug reports.
- **What they don't share:**
  - Co-op and PvP between them: two engines cannot play one lockstep game.
  - The boards: the two games score under different rules.
  - Records, statistics and settings. The progress both games mean the
    same way is shared (§8).
  - Patreon: the Steam game has none of it (§7).

The promise this plan keeps is on the menu today. HANGAR's GARAGE door says
"Each pilot's looks in 3D. Open on Steam first, and free on the web later."
The user, 9 Dec 2026, takes it further: "I'm actually hoping to have the
profile page start showing off a rotateable hull and pilot (we'll add pilot
customization along with the 3d things) and maybe even replace the 2d render
in game by a top down or slightly angled 3d render that's sized down. that
would allow for high detail".

---

## 2. The technology: Godot 4, in C#

**The pick:** the Godot 4 engine, with every line of code in C#. Shaders are
in Godot's shading language.

**Why Godot:**
- **Free, for good.** It is MIT-licensed: no royalties, seat fees or revenue
  thresholds, which matters on a $4.99 game.
- **The whole project is text.** Scenes, resources, shaders and code are all
  plain files, so every change is a readable diff. Most of VOIDRUNNER is
  written in sessions like this one, which see the repo and not an editor.
  Unity's scenes and prefabs, by contrast, are GUID-linked files that in
  practice need its editor.
- **It builds and tests headless on Linux.** Exports for Windows, Linux and
  macOS run from the command line, so CI and cloud sessions can build all of
  them.
- **Windows, macOS and Linux from one project** (the user, 9 Dec 2026: "We
  actually do need to make sure both mac os and windows can run the game").
  - Godot exports for Intel and Apple Silicon Macs, and can sign and
    notarize a Mac build from Linux (`rcodesign`), so CI does not need a
    Mac to make one.
  - The Steam Deck runs the Linux build directly, with no Proton layer.
- **2D and 3D in one engine.** The arena is drawn on the GPU (shaders, GPU
  particles, HDR glow). THE GARAGE is real 3D: glTF models and PBR
  materials.
- **A real UI system.** Themes and focus navigation make the menus
  controller-first, which Steam Deck Verified requires.
- **Steam.** Steamworks.NET, a thin C# wrapper of Valve's SDK (MIT, on
  NuGet).

**The versions (9 Dec 2026):**
- **Godot 4.7.2,** the latest stable release.
- **.NET 10,** the current long-term-support release. .NET 8, which Godot's
  own library targets, went out of support in November 2026; .NET 10 runs it.

**Why C#:**
- **One statically typed language for everything:** the simulation, the
  presentation, the tools, the tests and the balance simulator. Many of
  today's bug notes in `index.html` are untyped globals going wrong; a
  compiler catches those.
- **Fast enough to stop worrying.** Thousands of bullets a step is easy.
- **The simulation runs without Godot.** It is a plain .NET library, so the
  determinism tests and the balance simulator run as ordinary console
  programs, as `scripts/balance.mjs` does in Node today.

**What we give up:**
- **Godot cannot yet export a C# project to the web.** This is true as of
  the last version I know of; check before relying on it. So the web stays
  on the JavaScript game. That fits the plan anyway: the web is free and on
  a lower priority, and its players are often on school Chromebooks. A light
  hand-written canvas game serves them better than a 30+ MB engine download.
- **Godot's 3D is plainer than Unreal's or Unity HDRP's.** That is more than
  enough for five hulls on a turntable.

**Alternatives considered:**

| Option | Why not |
| --- | --- |
| Unity (C#) | C# reaches the web, but the work is editor-bound (binary-ish scenes, license activation in CI), and its pricing history is a risk. |
| Unreal (C++) | Built for big 3D games. Heavy for a top-down 2D arena, and slow to iterate in. |
| Our own engine (C++ or Rust with SDL3) | Most control, but months spent building UI, audio, an asset pipeline and a 3D renderer before any VOIDRUNNER is ported. |

---

## 3. How the game is built

**Two halves, kept apart:**

- **`VoidRunner.Sim`** is pure C#, with no Godot in it. It holds the whole
  game: pilots, enemies, bosses, cards, waves, the shop, rites and finales.
  It is:
  - deterministic,
  - headless,
  - able to fly any number of pilots,
  - one object that serializes whole (a snapshot is that object, written
    out).
- **`VoidRunner.Game`** is the Godot project. It handles drawing, sound,
  voice, input, menus and Steam. It reads the simulation and never writes
  to it. The simulation tells it what happened (a hit, a kill, a boss
  phase, a line due) through events, and sounds, particles and voices
  follow from those.

**The determinism rules, as today, made structural:**
- **Steps.** A fixed 60 Hz step. Rendering runs at the monitor's rate
  (144 Hz and up) and interpolates between the last two steps.
- **Randomness.** Seeded random streams for whatever changes the game.
  Cosmetic randomness lives only in `Game`.
- **Input.** Each pilot is read only through its input record, per step.
  This is what lockstep sends and what replays store.
- **Time and screen.** No wall clock and no window size. The run's view
  (today's `runView`) is fixed when the run starts.
- **Maths that agree on every machine.** The simulation uses `double`, with
  only `+ − × ÷` and `Math.Sqrt`, all of which IEEE 754 makes exact.
  `sin`, `cos`, `atan2`, `exp` and `pow` are our own (`SimMath`): .NET's
  call the operating system's maths library, which differs between Windows,
  Linux and macOS. No `float`, no `System.Numerics` vectors, no Godot types
  and no threads in the simulation. A test fails the build if any appear.
- **CI proves it.** The same runs play on Windows, Linux and macOS runners,
  and their fingerprints must match step for step. Lockstep co-op and PvP
  between a Windows PC and a Steam Deck depend on this.

**Systems instead of special cases:**
- **The problem today.** `updatePlayer` asks a dozen named flags before it
  lets a dash happen (`opoNoDash`, `P.rooted`, `P.odScorch`, `roninCutIn`
  and more). The room's slow motion is a chain of ten named checks. Each
  new kit adds another line in the middle of the core.
- **The fix.** The port puts these behind small systems:
  - **Statuses.** Rooted, still, i-frames, slowed, held. Each says what it
    blocks.
  - **Abilities.** The dash, the parry, Z X C V, the awakenings. Each with a
    cost, a cooldown and what it locks.
  - **Card effects** run off events (on hit, on kill, on dash, on wave),
    instead of a field read in the middle of `fireBullet`.
  - **Screens** are states with an owner. Today about thirty strings share
    one `state` variable.

**Tests, ported from `scripts/` with the game:**
- **Determinism:** each scenario plays twice, then again restored from a
  snapshot.
- **Lockstep:** two simulations joined by a fake link with latency, loss and
  a frozen guest.
- **The balance simulator,** with its bot ported from `balance.mjs`.
- **A content test** per system, as `test:unwritten`, `test:v2` and the
  others do today.

**The web game is the reference:**
- **Content is exported, never retyped.** A script here
  (`scripts/export-content.mjs`, through `scripts/lib/game-vm.mjs`) writes
  JSON from the live engine:
  - `CHARS`, `ETYPE`, `BOSSES`, `STAGES` and `ALT_STAGES`;
  - every card's figures, and the codex and the tales' text;
  - the music and voice manifests.
  The port reads that JSON. Card effects are code and are ported by hand,
  against their tests.
- **Balance parity is measured.** `balance.mjs --json` (the JS game) and the
  C# balance simulator fly the same pilots at the same skill. A parity
  report compares, per pilot, sector and boss:
  - minutes a wave,
  - health taken a minute,
  - the pilot's damage a second,
  - boss fight lengths.
  Each port step must stay within tolerance of the reference, or explain why
  it doesn't. That is how we know it plays the same.

**The layout of the new repo:**

```
sim/          VoidRunner.Sim: the game, pure C#
sim.tests/    determinism, lockstep, snapshots, content tests
tools/        the balance simulator, the parity report, the content importer
game/         the Godot project: scenes, shaders, UI, audio, Steam
content/      JSON exported from the web game, the music and voice manifests
assets/       models (glTF), fonts, pictures, music, voice
```

---

## 4. The rules: 2.0 only

- **The Steam game ships VOIDRUNNER 2.0 as the game**
  (`VOIDRUNNER-2-PLAN.md`): a run with an end, THE FRACTURE as a route, ROOT's
  and THE AMALGAM's endings, INFINITE, the builds, the elites. The 1.x loop
  is not ported. INFINITE already keeps the endless game, on the 2.0 curve.
- **This removes `v2On()`** and the second game it gates. That is the
  cheapest design improvement the port has.
- **The rites and modes of their own** keep their own rules, as the 2.0
  audit decided.
- **The Steam boards start fresh,** separate from the web's.

---

## 5. How it looks and sounds (the higher specs)

**The arena keeps its identity, drawn properly:**
- **The pilot's hull is a small 3D model** (§6), the same one THE GARAGE
  shows.
- **Shapes on the GPU.** Enemies are still neon polygons (`ETYPE.sides`),
  now drawn by shaders.
- **Real glow.** HDR glow replaces the stacked strokes and the `'lighter'`
  passes.
- **More effects for less.** GPU particles carry far more sparks, embers and
  debris than the canvas could. The floor takes light from shots,
  explosions and hazards.
- **Post-processing at GPU cost.** Today's bloom, chromatic split, grade,
  grain and scanlines become shader passes costing fractions of a
  millisecond, instead of the up to 4 ms each that the settings panel
  measures now.
- **Only the browser's limits go:**
  - Gone: the 2,000-bullet memory cap, the 40-sound limit, the decoded-music
    guards, lost-canvas recovery.
  - Kept: limits that are design, such as 2.0's hold on enemy fire past 150
    rounds.

**The art is re-authored, not translated:**
- About half of today's `index.html` is drawing: art hooks, cut-ins, kits,
  THE VAGRANT DRAWN, ONE POINT OH's art kit. Canvas calls do not become GPU
  art line by line.
- Each hook becomes a scene, a shader or a particle system, with today's
  hook as its brief and its reference picture.
- The order follows what players see most: the hulls, the enemies, the
  sector bosses, the awakenings, then the set pieces.

**PC settings:**
- window modes: fullscreen, borderless, windowed;
- resolution and render scale;
- vsync and a frame cap, high refresh rates;
- presets, plus each effect on its own;
- rebindable keys and buttons, mouse sensitivity;
- text size.
- **Ultrawide** shows more floor. The run's view stays fixed for the
  simulation, so a wider screen never changes what spawns where.

**Sound:**
- **Re-encoding.** Godot's built-in formats are WAV, Ogg Vorbis and MP3, not
  Opus. The studio (`studio/`) renders the score again as Vorbis from its
  own source, rather than re-encoding the Opus files, to avoid a second
  lossy step. The voice lines are re-encoded from their masters, or from
  the Opus files if the masters are gone.
- **The music scheduler ports as it is.** Pieces start on bar lines and ring
  on under the next. It needs sample-accurate starts, which ordinary Godot
  players don't give, so it becomes our own mixer: a C# stream that decodes
  and mixes the pieces itself. Spike it in phase 0.
- **The synthesized effects** are rendered to samples for the port (an
  `OfflineAudioContext` in headless Chromium can play the current synth),
  then replaced over time by studio effects.

**The menus** are rebuilt in Godot's UI from the approved design (THE MENU
in `index.html`):
- Controller-first, as Steam Deck Verified requires.
- Legible on the Deck at 1280 × 800.
- Text boxes (the name, bug reports) open Steam's on-screen keyboard.

---

## 6. 3D: the hulls, the pilots, THE GARAGE and the profile

**One set of models and one set of looks, seen in four places:**

| Where | What it shows |
| --- | --- |
| THE GARAGE (HANGAR) | each pilot's hull with every look the player owns. You can turn it, light it, look closely, and wear and pair looks. It replaces the 2D CUSTOMIZE on Steam. |
| The profile (CAREER) | your hull and your pilot side by side, turned by mouse drag or the right stick, turning slowly by itself when left alone, in what you wear. Anyone's profile opened from the boards, or after co-op or PvP, shows theirs. |
| In flight | the hull, small, seen from above (see "The hull in flight", below) |
| Co-op and PvP | the other player's hull in their looks, from the hello's wire as now |

**The models:**
- **The hulls exist** (the user, 9 Dec 2026), outside this repo. The user
  commits them when the work reaches them. They come in as glTF, which
  Blender exports directly, with:
  - full detail for THE GARAGE and the profile, and a lighter version for
    flight;
  - named attachment points: the engines (trails, flames), the wings
    (decals), the muzzle and EMBER's lance emitter, and wherever a kit
    attaches (OVERDRIVE's vanes, SUPERUSER's mane, RONIN's blade);
  - a scale in the simulation's units: the hull's hitbox is 13
    (`P.r`), and the model is sized to it.
- **Until a model arrives, a stand-in is used.** Today's outline of the
  hull (`hullPath`) is extruded into a simple solid. That is enough to build
  and judge the camera, the tilt, the rim and the core dot in phase 1. The
  real model replaces it when it is committed, with no other change.
- **The pilots** are the people in the cockpits: the five on the menu's
  carousel (`menu/pilot_*.webp`). The profile needs each one as a posed
  model; an idle animation needs a rig as well, which is optional.
  Whether these models exist is a question (§13).

**The looks:**
- **Hull looks:** all 252 of today's (238 skins, 8 decals, 6 trails, from
  `ship-art.js`). Runner has 67, EMBER 61, THE HACKER 62, THE VAGRANT 61 and
  STITCHES 1.
  - **The skins are already 3D-shaped data.** Each has a material spec:
    base colour, roughness, metal, clear coat, grime, panelling, a pattern,
    secondary and accent colours, a glow. The 200 OG rows add palettes and
    a collection's design. So **one hull shader, driven by the catalog,
    draws all 238**, instead of 238 sets of textures. A new skin is a row
    of data, as it is now.
  - **Decals** are projected onto the wings.
  - **Trails** are particle ribbons from the engines.
  - **The source** is the pack kit on your machine
    (`C:/voidrunner-xmas/packs/game`: `catalog.py`, `sk2d.js`,
    `decals2d.json`).
  - Each look in 3D is checked against its 2D picture (`ship-looks/`).
- **Pilot looks (new):**
  - **The catalog.** They are new kinds of look in the shared catalog
    (`src/looks.js`, `src/pack-items.js`), owned by the account like any
    look. So packs, quests, events and the aftermarket can carry them, and
    an account linked on both games owns them on both.
  - **The slots:** proposed as a helmet, a visor, a suit, a patch on the
    shoulder, and the suit's colours. They are the user's to settle (§13).
  - **On the web,** until it has 3D, a pilot look shows as its picture (a
    render), the way pack looks show today.
- **The server** adds to a public profile (`src/profiles.js`, `publicLook`)
  what the player wears on each hull and on each pilot, so another
  player's profile can be drawn in 3D. It sends ids only, as it does for
  banners and pictures.

**The hull in flight:**
- **The simulation does not change.** The arena stays a flat 2D world and
  the hitbox stays a circle of 13. Only the drawing is 3D.
- **The camera is straight down and orthographic.** The arena is a 3D scene
  whose floor is the simulation's plane. Every distance on screen is the
  simulation's distance, and the mouse aims at exactly the point it is
  over. Enemies, rounds and effects stay flat neon on that plane, lit by
  the scene.
- **"Slightly angled" can be done two ways.** The vertical slice builds
  both:
  1. **The hull tilts, the camera doesn't** (recommended). The model is
     pitched toward the viewer (about 15–25°) and banks into turns, showing
     its top and a side. The playfield reads exactly as it does now.
  2. **The camera tilts** a few degrees, with perspective. Everything gets
     depth, but the far side of the arena looks shorter than the near side,
     which changes how dodging reads, and in PvP each side would see the
     arena differently.
- **Readability comes first.** The detail must not cost the reads the 2D
  ship gives:
  - a neon rim in the pilot's colour, so the hull stands out against any
    floor, as the outline does now;
  - the hurt flash, the i-frame blink, the downed wreck and the dash's
    afterimages, all kept and done on the model (afterimages as fading
    copies of it);
  - a small core dot showing the hitbox, since a detailed model is bigger
    than its hitbox, the way bullet-hell games show it. It appears when the
    screen is busy, with a setting for always or never;
  - antialiasing, so thin parts don't shimmer at about 40 pixels across.
- **Where the detail pays off:** up close. The camera already comes in for
  RONIN's executions, THE VAGRANT's duel, the cut-ins and THE AMALGAM's
  assembly, and those moments can come closer still.
- **Everything drawn on the hull today needs a 3D form:**
  - EMBER's emitter, lit by its charge;
  - FORGE LEDGER's plates and the shields;
  - OVERDRIVE's vanes and fusion aura;
  - SUPERUSER's mane, RONIN's stance and IMAGO's molt;
  - STITCHES' borrowed shapes.
  The awakened forms are part of phase 3, each as attachments or a model
  of its own.
- **Cost:** two to four hulls on screen (co-op, PvP), each a few thousand
  triangles, is nothing for a Deck.

**On the web, later:**
- **THE GARAGE and the profile:** the same glTF models with the hull shader
  ported to three.js, or turntables rendered from Godot.
- **Flight stays 2D on the web.** A new hull look made for 3D then also
  needs a 2D drawing, or the web's ship becomes sprites rendered from the
  3D models (a set of angles per look). We decide when the web's turn
  comes.

---

## 7. Steam

| Steam | Replaces | Notes |
| --- | --- | --- |
| Sign-in | the name and password | The game gets a ticket from Steam (`GetAuthTicketForWebApi`) and the Worker checks it with Steam's Web API (`AuthenticateUserTicket`). A Steam player is an account like any other (§8). |
| Steam Cloud | the account's save copy | The save syncs across the player's own machines with no server. |
| Achievements | ACHIEVEMENTS | The goals in `ACHIEVEMENTS` (24) become Steam achievements, each with two icons. |
| Lobbies and friend invites | room codes, `/api/room` | Joining a friend comes from the Steam overlay or friends list. |
| Networking Sockets, over Steam's relays | WebRTC and Cloudflare TURN | NAT traversal is done, and the relay bill goes. The lockstep protocol and its safety net are unchanged. |
| Rich presence | — | "THE VAULT, wave 18, as EMBER" on the friends list. |
| The overlay's browser | opening a page | THE DOOR's address and the leaderboard page. |
| Steam Input | GAMEPAD | A default controller layout for the Deck. |
| The on-screen keyboard | the browser's text box | For the name and bug reports. |
| Steam Playtest | the 2.0 beta's opt-in | A free side app for testers before launch. |

**The boards and PvP stay on our server:**
- **Boards** keep the `/leaderboard/` page, with a STEAM board beside the
  web's, every row checked against a Steam ticket.
- **PvP** keeps its queue, referee, ladder and bots on the PvP Worker.
  Steam only carries the match's traffic. The Steam ladder is its own:
  Steam players meet Steam players. Bots fill the queue while it is thin,
  as they do now.

**Money:**
- $4.99, with regional prices from Steam's suggestions.
- **No ads** in the Steam game: no banner, and no PvP ad bonus.
- **VOID CREDITS stay earned-only,** as they are today; the exchange is
  still "a preview until a legal check". If credits are ever sold on Steam,
  that has to go through Steam's own payments (microtransactions), never
  our own.
- **No Patreon** (the user, 9 Dec 2026: "We can remove the patron things
  entirely on the steam version"). The Steam game has no link to Patreon,
  no supporter section in the STORE, and no SUPPORTER looks. The looks gated
  by the `supporter` perk (`src/looks.js`) are never offered or shown there,
  even to a linked account that holds them on the web. This also settles
  Steam's rule against unlocking things in a game through an outside
  payment. Patreon goes on as it is on the web.

**Hidden content (THE VAULT):**
- The Steam game downloads and runs no code. Outside pilots, rooms, the
  intro and the film ship inside the build, encrypted, and the server hands
  the key only to accounts holding the perk (`vault:<id>`), as `/api/vault`
  hands out code today.
- Anything shipped can be dug out of a build by someone determined. A
  private repo (§13) at least keeps it out of public view.

**ONE POINT OH** boots the first build (August 2026) in a frame on the web.
On Steam, the first build is remade inside the new engine as its own flat,
unlit renderer, which is what his fight is about anyway: "the two renderers".
The original is about 150 KB (`onepointoh/first.html`), a small port.

**What changes on the server (this repo):**
- `/api/steam/auth`: a Steam ticket in, a session out. Plus an
  `account_steam` table: a Steam id per account.
- A publisher Web API key as a Worker secret, `STEAM_WEB_API_KEY`.
- A `platform` column on boards and filed runs.
- Linking an existing web account to Steam (§8).

---

## 8. Accounts and the shared profile

The user, 9 Dec 2026: "yes we can share profiles between web and steam".

- **One account, both games.** Signing in with Steam finds or makes an
  account. A player who already has a web account links it once, with its
  name and password. From then on, Steam sign-in is that account.
- **What the server holds is shared:**
  - looks (hull and pilot), VOID CREDITS, packs, titles, awards, podiums;
  - the public profile page.
  SUPPORTER looks stay on the web (§7).
- **The progress both games mean the same way is shared too, both ways.**
  It goes through the account's save (`/api/account/save`), by the rules
  `Save.merge` already uses between two devices: an unlock stays unlocked,
  a codex entry or a page once seen stays seen, and a story mark once set
  stays set. That covers:
  - the pilots unlocked and awakened, and STITCHES' pieces;
  - the codex and the tales;
  - the story so far: THE FRACTURE and the deep floor, the library, THE
    UNWRITTEN, THE AMALGAM, ROOT, THE FOUNDER, ONE POINT OH (the marks in
    `RUN_FLAGS` and their neighbours);
  - the challenges cleared, and the seasonal events' progress (`hl`, `fs`).

  So a pilot unlocked on Steam is unlocked on the web, and the other way
  round. Goals already done on the web count as Steam achievements as soon
  as the account is linked: they are read off the record, as ACHIEVEMENTS
  are today.
- **Each game keeps to itself:**
  - records and statistics, which are scored under different rules (and
    the boards are separate);
  - settings, graphics and controls;
  - a run in progress, and the day's counters.
  The Steam game keeps these in its own save, in Steam Cloud.
- **How, with no change to the web game:**
  - The Steam game reads the account's save and merges the shared fields
    into its own, by the same rules as `Save.merge`, ported field for field.
  - It writes them back by compare-and-swap, as the web already does.
  - The shared fields are one list in the Steam game. A test runs the web's
    `Save.merge` (in Node, through the game's VM) and the C# merge on the
    same saves, and fails if they disagree.
  - A field joins the list only while both games mean the same thing by it.
  - The web's merge rebuilds a save from `Save.blank()` and drops fields it
    does not know, so nothing that only the Steam game has can live in the
    shared save. That is why Steam-only progress stays in Steam Cloud, and
    looks live on the server.
- **Never shared:** co-op, PvP and the boards.

---

## 9. The order of work

Each phase ends at something that can be played and measured. Dates come
after phase 1: the vertical slice is what tells us the real pace.

| Phase | What | Done when |
| --- | --- | --- |
| **0. Foundations** | the new repo; Godot and C# set up; CI exporting Windows, Linux and macOS headless; Steamworks starting (test app 480 until ours exists); `VoidRunner.Sim`'s skeleton: step, seeded streams, input records, `SimMath`, snapshots, **two pilots from the first day**; `export-content.mjs`; the music mixer spike | a ship flies an empty arena on a Windows PC, a Mac and a Deck, by keyboard and controller; the Mac build is signed and notarized; the fingerprint matches on all three systems |
| **1. The vertical slice** | VOIDRUNNER (the pilot), THE GRID's five waves and its enemies, THE WARDEN, levels and cards, the shop, the HUD, death and the run report, music, voice and effects, the new look; **VOIDRUNNER's hull in 3D in flight** (the stand-in until its model is committed, §6), with its rim, core dot and flashes, the hull tilting and the camera tilting both built (§6) | a fun five minutes at 60 fps on a Deck; the hull reads at a glance in a full wave; the angle chosen; the parity report is green for sector 1; **the store page can go up** |
| **2. The run** | all five sectors and their enemies; the sector bosses and elites; all 119 cards, fusions, doctrines and the 2.0 builds; the shop's caps; 2.0's score, THE WAY OUT and INFINITE; the other four pilots' base kits | a whole 2.0 run with each pilot; the parity report is green against the 2.0 plan's targets (§11 there) |
| **3. Depth** (the largest) | THE FRACTURE and the deep floor; the awakenings (IMAGO, OVERDRIVE, SUPERUSER, RONIN, STITCHES' shapes), with their 3D forms on the hull; the rites; the library, THE KEEPER, THE UNWRITTEN, THE AMALGAM, ROOT, THE FOUNDER and his tribunal, ONE POINT OH (and the first build); the planetarium; the codex and the tales; the daily, the rush, challenges and freeplay | every finale beaten by the bot, as the web's tests do; the achievements reachable |
| **4. Together** | Steam sign-in and linking; the shared profile (§8); Steam Cloud; the boards; co-op (lobbies, invites, Steam networking, the safety net); PvP; ON AIR, THE DOOR and FROM ABOVE; surveys and bug reports | two Steam accounts finish a co-op run across a Mac and a Deck; a PvP match is rated; a pilot unlocked on Steam is unlocked on the web |
| **5. 3D: hulls, pilots and looks** (alongside 2–4) | the five hulls and five pilots in glTF; the hull shader drawing every skin from the catalog; decals and trails; pilot customization (its slots, its kinds in the shared catalog, a first set of pilot looks); THE GARAGE; the profile's stage, yours and anyone's; packs, RECENT and the aftermarket | every one of the 252 hull looks in 3D, checked against its 2D picture; the profile turns your hull and pilot, and shows another player's in theirs |
| **6. Launch** | the checklist (§10); a Playtest round; fixes | released |

- **The 3D work runs in parallel.** It is mostly models, shaders and
  scenes, so it can be built while phases 2–4 port the game. The exception
  is VOIDRUNNER's hull, which phase 1 needs in flight; the other four hulls
  follow as their pilots arrive in phase 2.
- **Seasonal events port when they next come round.** ALL HALLOWS in October,
  THE FIRST SNOW and THE TWELVE DAYS in December, built from their web
  versions.

---

## 10. The Steam checklist

- **Steamworks:** a partner account, with tax and bank details. The app fee
  is $100, paid back after $1,000 of sales.
- **Timing:**
  - Release comes at least 30 days after paying the fee.
  - The store page must be public as "coming soon" for at least two weeks
    before release.
  - Valve reviews the store page and the build, each taking a few days.
  - **Put the page up as early as phase 1:** wishlists drive launch
    visibility.
- **The store page:**
  - capsule art in Steam's sizes;
  - screenshots;
  - a trailer. The replay page's capture mode, rebuilt, records it.
  - a description.
- **The content rating questionnaire.**
- **Builds:** Windows, macOS and Linux, as depots.
- **macOS:** the Apple Developer Program ($99 a year), to sign and notarize
  the Mac build.
- **System requirements** for each platform on the store page, measured on
  real machines in phase 1.
- **Steam setup:** Steam Cloud's paths, the achievements and their icons,
  and the Steam Input default layout.
- **The Deck compatibility review** (aim for Verified):
  - controller everywhere;
  - text legible at 1280 × 800;
  - the on-screen keyboard;
  - no launcher.
- **Price:** $4.99. **A full release.**

---

## 11. The web, meanwhile

- **During the port, the web holds still** (the user, 9 Dec 2026: "there
  won't be any major updates to the web version, only bug fixes"). Every
  new web feature would be one more thing the port has to catch, and a port
  that chases a moving game does not finish.
- **After launch:**
  - New things land on Steam first.
  - The web gets them in batches, on a lower priority, ported back into
    `index.html`, as the user decided.
  - THE GARAGE and the 3D profile come to the web free, later. Flight
    stays 2D there (§6).
  - The web's boards, co-op and PvP stay its own.

---

## 12. Risks

| Risk | What we do |
| --- | --- |
| The art is the bulk of the work | Re-author in order of what players see; the vertical slice sets the bar and the pace. Shaders and particle systems are reused across bosses and kits. |
| Determinism across Windows, Linux and macOS | `SimMath`, the banned-call test, and CI comparing fingerprints on all three from phase 0, before there is much to break. |
| Music timing in Godot | Our own mixer stream, spiked in phase 0. |
| The web moving while we port | Bug fixes only (§11). Each re-export of the content shows what moved. |
| A small PvP population on Steam at first | The queue's bots, as on the web; co-op and solo don't need a crowd. |
| Godot and C# on a platform we haven't tried | Phase 0 exports and runs on every platform before any game is ported. |
| macOS, the most different of the three (Apple Silicon, its graphics, signing) | Phase 0 builds, signs and runs it on a real Mac; CI's determinism test runs on Apple Silicon from the start. |
| A small, detailed 3D hull reads worse in a crowd than the flat neon one | The rim, the core dot and the flashes (§6); phase 1 judges it by eye in a full wave, beside the 2D ship. |
| Pilot customization is new design and new art | Settle its slots early (§13); make pilot looks data on a few materials where possible, as the hull skins are, so a new look is a row and not a model. |

---

## 13. Decisions

**Decided (the user, 9 Dec 2026):**
- **No Patreon on Steam** (§7).
- **The hulls exist,** and the user commits them when the work reaches them
  (§6).
- **The profile shows a hull and a pilot you can turn,** and pilots get
  customization (§6).
- **The hull in flight is 3D,** top-down or slightly angled, sized down
  (§6).
- **Windows and macOS at launch,** and Linux for the Steam Deck (§2, §10).
- **Profiles are shared** between the web and Steam (§8).
- **A private repo for the Steam game,** `voidrunner-steam`. The server stays
  in this public repo, which both games use.
- **The web gets bug fixes only** during the port (§11).

**Still open:**
1. **Machines to test on.** CI can build and test every platform, but only
   real machines tell how it plays and looks. We need a Windows PC, a Mac
   (Apple Silicon) and a Steam Deck, or a way to borrow them.
2. **Pilot customization's slots.** Proposed: a helmet, a visor, a suit, a
   patch on the shoulder, and the suit's colours. Needed by phase 5.
3. **The angle in flight.** *Recommended:* the hull tilts and the camera
   stays straight down. The vertical slice builds both, and you choose by
   eye.

---

## 14. Where it is

**Phase 0, begun 9 Dec 2026,** in `voidrunner-steam`:
- **`VoidRunner.Sim`:**
  - `SimMath` (fdlibm's `sin`, `cos`, `atan2`, `exp`, `log`, `pow`);
  - `SimRng` (the web's `simRand`, exactly);
  - the input record;
  - `World` with any number of pilots;
  - snapshots and fingerprints.
  Ported so far: movement, the dash, the gun and the rounds in the air.
- **22 tests:**
  - SimMath's accuracy;
  - the stream against the web's;
  - determinism, and a run taken over from a snapshot;
  - every field surviving a snapshot (by reflection);
  - the golden runs;
  - the rules, read from the compiled code: no float, no System.Math
    transcendental, no Random, clock, threads, Numerics or Godot.
- **The Godot project:** a ship flies an empty arena, by keyboard, mouse and
  controller; Steam starts as test app 480 or the game plays offline.
- **CI:** tests on Windows, Linux and macOS; Godot exports of all three.
- **Content:** exported here by `scripts/export-content.mjs`
  (`npm run export:content -- --out DIR`).

**Still to do in phase 0:**
- a first CI run on all three systems;
- Godot's exports checked on real machines;
- Steam with the SDK's library;
- the music mixer spike;
- signing and notarizing the Mac build.
