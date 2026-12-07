# VOIDRUNNER PvP — the plan

Branch: `pvp`. Nothing here reaches `main` (and so voidrunner.online) until a
phase is finished and you say ship. This file is `.md`, so `.assetsignore`
keeps it off the public site.

## What we are building

- **PvP on its own Worker**, `voidrunner-pvp`, at the Worker's own address,
  `voidrunner-pvp.play101.workers.dev`.
  - Nobody types the address: a button in the main game takes you there.
  - It's a separate deploy, so a PvP bug can't take the game down.
- **The same D1 database** (`voidrunner`), so the PvP ladder sits beside the
  existing boards and both Workers read the same accounts.
- **Your progress carries over.** The pilots you've unlocked, which ones are
  awake (evo), and the reward upgrades you've earned decide what you can
  bring, within your league's rules.
- **Built on co-op's lockstep.** Both machines run the same match from the
  same seed and swap inputs only. TWO PILOTS already gives each player a
  whole pilot.
- **Leagues for ranked.** Low leagues allow only the base pilots; high
  leagues allow everything. Unlocked upgrades count in every league.
- **Queues stay general.** Ranked and casual are two entries in one queue
  table, and leagues are a table too. Ads, entry rules and rewards are hooks,
  so later queues (events, tournaments, sponsored) are config, not new code.
- **Standalone by nature.** PvP's code lives in its own small files, read
  by topic, in `pvp/site/js/`. It runs the game's engine as it is, from a copy
  made at deploy (Phase 3); `index.html` is not split, and PvP adds no
  section to it, only one-line hooks that do nothing in the game.
- **A standalone leaderboard page** where anyone can search for any player's
  placement and scores, with a PVP tab.

## Decided (your answers, 3 Oct)

1. **Sign-in:** a username and password is enough for now.
2. **Leagues:** in higher leagues everything goes. In low leagues only the
   base pilots, but unlocked upgrades stay.
3. **Address:** the Worker's own URL, with a redirect button on the main page.
4. **Files:** PvP is standalone: no new section in the main file. (4 Oct,
   revised:) `index.html` is not split. PvP's own files are sectioned by
   topic, so they are easy to read, and hold only what PvP needs. If
   rebuilding the engine is harder than using it, PvP uses the game's engine
   as it is, as long as nothing PvP doesn't use is loaded or run (no lag, no
   latency). See Phase 3.
5. **Leaderboard:** a PVP tab. Also a standalone leaderboard page where you
   can search everyone's placement and scores (Phase 1, step 2).

## Why accounts come first

1. **A save belongs to the address it was made on.** The PvP site can't read
   `voidrunner.online`'s storage. The only way to get unlocks across is for
   the server to hold them, and only a login can say whose they are.
2. **Today's identity is a `pid`.** It's a random id made inside one
   browser: a claim ticket, not a login. Anyone can make a thousand. A ranked
   ladder needs an identity that costs something to make.
3. **It's worth having anyway.** Accounts mean cloud saves across devices,
   and a leaderboard that knows who's who.

## How it fits together

```
 voidrunner.online  (Worker: voidrunner)        voidrunner-pvp.play101.workers.dev  (Worker: voidrunner-pvp)
 ─────────────────────────────────────────      ──────────────────────────────────────────────────────────
 index.html — the game                          the PvP page + its own files
 /leaderboard/ — boards and search              /api/account     the same accounts code, its own cookie
 /api/leaderboard  /api/room  /api/turn         /api/pvp/queue   WebSocket → Matchmaker DO
 /api/account      sign up, sign in, save       /api/pvp/match   WebSocket → Match DO (referee)
 /api/boards       every score, ranks, search   /api/pvp/ladder  ratings
                 │                                                │
                 └──────────── D1 "voidrunner" ───────────────────┘
                   accounts · sessions · account_pids · saves · scores   (Phase 1)
                   pvp_ratings · pvp_matches · pvp_flags                 (Phase 5)
```

- **Two sites, one account, no second login.**
  - A `workers.dev` address is a different site to the browser, so
    voidrunner.online's sign-in cookie can't reach it.
  - So the PVP button asks the main Worker for a **one-time hand-off code**.
    The code is single use, lasts 60 seconds, and only its hash is stored.
  - The button opens the PvP page with the code after the `#`, which never
    reaches a server log. The PvP page trades it for its own session.
  - BACK TO VOIDRUNNER works the same way in reverse.
  - Both Workers check sessions against the same `sessions` table.
- **Shared code.** `src/auth.js` (what a session is) and `src/account.js`
  (sign in, sign up, the save) are imported by the PvP Worker as they are
  (`pvp/src/*` → `../../src/*.js`). There's one copy of the rules.
- **Deploying the second Worker (dashboard, once):** Workers & Pages →
  Create → Import a repository → `vz-12/chromebook-gamez`. Set it up like
  this:
  - Name `voidrunner-pvp`. Root directory `/`.
  - Deploy command `npx wrangler deploy -c pvp/wrangler.jsonc`.
  - Build watch paths `pvp/*`, `src/auth.js`, `src/account.js`. (PvP's code
    imports only those two from `src/`.)
  - The main Worker gets watch paths that exclude `pvp/*`, so a PvP change
    doesn't redeploy the game.

## Phases

Each step is pushed to `pvp`, then I stop and report. A phase goes to `main`
when you say so.

### Phase 1 — Accounts (main Worker + the game)

**Step 1: accounts, sessions, cloud save. Done, 3675f8f.**

- **Sign-in:** a username and password, with a **recovery code** shown once
  at sign-up for a forgotten password. No email.
- **Server, `src/auth.js` + `src/account.js`, on `/api/account`:**
  - Sign up, sign in, sign out, and sign out every other device.
  - Change password, recover with the code, and delete the account.
- **Cloud save, on `/api/account/save`:**
  - The whole profile is stored, plus a small `unlocks` summary: pilots
    open, pilots awake, challenges cleared and reward upgrades held. The PvP
    Worker reads the summary.
  - A write names the revision it was based on. If another device wrote
    first, the game merges the two with `Save.merge` and tries again.
- **In the game:**
  - An ACCOUNT chip in the menu opens a real HTML form over the canvas.
  - Signing in merges both ways. While signed in, the save is pushed at most
    every 30 s.
  - Signing out leaves a fresh guest save.
  - Device-only settings and the profile id never travel.
  - Off in BETA.
- **Tested:**
  - `npm run test:account`.
  - The determinism and lockstep suites.
  - Two browser origins acting as two devices, on every path.

**Step 2: every score in the database, and the leaderboard page. Built on
`pvp`.**

- **Tested:**
  - `npm run test:boards`: 42 checks against the real Worker on SQLite.
    Mutants (no keep-the-better rule, no guest fold-in) are caught.
  - The determinism and lockstep suites still pass.
  - In the browser on `wrangler dev`, with 123 seeded pilots and an account:
    - paging past 100, ties, the podium colours
    - search, and a placement jumping to its page with the row lit
    - YOUR PLACEMENT signed in
    - an empty past day, the PVP tab, phone width
    - the menu's link

- **The `scores` table:** one row per player per board.
  - Boards: each season, all-time, and each day.
  - Today a board is one document holding its top 100, so a run outside the
    top 100 is never kept. From now on every player's best is kept, so
    anyone's placement can be looked up.
  - **Who a row belongs to:** a signed-in account, or a profile linked to
    one, gets one row per board under the account, whatever callsign it
    used. A guest gets one row per callsign, as the boards work today.
  - When a guest later signs in, their guest rows fold into the account's.
  - **The rules stay the same:** season and all-time keep the better run;
    a day keeps its first run.
- **How rows get there:**
  - Every submission writes the row, beside the existing top-100 document,
    which the in-game board keeps using unchanged.
  - The existing boards (and the old Netlify ones, while the sync runs) are
    folded in every 15 minutes. Only documents changed since the last fold
    are read.
- **`/api/boards`:**
  - A page of any board, with ranks.
  - Search by callsign or account name, giving each match's placement on
    every board. Placement is "#N of M", ties sharing a rank.
  - "Me" (signed in, or this device's profile), for a YOUR PLACEMENT card.
  - Profile ids never leave the Worker, as now.
- **`voidrunner.online/leaderboard/`:** its own small files (`index.html`,
  `boards.js`, `boards.css`), not part of the game's file.
  - Tabs: SEASON (with past seasons), ALL-TIME, DAILY (with past days), and
    PVP, which fills in with Phase 5.
  - A search box, the board table with paging, and your own placement up
    top.
  - Signed-in players carry a mark beside their name. It works on phones.
- **In the game:** a FULL LEADERBOARD link where the game shows its board.

**Step 3: awards and dev perks by account. Done.**

- **Signed in, awards are the whole account's.** `?awards` reads podiums,
  hand-outs (`SKIN_GRANTS`, `PERK_GRANTS`, `DEV_PIDS`, old dev-login grants)
  and WELCOME BACK across every pid linked to the account. A podium won on
  one device lands on all of them.
  - Only the profile asking can make a new WELCOME BACK claim or take up an
    old pid. The rest of the account's profiles bring theirs along read-only.
  - Signed out, or with a dead cookie, it's one profile, exactly as before.
  - A pid already linked to another account stays with that account.
- **The vigil pays a quest once per account.** The account's save carries
  the story to every device, and each device would otherwise report it
  again under its own pid. An account's `lit` and `done` are all its
  profiles together.
- **Account perks.** `accounts.perks` is a JSON list: `'dev'` (every perk, read live,
  and the admin flag; no skins, since 7 Dec 2026), `'all-cosmetics'` (every
  skin and look; given to nobody), `'skin:<id>'`, or a perk id. Every device signed in to
  the account collects them. `DEV_PIDS` speak the same language. To give
  perks, run this in the D1 console:
  `UPDATE accounts SET perks = '["dev"]' WHERE name = '…'`.
- **The dev login is signing in.** The DEV ACCOUNT window and `devAuth` are
  gone (old pages get a 410 pointing at ACCOUNT). Typing `notz` at the
  callsign prompt just takes the name.
  - **Claiming:** signing up as `notz` with the old dev password makes the
    account, born with `['dev']`. A wrong password counts as a failed
    sign-in and answers "name taken". The password isn't judged for
    strength again, since it was already the login's.
  - **The scrypt line goes after the claim.** Once `notz` exists on the live
    site, its `DEV_ACCOUNTS` line can be deleted, and the hash leaves the
    repo. Until then it is the only proof of who may take the name.
- **Fixed on the way:** `/api/leaderboard` and `/api/boards` now only *peek*
  at a session (`sessionOf(…, { peek: true })`). Before, filing a run could
  extend the session row without the cookie being sent again. The browser's
  cookie would then run out on its old lifetime while the database thought
  it fresh.
- **Tested:**
  - `npm run test:awards`: 83 checks. Mutants that drop the union, the
    account perks, the comeback union, the vigil rule, the peek, or the
    claim's password or lockout are all caught.
  - The account, boards, determinism and lockstep suites still pass.
  - Browser, on a local Worker with two origins as two devices: a podium
    seeded on one device reaches the other only with the cookie. The
    account's `dev` perk unlocks every pilot and evo on the next sync.
    Typing notz takes the name.

**Shipped to `main` on 4 Oct (50a8d49).** `notz` was claimed on the live site
at 02:43 UTC, born with `["dev"]`.

**Step 4: hardening. Done.**

- **The last dev-login hash is gone.** `DEV_ACCOUNTS`, its claim path in
  sign-up and the scrypt check in `leaderboard.js` are deleted. `notz` is an
  ordinary account with perks. Old grant rows still pay what they banked.
- **Turnstile on sign-up, off until it has keys.** Both `TURNSTILE_SITE_KEY`
  and `TURNSTILE_SECRET` must be set as Worker secrets (README).
  - The answer must say the action was `signup`, so a token earned elsewhere
    can't be spent here. Cloudflare's testing keys name no action and are
    let through, so `wrangler dev` can use them.
  - A check that can't be made refuses. A taken name is answered before any
    token is spent, and sign-in is never asked.
  - The game loads Cloudflare's script only when the sign-up form opens. A
    failed try resets the widget for a fresh token.
  - The widget's hostnames must include `voidrunner.play101.workers.dev`,
    the address school networks reach when they block `.online`. PvP's
    address doesn't need adding: PvP takes no sign-ups (`SIGNUP: "off"`).
- **Signed-in devices.** ACCOUNT → DEVICES lists each session as "Chrome on
  ChromeOS" or similar, read from the User-Agent once at sign-in. Only those
  words are kept.
  - Any other device can be signed out from the list. This device signs out
    with SIGN OUT, which saves first.
  - A session is named by the first 16 hex characters of its id, which is
    the token's hash, so it can't sign anybody in.
  - The new `sessions.device` column is added to existing databases on
    first use (`ADDED` in `auth.js`).
- **Tested:**
  - `npm run test:account`: 148 checks. Mutants that skip Turnstile, drop the
    action check, sign out another account's device, skip the column, or
    lose the "this device" mark are caught.
  - The awards, boards, determinism and lockstep suites still pass.
  - Browser, on `wrangler dev` with the testing keys:
    - The widget renders dark and passes.
    - A refused try gets a fresh token, and sign-up then works.
    - The device list names both sessions, and one tab signs the other out.
    - Step 3's local database gained the column without errors.

Phase 1 is complete. Next is Phase 2, standing up the PvP Worker.

### Phase 2 — The PvP Worker, standing up. Done.

**What was built:**
- **`pvp/`:**
  - `wrangler.jsonc`: `voidrunner-pvp`, on workers.dev only, with the
    game's D1. `SIGNUP: "off"`, so accounts are only ever made in the game,
    and PvP can't be used to skip Turnstile.
  - `src/index.js` routes `/api/account` (the shared `src/account.js`),
    `/api/pvp/me`, and 501s for `/api/pvp/queue` and `/api/pvp/match`.
  - `src/me.js` returns who you are, the account's `unlocks`, your league
    (bronze, to be placed, until ratings exist), and your ranked and casual
    loadouts.
  - `src/rules.js` holds the LEAGUES table, CASUAL and `loadout()`.
    `PILOTS` mirrors the game's CHARS until Phase 3.
  - `src/objects.js` has Matchmaker and Match, SQLite Durable Objects that
    are declared but answer 501.
  - `site/` is the page: sign-in (no sign-up), who you are, league, pilots,
    and BACK TO VOIDRUNNER.
- **Hand-offs** (`src/account.js`, ops `handoff` and `handoff-take`, table
  `handoffs`):
  - A code is 32 random bytes, kept as its SHA-256, single use (spent by
    the `DELETE … RETURNING` that reads it), alive 60 s, and good only at
    the origin it was asked for.
  - Destinations are `SITES` in `auth.js`: the game, its school address,
    and PvP; never the asker, never www. A local `wrangler dev` may hand
    off between localhost addresses, and only from one.
  - If the target is already signed in as the same account, nothing
    changes. If it's signed in as somebody else, the code is refused
    (409): swapping accounts under a save is the game's job, by signing
    out first.
- **The doors:**
  - The game's menu has a pink PVP button under ACCOUNT. It pushes the save
    first, so PvP reads current unlocks, then hands off to PvP with
    `&from=<this address>`. Signed out, it opens the account panel with a
    note.
  - PvP's BACK TO VOIDRUNNER hands off to that `from`: the school address
    for a school player, `.online` otherwise. The game takes `#h=` at
    `Account.boot`.
- **Local dev:**
  - `npm run dev:pvp` serves PvP at 127.0.0.1:8788, on the same local D1 as
    `npm run dev`.
  - Both scripts now pass `--local-upstream`. Without it, wrangler
    reported the game's request URL as `voidrunner.online`, and every local
    hand-off was refused.
- **Tested:**
  - `npm run test:pvp`: 62 checks across both Workers on one database.
    Mutants that let any address take a code, let PvP make accounts,
    allow the asking address, reuse codes, allow localhost from the real
    site, swap accounts silently, or allow paths are all caught.
  - The other suites still pass.
  - Browser, both Workers locally:
    - PVP while signed out opens the sign-in prompt.
    - PVP signed in lands on PvP signed in, with the code gone from the
      address bar.
    - BACK, with the game signed out, signs the game back in.

**Before it ships:** the PvP Worker has to exist. See README, PvP. Until it
does, the PVP button would lead nowhere.

**The original outline:**

1. **The `pvp/` skeleton:**
   - `pvp/wrangler.jsonc`: name `voidrunner-pvp`, the same D1
     `database_id`, `nodejs_compat`, and `workers_dev: true` with no
     custom domain.
   - Durable Object bindings, as SQLite classes so they run on Free.
   - `pvp/src/index.js`:
     - `/api/account`, the shared module.
     - `/api/pvp/me`: who you are, what you've unlocked, your league.
   - A placeholder page in `pvp/site/`, plus `npm run dev:pvp`.
2. **The doors:**
   - A PVP button in the main menu, using the hand-off above. The PvP page
     has BACK TO VOIDRUNNER.
   - Signed-out players are asked to sign in first, with the same panel.

### Phase 3 — PvP runs the game's engine, sealed

**Why not rebuild it (4 Oct).** PvP needs the pilots, every kit and
awakening, the upgrades, THE HACKER's army and two-player lockstep. The
engine already has all of that: TWO PILOTS runs two complete pilots in one
seeded simulation, and LOCKSTEP CO-OP keeps two machines on it. Those systems
are tens of thousands of lines, with their art, and a rebuild would take
weeks and then drift from the game. So PvP uses the engine as it is, and
makes sure nothing it doesn't use is fetched or run.

- **How the engine reaches PvP.**
  - At deploy, `scripts/pvp-build.mjs` writes `pvp/site/play/index.html` from
    the game's `index.html`.
  - The engine script is copied byte for byte, so the snapshot scan and
    `buildId`, which read the script's own text, work unchanged. PvP's own
    scripts go in front of it.
  - The game's head extras are dropped: the AdSense tag and the www
    redirect.
  - The copy is generated and never committed or edited.
  - It is served by the PvP Worker itself, so it works wherever PvP does,
    schools included.
- **PvP mode.** PvP's scripts set `window.VR_PVP` before the engine runs. The
  engine reads it once (`PVP`, at the top) and boots sealed (`pvpSeal`, at
  the foot):
  - No cloud-save library, no local save reads or writes. The profile is
    made in memory from the account's unlocks.
  - No leaderboard, daily, account sync, awards or vigil requests.
  - No ads, and ALL HALLOWS is never live.
  - No menu, name prompt or graphics prompt: PvP's own screens instead.
- **Named hooks, one line each in the engine, doing nothing in the game:**
  - `PVP.start()` at the foot: PvP takes over from boot.
  - `PVP.pilotOpen(id)` in `charOpen`: the account and league decide which
    pilots there are.
  - `PVP.waves(dt)` in `updateWaves`: PvP decides what spawns.
  - `PVP.frame()` once a frame: PvP's own screens and transitions.
  - Step 3 adds one per rule (listed there): pilot-versus-pilot damage,
    whose turn it is, levels, cards, downs, the HUD, the fingerprint.
- **PvP's files**, sectioned by topic in `pvp/site/js/`:
  - `mode.js`: VR_PVP, what the lobby handed in, and the hook table.
  - `practice.js`: practice in an empty arena.
  - `match.js`: the connection, the waiting room, the result.
  - `rounds.js`: the match, start to finish.
  - `duel.js`: pilots hurting pilots.
  - `cards.js`: what can be dealt.
  - `maps.js`: the sectors, clean or infested.
  - `art.js`: the map draw's belt, to be redrawn.

**Steps** (each pushed to `pvp`, then stop and report):

1. **The engine on PvP's site, sealed. Done.**
   - The lobby's PRACTICE opens `/play/` with your account's pilots, awake
     forms and reward upgrades, in an empty arena.
   - Engine hooks:
     - `PVP`, set once from `window.VR_PVP`.
     - `pvpSeal()`: BETA's seal, plus no local reads (the game's own
       blank profile), board, daily, awards, vigil or account, and ads
       marked failed.
     - `PVP.pilotOpen` in `charOpen`, `PVP.waves` in `updateWaves`, a
       `hlLive` guard, `PVP.frame()` per frame, and `PVP.start()` at the
       foot.
   - PvP's files:
     - `js/mode.js`: what the lobby handed in through `sessionStorage`
       `vr_pvp_play`, the account made into the profile, and the hooks.
     - `js/practice.js`: nothing spawns; leaving or dying goes back to the
       lobby.
   - **Tested:**
     - `npm run test:pvp` adds `scripts/pvp-engine.mjs` (28 checks):
       - the page is built byte for byte;
       - PvP mode boots in Node with every request and script load
         recorded, and makes none;
       - the game itself does make them, so the recorder works.
       - Mutants that unseal the board or daily, give waves back, leave the
         event live, skip `PVP.start`, or use the game's pilot rules are
         all caught.
     - The game's determinism and lockstep suites are unchanged.
     - Browser, real page:
       - Requests are only the fonts, `mode.js` and `practice.js`.
       - The engine is 839 KB compressed, ready in about 1.3 s locally.
       - Flying and firing costs about 0.1 ms to step and 1.1 ms to draw
         each frame at 1280×720 (budget 16.7 ms).
   - **Found and fixed:** the seal first gave the engine `{}` as the
     profile, which crashes the death screen once anything can kill you. It
     now gets the game's own `Save.blank()`.
   - **Before it ships:** the PvP Worker needs the build command
     `node scripts/pvp-build.mjs` and `index.html` in its watch paths
     (README, PvP). Until then `/play/` is missing.
2. **Two pilots, one match. Done.**
   - **Lobby:** PLAY A FRIEND has a pilot, HOST, and a code with JOIN.
     `/play/` gets `{ mode: 'match', role, code, pilot }`.
   - **`js/match.js`:**
     - The game's own `netHost` / `netJoin`, then the host starts the run
       (`mpStartRun`) once both have said hello. LOCKSTEP CO-OP and TWO
       PILOTS do the rest, and nothing spawns.
     - The waiting room is HTML over the canvas, in PvP's own state
       `'pvp'`. That state has four inert hooks in the engine, so nothing
       moves, draws, or answers keys or clicks there. Without the key guard,
       G opened the graphics screen over it.
     - A quit goes back to the lobby; the other side leaving says MATCH
       OVER.
   - **Signalling:** the game's `src/room.js` polling rooms, on PvP's own
     store (`ROOM_STORE`), instead of a Match Durable Object. It is proven,
     and the DO comes with matchmaking in Phase 5.
   - **The relay:** PvP's `/api/turn` asks the game's Worker over a service
     binding (`GAME`), so no secrets are copied.
   - **Tested:**
     - `npm run test:pvp`: the server part is 75 checks (rooms kept apart
       both ways, the relay passed on as the player); the engine part is 49
       checks.
     - A whole match between two engines in Node: the handshake, the host's
       start, the same seed, each its own pilot and awake form, 15 s of
       bots drawn on both with identical fingerprints, no resyncs, no
       requests, then the guest's quit and the host's MATCH OVER.
     - Mutants that let the run move while waiting, let keys through, never
       start, miss a leave, miss a quit, share rooms, or drop or overshare
       the relay's headers are all caught.
     - Browser: two real tabs over real WebRTC through a local PvP Worker.
       - The host opened a room; the guest joined as EMBER beside the
         host's VOIDRUNNER on one seed.
       - About 125 steps were driven by script, since the pane was hidden
         and ran no frames. The fingerprints were identical at step 120,
         with no resyncs.
       - The guest's quit put it in the lobby and the host on MATCH OVER.
3. **The PvP rules. Done.** Your rules (4 Oct), as played:
   - **The match** (`js/rounds.js`). The whole state is `RUN.pvp`, so run
     snapshots carry it and both machines step it together.
     - **belt:** the map is drawn on PvP's own screen (4.8 s).
     - **picks:** three upgrades each to start. The room holds while
       either player chooses.
     - **fight:** both pilots start from their own side at full health,
       with 1.5 s of grace. Every 30 s of fighting deals both another
       upgrade.
     - **end:** a pilot is down, and the round is the other's. Whoever
       lost is dealt one more upgrade before the next round.
     - **over:** best of three until gold, best of five from there.
       `bestOf` is on each league in `pvp/src/rules.js` and comes with
       `/api/pvp/me`. A match with a friend is best of three.
     - Builds carry over; health, the floor and the room reset each round.
     - A match is fought at wave 1 and stays there. At wave 0 the game's
       health curve gives bodies negative health, so THE HACKER's takes
       died the moment they stood up.
   - **Every ability hurts the other pilot** (`js/duel.js`).
     - Each pilot has a stand-in: an invisible body in the game's enemy
       list. Whatever a pilot's shots, blasts, beams, blades, kit, drones,
       fields or army do to enemies, they do to the rival's stand-in.
     - At the one line where the engine takes health off a body, the hit
       comes to `VR_PVP.hit` instead. Crits, damage cards and marks
       (DEEP WOUND, a Brand) still apply. An execution or a delete
       (`killEnemy`) lands a capped blow instead.
     - Whose turn it is decides who is hitting. The engine's `pilotsEach`
       and `pilotDo` run each pilot's turn. What the world runs for a pilot
       (its army, napalm, mortars, volatile wrecks) records an owner and
       runs as that pilot. A pilot's own stand-in is off the map on its own
       turn, so nobody hurts themselves. Outside any turn both are off the
       map, so the room's own enemies hurt pilots the game's own way.
     - Burns, poison and leaks on a stand-in tick on the rival.
   - **Scaled to a pilot and capped, so nothing wins a round in one blow.**
     - A hit on an enemy is 22% of that on a pilot (`DUEL.scale`).
     - No single hit takes more than 14% of max health, and nothing takes
       more than 34% in any one second.
     - It goes through `hurtPlayer`, so a parry, i-frames, STILL WATER, a
       shield, armour and frailty all answer it. The caps are applied after
       all of them, in the engine.
     - THE HACKER's army hits from inside a body's script, where the game
       blocks damage to pilots (`hackBy`). The duel lets it through for the
       rival only.
     - `DUEL.pilots` sets each pilot's damage. All are 1 for now; see
       "Balance" below.
   - **Cards** (`js/cards.js`).
     - The game's pool, less the instant kills (Executioner's Mark,
       Erasure). Also out: cards that break without waves, credits, drops,
       experience and boss cards (`BANNED`).
     - No card is offered that would put a fifth bullet in a shot
       (barrels × count + rear).
     - Each player's own reward upgrades, from their loadout: the hello
       carries both lists, so both machines deal from the same pools.
     - Experience from kills on an infested map pays nothing. A level is
       paid only when the match owes one.
   - **Maps** (`js/maps.js`).
     - One of seven sectors (the five of the rotation, ARCHIVE and MIRROR),
       in a 1600×1050 arena with no terrain hazards.
     - Clean: nothing else. Infested: the sector's own enemies, at least
       380 px from both pilots, six at a time at most. A splitter's or a
       brood's young come on top of that.
     - Even odds; 75% infested with one HACKER in the fight, 100% with two.
       The roll is the run's seeded one, so both machines draw the same.
   - **Art hook** (`js/art.js`): `PVP_ART.belt(g, w, h, t, d)`, documented in
     its header, gets every sector's colours, the pick, clean or infested,
     the odds and how many HACKERs. A first pass is there to draw over. A
     throw is logged once, and the match carries on.
   - **HUD:** the score from your side, both names, the round, FIRST TO,
     the next upgrade's countdown, and the map with CLEAN or INFESTED.
     The result says VICTORY or DEFEAT with the score.
   - **Engine hooks added** (each does nothing when `PVP` is null):
     - `damageEnemy` → `PVP.hit`; `killEnemy` → `PVP.kill`.
     - Stand-ins are skipped by the enemy loop, the enemy draw and damage
       numbers.
     - Owners: `PVP.turn` in `pilotDo` and `pilotsEach`; `PVP.as` around
       enemies, hazards, mortars and wrecks; `pid` on hazards, mortars and
       wrecks; `hackPid` on taken bodies. A body stands up only on a
       pilot's turn.
     - `hurtPlayer` takes `opts.pvp` (mercy i-frames, armour scale, cap).
     - `PVP.down` in `reviveOrDie`, `PVP.levelUp` in `checkLevel`,
       `PVP.cards` in `offerPool`.
     - `PVP.hello` / `PVP.peerHello` in the hello, `PVP.hash` in the
       fingerprint, `PVP.idle` / `PVP.draw` in the `'pvp'` state, and
       `PVP.hud` in place of the score.
   - **Tested:** `npm run test:pvp`. The server part gains league lengths
     (77 checks). The engine part is 121 checks, a few seconds:
     - A whole match between two engines in Node, bots at the sticks: the
       belt, three cards each, the rounds, the end.
       - Every upgrade is accounted for.
       - Hits went both ways, only in rounds, each within 14%, within 34% a
         second.
       - No banned card was dealt, and never more than four bullets a shot.
       - Clean rooms sent nothing.
       - Fingerprints were identical throughout, with no resyncs and no
         requests. Both sides get the right result.
     - The rules one at a time: never self, never the room, the 22% scale
       through armour and frailty, the caps, an execution, a burn, nothing
       between rounds.
       - THE HACKER's army hurts the rival, never its own pilot, including
         a blast from inside a body's script.
       - The card filters, the odds (4,000 draws each), the spawner, and the
         match length by league.
     - A VAGRANT match (levels in place of cards), then a quit part way.
     - 30 mutants, one per rule; 29 caught. The one missed (an execution
       for a billion) behaves the same, because the 14% cap holds it.
     - The game's determinism, lockstep, account, boards and awards suites
       pass unchanged.
   - **Balance** (open, yours to playtest). Bots can't settle it. A bot
     round-robin of 36 matches went:
     - bots aiming where the rival was: EMBER 18–0, the rest about even. The
       lance hits at once; bullets miss a strafing target.
     - bots leading their shots: VOIDRUNNER 13, EMBER 13, HACKER 6,
       VAGRANT 3. The bots can't parry or herd an army.
     - Raw damage a second against a still target, after three cards:
       EMBER 170–325 at lance range, VAGRANT 81, VOIDRUNNER about 50, HACKER
       about 25 from its gun (its army is its weapon).
     - Some bot matches between the long-range pilots ran past ten minutes.
       A sudden death (say, the arena closing in after a few minutes) would
       end those. It isn't in, since you didn't ask for it. (In now: see
       "The pace of a fight", below.)
   - **Known gaps in this version:**
     - Slows, stuns and knockback on a stand-in don't carry over to its
       pilot. Damage and damage over time do.
     - Two HACKERs' armies ignore each other and go for the pilots.
     - Second Wind and DEADMAN BRAKE save a pilot once per match, not once
       per round.
     - The 30 s upgrades stop the fight while they're chosen, as a level-up
       stops a run.
4. **Loadout and draft.** Most of it came with step 3:
   - Done: each player is dealt and picks their own cards, with their own
     reward upgrades in every league. The loadout for the mode comes from
     `/api/pvp/me`.
   - Left: ranked uses the league's loadout (base pilots, no awake form
     below platinum) once matchmaking can say a match is ranked (Phase 5).

**Tests:**
- `npm run test:pvp` grows a PvP-mode engine suite in Node.
- The determinism and lockstep suites gain PvP scenarios.
- The game's own suites must pass unchanged: every hook does nothing when
  `PVP` is null.

### Phase 4 — folded into Phase 3 (steps 3 and 4)

### Phase 5 — Matchmaking, the referee, results, profiles

**How the two machines talk to the server: plain HTTP, polled.** The plan
first said WebSockets. Polling is what the game's rooms already use, and it
is proven through school filters. It is also easy to test in Node. The
traffic is small: a report every few seconds while a match is on, and a
poll every couple of seconds while queued. Both Durable Objects answer
plain requests and use alarms for their timers.

**Steps** (each pushed to `pvp`, then stop and report):

1. **The referee and match records.** The Match Durable Object, one per
   match, at `/api/pvp/match`.
   - Each side opens or joins it as its own signed-in account; the server
     knows who is who, never the client.
   - Every five seconds each side reports its fingerprints (the lockstep
     checks it already makes every second), whether its game ever parted,
     and whether it is alone. At the end it reports the result.
   - Nothing is reported until the game is on: a long wait for a friend,
     or a link that never forms, is nobody's fault.
   - **The verdict:**
     - Both results agree, and nothing parted: the result stands.
     - The fingerprints differ, the game parted, or the results differ:
       no contest (`void`), and both are flagged (`pvp_flags`).
     - A player who quits mid-match says so on the way out: a forfeit at
       once (`quit`).
     - One side goes quiet mid-match while the other stays: the quiet one
       forfeits after a grace period. If the one who stayed goes too before
       the grace is up, the one who went first still forfeits.
     - One result, and the other side never sends its own: it stands once
       the other goes quiet, or the match runs out its time (45 minutes).
       Holding a loss back only delays it.
     - Both say the other is gone (a dropped link): no contest, flagged
       `dropped`, so a player who keeps dropping shows up.
   - Results go to `pvp_matches` in D1, with the season.
   - Friend matches use it first, unrated, so they count on profiles.
2. **Matchmaking and ratings.** The Matchmaker Durable Object, one per
   queue (casual, ranked), at `/api/pvp/queue`.
   - A ticket waits in its league first, then by rating; the window widens
     the longer it waits. Region comes from `request.cf`.
   - A pair gets a Match (step 1) and a role each. The host's room code
     reaches the guest through the Match, so nobody types a code.
   - `pvp_ratings`: Glicko-2 per account per queue per season, and the
     league from the rating. New players are provisional for a few
     placement matches.
   - Ranked flies the league's loadout and length (best of five from
     gold); `/api/pvp/me` gives the league from the rating.
   - The lobby gets PLAY RANKED and PLAY CASUAL.
   - **As built (4 Oct):**
     - Pairing is by cost: rating apart, plus 300 for another continent
       and 400 for another league (ranked). It pairs once the cost fits a
       window that starts at 100 and grows 8 a second, up to 1500 (casual:
       200, 15 a second, up to 3000). Casual matches on the ranked rating
       too, unrated.
     - **Brackets:** the base-pilot leagues (bronze to gold) and the
       everything-goes ones (platinum, void) are never paired with each
       other, since the pilot is picked before queueing. When two leagues
       meet, the match flies the lower one's rules and length (my call).
     - The ticket is made on the server from the account's save and
       rating: the pilot must be allowed, and its awake form and reward
       upgrades come from the account, never the browser. Both machines fly
       the server's lists (the host puts the guest's pilot in the air as
       the server has it; the guest checks the host's start, and reports
       `broke` if it is wrong, which voids the match).
     - Five placement matches (`PLACEMENTS`); until then, the lowest
       league's rules, and no league is shown.
     - Only the queue's Matchmaker writes its ratings, one match at a time;
       a match marked `applied` is never rated twice.
     - A queued match not under way in 75 s is let go on the client;
       the referee gives a side that has not reported yet 90 s
       (`CONNECT`) before calling it quiet.
3. **The ladder and user profiles.**
   - The leaderboard page's PVP tab: the ladder by league and rating, with
     search, from the same D1 (`/api/boards` on the game's Worker).
   - **Profiles** (user, 4 Oct): any player with an account is clickable on
     the leaderboard, on every board, and opens a page of their stats,
     osu!-style like the rest of the page. Guests (a callsign with no
     account) have no profile.
     - The header: display name, league crest and rating, ranks, joined.
     - The game: best on each board, pilots unlocked and awake, awards.
     - PvP: wins, losses, rating, recent matches.
     - Only what the boards already show publicly: no pids, devices or
       anything from the save beyond the unlocks summary.
   - **As built (4 Oct):**
     - `src/profiles.js` on the game's Worker, read through `/api/boards`:
       `board=pvp[&id=<season>]` is the ladder (placed players only, by
       rating, with each league's count), `user=<account name>` is a
       profile. It finds PvP's tables on the shared D1 and reads them as
       empty until the PvP Worker has made them.
     - A profile is found by account name (the display name in lower
       case, which search already matched). Rows, search results and
       YOUR PLACEMENT carry it as `user`, so every account's name on the
       page links to `#u/<name>`. Search also finds accounts with no runs,
       and shows each account's place on the ladder.
     - Awards are season podiums, matched by the profile ids the account
       owns. PvP podiums come with step 4.
     - **Art (user, 4 Oct: "leave art hooks for the profile pages, I'll
       fill those in myself"):** `profileBanner`, `avatar`, `statCard`,
       `pilotBadge`, `award` and `matchRow` in `leaderboard/art.js`, with
       plain placeholders and their data in the file's header. Add `?hooks`
       to the address to outline every canvas with its hook and size.
     - The PvP lobby links to the player's own profile.
   - **Art hooks for the belt and the ending screens** (user, 4 Oct: "the
     victory and loss screen looks a bit plain"), for the user to redraw:
     - `PVP_ART.result` draws the end of a match: VICTORY, DEFEAT, OPPONENT
       LEFT, NO CONTEST. The match now keeps each round (its winner, when,
       the winner's health) and the damage each pilot dealt. The referee's
       verdict carries the rating before and after. The HTML room steps
       aside to its button when the hook exists.
     - `PVP_ART.belt` also gets both pilots (name, pilot, colour, awake,
       hull) and the kind of match, from each player's own side.
     - `/play/?preview=belt` and `?preview=result` show both with sample
       data on the real engine, asking the network for nothing.
4. **Seasons and hardening. Done.** Built beside the framework, not in it
   (user, 4 Oct: another session was fixing a bug in the match code).
   - **The podium** (`pvp/src/seasons.js`). A PvP season is the game's own
     (the 6th to the 6th). The PvP Worker's daily cron (00:20 UTC, after
     the game's 00:05) files each finished season's ranked top three into
     `pvp_podiums`.
     - Placed players only, in the ladder's order: a tie goes to whoever
       got there first.
     - Any finished season not yet filed is caught up, so a missed day
       costs nothing. Filing twice changes nothing.
   - **What a podium gives** (`src/pvp-rewards.js`). Signed in, the game's
     awards carry each PvP podium as `{ pvp: { season, rank, rating,
     league } }`, a shape the game's parser skips, so it is never mistaken
     for one of the game's own season podiums.
     - `PODIUM_REWARDS` (skins and perks per place) is empty until decided.
       It lives in `src/` because the game's Worker does not redeploy on
       `pvp/` changes.
     - Profiles list a player's PvP podiums (`pvp.podiums`).
   - **The soft reset.** Ratings are per season. A player's first rating of
     a new season is last season's pulled halfway back to 1500, with a
     deviation of at least 200, and the placement matches to play again.
     `ratingOf` (records.js) falls back on it, so the queue, the lobby and
     the first rated match all see it.
   - **Rate limits** (`pvp/src/limits.js`), per account:
     - queue 90 a minute; referee 120 a minute; friend's matches opened, 30
       in ten minutes. Honest clients ask every 1.5 s at most.
     - Counted in each Worker instance's memory: no storage, approximate.
       Enough to stop a stuck or hostile client before it costs a Durable
       Object request or a database read. A dashboard rate-limiting rule is
       the next layer if one is ever needed.
   - **Flags for review**: `GET /api/pvp/flags`, dev accounts only. Accounts
     ordered by how many different opponents they were flagged against,
     with reasons and matches played, and the latest no-contests. The same
     account flagged against many opponents is the one to look at.
   - **Tested:** the server suite is 226 checks. 15 mutants, one per rule,
     all caught.

**D1** (made on first use, like the rest):
- `pvp_matches`: id, queue, league, rated, both accounts and pilots, the
  winner, the score, the verdict, started/ended, season.
- `pvp_flags`: account, match, reason, when.
- `pvp_ratings` (step 2): account, queue, season, rating, deviation,
  volatility, league, wins, losses.

**Why the referee works:** in lockstep each machine runs both pilots from
the inputs. A modified client changes only its own copy, which then parts
from the honest one. The honest side sees the part and reports it, and the
match is void. One void proves nothing about who cheated; the same account
flagged against many different opponents does.

### Phase 6 — Leagues, ranked, casual, and the gateways

Most of the leagues came with matchmaking (Phase 5 steps 2 and 4): a
league from the ranked rating after five placement matches, ranked flying
its league's pilots and length, casual flying everything owned, and the
season's podium. The queues are a table in `pvp/src/rules.js` (`QUEUES`),
so a new kind of play is an entry, and each entry names its hooks:

```js
export const QUEUES = {
  ranked: { id: 'ranked', n: 'RANKED', rated: true, leagues: true,
            entry: ['signedIn', 'accountAge:24h', 'runs:10'],
            rewards: ['seasonPodium', 'leagueBadge'] },
  casual: { id: 'casual', n: 'CASUAL', rated: false, leagues: false,
            entry: ['signedIn'],
            rewards: [] }
};
```

**Steps** (each pushed to `pvp`, then stop and report):

1. **Entry gates. Done.** `pvp/src/gates.js`: each name in a queue's
   `entry` is a check, and a new gate is one more.
   - `signedIn`; `accountAge:<n>h` (or `d`); `runs:<n>` (the runs in the
     account's save, the game's own profile).
   - Ranked asks a day and ten runs, so a fresh account can't be thrown
     into the ladder to throw matches. Casual asks only to be signed in.
     Dev accounts pass every gate, to test with.
   - Joining a shut queue is refused (403) with the reason.
     `/api/pvp/me` says which queues are open and why not, and the lobby
     turns PLAY RANKED off with that line: "RANKED opens after 10 runs of
     VOIDRUNNER: 3 to go".
   - An unknown gate shuts its queue; it never opens it.
   - Tested: the server suite is 240 checks; 7 mutants, all caught.
2. **League badges and the rewards hook. Done.**
   - A queue's `rewards` names what a finished season pays it, and the
     season close (`pvp/src/seasons.js`, `REWARDS`) files exactly those.
     Ranked pays `seasonPodium` (the top three, `pvp_podiums`) and
     `leagueBadge`. Casual pays nothing.
   - `leagueBadge`: every placed player gets the league they finished
     the season in (`pvp_badges`), filed in batches.
   - A reward added to a queue later is caught up for the seasons already
     closed, and nothing is filed twice. An unknown reward is passed by.
   - The game's awards carry badges as `{ pvpBadge: { season, league,
     rating } }`, beside podiums as `{ pvp: {...} }`. Neither is ever read
     as one of the game's own podiums. Profiles list both (`pvp.badges`).
   - What each is worth: `PODIUM_REWARDS` and `BADGE_REWARDS` (per league)
     in `src/pvp-rewards.js` (renamed from `pvp-podiums.js`). Both are
     empty until the cosmetics (Phase 7).
   - Tested: the server suite is 252 checks; 9 mutants, all caught.
3. **The ad suggestion. Done, as groundwork: off until ads are approved.**
   User, 4 Oct: "it's not an ad break, it's just a suggestion, you can watch
   an ad to get 2 more upgrades to start". Then: "only friendly matches
   (online matches with ads would feel a bit forced in my opinion) and only
   short ads, nothing unskippable (the site is still awaiting approval, so
   lay the groundwork and leave it at that)".
   - **The offer** (`pvp/site/ads.js`, in PLAY A FRIEND): "Watch a short ad
     and your next friend match starts with 2 more upgrades." It shows only
     while an ad is ready, and plays only if the player presses WATCH.
     Closing the ad early just means no bonus.
   - **The provider:** Google's Ad Placement API, rewarded placement
     (`adBreak` type `reward`: `beforeReward`, `adViewed`, `adDismissed`,
     `adBreakDone`). With `PVP_ADS.client` empty, as shipped, nothing is
     loaded, shown or asked for. Google picks the ad: ask for short,
     skippable ones in AdSense.
   - **The bonus:** a watched ad waits in the tab for the next friend match,
     which takes it once (HOST or JOIN). The engine accepts exactly 2, only
     in a friend match (`ROUNDS.adBonus`, rounds.js). Each machine says its
     own in the hello, so both deal the same opening picks. Queued matches
     never carry one.
   - **Trust:** it is the browser's word. No web ad can be verified by a
     server, and a friend match is unrated. A hello claiming any other
     number counts as nothing.
   - **To switch it on:**
     1. PvP's own address (voidrunner-pvp.play101.workers.dev) approved in
        AdSense, with H5 games ads (the Ad Placement API) enabled.
     2. The publisher id in `PVP_ADS.client`. `test: true` shows Google's
        test ads first.
     3. The site's child-directed treatment set in AdSense: the audience is
        young.
   - The belt and result art hooks get each pilot's `bonus`.
   - Tested: server suite 270 (`ads.js` in Node against a stand-in for
     Google's API); engine suite 192 (a friend match with the bonus, both
     games agreeing, a false claim, a queued match without it). 11
     mutants, all caught.

### Phase 7 — Cosmetics, a shop and a currency (user, 4 Oct: not yet)

"Now that we have profiles, we can set up banners and profile decals along
with skins as rewards, and even add a main shop for cosmetics that can use
a currency you get from some sort of progression or playtime achievements.
Don't build it yet."

- **Rewards are cosmetics:** banners, profile decals and skins. Season
  podiums and league badges (`PODIUM_REWARDS`, `BADGE_REWARDS` in `src/pvp-rewards.js`) pay
  these.
- **A main shop** for cosmetics, bought with a currency.
- **The currency** comes from progression and playtime achievements.
- **Profiles** show a player's banner and decals.
- Open, for when it is planned: what earns the currency and how much; the
  prices; whether the shop is in the game, in PvP or both (accounts are
  shared, so either can sell and either can show).

#### Part 1 — profile looks (user, 5 Oct: go)

"Since we need more things to give as rewards, we need gates to be able to
switch out banners and profile pictures, along with profile decals that we
can grant server-side."

Branch `profiles`. The shop and the currency stay for later.

- **Three kinds of look:** a profile's **banner** (the cover), its
  **picture** (the emblem), and **decals** (small badges in a row under the
  name, up to 4 shown).
- **One catalog** (`src/looks.js`) lists every item: its id, its name and
  its **gate**, which says who owns it. The server decides; the page only
  draws what it's told.
- **Gates** (my starting set):

  | Gate | Owned by |
  | --- | --- |
  | `free` | every account |
  | `grant` | only an account given it by hand |
  | `pilot:<id>` | an account with that pilot unlocked |
  | `awake:<id>` | an account with that pilot awakened |
  | `runs:<n>` | an account with at least n runs flown |
  | `podium` | an account on any season's podium (the game's boards) |
  | `pvp-league:<id>` | finished a PvP season in that league or higher |
  | `pvp-podium` | on any PvP season's ranked podium |
  | `supporter` | an account with the supporter flag (below) |

  An unknown gate opens for nobody. Any item can also be granted by hand,
  whatever its gate, and an `all-cosmetics` account owns everything (nobody
  holds it: a `dev` account owns no looks it has not earned, drawn or been given).
- **Granting server-side:** a `look_grants` table (account, item, why,
  when). `npm run grant -- <account> <kind>:<id> "<why>"` adds a row
  (`--remote` for the live database, `--take` to take it back). The why
  shows on the profile, beside the decal.
- **Choosing:** each account's picks live in a `looks` table, checked
  against what it owns whenever they're saved and whenever they're shown.
  A pick it no longer owns (a grant taken back) shows as the default.
  - `GET /api/account/look`: the catalog, each item owned or not (and what
    opens it), and the current picks. Signed in only.
  - `PUT /api/account/look {banner, picture, decals}`: saves picks the
    account owns; anything else is refused.
  - A profile (`/api/boards?user=`) carries its picks, public like the rest.
- **The page:** a signed-in player's own profile has a CUSTOMIZE button,
  opening a panel with three tabs (BANNER, PICTURE, DECALS). Each item is
  drawn live as a preview; a locked one says what opens it.
- **The art:** `profileBanner` and `avatar` get the chosen id (`p.banner`,
  `p.picture`), and a new hook, `decal(g, w, h, t, d)`, draws decals. Today's
  seeded cover and identicon become the free defaults. The rest get my
  first pass, for you to redraw.
- **Steps:**
  1. **Done (e7fc6ea on `profiles`):** the server: catalog, gates, grants,
     picks, the API, the grant tool, and a test suite (`npm run
     test:looks`, 70 checks; 5 mutants, all caught).
  2. **Done:** the page: the profile drawn with its picks, the decal row,
     and the CUSTOMIZE panel, with the first-pass art. Tried on a local
     Worker: signed in on your own page, picked and saved, seen by a
     signed-out visitor, at phone width. The grant tool tried against a
     local database (give, give again, a missing account, list).
- **Supporters (8 Oct, the Patreon's $1 tier):** a SUPPORTER banner,
  picture and decal, all gated `supporter`: one flag on the account
  (`'supporter'` in `accounts.perks`) opens all three. `npm run supporter
  -- <account>` gives it (`--take` takes it back, `--remote` for the live
  database); it adds or removes only that entry, so `dev` and the rest
  stay. Locked, they say SUPPORT VOIDRUNNER ON PATREON. The art (art.js,
  SUPPORTER): a beacon swinging its beam over rising lanterns past the
  player's ship, and a heart cut like a stone, beating, as the picture and
  the decal.
  `npm run test:looks` covers it (90 checks; 5 more mutants, all caught).
  - **The Patreon link (8 Oct, you: "how do we get a supporter's account
    name without asking directly?"):** a signed-in player links their own
    Patreon (`src/patreon.js`): `/api/patreon/link` → Patreon's "allow?"
    screen (scope `identity` only) → `/api/patreon/back`, which keeps their
    Patreon user id and whether they pledge $1+ to the campaign, and opens
    the gate. Patreon's webhook (`/api/patreon/hook`, HMAC-MD5 signed)
    follows pledges made, changed and ended; a deleted pledge closes the
    looks at once. One Patreon links one account (linking again moves it).
    `npm run test:patreon` (73 checks against a Patreon of its own; 11
    mutants, all caught). Step 1 is the server; step 2 is the page's LINK
    PATREON button and the `?patreon=` message it comes back to.
  - **Step 2, the page (8 Oct):** CUSTOMIZE has a supporter strip under
    its tabs: SUPPORT VOIDRUNNER ON PATREON with PATREON PAGE ↗ and LINK
    PATREON; once linked, where the account stands and UNLINK (asked twice);
    a supporter, gold thanks. LINK PATREON shows on voidrunner.online only
    (elsewhere it says to link from there). Back from Patreon, the panel
    opens again with how it went in the strip (gold, plain or pink), or a
    notice where no panel can open (signed out, on the boards); the word is
    read once and taken off the address. Tried in a browser on the real
    Worker's replies: back linked, no pledge, denied, signed out, given by
    hand, switched off, the unlink, and at phone width.
- **Open:**
  - The starting catalog (in step 1) is mine: which items, and their gates.
  - Whether the game itself shows any of it (the account chip, co-op name
    tags), and whether PvP's belt and result do.
  - Whether `PODIUM_REWARDS` / `BADGE_REWARDS` should name items too, or
    whether gates (`pvp-podium`, `pvp-league:`) are enough.

### Phase 8 — Bots, while the queue is empty (user, 9 Oct)

"The pvp lobbies are pretty empty right now, we need to introduce bot
lobbies but not make it intrusive." Then: "Don't offer bots, just don't push
bots over regular players, also make them better the higher rated the player
going against them." Then: "you can rate bot matches too but make them more
difficult in general."

- **Nobody is offered a bot or asked.** The queue finds one by itself, the
  way it finds a match, and only when it has nobody:
  - The Matchmaker pairs real players exactly as before, first, every beat.
    Only a ticket still unpaired after that, and waiting `BOTS.after` (20 s
    casual, 30 s ranked), is given a bot (`pvp/src/bots.js`, `botFor`). Its
    poll says `{ state: 'waiting', bot }`.
  - The ticket stays in the queue, as pairable as ever. A real player who
    can be paired with it is, bot or no bot. Two players each flying a bot
    meet as soon as the window covers them.
  - Done with a bot (the player leaves its match), the poll says
    `botOver: <its id>`, and another comes only after `BOTS.again` (15 s)
    more with nobody.
  - A hidden pilot's ticket never gets one: it waits for the #1.
- **Better against a better player, and hard in general.** The bot's skill
  (0 to 1) comes from the player's ranked rating, the one both queues match
  on: `BOTS.curve`, 900 or below is 0.25, 1500 (a new player) is 0.65, 2000
  and up is 1. Skill is judgement only (`BRAIN` in `pvp/site/js/bot.js`):
  how late it sees its rival, how far its aim wanders, how much it leads,
  how often it sidesteps or parries, how often it uses its kit, how long it
  weighs a card and whether it takes the rarest; and from 0.5, closing on a
  rival that is low and never letting off the trigger. It never gets more
  health, damage or upgrades than a player would.
- **What it flies.** By the ticket's bracket: in ranked below platinum, a
  base pilot, never awake; from platinum, any pilot, awake where it has a
  form; in casual, any pilot, awake from skill 0.6. No reward upgrades.
  Its name is `BOT ` and a callsign, so it never passes for a person.
- **How it plays** (`pvp/site/js/bot.js`, mode `bot`). On the player's own
  machine, in the game's own lockstep with no second machine: the player's
  pilot first, as a host's is, the bot's second. The bot's record for each
  step is written as the player's own is sampled (`LS.source`), so it flies
  under the same input delay a person would, and its cards ride its records
  as a guest's do. `rounds.js` runs the match as any other, best of three.
  Its dice are its own, never the run's.
- **The queue, while it plays.** The play page polls the ticket every 2 s
  with the lobby's own tab mark. A real opponent found: A PILOT WAS FOUND,
  and 1.8 s later the play page opens the real match. Back to the lobby
  (BACK TO THE LOBBY, or quitting from the pause screen): the lobby carries
  the search on with the same ticket and clock (`vr_pvp_search`), joining
  again if the ticket went meanwhile. Closing the tab leaves the queue.
- **Rated in ranked** (the Matchmaker's `bot` op, `objects.js`; `recordBot`
  in `records.js`). Nothing referees a bot match, since no other machine
  plays it, so its result is the player's word. What a word can get is
  kept small:
  - Its page says `start` for the bot its ticket was handed; only then is
    the match kept (`q.bots`, apart from the ticket, so a ticket dropped
    meanwhile loses nothing), and only once is it rated.
  - Then `over` with the score, no sooner than `BOTS.least` (15 s) after
    the start and only as a best of three; or `quit`, a loss, which the page
    sends when the player walks out (BACK TO THE LOBBY or the pause screen
    mid-match, or closing the tab). A started match that says nothing of its
    end for `BOTS.expire` (20 min) is a loss too (`quiet`).
  - A real opponent found mid-match lets it go, unrated.
  - The bot is an opponent at the rating its skill stands for (the player's,
    kept within the curve) plus `BOTS.edge` (100), at a deviation of
    `BOTS.rd` (150), so a bot moves a rating a little less than a settled
    player does. It is nobody's row.
  - **A win against a bot never lifts a rating past `BOTS.ceiling`, VOID's
    line (2100).** A rating already past it stays where it was; a loss counts
    in full. VOID, and the season's podium and the hidden pilots' challenges
    with it, are earned against people.
  - Recorded in `pvp_matches` like any match (`id` 'bot' and its id, `b`
    'bot:' and its name, `reason` bot, quit or quiet). Profiles show the bot
    by name, linking nowhere (`src/profiles.js`). It counts for placements.
  - The result screen says RATING THE MATCH, then rolls the rating from
    before to after (`art.js`: verdict `{ v: 'played', won }` and `rating`),
    in the player's league once placed.
  - Casual bot matches are never rated or recorded: BOT MATCH, UNRATED, NOT
    RECORDED (`{ v: 'bot', won }`).
- **The open risk:** a modified page can still claim wins. The limits above
  (only handed and started bots, once, a plausible time and score, about
  one bot per 35 s per ticket, nothing past VOID's line) cap what that buys:
  at most a place below VOID. A daily cap on rated bot matches is the next
  lever if it is ever needed.
- **Tested:**
  - `npm run test:pvp`, server part 436 checks: the curve, the bot's rating,
    what a bot flies by bracket, the Matchmaker's order (a real player first,
    one past its wait included), two far apart meeting while both fly bots,
    `botOver` and `BOTS.again`, ranked's longer wait, a hidden pilot never
    getting one. Rated: only the handed bot started by its own player, too
    soon refused, a score that is no best of three refused, won and lost
    each rated once against the bot's rating (checked against Glicko-2
    itself), walking out a loss, a real opponent voiding it, going quiet a
    loss after the expiry, the ceiling (stopping at VOID's line, lifting
    nobody past it, a loss counting in full), casual never kept, the route's
    checks. The lobby's own script runs in Node against the Worker: a
    search, the bot found, the play page handed it with the search, the queue
    not left, the search carried on when back, a real player found from
    there, a lost ticket joined again, an old note ignored.
  - The engine part, 323 checks: a whole bot match on the real engine, the
    player's pilot flown by the test bot. The bot picks every card it is
    owed, its hits go through the same caps, nothing piles up, and the only
    requests are the queue's. Casual: unrated, NOT RECORDED. Ranked: the
    page says it started, the belt says RATED in GOLD, and at the end the
    rating rolls from before to after exactly as the database has it; then
    walking out of one is a loss. A real player queues mid-match, and the
    page joins them. A ranked search flies ranked's loadout; a badly
    described bot is still a game pilot named BOT. And skill shows: against
    a pilot that never moves, on a clean map, the best bot wins far sooner
    than the gentlest (about 25 s against 65–135 s).
  - `npm run test:boards` (74): a bot match on a profile, named.
  - 43 mutants, one per rule; 42 caught. The one missed (a hidden pilot's
    ticket given a bot) behaves the same, since hidden tickets are already
    kept out of every pairing.
- **Balance** (open, yours to playtest): `BOTS.after`, `BOTS.again`,
  `BOTS.curve`, `BOTS.edge`, `BOTS.rd` and `BOTS.ceiling` in
  `pvp/src/bots.js`, and `BRAIN` in `pvp/site/js/bot.js`. Against the tests'
  own bot (which always leads its shots), on a clean map: skill 0.25 (900
  and below) takes a fair bite out of it without winning, 0.65 (1500) wins,
  and from 0.86 (1800) up it wins 2–0.

#### The bot's kit, and EMBER's heat in a duel (user, 10 Oct)

"Improve vagrant parry logic and transformation activation logic as well as
the move-using logic, and lastly make the heat meter fill up for evolved
ember with player hits as well since it doesn't work for now."

- **EMBER's heat, for everyone in a duel** (`duel.js`; two one-line hooks in
  the engine's `lanceTick`, which do nothing in the game). Awake, the vent is
  paid by closeness (by the second, and by the share of a body's health a
  hit takes, the more the closer). A stand-in has a billion health that never
  moves, so a hit on the other pilot paid nothing: an EMBER won a match 2–0,
  two whole health bars, and its vent stood at 25. Now:
  - `VR_PVP.heat(e)`: what the lance's blow just took of the pilot (the
    duel records it on the stand-in, each blow overwriting the last, paid
    once), as `DUEL.heat` (28) bodies' worth for a whole health bar.
  - `VR_PVP.near(close)`: the other pilot counts as at least
    `DUEL.heatNear` (0.3) close from anywhere the lance reaches. A rival is
    one body that keeps away; in a crowd, past 240 px pays nothing.
  - Measured: about one health bar of hits fills it at lance range
    (130–190 px), about one and a half from the far end (230–290 px).
- **The parry** (`bot.js`, `parry`):
  - `incoming` reads what will land on the bot and when: rounds (against
    its own heading, so a round that will pass behind it is no blow), a
    lance (a beam across it, or the aim on it with the shot about to go), a
    swing begun within reach (noticed `swingSee` steps late on lower skill),
    the army leaning in.
  - It presses so the blow lands at the window's opening: the press lands
    `LS.delay` steps after the next one, and the opening is perfect. With
    another blow right behind, the very first moment, so one window takes
    both (a gun's rounds are ~0.22 s apart; the window is 0.24).
  - A timing error drawn once a blow, smaller with skill; never on a
    cooldown; the guard held on the rival until the window closes, so the
    counter goes along it; the riposte swung the moment it can land.
  - While a round is coming it holds its heading. Turning under a round
    made the reading a lie: rounds taken for misses that landed, guards
    raised at ones that passed.
- **The transformations:**
  - OVERDRIVE and SUPERUSER: a full meter, spent once the rival is within
    650 px, a moment late on lower skill (`wake`). The old bot pressed F
    only for an EMBER that was not awake, where it does nothing.
  - RONIN has no key: a perfect parry at a full chain (`CHAIN_MAX`) wakes it.
    So the bot tries hardest at a chain one to three short: likelier to
    try, tighter timing, in close. Under a lance, a dash timed to the end
    of a window covers the gap after it, so the beam cannot break the chain.
- **The moves:**
  - EMBER saves its heat for one move at a time (`planOf`: SCORCH, PYRO,
    BRAND, FUSION, the dearer likelier with skill) and spends when the
    rival is where that move wants it. Saving instead of always buying the
    cheapest is what lets it reach BRAND and FUSION.
    - PYRO is laid where the rival will be when the column rises.
    - BRAND's mark goes where the rival will be when the foot comes down,
      with the ring after it when hot enough.
    - FUSION closes in, on autofire.
  - THE HACKER: ROOT once (then fights at the jab's reach), the mane at the
    rival, the zone where it is going, SAP when hurt with an army to drink.
  - RONIN: LAST VOW at 30% health, STILL WATER when a blow is coming and the
    parry is not ready for it, and the cleave then the dash (a Z-then-X
    chain), the dash aimed through the rival.
- **Measured** (one long match against the tests' own pilot, skill 0.85):
  - The old VAGRANT bot never parried a lance or a swing once; against
    VOIDRUNNER it caught 77 rounds, 50 perfect. Now it parries all three:
    against VOIDRUNNER 110 (96 perfect), against a lance about 100 (nearly
    all perfect).
  - A chain of 8 and RONIN awake, against a gun.
  - EMBER reaches OVERDRIVE 1–3 times in three minutes and uses all four
    moves; THE HACKER, given its root, SUPERUSER with ROOT, the mane and
    the zone.
- **Tested:** `npm run test:pvp`, engine part 335 checks.
  - An awake EMBER's hits fill most of its vent in one health bar (the
    game's own reckoning, hooks off, leaves it under 35), from the far end
    of the lance too, and each blow is paid once.
  - The VAGRANT bot parries a gun, mostly perfectly, and a lance.
  - RONIN wakes on its perfect parry at a full chain, then its moves.
  - OVERDRIVE and SUPERUSER from full meters, then their moves.
  - The game's determinism and lockstep suites are unchanged.
  - 12 mutants, one per rule (each hook, the floor, paying once, a lance
    read as a blow, the press and its timing, each form's waking and each
    kit's moves), all caught.
- **Open:** THE HACKER's root fills only from bodies its army takes, which a
  clean map never has, so SUPERUSER needs an infested one. The same fix as
  EMBER's (paid by hits on the pilot) is ready to make if wanted. OVERDRIVE
  lasts its run length (60 s) in a duel too, but since 16 Oct it ends with
  its round (below).

### The pace of a fight (user, 16 Oct)

"The way fights in PvP work right now makes them drag on and be quite
boring; can you find a way to get good, engaging fights that aren't too
brief."

- **Measured first** (`npm run pace:pvp`, `scripts/pvp-pace.mjs`, new):
  whole matches on the real engine, both pilots flown by the bot's own
  brain (the player's side by a copy of it pointed the other way), every
  pairing of the four pilots, at skill 0.65 and 0.9, base and awake.
  - Base pilots: rounds had a median of 41 s, but a tenth ran past 130 s
    and the longest 313 s. Gun against gun was the drag: VOIDRUNNER and
    THE HACKER rounds of 80 s to 5 min, the pilots 250–500 px apart 80–90%
    of the time, trading near misses.
  - Awake: 28% of rounds were over in under 15 s, as short as 6 s. A form
    woken late in one round was still on when the next began (a minute
    each), and that round was over in five seconds.
  - What did not help: more damage a hit with tighter caps (gun duels are
    short of hits, not of damage) and a smaller arena (it only shortened
    the fights that were already short).
- **OVERTIME** (`rounds.js`; `duel.js`, `maps.js`; one draw hook in the
  engine, `drawArena` → `PVP.arena`). A round still on at 40 s goes to
  overtime:
  - the walls close in on the middle at a steady pace over 20 s, to a box
    480 by 320, where there is no keeping away (a 640 by 420 box still
    let two guns circle at 300–400 px);
  - every blow between the pilots grows 8% a second (`M.surge`, x2.6 once
    the walls are in), applied before armour and under the same caps, 14% a
    blow and 34% a second, so a round still never ends in one blow;
  - nothing is won back: each pilot's health is held at the lowest it has
    been since overtime began (regeneration, a heal, a card, a revive's
    health all taken back at the next step), and a spent shield is not
    regrown. Second Wind still saves a killing blow, with no health back;
  - the room sends nothing more.
  - Seen: the HUD counts the last 10 s down (OVERTIME IN 7S), then says
    OVERTIME · BLOWS ×1.4 · NO HEALING; a banner as it starts; the walls
    beat red, the floor past them dark; the result marks the round OT.
  - Every round starts with the walls open, the clock and the hold fresh.
  - A hidden pilot's one long round (best of one) has no clock, as you asked
    for it; `OVERTIME.oneRound` gives it one.
  - The numbers are `OVERTIME` in `rounds.js`. `npm run pace:pvp -- --set
    OVERTIME.at=50,OVERTIME.ramp=0.05` tries others without editing a file.
- **Forms end with their round** (`rounds.js`, `startRound`): OVERDRIVE,
  SUPERUSER and RONIN, woken in one round, are ended at the start of the
  next (their clocks left a moment, so the engine ends each its own way). A
  meter still filling carries over, like the build.
- **Measured after** (the same matches, 6 seeds each):

  | | before | after |
  | --- | --- | --- |
  | base: median round | 41 s | 39 s |
  | base: a tenth of rounds longer than | 130 s | 64 s |
  | base: longest round | 313 s | 84 s |
  | base: rounds over 2 min | 11% | none |
  | base: match (fought), a tenth longer than | 302 s | 152 s |
  | awake: rounds under 15 s | 28% | 19% |
  | awake: longest round | 187 s | 84 s |

  - About half the base rounds reach overtime (nearly every gun duel, few
    others), a third of the awake ones; once in it, a round lasts a median
    of 12–16 s more, 30 s at most for nine in ten.
  - Nothing got shorter: a tenth of base rounds were over within 17 s
    before and after, and of awake ones within 9 s before and 11 s after.
- **Tested:** `npm run test:pvp`, engine part 366 checks.
  - The two-machine match plays with overtime brought forward (6 s, the
    walls in over 6; at 12 s and 8, a random match of two short awake
    rounds never saw it, one run in several): rounds go to overtime on
    both, never early, the walls close (within a second of the clock, and
    2% of the way, as the arena eases after its mark) and the held health
    only falls, with the walls in every fingerprint and both games the same
    step for step. The result marks which rounds went to overtime.
  - The rules one at a time: nothing before 40 s, the countdown, the
    banner, a blow worth 1.8 at ten seconds in, the caps over x3.4, the
    walls halfway at halfway, shut at 480 by 320 on the middle and no
    further, a pilot outside them put back, a heal, regeneration and a
    revive's health taken back, a shield not regrown, the room silent, no
    overtime out of a fight or in a hidden pilot's round, and the next round
    opening the walls and ending OVERDRIVE and SUPERUSER.
  - 13 mutants, one per rule; 12 caught. The one missed (the growth after
    the cap rather than before) behaves the same, since `hurtPlayer` holds
    the duel's cap again.
  - The server part (456) and the game's determinism, lockstep, outside
    pilots, tutorial, ALL HALLOWS, FORGOTTEN TALES, live, music,
    achievements, FROM ABOVE, THE UNWRITTEN and ONE POINT OH suites pass
    unchanged.
- **Open** (yours to playtest; bots can't settle balance):
  - An awake EMBER is the fastest fight left: its rounds have a median of
    16 s, and it takes about two in three of them. `DUEL.pilots.ember`
    (or a factor for its awake lance alone) is the lever, if people agree.
  - The bots' VAGRANT wins nearly every round against the others. Its parry
    timing is better than a person's, so this says more about the bot.
  - `40 s`, `20 s`, `480 × 320` and `8%` are a first setting, made against
    bots that dodge more than most people do: real gun duels should reach
    overtime less often.

### VOIDRUNNER's evolution in a duel (user, 21 Oct)

"Add voidrunners evolution to the pvp worker since it doesn't work right now
(no graze meter ever shows up)."

- **Why nothing showed:** IMAGO's HUD (`drawImagoHud`) returned at once in
  PvP, and nothing could fill the meter. GRAZE is paid by the room's rounds
  passing close (`imGrazeRound`, in `updateEBullets`), but the other pilot's
  rounds are its own shots at a stand-in (`bullets`, not `ebullets`), and a
  lance or a blade throws no rounds at all. `imEvoOf` was off in PvP too, so
  V (ENDLESS FORMS) grew nothing.
- **Now** (the engine, IMAGO IN A DUEL; nothing changes outside PvP):
  - The meter is on the HUD, as in a run.
  - `imGrazeDuel` (in `updateBullets`, on the other pilot's turn): one of its
    rounds that passes within `IM_GRAZE_R` of this pilot's hull and leaves
    without landing pays `IM_PAY` (2), one dashed through `IM_PAY_DASH` (8),
    by the run's own rule. One that went through it (a piercing round) has
    landed and pays nothing; this pilot's own rounds never pay it.
  - `imGrazeDuelTick` (each step, on this pilot's turn): the other pilot's
    lance, a beam (or its twin's) that came within `IM_GRAZE_R` of the hull
    and ended without touching it, and its blade, a swing whose edge came
    that close and never struck the stand-in, pay one graze each (a swing
    settled as it ends, or as the next begins on its heels).
  - The room's rounds in an infested arena pay as they do in a run.
  - Z X C V all run, ENDLESS FORMS included; while it evolves, a graze is
    PROGRESS, as anywhere.
  - THE ARMORY's wheel (C) holds the hull while it is open, but in a duel it
    does not slow the room (`ARM_SLOW`): the room is the other pilot's too,
    and an open wheel could have held a duel at an eighth of its speed for
    as long as it liked (Bullet Time is banned from a duel for the same
    reason).
  - IMAGO ends with its round (`rounds.js`, `startRound`), as the other
    forms do; a cut-in still playing is cut short with it.
- **The bot** (`bot.js`, `kit`): F on a full GRAZE (`wake`, as the others),
  V at once, X FLUTTER when a blow is about to land, Z's eyespots thrown
  where the rival will be when they burst. It leaves THE ARMORY shut: it is
  a wheel picked with the aim.
- **Measured** in Chromium, a bot match: flying round a gun bot at 170–260
  px without firing, the meter was at 8 four seconds into the fight and full
  at fourteen.
- **Tested:** `npm run test:pvp`, engine part 381 checks.
  - The bot's rounds fill an awake VOIDRUNNER's GRAZE, and the meter draws.
  - The rules one at a time: a round passing close pays, one wide, its own,
    or one that pierced it does not, a dash through pays the dash; a lance
    close but never on it pays once, one on the hull (its twin's too) or
    wide does not; a swing whose edge came close and missed pays, one that
    struck, fell short or went the other way does not, and two on each
    other's heels pay twice.
  - F wakes IMAGO, V grows ENDLESS FORMS, Z throws; the screen draws it; the
    armory open leaves the duel at speed; IMAGO ends with the round.
  - A VOIDRUNNER bot wakes IMAGO on a full GRAZE, grows ENDLESS FORMS and
    uses FLUTTER and the eyespots, and the other screen draws it.
  - 3 mutants (the HUD's old PvP return, the rounds' graze unhooked, the
    armory's slow in a duel), all caught.

### A hidden pilot's own shots, and its strike under its own cut-in (user, 28 Oct)

Before the story fight: a hidden pilot's shots could not be countered, never
filled VOIDRUNNER's GRAZE, and a move whose strike lands while its own
cut-in plays did nothing at all.

- **Why:** a kit from the vault may throw shots of its own (kept in its own
  state, moved and landed by its own step) instead of the game's rounds.
  Everything that answers the other pilot's blows in a duel reads the game's
  rounds (`bullets`, `ebullets`), so none of it saw them: no graze, no bot
  reading them coming (so no parry, sidestep, FLUTTER or STILL WATER), and
  a parry that refused one blow left the shot flying to land again. And
  `hurtPlayer` refused every blow while any hidden pilot's cut-in held
  (`outsideCutAny`), its own strike included.
- **Now** (OUTSIDE PILOTS and IMAGO IN A DUEL in the engine; `duel.js`,
  `bot.js`):
  - A new optional hook, `shots()`: the kit's own shots in the air, as the
    live objects it keeps, each with `x`, `y`, `r` and, moving, `vx`, `vy`.
    Read through `outsideShotsOf(k)`, and the other pilot's through
    `outsideShotsTheirs()`. A shot the duel stops is marked `gone = 1`,
    which the kit drops; the duel writes only plain numbers on them
    (`imNear`, `imPaid`, `gone`), so lockstep and snapshots carry them.
  - GRAZE: on the hidden pilot's turn, once its kit has stepped
    (`imGrazeDuelShots`), by the rounds' own rule: one passing within
    `IM_GRAZE_R` of an awake VOIDRUNNER's hull and leaving pays `IM_PAY`, one
    dashed through `IM_PAY_DASH`. Its kit says where it lands, so one that
    touched the hull undashed has landed, and pays nothing.
  - A bot sees them coming as it sees rounds (`incoming`), and so parries,
    sidesteps or FLUTTERs them.
  - THE VAGRANT's parry stops them within arm's reach, as it does the room's
    rounds, and a counter's wave (a perfect parry's, STILL WATER's) stops
    those it crosses.
  - A blow carries who dealt it (`opts.pvp.by`, from `land`), and a hidden
    pilot's cut-in never holds its own blow. The other pilot's blows, and the
    room's, are held by it as before.
- **The vault's module** must hand its shots to `shots()` and drop the ones
  marked `gone`; a module without the hook behaves as before. The module's
  own changes are put with `npm run vault -- put`, never in this repo.
- **Tested:** `npm run test:pvp`, engine part 400 checks (402 with
  `--outside` and the module).
  - The rules one at a time, with shots put by hand: one passing close pays,
    one wide, one that touched, one stopped, or one read on any turn but its
    own pilot's does not, a dash through pays the dash; only plain numbers
    are written on them; a bot weighs one coming at it as a round; a parry
    stops one within reach and not one across the room; a counter's wave
    stops the one it crosses and not one beside it.
  - Under its forced cut-in, its blow on the other pilot lands, while the
    other pilot's blow on it, and the room's, are still held (its `hurt()`
    never asked).
  - In play, the tests' stand-in's sparks (C, its own shots) fill an awake
    VOIDRUNNER bot's GRAZE, and a VAGRANT bot parries them out of the air;
    with `--outside`, the module's own fire does both.
  - 7 mutants (the cut-in's exemption, the graze unhooked, a touch counted
    as a near miss, the parry and the wave not stopping them, the bot blind
    to them, stopped shots still read), all caught.
  - `test:outside` 84, `pvp.mjs` 474, lockstep and determinism unchanged.
  - Not this change: "and the best does it far sooner" (the bots' timing,
    two runners and no hidden pilot) plays an unseeded fight, and fails now
    and then on `main` too (3 runs in 10 there).

### A hidden pilot's duel floor (user, 28 Oct)

The story fight was over in its first phases, and scaling the hidden pilot's
blows down barely changed that.

- **Why:** `hurtPlayer` makes every blow that lands take at least one point
  of health. A hidden pilot whose rules scale its blows far down (and whose
  kit lands many small ones) had nearly all of them lifted to that point, so
  its `scale` stopped meaning anything below it, both ways.
- **Now:** a hidden pilot's duel rules (`def.duel`, `def.story.duel`) may
  carry `floor`, the least a blow that lands takes, beside `scale`,
  `hitCap` and `burstCap`; the taker's has the say, then the dealer's
  (`duel.js`, `land`, handed to `hurtPlayer` as `opts.pvp.floor`). Without
  one it is the game's 1, so every other duel is as it was.
- The story fight's numbers themselves (its caps, its pace, what the
  challenger is given) are the module's, put with the vault, never here.
- **Tested:** `npm run test:pvp`, engine part 402 (404 with `--outside`): a
  blow under a point of health stays under it with a floor and is a whole
  point without; a module's floor is kept, one not over 0 dropped. 3
  mutants (the floor ignored, not kept, not handed in), all caught.

### A friend's match with a hidden pilot: story practice, sent nowhere (user, 28 Oct)

"Make friendly matches using [the hidden pilot] trigger a story fight with
no feedback to the server so we can practice." Story practice against a bot
was there already; this is the same against a person.

- **When:** a friend's match (a code, no `match.sides` from the server) with
  a hidden pilot on either side is the story fight (`rounds.js`, `M.story`):
  its script, rules and phases, one round, as a queued story match plays it.
  The lobby says so under the pilot picked (`#friendStory`) and offers FROM
  PHASE; the host's pick rides its hello (`storyFrom`), so the guest, who
  needs no perk, opens on the same phase.
- **Sent nowhere** (`M.practice`): the referee opens and joins as ever,
  since that is how the guest's machine is handed the hidden pilot's code
  (`hidden.js`), and then stops (`referee.js`): no report, no result, no
  record. Nothing is kept or sent on air, even for a dev's WATCH
  (`onair.js`, `recordable`); its Match object lapses unreported, which also
  takes it off ON NOW. The result screen says `story practice · nothing sent`.
- **Unless put on air** (merged with main's rehearsals, 29 Oct): main had
  made a friend's story fight opt-in, a host's STORY box, and on air with a
  pill for the watch link. Here it is automatic and silent, and the box is
  now ON AIR instead (`#friendAir`, in the host's hello as `air`). Ticked,
  the practice goes to the referee and the relay as any friend's match
  does, pill and all.
- **The phase on air:** the broadcast's header carries `story` and now
  `storyFrom` too, and a viewer's copy (or a replay) opens on that phase
  (`watch.js`). Before, a practice put on air from phase II to IV, against
  a bot or a friend, played on its viewers from phase I and parted from the
  fight.
- **Tested:** `npm run test:pvp`. Engine part 427 (430 with `--outside`): a
  practice match hosted from phase III, both sides in practice and story on
  that phase, best of one, the story's caps, no steps kept for a watcher;
  to its end the referee only opened and joined, nothing on air, nothing
  recorded, the note shown; one fought to a knockout the same. A rehearsal
  put on air from phase II: the referee has it, the pill, and a viewer in
  step on phase II; a bot practice on air from phase III, the same. Server
  part 498: the lobby's note, the phase and ON AIR in the host's hand, none
  for another pilot. Lockstep, determinism, live, outside green. 15
  mutants, all caught (before the merge: practice never on, the referee
  still reporting, practice on air, the header without the story, the
  host's phase not in its hello, no note, the phase not in the hand, the
  lobby note never shown, never updated on a change; after: on air still
  silent, the guest deaf to it, practice kept for a dev, the header or the
  viewer without the phase, the lobby dropping ON AIR).
- A parry test of VAGRANT's (a share of perfect parries over 30 tries) can
  fall just short at random (17/30 once); it passed on the next runs and is
  untouched here.

### A hidden pilot's dash in a match: one press, heard once (user, 30 Oct)

A hidden pilot's blink that answers a second press at once (out, then back
inside its own cooldown) never moved it in a match, though it did in the game.

- **Why:** the game lets go of a dash key the moment a dash takes it
  (`inputDashTaken`), so a press reaches the `dash` hook once. A match cannot:
  each step's record was read off the keys a few steps before it plays, so a
  tap of space reached the hook several steps running, and the second of them
  was taken as the second press. A held key was also taken again as soon as
  the blink's own cooldown ran out under it.
- **Now:** once the hook takes a press, the pilot does not hand it in again
  until a step where the key is up (`P.oxDashDown`, kept in snapshots like the
  rest of a pilot). In the game nothing changes: the key is already up the next
  step. The kit was fixed on its own side too (the vault), so either alone holds.
- **Tested:** `npm run test:pvp`, engine part 428: the test pilot holds space a
  second in a bot match and blinks once, though its cooldown ran out under it;
  let go and tapped, it blinks again. Without the fix: twice, then a third.
  `test:outside` 84, lockstep green.

## The shared data (D1)

Tables are made on first use (`CREATE TABLE IF NOT EXISTS`), like
`store.js`, so there's no migration step to forget.

| Table | Holds | Written by |
| --- | --- | --- |
| `accounts` | id, login name, display name, password hash, recovery-code hash, first pid, perks, created/updated | main (PvP too, via the shared module) |
| `sessions` | SHA-256 of the session token, account, created/seen/expires | both |
| `account_pids` | every profile id linked to an account | main |
| `saves` | per account: revision, the profile, the `unlocks` summary | main (PvP reads) |
| `auth_gate` | rate-limit counters for sign-in, sign-up and recovery | both |
| `scores` | per board and player: callsign, account, pid (never shown), score and the run's stats, when | main |
| `pvp_ratings` | account, queue, season, rating, deviation, volatility, league, W/L | PvP |
| `pvp_matches` | id, queue, league, seed, players, result, fingerprints, at | PvP |
| `pvp_flags` | account, match, reason | PvP |

## Security, briefly

- **Passwords:** scrypt (N=2^14, r=8, p=1, 16-byte salt), stored with its
  cost so it can be raised later. About 45 ms of CPU each.
- **Sessions:** a 32-byte token, of which only the SHA-256 is stored.
  - The cookie is HttpOnly, Secure, SameSite=Lax, Path=/api, and lasts 90
    days, renewed at most once a day while in use.
  - Changing or recovering the password ends every other session.
- **Hand-off codes** are single use, last 60 seconds, are stored hashed, and
  travel after the `#` only.
- **Cross-site requests:** every write must be JSON and come from an allowed
  Origin. The SameSite cookie is a second wall.
- **Rate limits** are set generously, because a classroom shares one
  address:
  - Failed sign-ins count per address and name, and per address.
  - Sign-ups count per address per hour.
- **Names:** 3–16 characters of `a-z 0-9 _ -`, unique regardless of case.
  Dev account names and words like `admin` are reserved.
- **Trust:** the `unlocks` summary and scores are the client's word. Leagues
  and the referee keep ranked matches honest, since a modified simulation
  splits from the honest one.

## Still open (none block Phase 2)

1. **"Base pilots" in low leagues:** I've read it as VOIDRUNNER and EMBER,
   and not awakened. Should EMBER's evo be allowed down there?
2. **League cutoffs:** the numbers above are placeholders until there are
   real matches to tune them on.
3. **The in-game board:** should it switch over to the new `scores` table
   (so it agrees with the page exactly), or keep its top-100 document?
4. **Mario (`DEV_PIDS`):** his perks stay keyed by his pid, since he has no
   account yet. If he makes one on that pid, every device he signs in on gets
   them. Once he has one, it can carry `['dev']` itself and his line can go.
