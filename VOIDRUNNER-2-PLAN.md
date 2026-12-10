# VOIDRUNNER 2.0 — the main loop, rebuilt

**Status:** built, as an opt-in beta (8 Dec 2026). What was built, the
numbers it was tuned to, how to test it and the menu edits to port are in
**As built**, at the end; sections 1-13 are the proposal it started from, and
the user's own structure replaced parts of it (runs end at wave 25, the
fracture as the second way, ROOT's ending, INFINITE). Before:
proposal for review, with nothing built except the measuring tool
(`scripts/balance.mjs`). The user: "it's time to rework the
whole main game loop ... introduce the true VOIDRUNNER 2.0, the whole gameplay
desperately needs a rebalance." Already decided: score rewards **depth and
speed**, the pass covers **the whole curve**, and the boards reopen **fresh**
(old scores archived). The decisions still open are at the end.

---

## 1. Why: what is wrong, measured

The boards closed over MSR's run: 4,173,973,309 points, wave 221, 11,137,431
kills, **40 hours**, sitting in THE LEAK on its sixth loop. That is not a
skilled run being too good. It is a run that cannot end.

`scripts/balance.mjs` flies the real game headless with a bot and records
every wave (time, damage taken against max health, the pilot's damage, enemy
health scale, score). In god mode (the pilot cannot die) it shows what the
game does to a run that survives.

**Measured** (8 Dec 2026: god mode, bot skill 0.75, 90 game minutes, two seeds
a pilot; VOIDRUNNER's runs, the most reliable of the three):

| Waves | Minutes a wave | Pilot DPS | Enemy health | Boss fight | Health taken a minute |
|---|---|---|---|---|---|
| 1–5 | 0.5 | 62 | ×2 | 88 s | ~0% |
| 6–10 | 0.9 | 229 | ×4.9 | 80 s | 158% |
| 11–15 | 1.0 | 434 | ×8.2 | 31 s | 16% |
| 16–20 | 1.4 | 473 | ×12 | 43 s | 157% |
| 21–25 | 1.4 | 680 | ×17 | 113 s | 56% |
| 26–30 | **13.5** | 1,109 | **×310** | 294 s | 33% |

What that says:

- **The first loop already plays like a 25–30 minute run.** Waves 1–25 took
  about 25 minutes. The trouble is everything after it.
- **Loop 2 is a cliff.** Enemy health jumps ×18 overnight; an ordinary build's
  progress collapses to 13.5 minutes a wave. Only a build that keeps
  compounding (point 1 below) climbs it, and that build never stops. The
  wall most players hit and the endless run that closed the boards are the
  same cliff, seen from either side.
- **Threat has no shape.** Health taken a minute swings from 16% to over 150%
  of max between neighbouring sectors, driven by particular bosses and waves
  rather than by a curve.
- **Score already pays for time:** about 1,300 a wave in sector 1, 15,000 a
  wave in sector 5, and it keeps rising after.

(EMBER and THE HACKER also stalled at some bosses in these runs. That is the
bot, not the game: it keeps too far from a boss for EMBER's lance and does not
use THE HACKER's raised allies. Teaching it both is part of phase 1.)

The causes, in the code:

1. **Power that never stops growing.** The shop's *Coolant Flush* (+12% fire
   rate, permanently) and *Hull Plating* (+30 max health, fully repaired) have
   no cap. A shop stocks two of its six services at random, so each turns up
   in about a third of shops, and its price rises with depth at about the rate
   income does (`12 + 2.4 × wave` credits a wave). So a long run keeps buying
   them: fire rate compounds without end (×1.12 a purchase) and max health
   keeps climbing.
2. **Threat that grows linearly.** Enemy health jumps ×151 entering loop 2,
   then rises by a constant step each loop (`1 + 150 × loop`). Enemy damage
   rises 5% a wave. Linear threat against exponential power: a build that
   survives the jump is ahead forever.
3. **Score that pays for time.** Each kill pays its value × (1 + 5% a wave),
   and a wave sends `7 + 3.1w + 0.5w^1.55` enemies. Score per minute rises
   with depth, so the longest run wins, not the best one.
4. **Rooms that never empty.** The deep sectors (THE LEAK, THE RECURSION,
   THE HALT) send enemies without end while their nodes stand: a farm.
5. **Bosses balanced by sponge.** Late bosses are held up by health
   multipliers, flat armour and damage reduction. That is what makes fights
   like the corrupted OTHER tedious, and it still loses to point 1.

No retuning of numbers fixes this: the shape is wrong.

---

## 2. What 2.0 is

- **A run is a journey with an end.** Five sectors and a final fight; a full
  clear is a victory, about 25–35 minutes. No loops.
- **Depth is a choice, not a duration.** Harder runs come from VOID LEVELS
  you choose before a run (rules that change the run), not from surviving
  longer.
- **Power peaks at the end.** The build is meant to be at its strongest for
  the final fight. Every source of power has a ceiling.
- **Threat is designed, not inflated.** Later sectors are harder because of
  what they send and how it behaves. Health is tuned so a fight takes the time
  it should, not padded so it lasts.
- **Score is depth and speed.** Points for what you cleared and how fast, at
  what VOID LEVEL, with style on top. Lasting longer is never worth points
  in itself.

---

## 3. The run

| Part | What happens |
|---|---|
| Sectors 1–5 | THE GRID, THE FOUNDRY, THE HIVE, THE VAULT, THE VOID, as now: five waves each, a boss on the fifth. |
| Between sectors | A short respite: the shop, then (once THE FRACTURE is open) the portal room's choice of route. |
| THE FRACTURE | A route, not a second game: a fracture sector **replaces** the next normal one (harder, pays more), so a run is still five sectors long. |
| The finale | After the fifth sector: the final fight (proposed: an expanded NULL, a new last phase). Beat it and the run is a **victory**. |
| After victory | The victory screen and score. Optionally OVERTIME, see §10. |

Waves get a target length (about 50–70 s each at the intended power), bosses
a par time (about 60–90 s). The simulator holds both. This is close to how the
first loop already plays (about 25 minutes for 25 waves), so 2.0 keeps what
works there and removes the cliff after it.

---

## 4. Difficulty: VOID LEVELS

Replaces loops and the hidden *escalated* (hard) mode.

- **VOID 0** is the run as designed. Clear it to unlock VOID 1; clear VOID *n*
  to unlock *n*+1. Proposed: **10 levels**.
- Each level adds **one named rule**, kept for every level above it. For
  example: enemies hit harder; elites come more often; bosses gain an attack;
  shops cost more; less healing; faster waves; a fracture sector is forced;
  enemy shots are faster; a second elite modifier; the final fight's extra
  phase.
- Every rule is something you can see and play around. None of them is a
  bigger health bar.
- Score is multiplied by the level (proposed: +15% a level).

---

## 5. Power: cards, shop, economy

- **Every stat has a ceiling.** Cards already cap per card. The shop's
  boosts get caps (proposed: Coolant Flush 3 times a run, Hull Plating 3,
  Data Injection 2 a shop), and the uncapped multipliers in other systems
  (zodiac, rewards, events) are audited the same way.
- **Credits are a choice, not a tap.** Income per wave stops growing with
  depth past the intended curve; the shop sells fewer, better things.
- **The curve.** The simulator checks that the pilot's damage per second
  climbs through the run and peaks around the finale, and that nothing
  doubles it after sector 5.
- **Later (phase 3): evolutions.** Two maxed cards that belong together
  become one evolved card, so late levels still feel like growth without
  raw stacking.

---

## 6. Threat: enemies and bosses

- **Enemy health** follows the intended power curve sector by sector, so time
  to kill stays steady (proposed: an ordinary enemy dies in 1–3 hits at the
  intended power for its sector).
- **Enemy damage** is set per sector so late sectors threaten a good build:
  the simulator's *share of max health taken per minute* is the measure
  (targets in §11).
- **Composition and behaviour** carry the difficulty: the specialists
  (AEGIS, BASTION, LONGWATCH, LEGION) move from "loop 2" into sectors 4–5 and
  VOID levels, elites get modifiers, waves mix ranged and melee deliberately.
- **Bosses** lose the stacked armour and damage reduction. Each gets health
  for its par time at intended power, and its difficulty comes from its
  attacks (VOID levels add attacks, never health).

---

## 7. Score: depth and speed

Proposed formula (all × the VOID multiplier):

- **Wave cleared:** 1,000 × sector number.
- **Boss down:** 10,000 × sector number, plus a speed bonus of up to +50%
  for beating its par time.
- **No-hit wave:** +25% of that wave's points.
- **Victory:** 100,000, plus a time bonus for finishing under the run's par
  (proposed: +1% per 10 s under, up to +60%).
- **Kills:** a small, bounded part (proposed: 1 point each; a wave's budget is
  finite, so this cannot be farmed).

A perfect VOID 10 run is the ceiling. Everything is integer-bounded, so the
1,000,000,000 cap can never be approached again.

---

## 8. Boards

- Fresh boards under 2.0: season, all-time and daily start empty. Old boards
  are archived and shown as history (the vault of past seasons already does
  this).
- A board row records score, VOID level, time and victory, so a board can be
  sorted by score (default) and show what was cleared.
- MSR's run stays on the closed-boards page as the record of 1.x.

---

## 9. What happens to everything else

| System | 2.0 |
|---|---|
| THE FRACTURE (alt sectors) | A route inside the five sectors (§3). Unlock unchanged (two clears). |
| Deep sectors | Kept as fracture routes, but with a node timer: the room stops sending when its nodes fall **or** after a set time, so they cannot be farmed. |
| Loops, LONG RUNS | Gone from the standard run. The specialists move into sectors 4–5 and VOID levels. |
| Escalated (hard) mode | Replaced by VOID levels. |
| Finales (ONE POINT OH, THE UNWRITTEN, THE ONES ABOVE, the library) | Unchanged. Their doors stay where they are in the run; their fights already scale by the pilot's own health, not depth. Each is checked against the new curve. |
| Daily run | A 2.0 run with the day's seed and the day's VOID rule. |
| Boss rush | Kept; scored by the same depth-and-speed rules. |
| Challenges | Kept; each challenge's rules apply on top of a 2.0 run. |
| Co-op | Same run; lockstep and determinism tests extended to the new structure. |
| PvP | Separate game (`pvp/`): untouched by this. |
| Events (THE FIRST SNOW, ALL HALLOWS) | Their own modes: untouched, except that the shared shop caps apply. |
| Pilots | Rebalanced together (phase 2) against the same targets; THE VAGRANT and STITCHES get their own measures, since neither takes cards. |

---

## 10. Endless (optional)

If wanted: **OVERTIME** after a victory. The run continues with a mutation
added every wave and difficulty ramping each minute so that it ends. It gets
its own unranked or separate board ranked by time survived. Recommended, but
only after the core is right (phase 3).

---

## 11. Targets the simulator holds us to

Measured at bot skill 0.75 ("a regular"), per pilot, VOID 0:

| Measure | Target |
|---|---|
| Full-clear time | 25–35 min |
| Wave length | 50–70 s at intended power |
| Boss fight | 60–90 s (par) |
| Share of max health taken per minute | rises from about 5% (sector 1) to about 25% (sector 5) |
| Pilot damage per second | climbs every sector, peaks by sector 5, nothing doubles it after |
| Regular bot (0.75) | clears VOID 0 most of the time |
| Newcomer bot (0.5) | reaches sector 3–4 |
| Score | bounded; a VOID 0 clear scores in the hundreds of thousands |

`node scripts/balance.mjs` reports all of these; a `--check` mode (phase 1)
fails when a target is missed, so a later change cannot quietly break the
curve.

---

## 12. Build order

**Phase 1: the core (the boards can reopen at its end).**
1. The run's structure: five sectors and the finale, victory, no loops; the
   fracture as a route; deep sectors on a timer.
2. Caps on every source of power (the shop first).
3. Score: depth and speed (§7), with the client's end-of-run screen showing
   how it was earned.
4. VOID levels: the selector, the unlock, the first rules.
5. Enemy and boss tuning to §11 with the simulator.
6. Boards: the new row (VOID, time, victory), fresh boards, `BOARDS_CLOSED`
   lifted.
7. Tests: determinism and lockstep for the new structure, `balance.mjs --check`
   in the test list.

**Phase 2: the whole curve.**
- Card numbers pass, shop stock, pilot balance (all four, plus STITCHES),
  every boss to its par time with mechanics in place of armour, elites with
  modifiers, the remaining VOID rules.

**Phase 3: depth.**
- Evolutions, OVERTIME (if wanted), modes aligned (daily, rush, challenges),
  the finale's new last phase.

Each phase ships behind a flag until it is right, so the live game never
plays half a rework.

---

## 13. Decisions for you

1. **The finale.** An expanded NULL with a new last phase (recommended), or a
   new final boss?
2. **VOID levels:** 10 levels, +15% score each (recommended)? Any rules you
   want in or out?
3. **OVERTIME** (endless after victory, its own board): yes later (recommended),
   or no endless at all?
4. **Run length:** 25–35 minutes for a full clear (recommended), or shorter or
   longer?
5. **The fracture as a route** that replaces a sector (recommended), or kept
   as an extra stretch after sector 5?

---

## As built (8 Dec 2026)

The user's brief replaced the proposal's structure: "end at wave 25, after 2
25s the fracture unlocks, and the end is now either beat wave 25 and touch the
exit portal or go to fracture; when deep fracture unlocks and the player beats
root there's a separate ending; after defeating any final boss you can choose
VOIDRUNNER INFINITE in the menu ... edit planetarium, upgrades and also tone
down things like vaults bullet hell and make amalgam a real boss you can
actually reasonably fight and one where you aren't immortal". Then: "gate 2.0
to people that agree to play it for now since it's in beta ... 500 tokens as a
gift for testing ... only gate the 2.0, not the voice acting".

### The gate

Everything below plays only on a run whose save opted in (`v2On()`; README,
VOIDRUNNER 2.0). The menu asks once; the chip under PLAY asks again. Saying
yes pays 500 VOID CREDITS once an account (signed in). Dailies stay on the
normal rules while 2.0 is a beta. A save that says no plays the game exactly
as it was.

### The run

| | |
|---|---|
| Sectors 1-5 | in order; nothing to choose between them while THE FRACTURE is shut |
| Wave 25 (NULL down) | a clear; the end room: THE WAY OUT (won), and THE FRACTURE's gate once two clears have opened it |
| THE FRACTURE | a sector at a time, each ending in a room: out (won, `fracture`) or deeper; THE MIRROR is as far as it goes without the deep floor |
| ROOT | at the bottom of the deep floor; beaten, the room's one gate is ROOT's ending (`root`) |
| THE AMALGAM | after THE UNWRITTEN (the library past NULL); beaten, his own ending (`amalgam`), and the page goes down with him |
| INFINITE | opened by ONE POINT OH, THE AMALGAM, ROOT or THE FOUNDER; the old endless loop on the 2.0 curve, its own background |

Score: a wave pays 600 × depth (half again untouched), a boss 6,000 × depth
(up to half again under its 75 s par), a kill its xp × 4. A win pays 60,000
(`clear`, `fracture`) or 250,000 (`root`, `amalgam`), plus 25,000 a fracture
sector past five, up to 60% more for speed. The curve keeps waves 1-25 as they
were, then climbs 13% a wave (bosses 11%, damage 6%) instead of jumping ×151.

### What changed, and the figure

- **THE AMALGAM.** Mortal. Sized to the run (`AMAL_SIZE` 0.62 × 9.1 stage
  bosses of the wave; 66,832 at wave 25, was 3,640,000). Every blow a share of
  the hull (`AMAL_HIT`: a shot 5%, the slam 24%, the beam 9% a beat). The nine
  pieces take turns (`AMAL_TURN` 4.2 / 3.6 / 3.0 s), the leader flares in its
  old colour and is named, and a piece torn off takes its pattern with it.
  Throttle 75 s (was 100). DR 40/25/25% (was 95/50/60). The beam: 7 s, narrower,
  nothing else fires under it; the quake waits for the second phase. Losing
  re-asks him in a later run, from the end of sector five. Measured
  (`node scripts/balance.mjs --amalgam 25`, skill 0.75, six runs): beaten in
  79-118 s, the pilots taking 2-16 hits.
- **FUSIONS.** Twelve: two related cards maxed deal a one-off white-gold card
  (GATLING, RAILGUN, THE STORM, THE HIVE, THE FEAST, CLUSTER, FORTRESS,
  DEADEYE, WARP DRIVE, DEMOLISHER, BULWARK OF ONE, TEMPEST). Outside UPGRADES,
  so a full codex stays full.
- **THE PLANETARIUM.** THE HOARD pays to +60/100/150% by magnitude (it had no
  ceiling); THE CLIMB adds +6% a step instead of compounding 8%, fire rate to
  +60%, speed to +30%.
- **The shop.** Coolant Flush 3 a run, Hull Plating 3, Data Injection 4.
- **The blade's levels** taper past 60 (×1.008, was ×1.055 forever).
- **Bullet hell.** Enemy rounds past 150 on screen: ordinary shooters hold
  fire. Hostile turrets fire fewer, slower rings. THE VAULT sends fewer
  turrets. THE ARCHIVIST: four decoys at most, thinner blooms and box.
- **Sector bosses** (tuned after the first publish, 8 Dec). Boss health eases
  in: 72% at wave 1, whole by wave 25 (`V2.bossEase`). Boss armour and DR climb
  gentler past wave 10 (3 a wave and 1.2%, were 5.5 and 1.6%; same ceilings),
  since the flat armour taxed thin builds hardest. Measured (12 runs, skill
  0.75): most sector bosses 15-60 s; NULLCORE against a thin build 83-87 s,
  was 97-161 s.
- **Healers** never mend each other (a heal-locked wave stalled a balance run
  on wave 21 for twenty minutes).
- **The deep floor** stops paying past 240 kills a sector until its nodes are
  broken (it was a forty-hour farm).

### Builds and elite bosses (9 Dec)

A round that kills stops there; every extra barrel costs range; twelve card
slots a run, then spares; one DOCTRINE a run (MARKSMAN, BUCKSHOT, PENETRATOR,
HIVE MIND, IRONCLAD, CONDUIT); SPECIALIST, MASTERY and CHOKE; and ELITE BOSSES
(ENRAGED, WARDED, UNDYING, HAILSTORM, HERALD) from the second sector. README,
VOIDRUNNER 2.0, has the figures.

### The first beta reports (9 Dec)

Bug report #4, an EMBER run at wave 43 (level 57, 23 minutes, never died):
"only getting shops that had nothing to give ... with fusion it doesn't work
since you can only get 12 cards ... bosses giving more of a warning before
hitting but they do it more and faster ... the elite bosses are still super ez
to kill bc they have no hp, and attack to slow ... but the elites rock". So:
elites at 2.2 times the health and quicker; sector bosses softer and more
often (THE OTHER keeps its pace); spares at a full hand's shop; a fusion frees
a slot; then, from the user, sixteen slots (was twelve) and shops priced
against the purse (1.5 shops ≈ what you carry, v2ShopPrice); the curve past 25 at 1.15 a wave (bosses 1.12,
damage 1.075). The same player's black screen (#5, and #1-#3 before it) is
LOST FOR GOOD in index.html: a main canvas the browser never gives back now
pauses and saves the run and offers a reload into CONTINUE.

### Afflictions and covens (10 Dec)

The user: "adding enemies that debuff the player on spawn or successful hit
(the later game ones on spawn) things like silence (stopping shooting for a set
number of time depending on run depth) and deep cut (doubling damage taken) and
then we can have them sync together so that they attack together and combo
their status effects, make about 10 enemies with their unique effects". So ten
afflicters (six on a hit: SILENCE, DEEP CUT, MIRE, JAM, WITHER, HEX; four
casters from the fourth sector, on arrival and while they stand: SHROUD,
EXPOSED, TETHER, MARKED), sent in covens that keep one beat and strike
together, each coven built to land one of seven combos. README, VOIDRUNNER
2.0, has the figures; AFFLICTIONS in `index.html` has the reasons. In the
simulator (god mode, 30 minutes), the runner bot's waves take longer with
covens than without (`--set covens=false`); the bot never chases, so the
casters were pulled in to sit inside a stacked gun's range (`AFX_WANT`).

### What 2.0 never touches (the audit, 9 Dec)

Checked pilot by pilot and mode by mode; `npm run test:v2` holds each one.
- **The rites** (the evolutions' set pieces: THE AMALGAM for EMBER, ROOT for
  THE HACKER, ONE POINT OH for VOIDRUNNER, THE FOUNDER for THE VAGRANT) are
  never 2.0, even when a 2.0 run hands over to one: EMBER's keeps THE
  AMALGAM's decimal point.
- **Modes of their own** (a daily, a rush, a challenge, THE HAUL, THE TWELVE
  DAYS, ALL HALLOWS' areas) and **PvP** are never 2.0: their boards and pages
  are shared. A mode's starter clears `runV2Next` before its `resetGame`, so
  not even its setup reads 2.0.
- **The gun is the gun.** THE KILL, THE BARRELS and a doctrine's gun figure
  read `fireBullet`'s `gun` (the volley, a double's copy of it, SAGITTARIUS's
  fan, ECHO CHAMBER's repeat) and `shard` (a fragment). Books, IMAGO's armory
  and evolution, STITCHES, the lantern, a counter's ring and every awakened
  hull's moves keep their own designs. The lance pays THE BARRELS through
  `lanceReach`; OVERDRIVE's SCORCH reads `laserRange` as it was.
- **Per hull:** EMBER is never dealt BUCKSHOT or PENETRATOR (one beam, no
  rounds); THE VAGRANT and STITCHES take no cards, slots or doctrines;
  THE AMALGAM's 2.0 cut covers every hull (STITCHES' body included).
- **Elites:** the sectors' five and THE CURATOR only; never THE OTHER, never a
  corrupted boss. In co-op both pilots get the level.
- **The normal game** plays identically to the build before 2.0 (85093b1): a
  run-by-run fingerprint, every pilot, THE AMALGAM, every rite, ONE POINT OH,
  the events, LONG RUNS (ONE POINT OH's fight grows with each WHAT CHANGED
  date, by design).

### Testing it (for you)

1. Open the game: the card asks. PLAY 2.0 (signed in: +500 VOID CREDITS in
   the corner, once). The chip under PLAY says 2.0 BETA ON; click it to switch.
2. A standard run: sectors in order with no gates; after NULL (wave 25) THE
   WAY OUT stands in the room. Take it: RUN COMPLETE, the bonus on the score.
3. A save with two clears: the end room has THE FRACTURE's gate beside the
   way out; each fracture sector ends in a room, out or deeper.
4. THE AMALGAM: the library after NULL, THE KEEPER, THE UNWRITTEN, then the
   dev's question. Watch one piece flare and fire at a time; tear off the
   spiral shoulder and the spiral stops. Die to him: the run ends, and he asks
   again next run, at the end of sector five.
5. Max Overclock and Split Barrel: the next level deals GATLING.
6. Beat any final boss: ∞ INFINITE appears on the menu, with its own picture.
7. Say no on the card (or switch the chip off): the old game, wave 26's loop,
   the immortal AMALGAM.
8. Covens: from wave 3 a pair arrives named (THE QUIET, THE SNARE...) with
   its combo under the name. Watch the thread between them go white: that is
   the strike coming. Get hit by a HUSH and your gun stops (the chip by the
   health bar counts it down); by a HUSH and a FLAYER, and EXECUTION marks you:
   move once it sets. From wave 16 the casters: a VEIL darkens the room until
   it dies, an ANCHOR chains you to it.

`npm run test:v2` checks all of this headless, both sides of the gate.

### Ported back (THE MENU, edited here)

THE MENU is lifted from `menu-art/nm` (Edit here, list for porting). These
2.0 edits in `index.html` go back into that source:
- `#nm .b2` (the 2.0 BETA chip) and `#nm .seg.inf`, `.infg`, `.play.inf`,
  `canvas[data-r="infbg"]` CSS
- the play screen: the INFINITE segment in the switch, the caption by mode,
  the chip (`data-a="v2beta"`), the INFINITE play button and `pbg:inf`
- `NM.infBg` (INFINITE's tunnel), the backdrop colour for INFINITE, the
  footer keys (I), the signature's `infMode()`, `infiniteOpen()` and
  `Save.profile.v2beta`, the `i` key and the `flip` / `toInfinite` / `v2beta`
  actions
