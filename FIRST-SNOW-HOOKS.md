# THE FIRST SNOW — art hooks

Event mode is a switch at the foot of the menu ([E], or a click) between the game as it always is and the event's own main screen. The winter event's logic is in `index.html` (search `THE FIRST SNOW`). Everything it draws goes through an `fsArt*` function with a plain stand-in. Write a function with the same name in an art drop and it replaces the stand-in; the logic never draws anything else.

**The art drop is in (7 Dec 2026):** `fs-art.js` beside index.html, a runtime asset like `hl-art.js`, fetched only while the event is live or WOLF IN STITCHES is kept; `FS_ART_VER` is its content hash. It is built from the art kit's files (`fs-art`, `fs-horde`, `fs-room`, `fs-wolf`, `fs-ui`, `fs-twelve`, `fs-haul`) by its `bundle.mjs`: edit those and bundle again, never `fs-art.js` itself. The table below predates THE TWELVE DAYS' bosses and THE HAUL; the full current list is the header of THE FIRST SNOW in index.html. `fsArtRing` is gone: the golden ring is THE TWELVE DAYS' fifth boss, drawn by `fsArtBoss`.

| Hook | Where it draws | What it gets | Return |
| --- | --- | --- | --- |
| `fsArtBody(e, ea)` | world space, each horde body, every frame | the body `e` (below), its alpha `ea` | `true` = drawn (the stand-in returns true) |
| `fsArtFloor(t)` | world, under everything: the snow on a room's floor | `t` = uiTime | — |
| `fsArtTree(x, y, t)` | world, under: THE TWELVE DAYS' pear tree, at the arena's centre | its foot | — |
| `fsArtLights(t)` | world, over: lights along the arena's walls | — | — |
| `fsArtSnow(t, menu)` | screen (CSS px): snow falling over the run, and over the menu when `menu` | — | — |
| `fsArtEventSky(t, lead)` | event mode's screen, first: the night, the aurora, the rift and the giant's eyes behind it | `lead`: who is ahead, -1 (all THE FAITHFUL) to +1 (all THE THAW); the stand-in tints the sky by it | — |
| `fsArtEventGround(t)` | event mode: THE GRID under snow from the horizon (70% down) to the foot, the Legion on the skyline | — | — |
| `fsArtEventCamp(x, y, s, t)` | event mode: the camp from the film, the hulls parked round EMBER, who is the fire | the fire's foot, the screen's scale | — |
| `fsArtEventTitle(x, y, s, t)` | event mode: THE FIRST SNOW, iced | its baseline centre, the scale | — |
| `fsArtToggle(r, eventOn)` | the switch at the foot of the menu, on both faces | its rect; which face is showing | `true` = drawn (else the stand-in) |
| `fsArtWolfSlot(x, y, on, s)` | WOLF IN STITCHES in a pilot row (event mode's, and the ordinary menu's once kept), nose up | its centre, chosen or not, the row's scale | — |
| `fsArtWolfHull()` | hull space, over STITCHES' own hull while the wolf wears no shape | — | — |
| `fsArtPresent(d)`, `fsArtPresentOpen(d)` | the wolf's present on the floor, and as it opens | `d.side`: faithful, thaw or none; `d.col`; `d.t` its clock | — |
| `fsArtCalendarDoor(x, r, hover, t)` | a door of the Christmas calendar (event mode, [P]) | `x.n` its day, `x.star` a CELEBRATION door, `x.ready`, `x.claimed` | — |
| `fsArtPack(kind, r, t, lit)` | a pack standing in rect `r`: `og-y1` or `celebration-y1` | `lit` = some are held | — |
| `fsArtPackOpen(kind, x, y, t, shake)` | the opening, until `FS_PACK_FILM` names the 3D renders (then the film plays, and the cards follow) | `t` seconds in; it bursts at `shake` | — |
| `fsArtLookCard(it, r, t, k)` | a look drawn from a pack, as a card | `it.kind`, `it.n`, `it.r` (rarity); `k` 0→1 as it arrives | — |
| `fsArtQuestRow(q, r, t)` | a quest on event mode's quests screen ([Q]) | `q.n`, `q.d`, `q.have` / `q.target`, `q.open`, `q.opens`, `q.done` | — |

## A horde body, `e`

- `e.type`: `puff`, `leaper`, `prowler`, `crawler`, `mauler` (the film's BRUTE), `stalker`.
- Always: `x, y, r, ang, col` (its blue), `hp, maxHp, flash, elite, t` (seconds alive), `state`.
- `puff`: `fsNest` (a nest: big, still, laying), `fsCling` (riding the hull), `fsHop` (1 at a hop, falling to 0), `fsStun`.
- `leaper`: `state` 1 = the crouch, 2 = in the air, 3 = landed and stunned; `fsZ` = height above the floor while in the air (draw the shadow at `x, y`, the body `fsZ` higher).
- `prowler`: `state` 0 circling, 1 low, about to pounce, 2 the pounce, 3 sliding, open, 4 holding the hull down; `fsRage` once its mate is dead.
- `crawler`: `wob` (its skitter's clock), `fsCalls` (a calling one).
- `mauler`: `state` 1 the wind-up, 2 the charge.
- `stalker`: `fsArm` 0 to 1, how far the reaching arm is out; `state` 3 = reeling; `fsPartridge` = day one's, under the pear tree.

## WOLF IN STITCHES

Event mode's pilot, in STITCHES' slot and open to everyone during the event; in the ordinary game the slot is STITCHES' until the wolf is kept (hold THE TWELVE DAYS to its end flying it). It is STITCHES, wearing the prowler's shape from the start: in that shape the hull draws as the prowler (`fsArtBody` with `e.stitch` set); back in its own body, `fsArtWolfHull` goes over STITCHES' hull.

## The rest

- The film is `first-snow.mp4` beside index.html: the 720p copy (17.4 MB) of THE FIRST SNOW. The 1080p master is over Cloudflare's 25 MiB limit for one file.
- `CUR` holds the currency's name, symbol and colour (a placeholder, GLINT, until it is named).
- Test it locally: `npm run dev -- --var SNOW_ANYTIME:1`, then open `http://localhost:8787/?snow=1` (localhost only: forces the event on).
