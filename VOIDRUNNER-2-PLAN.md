# VOIDRUNNER 2.0 — the main loop, rebuilt

**Status:** proposal for review, 8 Dec 2026. Nothing below is built yet except
the measuring tool (`scripts/balance.mjs`). The user: "it's time to rework the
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
