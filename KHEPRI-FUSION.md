# KHEPRI: THE FUSION

EMBER's fusion, past OVERDRIVE. KHEPRI was EMBER's signature skin (BEETLE-PLAN.md); this makes him a way to play: a beetle and the sun he rolls, joined by a chain. The code is the `KHEPRI: THE FUSION` block in `index.html` (before OVERDRIVE's art hooks). Test: `npm run test:fusion`; determinism scenario `khepri`.

Shipped to main on 16 Dec 2026, with its art (`khepri-art/`).

## The user's rules (14-15 Dec 2026)

- It is the fusion perfected, unique, and it plays differently (asked for by the player it was made for). The best looking and most complex thing in the game.
- The sun is the weapon. The kit is fluid motion, physics and mobility; the moves change and amplify the sun and the motion.
- The sun always pulls toward KHEPRI. A dash throws it. If it touches him he picks it up.
- A chain and ball, both ends: a sun with more force than he has pulls him after it.
- V: he swallows the sun and a burst of pure fire destroys everything on the map, every boss but ROOT, THE FOUNDER and THE AMALGAM.

## How it plays (first guesses: all numbers are in `KH`)

| | |
|---|---|
| The way in | FUSION CORE (OVERDRIVE's V) ends as always, unless its stars took in `FUSE_TAKE` (20) bodies, a star going up on a boss counting `FUSE_BOSS` (4). Then the fusion holds: a 2.2 s beat with the room held, OVERDRIVE closes, and the hull is KHEPRI for the rest of the run. Only EMBER's player (a profile holding KHEPRI, SECRET_SKINS `ember-gift`, granted by pid in `SKIN_GRANTS`) and dev accounts (`Account.admin`, the account's `dev` perk, which hands over tools and not skins); a KHEPRI written into a save by hand goes at the next sync; never in a duel, co-op or a rite. FREEPLAY: **KHEPRI: FUSE NOW** (dev accounts). |
| Physics | The user, 15 Dec: "make the pull physics and inertia more defined, since it only gets in the way for now, so damage scales with speed, you can conserve energy. I want real-world physics, but exaggerated", then "i just want realistic energy loss, so a clever player can keep a spin alive for longer at a faster speed". Energy goes to the air, the chain's give, its hard end, walls and what it hits; he puts it back (his motion in time with the swing, the trigger leading it, the reel, Z). |
| The beetle | Inertia (`khMove`): an engine of 2200 a second brings him up to his cruise the way he is held and turns him (cancels what goes across), and never brakes what goes his way; the excess over his cruise bleeds at 1.4 a second; let go, he glides (0.9 a second); a wall takes what went into it. Weight 2.0. He braces against the chain (`khBrace`): what it does to his speed, up to 5× his thrust a second, he holds, and only a pull past that moves him. So he is a steady pivot (a pivot does no work: a spin keeps its energy round him) for spins to about 2000, more with Wing Muscle and Heavy Carapace; a throw's snap still drags him. C: weight 0.15 and a third of his engine. |
| The chain | One elastic rope (270 long), two weights. It draws both ends together by 3.9 × the distance (about 700 a second² on a fresh sun at full length), each by its weight, always on, so what the sun spends going out comes back; its give (0.6 a second) takes from what moves along it, never from a spin. Its hard end: a pull against it faster than 250 snaps and comes back at 0.6; slower, it just goes taut. |
| The air | The sun loses 0.12 of its speed a second, plus 0.00018 of it for every px a second it has (the square): at a throw's speed what it lost before, faster more. Walls give back 0.8. |
| Hands | Click held steers the sun toward the cursor, and his jaws are shut: it passes under him (he flies) and keeps its energy. Let go, and he picks it up when it reaches him. Right button held (a pad's left trigger) reels the chain in; a swing reeled in goes round faster. Let go, it runs back out. |
| The dash | Holding the sun, the dash is the throw: 1300 on top of the speed he has (he stays, kicked back 160); at the chain's end it carries him (about 450 px let go). Dashing into it in flight bats it on along the dash, at its own speed or 1350, whichever is more. Otherwise a dash. A throw spends a dash charge. |
| A spin, measured | From 1300 on a taut chain, no hands on it: 886 after 1 s, 393 after 5. Dynamo ×1 holds about 860, ×3 about 1470, ×5 about 1870; a spin build (Dynamo 5, Polished Sun 4, Rubber Core 4, Terminal Velocity 3, Perpetual Motion, Wing Muscle 5, Heavy Carapace 3) about 2700 (a hit four times a throw's). With the trigger leading it (the cursor 0.3 s ahead) a plain spin holds about 1350. In a corner, a spin build ricochets off walls and the chain's end about 14 times in 5 s. |

## His cards (`KH_CARDS`)

Fused, he is dealt these and the hull's own (`KH_HULL_IDS`: Vitality, Regeneration, Nanoweave, Phase Engine, Slipstream), never EMBER's lance cards; EMBER before the fusion never sees them (`weaponOK`). They carry `pilot: 'ember'` so a full codex never owes them (as STITCHES'), and `khepri: true`, which is what deals them. The Record Chip deals from `CHIP_POOL.khepri`; VOIDRUNNER 2.0's slots and cards leave him out, as they do STITCHES. Each card changes a term on `P.khMod` (`newPlayer`), read through `khMod()`.

| Card | Rarity, max | What it does |
|---|---|---|
| Extra Links | common, 4 | +12% chain length |
| Wing Muscle | common, 5 | +18% engine thrust (and so his brace) |
| Long Glide | common, 4 | +8% cruising speed, glides 20% further |
| Strong Jaws | common, 4 | throws and bats 10% faster |
| Taut Links | common, 3 | the chain pulls 25% harder |
| Dynamo | rare, 5 | the sun drives itself along its path round him, +260 speed a second (the energy) |
| Polished Sun | rare, 4 | the air takes 20% less |
| Rubber Core | rare, 4 | walls +5%, bosses and the chain's snap +10% of its speed back (to all of it) |
| Winch | rare, 3 | reels 30% faster, the chain's give 25% less |
| Dense Core | rare, 3 | the sun +0.3 weight (bigger, lands and knocks harder, drags him more) |
| Heavy Carapace | rare, 3 | he +0.5 weight |
| Terminal Velocity | epic, 3 | the sun's top speed +400 |
| Many Mouths | epic, 2 | THE BROOD sheds one more small sun |
| Hot Core | epic, 3 | heat bleeds 30% slower |
| Perpetual Motion | legend, 1 | below a throw's speed the air takes nothing |

The stand-in HUD shows the sun's speed while it is out (what its blows are made of).
| The sun | Radius 60 and weight 1.5 (the user, 15 Dec: three times the size, half as heavy again; it was 20 and 1). A blow is the energy it lands with (`khBlow`): 60 at 600 a second × its speed over a throw's (so a plain throw lands 130, as it always did; twice as fast, four times as hard; slower, less) × √(weight over 1.5) × the hull's damage over its starting damage, once every 0.22 s a body. Bowls what can be pinned, comes off bosses and the rest. Carried or resting, it burns. Eats rounds. A kill makes it heavier and bigger (to 3.9, radius 97), which wears off. Reeled all the way in, the chain stops 15 short of the sun touching his hull, at any size. |
| Momentum | The user, 15 Dec: "make it stronger without scaling stats". A body weighs what its size says (the sun's weight at the sun's radius: a grunt 0.07, a brute 0.3). The sun passes on what it has by weight (a knock that gives back 0.6 of itself): it ploughs through the small, is slowed by the big, and what it can move flies at up to 1.6× its speed, with no script (`khFlyTick`, through `suPinned`/`suPinTick`, as ROOT's thrown bodies are). A flying body is a missile: what it meets shares the momentum and flies on (a cradle), each takes a blow; a wall, or anything too heavy to move (a boss), crushes it. It scrapes to a stop (drag 3, lands under 260 or after 1.2 s) and is down 0.45 s where it lands. Every blow is the sun's one rule (`khBlow`, by the striker's weight and the square of the speed); a wall or a boss hits back as hard as the sun. Impacts buy heat as the sun's do. Measured against the old bowl, four plain throws into 36 bodies: about 2.5× the damage, twice the bodies hit, the heat full. |
| The chain | Taut, it is part of the weapon: what it sweeps through (its line where it was, halfway and where it is) is struck by how fast the chain is going across it at that point, under the sun's weight, and thrown off it. A slack chain only hangs. |
| Heat | Bought by impacts (bodies, walls, catches, rounds), spent by the moves; holds 2 s, then bleeds 3 a second. |
| Z · THE ROLLED SUN (25) | 5 s of spin: in flight it bends toward the cursor and rides walls; held, it grinds (3× burn). |
| X · THE BROOD (35) | 6 s: every impact sheds two small suns that carry its momentum and bite once. |
| C · THE ELYTRA (30) | 3.5 s: weight 0.15, grip 1.6, chain 1.6× long: the sun carries him. Reel in and he is hauled to it. What he flies through fast is cut. |
| V · THE SWALLOW (100) | Needs a sun. Beats: reel (0.8), jaws (1.6), hold (2.6), burst, fire out (3.4), ash (5.0). The room is held and nothing lands on him. At the burst every body and boss dies but ROOT, THE FOUNDER and THE AMALGAM; THE UNWRITTEN's last line is written, ONE POINT OH's record runs to today, THE OTHER is put on its ending. Every round goes. No sun for 25 s after. |
| REBIRTH (passive) | A killing blow while he holds the sun breaks the sun instead; 1.6 s untouchable, no sun for 25 s. |

## Art hooks

Every drawing goes through `khArt(name, ...)`: `KH_ART` holds the art, lifted from `khepri-art/fusion.js` by `khepri-art/lift.mjs` (khepri-art/README.md; edit it there, never in index.html); a hook it lacks, or one that throws (then left alone for the session), falls back to its stand-in in `KH_STAND`. Hooks: `chain`, `sun`, `brood`, `flung` (a body the sun sent flying), `wings`, `fuse`, `swallow`, `floor` (the floor pass, under the bodies), `under` (first in khDrawWorld), `hull` (the fused hull, in place of EMBER's and of any skin), `over` (the additive pass), `screen` (over the frame), `fx` (moments: fuse, fused, throw, bat, catch, snap, wall, hit, chain, knock, crush, spin, brood, broodPop, elytra, swallow, jaws, burst, swallowEnd, rebirth, regrown) and `hud`. The full list of what each is handed is in the block's comment.

## Wiring

`updatePlayer` (the grip, `khMove`; the dash, `khDash`; the step, `khStep`; no lance), `playKey` (Z X C V), `ventFire` (no vent), `hurtPlayer` (no blows in a beat; `khRebirth`), `update` (the room slowed in a beat), `odStarTick` and `odFusionTick` (the way in), `suPinned`/`suPinTick` (a flying body, `e.khFly`, runs no script and touches nobody), `hackTurn` (clears `e.khFly`), the HUD, `drawPlayer` (`khDrawWorld`), FREEPLAY's rows. The right button held travels as `'R'` in an input record's held keys (`HELD_BITS`).

## Open

- Boards: a fused run is recorded as an ordinary EMBER run.
- Co-op and PvP: off. Co-op would need the partner's KHEPRI in the run's header.
- Touch: no reel and no steer yet.
- The rite and the profile's own way to earn him; balance; a menu card.
