# chromebook-gamez

VOIDRUNNER — a single-file neon roguelite arena shooter, hosted on
**Cloudflare Workers**.

## How it is put together

| Piece | What it is |
| --- | --- |
| `index.html`, `check.html`, `privacy.html`, `hl-art.js` | The game, the deployment check page, the privacy page, and the ALL HALLOWS art. Served as static files. |
| `icon.svg`, `icon-*.png`, `manifest.webmanifest`, `og.jpg` | The game's icon, what makes it installable as an app, and the picture a pasted link shows. See "Sharing and installing" below. |
| `leaderboard/` | The standalone leaderboard page at `/leaderboard/`: every board, every pilot, and a search. Its own small files, not part of the game's. |
| `surveys/` | The admins' survey results page at `/surveys/`: what players answered in the menu's QUICK SURVEY, counted. See "Surveys" below. |
| `bugs/` | The admins' bug reports page at `/bugs/`: what players sent from REPORT A BUG, to read and mark off. See "Bug reports" below. |
| `src/` | The Worker: `/api/leaderboard` (boards, seasons, awards, vigil, dev logins), `/api/room` (LAN co-op signalling), `/api/turn` (the co-op relay), `/api/account` (accounts and cloud saves), `/api/survey` (the menu's surveys) and `/api/bug` (bug reports). Never served to players. |
| D1 database `voidrunner` | Where the leaderboard, co-op rooms and accounts are stored. |
| Cron trigger `5 0 * * *` | Closes a finished season at 00:05 UTC every day. |
| Cron trigger `*/15 * * * *` | Merges in the old Netlify leaderboard store (see below). |
| Custom domain `voidrunner.online` | Where players go. `www` redirects to it. |
| `wrangler.jsonc` | All of the above, as config. |
| `onepointoh/` | ONE POINT OH's copy of the first build (`first.html`, made by `scripts/opo-build.mjs`), its seal and its hooks. Served as static files, in a frame. See "ONE POINT OH" below. |
| `.assetsignore` | Files that must never be uploaded as part of the site. |
| `_headers` | Response headers for the static files. |

### What gets published

There is no build step. Cloudflare uploads the static files straight from the
repo root, skipping everything listed in `.assetsignore`: `node_modules`,
dotfiles, `src/`, `scripts/`, `package*.json`, `wrangler.*`, `CNAME`, and any
`.md` or `.txt` file. The `.txt` rule keeps the ALL HALLOWS drafts private. A
new image or script added beside `index.html` is published automatically.

Cloudflare refuses any single file over **25 MiB**. The game is about 2.4 MB.
The first deploy failed only because it uploaded
`node_modules/workerd` (128 MiB), which `.assetsignore` now keeps out.

## Publishing

Every push to `main` deploys automatically through Cloudflare's GitHub
integration (Workers Builds). Uploading files on GitHub counts as a push. Pull
requests get a preview build first, and its result shows up as a check on the
PR.

Workers & Pages → `voidrunner` → Settings → Build should read:

- Git repository: `vz-12/chromebook-gamez`
- Production branch: `main`
- Build command: empty
- Deploy command: `npx wrangler deploy`
- Root directory: `/`

After a deploy, open `https://voidrunner.online/check.html`. Every line should
be green except "Fireproof", which only warns if a network blocks esm.sh.

### The domain (voidrunner.online)

The game lives at **voidrunner.online**. The domain is attached to the Worker
in `wrangler.jsonc` (`routes`), so every deploy keeps it attached and there
is nothing to set in the dashboard. Deploying creates the DNS records and
the certificate.

- **The domain must be an active zone in the same Cloudflare account.** A
  domain bought through Cloudflare is one already. One bought elsewhere has to
  be added (Cloudflare → Add a domain) and the registrar's nameservers changed
  to the two Cloudflare gives; it is active once Cloudflare sees them.
- **If a deploy fails at the domain step,** the zone usually still has DNS
  records left over from the registrar (a parking page) for `voidrunner.online`
  or `www`. Delete those in the zone's DNS page and deploy again.
- **www.voidrunner.online** is attached as well. The game sends anyone who
  lands there to `voidrunner.online` before loading anything, because a save
  belongs to the address it was made on.
- **The workers.dev address** (`voidrunner.play101.workers.dev`) stays up
  (`workers_dev` in `wrangler.jsonc`), and it is **the address for school
  networks**: filters such as Cisco Umbrella often block `.online` but let
  `workers.dev` through. Everything works there: the game, `/leaderboard/`,
  accounts, co-op. Every link and API call is relative, so nothing sends a
  player back to `.online`; keep it that way, and never redirect this address.
  Saves made there stay there, but signing in to an account carries progress
  between the two addresses.

The `CNAME` file is not used by Cloudflare and is not published.

## Scores from the old Netlify site

Everything saved before the move, and anything players still set on the old
Netlify address, lives in the Netlify site's blob store. Every 15 minutes
`src/sync.js` pulls that store through the Netlify site's key-protected export
endpoint and **merges** it into D1, so nothing set on either side is lost:

- **Season and all-time boards:** one row per name, and the better score stands.
- **Daily boards:** one row per name, and the earlier run stands.
- **Season archive** (which pays podium skins): Netlify's seasons are added
  where D1 has none.
- **Dev-account grants:** per profile, the union of skins and perks.
- **ALL HALLOWS vigil:** per profile, the union of quests done, with the candle
  counts recomputed so no quest is paid twice.

Where to pull from, and the key, are in the D1 row `voidrunner-sync/config`,
never in the repo. The result of the last run is in `voidrunner-sync/state`.
To stop syncing, delete the config row. The export endpoint stops answering on
2026-10-15; after that, delete `src/sync.js`, its call in `src/index.js` and its
cron, and the Netlify site.

## Co-op relay (TURN)

Co-op connects through Cloudflare Realtime TURN, so two players can join from
any networks. The game asks `GET /api/turn` (`src/turn.js`) for short-lived
credentials before each host or join, and holds the link to the relay
(`NET_RELAY_ONLY` in `index.html`).

It needs a TURN key, which only the Worker ever sees:

1. Cloudflare dashboard → **Realtime → TURN Server → Create**. Note the
   **Turn Token ID** and the **API Token**.
2. Workers & Pages → `voidrunner` → **Settings → Variables and Secrets**.
   Add both as type **Secret**, so a deploy never clears them:
   `TURN_KEY_ID` and `TURN_KEY_API_TOKEN`.

Until both are set, `/api/turn` answers 503 and co-op falls back to the old
direct connection (same network only). Each address can get 30 sets of
credentials an hour. Relayed data is billed at $0.05/GB after the first
1,000 GB a month.

## Accounts

Players can make an account in the game (ACCOUNT, in the menu's left column)
with a name and a password. There is no email. The account keeps a copy of
the save, so a player's progress follows them to any device they sign in on,
and to PvP (see `PVP-PLAN.md`).

- **The server** is `src/account.js` (`/api/account`, `/api/account/save`).
  What a session is lives in `src/auth.js`, which PvP's Worker will share.
- **The tables** (`accounts`, `sessions`, `account_pids`, `saves`,
  `auth_gate`) are made in D1 on first use. There is nothing to set up.
- **Passwords** are scrypt hashes. A forgotten password is reset with the
  recovery code the game shows once at sign-up.
- **Sessions** are an HttpOnly cookie, `vr_s`, set for the whole of
  `voidrunner.online`. Expired sessions are swept by the daily cron.
- **The save** is merged with the device's own save through `Save.merge`,
  in both directions, so nothing earned on either side is lost.
- **Not uploaded:** graphics settings, measured costs, volume, aim, the last
  pilot picked, and the profile id stay on each device.
- **Signing out** leaves the device a fresh guest save.
- **Devices:** ACCOUNT → DEVICES lists everywhere the account is signed in
  (browser and system, e.g. "Chrome on ChromeOS") and signs out any one of
  them.
- **Accounts are off in the beta build.**

### Turnstile on sign-up (off until it has keys)

Sign-up can ask Cloudflare Turnstile whether a person is there. Sign-in is
never asked. It stays off until the Worker has both keys:

1. Cloudflare dashboard → **Turnstile → Add widget**, mode **Managed**, with
   all three hostnames: `voidrunner.online`, `www.voidrunner.online` and
   `voidrunner.play101.workers.dev` (the school-network address; leave it
   out and nobody can sign up there). Note the **Site Key** and the
   **Secret Key**.
2. Workers & Pages → `voidrunner` → **Settings → Variables and Secrets**.
   Add both as type **Secret** (a deploy clears plain variables, never
   secrets): `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET`.
3. Add a line about it to `privacy.html`: Turnstile is Cloudflare checking
   the browser at sign-up.

The game is handed the site key by `GET /api/account` and loads Cloudflare's
script only when the sign-up form opens. To try it locally, Cloudflare's
testing keys always pass:
`npm run dev -- --var TURNSTILE_SITE_KEY:1x00000000000000000000AA --var TURNSTILE_SECRET:1x0000000000000000000000000000000AA`.

```sh
npm run test:account                       # about 5 seconds
```

The test runs the real Worker against a real SQLite database (Node's own
`node:sqlite`, through `scripts/lib/d1-sqlite.mjs`). It plays every way into
and out of an account:

- sign-up rules
- wrong answers that all look the same
- the rate limits
- recovery
- changing the password
- the save's compare-and-swap
- writes from another site being refused
- deleting the account
- Turnstile, with Cloudflare's answer stubbed
- the device list, and signing out one device from another

### Patreon supporters

A pledge of $1 or more to patreon.com/VOIDRUNNER opens the SUPPORTER profile
looks. A signed-in player links their own Patreon (`src/patreon.js`), so
nobody has to send a name, and Patreon's webhook keeps it current. A
supporter can also be flagged by hand: `npm run supporter -- <account>
--remote` (`--take` takes it back).

1. Patreon → **Clients & API Keys** (patreon.com/portal/registration/register-clients)
   → the app → **Edit Client**: the redirect URI
   `https://voidrunner.online/api/patreon/back`, exactly.
2. Add the app's `PATREON_CLIENT_ID` and `PATREON_CLIENT_SECRET` as Worker
   secrets (`npx wrangler secret put <NAME> --name voidrunner`). Until both
   are there, the link says it is off.
3. Once the link is live: Patreon → **Webhooks**, pointed at
   `https://voidrunner.online/api/patreon/hook`, with the member and pledge
   triggers, and its secret as `PATREON_WEBHOOK_SECRET`. Without it a pledge
   made or ended after linking is not heard of.

`npm run test:patreon` runs the whole trip against a Patreon of its own.

## PvP

PvP is its own Worker, `voidrunner-pvp`, at
`https://voidrunner-pvp.play101.workers.dev`, on the game's D1 database
(`pvp/`, and `PVP-PLAN.md` for the whole plan). The game's menu has a PVP
button under ACCOUNT. It carries the signed-in player across with a one-time
hand-off code. PvP's BACK TO VOIDRUNNER brings them back the same way, to
whichever address they came from. Accounts are made in the game, never on
PvP.

**Setting up the second Worker (dashboard, once, before PvP ships):**

1. Workers & Pages → **Create → Import a repository** →
   `vz-12/chromebook-gamez`.
2. Worker name **`voidrunner-pvp`**. Root directory `/`. Production branch
   `main`.
3. Build: build command **`node scripts/pvp-build.mjs`** (it makes PvP's
   play page from the game's engine; without it `/play/` is missing), and
   deploy command **`npx wrangler deploy -c pvp/wrangler.jsonc`**. Build
   watch paths: include `pvp/*`, `src/*`, `index.html` and
   `scripts/pvp-build.mjs`. PvP uses the shared accounts and rooms code in
   `src/`, and its copy of the game is made from `index.html`.
4. On the game's own Worker (`voidrunner`), add `pvp/*` to the build watch
   paths' **exclude** list, so a PvP-only change doesn't redeploy the game.

Its first build fails until `pvp/` is on `main`; that's harmless.

```sh
npm run dev:pvp                            # PvP at http://127.0.0.1:8788, beside npm run dev
npm run test:pvp                           # a few seconds: plays a whole match
```

Open the local game at `http://localhost:8787` and PvP at
`http://127.0.0.1:8788`. The two host names keep two cookie jars, as the
real sites do. `npm run dev:pvp` makes the play page first; restart it after
editing `index.html`.

**PvP runs the game's engine** (PVP-PLAN.md, Phase 3).
`scripts/pvp-build.mjs` copies the game's script byte for byte into
`pvp/site/play/index.html`, with PvP's own scripts (`pvp/site/js/`) in
front. The page is generated, never edited or committed. PvP's scripts set
`window.VR_PVP`, which boots the engine sealed (`PVP` and `pvpSeal` in
`index.html`):
- no saves, leaderboard, daily, account sync, awards, event, ads or menus;
- a profile made in memory from the account;
- PvP's own hooks for which pilots there are, what spawns, and its screens.

In the game `PVP` is null and every hook does nothing.

**A match with a friend** (PLAY A FRIEND, in the PvP page). One player
hosts and reads out a code, and the other joins with it. It is the game's
own co-op as it is: lockstep, each player flying their own pilot.
- **Rooms:** the PvP Worker serves `/api/room` from `src/room.js`, on a
  store of its own (`ROOM_STORE`), so game and PvP codes never meet.
- **Relay:** `/api/turn` asks the game's Worker through a service binding
  (`GAME`), so the TURN secrets stay where they are.

**How a match plays** (PVP-PLAN.md, Phase 3 step 3; all of it in
`pvp/site/js/`, run inside the shared lockstep simulation):
- **The match** (`rounds.js`): best of three, and best of five for ranked
  from gold up (`bestOf` in `pvp/src/rules.js`). Three upgrades each to
  start, one more each per 30 seconds of fighting, and one more for whoever
  lost the round. Builds carry over; health and the floor reset each round.
- **Damage** (`duel.js`): every weapon and ability hurts the other pilot,
  through an invisible stand-in for each pilot in the game's enemy list.
  A hit is scaled to a pilot (`DUEL.scale`) and capped: 14% of max health a
  hit, 34% in any one second, so no card wins a round in one blow.
  `DUEL.pilots` tunes each pilot's damage (all 1 for now).
  An awake EMBER's vent fills from its lance's hits on the other pilot: a
  whole health bar pays like `DUEL.heat` bodies, and the pilot counts as at
  least `DUEL.heatNear` close from anywhere the lance reaches. About one
  health bar of hits fills it.
- **Overtime** (`rounds.js`, `OVERTIME`): a round still on after 40 s goes
  to overtime. The walls close in on the middle over 20 s, to a 480×320 box.
  Every blow between the pilots grows 8% a second, under the same caps, and
  nothing is won back: health only falls, and a spent shield stays spent.
  The room stops sending, the HUD counts the last 10 s down, and the result
  marks the round OT. A hidden pilot's one long round has no clock
  (`OVERTIME.oneRound`).
- **Forms end with their round**: a pilot woken in one round (OVERDRIVE,
  SUPERUSER, RONIN) starts the next one unwoken. A meter still filling
  carries over.
- **The pace** (`npm run pace:pvp`, `scripts/pvp-pace.mjs`): plays whole
  matches on the real engine, both pilots flown by the bot's brain, and says
  how long the rounds ran and how many went to overtime. `--set
  OVERTIME.at=50,DUEL.burstCap=0.3` tries other numbers without editing a
  file; `--pairs`, `--skills`, `--seeds` and `--awake` choose the matches.
- **Cards** (`cards.js`): the game's pool, less instant kills, cards that
  break without waves, and economy cards (`BANNED`), never more than four
  bullets a shot, and each player's own reward upgrades.
- **Maps** (`maps.js`): one of seven sectors, clean or infested. Infested
  sends the sector's enemies, six at a time at most. Even odds; 75% infested
  with one HACKER in the fight, always with two.
- **Art hooks** (`art.js`), each drawn every frame onto the game's canvas;
  the file's header says what each is handed. Redraw them without touching
  anything else:
  - `PVP_ART.belt(g, w, h, t, d)`: the map draw at the start of a match,
    with both pilots and the kind of match.
  - `PVP_ART.result(g, w, h, t, r)`: the end of a match (victory, defeat,
    opponent left, no contest), with the rounds (and which went to
    overtime), the damage, the referee's verdict and, in ranked, the rating
    change. The lobby button sits along the bottom.
  - To see them without playing, open `/play/?preview=belt` or
    `/play/?preview=result` (`preview.js`: buttons for every outcome,
    ranked and casual). Locally, `npm run dev:pvp` first.

**Seasons** (PVP-PLAN.md, Phase 5 step 4). Ratings are kept per season,
the game's own (the 6th to the 6th).
- The PvP Worker's daily cron (00:20 UTC, `pvp/wrangler.jsonc`) files each
  finished season's rewards (`pvp/src/seasons.js`). With the
  game's two, that is three of the Free plan's five cron triggers.
- Each queue's `rewards` (`pvp/src/rules.js`) names what a finished season
  pays. Ranked pays a podium (the top three) and a league badge (every
  placed player, the league they finished in).
- Both reach the player through the game's awards and show on their
  profile. What each is worth is `PODIUM_REWARDS` and `BADGE_REWARDS` in
  `src/pvp-rewards.js`, empty until the cosmetics (PVP-PLAN.md, Phase 7).
- A new season starts each player from last season's rating, halfway back
  to 1500, with the placement matches to play again.

**Who may queue** (PVP-PLAN.md, Phase 6). Each queue in `pvp/src/rules.js`
names its entry gates (`pvp/src/gates.js`). Ranked needs an account a day
old and 10 runs of the game; casual only a sign-in. Dev accounts skip the
gates. The lobby turns a shut queue's button off and says why.

**Bots, while the queue is empty** (PVP-PLAN.md, Phase 8). Nobody is offered
a bot and nobody is asked: real players are always paired first, and only a
ticket still unpaired after a wait (20 s casual, 30 s ranked) is given one
to fly meanwhile (`pvp/src/bots.js`, `BOTS`). The player stays in the queue
the whole time: a real opponent who can be paired with them is, and the
play page (`pvp/site/js/bot.js`) lets the bot match go and joins theirs at
once. The bot is flown on the player's own machine and named `BOT …`. Its
skill comes from the player's ranked rating (`BOTS.curve`), and it is hard
in general: the higher the rating, the sooner it reacts, the straighter it
aims, the more it dodges and the more of its kit it uses. It never gets
more health, damage or upgrades than a player would. The brain's numbers are
`BRAIN` in `bot.js`.
- **Ranked bot matches are rated** (casual ones never). The result is the
  player's word, since no second machine plays it, so only a bot the queue
  handed out and the page started is rated, once, with a plausible time and
  score; walking out or going quiet is a loss. The bot is rated a notch
  above the player's level (`BOTS.edge`), and **a win against a bot never
  lifts a rating past VOID's line** (`BOTS.ceiling`): the top, the podium
  and the challenges are earned against people. Recorded and shown on
  profiles like any match, the bot by name.
- **How it fights** (`bot.js`). THE VAGRANT parries: it reads what will land
  on it and when (a round, a lance's beam or charge, a swing, the army) and
  times the window for its perfect opening across the input delay, facing
  its rival so the counter goes home. An awake pilot wakes its form when the
  meter fills (OVERDRIVE, SUPERUSER; RONIN on a perfect parry at a full
  chain), then picks each move by its cost, reach and cooldown, and lays a
  floor move where the rival will be.

**The ad suggestion** (PVP-PLAN.md, Phase 6 step 3), off until ads are
approved. In PLAY A FRIEND, while an ad is ready, the lobby offers: "Watch a
short ad and your next friend match starts with 2 more upgrades." To switch
it on, approve PvP's address in AdSense with H5 games ads (the Ad Placement
API), set child-directed treatment, then put the publisher id in
`PVP_ADS.client` in `pvp/site/ads.js` (`test: true` for Google's test ads
first). Friend matches only; queued matches never carry the bonus.

**Hardening.**
- Per-account rate limits on the queue, the referee and opening friend's
  matches (`pvp/src/limits.js`).
- Dev accounts can review the referee's flags at
  `https://voidrunner-pvp.play101.workers.dev/api/pvp/flags`: accounts
  ordered by how many different opponents they were flagged against. Or
  straight from the database:

```sh
npx wrangler d1 execute voidrunner --remote --command "SELECT a.name, COUNT(*) AS flags, COUNT(DISTINCT CASE WHEN m.a = f.account THEN m.b ELSE m.a END) AS opponents FROM pvp_flags f JOIN accounts a ON a.id = f.account LEFT JOIN pvp_matches m ON m.id = f.match GROUP BY f.account ORDER BY opponents DESC, flags DESC LIMIT 20"
```

## The leaderboard page

`voidrunner.online/leaderboard/` lists every player on every board. That
covers the season and past seasons, all-time, and the daily and past days,
plus a PVP tab that fills in when PvP opens. The game's menu links to it
from under its GLOBAL TOP 5.

- **What it offers:**
  - A search by callsign or account name gives a placement on each board.
    A placement opens its page with the row lit.
  - YOUR PLACEMENT is shown for whoever is signed in. Otherwise it's for the
    save this browser plays under.
- **Where the rows come from:**
  - The boards in the game are one document each, holding only the top
    100. `src/boards.js` keeps a `scores` row for every player on every
    board.
  - Every run filed through `/api/leaderboard` writes its row too.
  - Every 15 minutes the board documents are folded in, which carried over
    everything from before and whatever the Netlify sync merges.
- **Whose a row is:**
  - A signed-in player, or a profile linked to an account, has one row per
    board under the account. Guests have one per callsign, as the boards
    always have.
  - A guest who signs in brings their rows into the account.
- **`/api/boards`:** a page of a board, a search, or a player's own
  placement. Profile ids and account ids never leave the Worker.
- **The art is `leaderboard/art.js`.** Every picture on the page is a named
  hook in it, drawn on a canvas each frame. The hooks are `backdrop`,
  `crest`, `podium`, `medal`, `card`, `empty`, `league`, `title` and
  `record`, plus `theme`, the colours the stylesheet reads. The file's header lists what
  each is handed and how big it is.
  - Redraw a hook in place: the page picks it up on the next load, with
    nothing to lift.
  - A hook that throws is reported once in the console and leaves only its
    own canvas blank.
  - Reduced motion freezes the clock.

### The boards are closed (7 Dec 2026)

A run scored 4,173,973,309, past the 1,000,000,000 the Worker accepts, so
scoring and progression are being reworked. Until then the season, all-time
and daily boards are closed. `BOARDS_CLOSED` in `src/season.js` holds the
date and the reason the page shows.

- **What stops:**
  - `/api/leaderboard` answers a run or a daily with 423 and files nothing.
  - Every board reads empty, in the game and on the page.
  - Searches, YOUR PLACEMENT and profiles show no placements.
  - The season is held, not rolled over, so no podium is paid from a closed
    board.
- **What goes on:** the PvP ladder, profiles, looks, awards already won and
  past seasons.
- **What the page shows instead:** the run that closed the boards, above the
  notice. That is MSR's 4,173,973,309: wave 221, 11,137,431 kills, 2402:20,
  THE LEAK ×6. Its score counts up past the limit it broke (the `record`
  hook). The run's numbers are `BOARDS_CLOSED.record`.
- **To open them again:** set `BOARDS_CLOSED` to `null` and deploy. The held
  season is filed on the next request, the way a rollover always is. A
  Worker variable `BOARDS_OPEN` opens them without the edit (the tests use
  it).

```sh
npm run test:boards                        # a few seconds
```

## Dev accounts

A dev account is an ordinary account with perks: `accounts.perks` in D1,
for example `["dev"]` for the admin pages and the test tools. It owns no
cosmetics: a dev account earns, draws from packs and is granted skins and
looks like anyone (7 Dec 2026). `"all-cosmetics"` is the perk that owns every
skin and look; it is kept and given to nobody. Every device signed in to the
account collects its perks. To give some, run this in the D1 console:

```sql
UPDATE accounts SET perks = '["dev"]' WHERE name = 'somebody';
```

The perk language, the profile handouts (`DEV_PIDS`, `SKIN_GRANTS`,
`PERK_GRANTS`) and the old dev logins (`DEV_ACCOUNTS`, claimed by signing up
with the same name and password) are documented in `src/leaderboard.js`. A
profile that signed in on Netlify keeps its grants through the sync above.

A pack can be given by hand, once for a reason (`npm run pack -- notz
celebration-y1 refund-dev-cosmetics-2026-12-07 --remote`; `--kinds` lists the
packs, `--list` shows what an account holds), the way `npm run pay` pays
VOID CREDITS. Without `--remote` or `--local` it only prints its SQL.

A look is given the same way: `npm run grant -- <account> <kind>:<id>
["why"]`, with `--take` to take it back and `--items` for the catalog
(`src/looks.js`). The kinds are banner, picture, decal and **title**, the
words under a pilot's name. A pilot wears one title or none, and picks it in
CUSTOMIZE. Titles are given by hand only. The first is LIMIT BREAKER, given
to msr on 7 Dec 2026 for 4,173,973,309 in one run, along with ✦1,000
(`limit-breaker-2026-12-07`). Its art is the `title` hook in
`leaderboard/art.js`, and the game's menu has a CSS version of it.

```sh
npm run test:awards                        # about a second
npm run test:looks                         # a few seconds
```

### The vault

Code that must stay out of this public repo, such as an outside pilot (OUTSIDE
PILOTS in `index.html`), is kept in D1 instead and handed by `GET /api/vault`
only to an account holding its `vault:<id>` perk. Everyone else, signed in or
not, gets the same 404 as a missing id. An id is opaque: the name and
everything else are in the text. Keep the files themselves outside the repo
and put them from there:

```sh
npm run vault -- put <id> <file> --remote  # a new revision; the page re-fetches it by its hash
                                           #   (--name NAME: what its holders see it called)
npm run vault -- give <account> <id> --remote
npm run vault -- list --remote             # also: drop, take, who, hash
npm run test:vault                         # a few seconds: the store and the route
npm run test:outside                       # a few seconds: the loader, in the game, end to end
```

Without `--remote` (or `--local` for `npm run dev`'s database) it only prints
what it would do. `src/vault.js` explains how an entry is stored.

**Releasing an entry.** An entry that is meant for the game's players is
opened, and from then on every signed-in account loads it in the game with
no perk; signed out, it is still the 404. Its code stays out of this repo,
and its name is still told only to an account holding its perk. PvP never
looks at the switch: a hidden pilot is flown there only by an account
holding its perk. Open only modules the game runs (`VR.rooms`, `VR.apart`,
`VR.intro`): an opened film, voice or words would be run as one.

```sh
npm run vault -- open <id> --remote        # every signed-in account loads it
npm run vault -- shut <id> --remote        # and no longer: its holders alone
npm run vault -- list --remote             # OPEN beside each one that is
```

A put leaves the switch as it was, so a new revision of an open entry goes
out to everybody on their next load. A run flown alone takes the rooms as
they are at each sector, so one begun before a module arrived still finds
the light (THE WAY UP, `upLate`); in co-op both machines must run the same
modules when the run starts.

**Tyrants felled** (`src/felled.js`, FELLED in `index.html`). The bosses of
the vault entries named in `TYRANTS` (`n5` and `n6`) are meant to be one of a
kind, but nothing takes one away once it is down: its room and its boss are
there again for the next run. So the moment one falls in a run (never a
FREEPLAY sandbox), the game tells the Worker which tyrant, who, where and
flying what, and it is written down (`POST /api/felled`). A report that
cannot get through waits in that browser and goes again later; one sent twice
counts once. Then you are told:

- **In the game:** an admin's menu (the 'dev' perk) has a red ⚠ TYRANT
  FELLED card under the LAB door while any are unread. Click it for the
  list; click the list to mark them read.
- **On your phone or in a channel:** set the Worker secret `FELLED_WEBHOOK`
  and each account's first felling of each tyrant is posted to it as it
  happens. A Discord or Slack webhook URL works as it is; any other URL is
  sent plain text, so an [ntfy](https://ntfy.sh) topic
  (`https://ntfy.sh/<a long random name>`) pushes it to the ntfy app.
- **From here:**

```sh
npx wrangler secret put FELLED_WEBHOOK           # optional: paste the webhook's URL
npm run felled -- --remote                       # every felling, NEW beside the unread
npm run felled -- seen --remote                  # all marked read
npm run felled -- forget n5 [boss] --remote      # a tyrant made anew: its record wiped
npm run test:felled                              # a few seconds
```

A new tyrant's entry goes in `TYRANTS`. Taking one away is still yours to do:
a new revision of its module, or `npm run vault -- shut <id> --remote`.

An outside pilot's runs count for nothing. The page records none of them, and
the server holds to that too: a run names its pilot, and `/api/leaderboard`
refuses any pilot that isn't one of the game's own (`PILOTS` in
`pvp/src/rules.js`), on every board. An account's unlocks keep only those
pilots. A new pilot goes in `PILOTS` as well as the game, or its runs are
refused; `npm run test:outside` checks the two lists match.

In PvP an outside pilot is a hidden pilot (`pvp/src/hidden.js`). Its holders
can fly it in a friend's match, by code, or in ranked, where it is paired with
the season's #1 and nobody else, for one long round. It never goes in casual,
and its matches are never rated or recorded. Its opponent's machine fetches it
from `GET /api/pvp/pilot`, naming the match, and both machines check they run
the same text before the match starts. It may bring its own duel caps
(`def.duel`, read by `pvp/site/js/duel.js`). To fly a real one through the PvP
engine test in place of the stand-in:

```sh
node scripts/pvp-engine.mjs --outside path/to/module.js
```

A hidden pilot can also send a challenge (`pvp/src/challenge.js`). It does
nothing until you arm it by hand. Once it's armed, the first player placed in
VOID, ranked's highest league, trips it, and it goes at once to that season's
#1. That player's PvP lobby shows the challenge's words, kept in the vault and
given to nobody, and the game's PVP door tells them one is waiting. From then
on, the pilot's ranked ticket waits for that player rather than whoever is #1
by then. The pilot's own holders never trip it and are never sent it.

```sh
npm run vault -- put <words> <file> --remote   # { "t": "title", "x": "text" }, kept outside the repo
npm run challenge -- arm <pilot> <words> --remote
npm run challenge -- date <pilot> 2026-11-14T18:00Z --remote   # or none
npm run challenge -- list --remote             # tripped by whom, sent to whom, seen yet; also: cancel
```

**Live spectating** (the challenge's match, watched in-game; the trailer's
replay). Viewers get the fighters' inputs, not video. Each viewer's own copy
of the game plays the fight, as the two fighters' machines already do in
lockstep.
- **The relay** is a `Broadcast` Durable Object per match
  (`pvp/src/broadcast.js`, migration `v2` in `pvp/wrangler.jsonc`). It keeps
  the header, both pilots' inputs in batches with the game's fingerprints,
  a snapshot of the whole fight now and then, and the end. It never deletes
  any of it: the stored log is the replay.
- **`/api/pvp/watch`** (`pvp/src/watch.js`): only the account flying the
  hidden pilot in that match may feed it. Anyone may watch (`GET
  ?match=<id>&from=<step>`), with no account. Viewers poll, and the relay
  tells each how long to wait: a second, longer once there are more than
  60 viewers.
- **On air:** when the queue makes the challenge's match, `pvp_challenges`
  notes it, and the referee's verdict ends it. Meanwhile the game Worker's
  public `GET /api/live` (`src/live.js`) names the match and gives the
  announcement. It also tells the game how often to ask: every minute while
  a challenge is out and near its date, otherwise every 15 minutes. The
  announcement's words are a vault entry of their own, kept out of the repo:

```sh
npm run vault -- put <entry> <file> --remote     # { "t": "title", "x": "text", "as": "the pilot's name as shown", "named": false hides the other player's name }
npm run challenge -- announce <pilot> <entry> --remote   # or none
```

- **On air, from your machine** (`pvp/site/js/onair.js`): a match where
  this side flies a hidden pilot is sent to the relay as it is played: the
  header once, both pilots' inputs every half second with the game's
  fingerprints, a snapshot every 15 seconds and whenever this machine's game
  is put back in step, and the end. The other side sends nothing. If the
  relay can't be reached, viewers wait; the match plays on regardless.
- **Watching** (`pvp/site/js/watch.js`): `/play/?watch=<match>` on the PvP
  address, with no lobby and no account. It builds the run from the header,
  as a guest does, and plays it about 3 seconds behind live, faster when it
  falls behind. Every second it checks its fingerprint against the
  fighter's; if they differ, or it has fallen far behind, it takes the
  latest snapshot over. A late viewer starts from one. It sees through the
  eyes of the side that is not the hidden pilot (that player's HUD), so the
  broadcast shows nothing the challenger couldn't see. Tab switches the
  camera between the fighters; no key or click reaches the game.
- **In the game** (ON AIR in `index.html`, `npm run test:live`): nothing
  ever opens by itself, stops a run or takes the page anywhere. A fight is
  shown in one place, THE SIGN: a feather of light in the menu's sky over
  the logo. It rests there while one is coming (`soon`: who, and how long
  until it is shown), has a column of light pouring down behind it while
  one is on air (LIVE, who, WATCH), and hangs there after an encore (its
  words' title, who, WATCH). The first time a browser sees each, it comes
  down out of the top of the screen and says its words for a while; after
  that it is one quiet line. A click on it, or U at the menu, opens the
  theater over the game: the fight's words on a card, then PvP's watch page
  inside it (live: joined where it has got to; an encore: from its start),
  then what is said after it and the way on. The game is hushed and stood
  still under it; Escape leaves. A run in progress gets one line low on
  the screen. The PvP lobby has a LIVE card at the top for everybody,
  signed in or not (PvP's Worker serves `/api/live` too).
- **What stays told, and for how long:** a lost world that has been mended
  is not ended again for anybody (no movie, only `mended`); a movie is
  otherwise offered for `LIVE.TOLD` (ten days) after it is first told, and
  a showing for as long after it is over. The movie never cuts into a run:
  it waits for the menu.
- **The pilot's code goes public** once its match is on air. Anyone naming
  the broadcast is handed it (`/api/pvp/pilot?id=<id>&watch=<match>`),
  because every viewer's game has to run it.
- **The replay:** `GET /api/pvp/watch?match=<id>&replay=1` downloads the
  whole log as a file, for dev accounts and the pilot's holders only, with
  the hidden pilot's code in it (the vault's, as it is at the download: take
  it on fight day). The PvP lobby lists what an account may keep on a
  REPLAYS card (`?list=1`, from the `pvp_broadcasts` table), each a
  download.
- **The replay page** (`pvp/site/js/replay.js`), for the trailer:
  `/play/?replay=1` asks for a downloaded log and plays it with no account
  and no Worker, in a fixed 16:9 frame drawn at 1920x1080 (record the tab
  with OBS). Space pauses; `-` and `+` set the speed (¼× to 4×); `←` `→` and the
  bar go to a snapshot, Home to the start; `1` `2` put the camera on a
  fighter, `3` frames both, `4` frees it (drag, wheel); `E` switches whose
  eyes it is seen through (the other fighter's own screen: their HUD, and
  what only they are shown of their pilot); `U` takes the game's HUD off,
  `H` the page's own controls.
- **A replay plays only on the build it was recorded on**, since any change
  to the engine plays the same inputs differently: the log carries its
  build and the page refuses any other, saying so. Tag the commit on fight
  day; to play it, check that commit out, run `npm run dev:pvp`, open
  `/play/?replay=1` and choose the file. The file is only ever chosen on
  the page, never fetched: the hidden pilot's code is in it, so keep it out
  of this folder, which is what a deploy uploads.
- **A fight worth keeping keeps its page:** `npm run freeze:play -- <commit>`
  (`scripts/freeze-play.mjs`) writes PvP's play page as it was at that
  commit into `pvp/site/at/<build>/` (the page by that commit's own
  `pvp-build.mjs`, PvP's scripts as they were, the engine byte for byte), and
  PvP's Worker serves it at `/at/<build>/`. A viewer of a fight from another
  build is sent there by `watch.js`; a replay's file is told where to go.
  Frozen pages are never edited: `npm run test:pvp` checks each still hashes
  to its folder's name, and `.gitattributes` keeps their bytes. They talk to
  today's API, so keep `/api/pvp/watch` and `/api/pvp/pilot` answering the
  same way. Frozen so far: `2smw7.12cok4c` (1bad5de), the build the story
  fight was fought and shown on.
- **And its pilot:** a hidden pilot changes after its fight, and the fight
  then plays differently. A copy of it as it was flown, put in the vault as
  `<id>-<the match id's first 8>` (`npm run vault -- put ...`), is what the
  broadcast's viewers are handed instead (`hidden.js`, `pinOf`).
- **An encore** (`pvp/src/challenge.js`, AN ENCORE): a fight already
  decided, shown again from its own recording, never its reel, at a time you
  set. A week ahead every game is told one is coming (THE SIGN); at its time
  it is on air for everybody together; after that, for ten days, whoever
  comes is shown the whole fight from its start (the relay remembers each
  viewer: `whole` in `broadcast.js`). Nothing of how it ended is held or told
  again, and nobody's runs are hunted for it. The side flying the hidden
  pilot is shown by the name its words give it. Its words are a vault entry
  of their own, `{ "t", "x", "as", "named", "after" }` (`after`: what the
  theater says once it is over), else the announcement's. Its length is its
  recording's, which PvP's Worker reads from the relay within the hour (the
  hourly cron, or the first viewer), so a reel set before cannot shorten it.

```sh
npm run vault -- put <words> <file> --remote          # its words, kept out of the repo
npm run challenge -- encore <pilot> 2026-11-21T19:00Z <words> --remote   # or none
npm run challenge -- list --remote                    # its time, words and length
```

**From above** (FROM ABOVE in `index.html`, `npm run test:above`). From the
moment a challenge is sent until its fight is fought out, the game's runs
are hunted. `/api/live` says so (`above`), and a run takes that with its
settings when it starts and keeps it to its end; a co-op guest takes the
host's.
- **What comes** is a spear: rare, warned, and the end of the run. It comes
  for a run in its third sector or later, one every two to four minutes of
  the fight. A mark shows where it will land (aimed where the hull will be
  if it keeps its heading), for 1.8 seconds in the third sector and 12%
  less every sector further, never under half a second. A hull still inside
  the mark when it lands is taken, whatever it carries: no shield, i-frame,
  parry, Second Wind or vow answers it. In co-op that pilot goes down, as
  any death does there.
- **Where it never comes:** freeplay, challenges, the rush, rites, finales,
  the hub, ALL HALLOWS' rooms, PvP, and a pilot from outside.
- **Its numbers** are `ABOVE` at the top of the block. Its rolls are a
  seeded stream of its own, so a run with it and a run without are the same
  run in everything else.
- **Its art** is drawn in the hooks at the block's foot (each listed with
  what it is handed); the public code names nothing.
- **How it ends:** a challenge match played to its end decides it, whoever
  won, and the referee notes which way (`outcome`: `lost` or `won`, as it
  went for the challenged account). A match one side walked out of decides
  nothing, and the queue makes it again.

```sh
npm run challenge -- decide <pilot> lost --remote   # or won; none takes a decision back
npm run challenge -- calm <pilot> --remote          # hold the hunt at once; `calm <pilot> off` lets it go on
```

**The door** (THE DOOR in `index.html`, `npm run test:ending`). A challenge can name a door: where
every game sends its players if it is lost, an address kept in the database and nowhere in this repo.
- **Once it is lost,** `/api/live` says `door` (and `burn`, if a movie is named). The movie plays and
  goes straight through the door at its end; after that the menu is covered by a card whose one way on
  is through. Signed in, the account goes along: the game Worker gives a hand-off code for exactly the
  door's address while it is open (`src/account.js`, `doorOf` in `pvp/src/challenge.js`), and nowhere
  else. Signed out, the other side asks for the name and password. An admin may stay (PLAY ANYWAY).
- **Until it is mended:** the site behind the door sets `mended` when the account the challenge was sent
  to wins there (or `mend` by hand). Then `/api/live` says `mended` instead of `door`, the card goes, and
  every game is played again.

```sh
npm run challenge -- door <pilot> https://name.example --remote   # or none
npm run challenge -- mend <pilot> --remote                       # given back by hand; `mend <pilot> none` opens the door again
```

## Sharing and installing

Small things that help the game travel:

- **Link previews.** `index.html`'s head has a description and Open Graph
  tags, so a link pasted into Discord, iMessage or a search result shows the
  title, a line about the game and `og.jpg` (1200×630). The image and
  `og:url` are absolute (`https://voidrunner.online/...`) because previews
  are fetched by other sites. Keep `og.jpg` under about 300 KB: some chat
  apps skip bigger ones.
- **The icon.** `icon.svg` is the menu's emblem held still. The PNGs
  (`icon-192.png`, `icon-512.png`, `icon-180.png` for iOS, and
  `icon-maskable-512.png`, which has the emblem inside the safe circle on a
  full-bleed background) are renders of it. Redraw the SVG and render it
  again at those sizes.
- **Installing.** `manifest.webmanifest` makes the game installable. Its
  paths are relative to the address it is served from, so an install from
  the school address stays on the school address. When Chrome offers to
  install, the game keeps the offer and shows INSTALL AS AN APP at the top
  right of the menu (INSTALL, under AFTER THE RUN in `index.html`). On a
  Chromebook that puts it on the shelf in its own window. There is no
  service worker, on purpose: an installed copy loads the current build like
  the tab does, so co-op never meets a stale build.
- **SHARE RUN** on the run report copies a few lines about the run and a
  link to wherever it is being played (a phone gets its share sheet). Nothing
  is sent anywhere by the game.
- **Links** (LINKS in `index.html`), read once as the page opens and taken
  off the address:
  - `?vs=NAME&s=SCORE` is a challenge: the menu shows the score to beat, and
    the run report says when an ordinary run beats it. SHARE RUN's link
    carries the player's own. Kept in the browser (`voidrunner_vs_v1`) until
    a newer one comes.
  - `&d=YYYY-MM-DD` makes it a daily's: on that day only that day's daily
    beats it, so both play the same run.
  - `?join=CODE` goes straight into a co-op room once the player has a name.
    The host's COPY INVITE LINK [I] makes one.
  - Both use the address the sender is on, so a link sent from the school
    address works at school.

## Continuing a run

The run being played is kept in the browser's local storage
(`voidrunner_run_v1` and `voidrunner_run_v1_snap`), so a crash or a closed tab
costs seconds, not the run. CONTINUE, in `index.html`, has the details:

- It is the co-op safety net's snapshot (RUN SNAPSHOTS: `snapWrite` and
  `snapRead`), the one `npm test` restores into a fresh copy of the game in
  every scenario. Continuing builds a run's frame (`resetGame`) and reads the
  snapshot over it, as run C does.
- It is written every 20 seconds of play between steps, when the run pauses,
  and when the tab is hidden or closed. A run that ends (death, quit, a new
  run) clears it.
- The menu offers it back before anything else: CONTINUE, which comes back
  paused, or ABANDON, which files it like a quit.
- A run can be continued three times (`RUN_CONTINUES`), so killing the tab is
  not a way to replay a bad moment.
- A snapshot belongs to the build that wrote it: after a deploy a kept run is
  let go, and the menu says so.
- Not kept: co-op, freeplay, outside pilots, ALL HALLOWS' areas, the hub, a
  scene in progress, PvP and the beta. Nothing is uploaded.
- A run that cannot be taken back is let go, and the menu says so: nothing
  of it stays half-restored under the menu, and it is not offered again.

A new top-level variable reaches the snapshot without being listed, as it
does for co-op; anything that is this machine's own goes in `SNAP_LOCAL`.
A top-level `const` object that the drawing writes the run's things into
goes in `SNAP_LOCAL_OBJS`. Otherwise the snapshot reads it as one of the
game's tables, writes the run's object as a pointer into it, and another
page reads that pointer back as nothing. That is how a pilot in an ALL
HALLOWS prize skin (`HLW.P`) once came back from CONTINUE as no pilot at
all: an empty floor, with the same broken run offered after every reload.

```sh
npm run test:continue                      # about 30 seconds: kept, continued, abandoned, in every prize skin
```

## ONE POINT OH (VOIDRUNNER's finale, part one: the route)

ONE POINT OH wants the game back the way it was the day he arrived: the first
upload, `3af8b6d` (7 Aug 2026). `ONE-POINT-OH-PLAN.md` is the whole plan; ONE
POINT OH in `index.html` is the code.

- **The coaxing.** Once THE FRACTURE is open, a voice in each portal room, one
  line a room, counted on the profile (`opoCoax`), so it carries across runs,
  reloads and devices. Only ordinary solo runs: never a daily, a challenge,
  the rush, freeplay, ALL HALLOWS, co-op, a rite or a run committed at a
  statue (and a statue's run that dies short of its wave leaves nothing
  behind: the next run is ordinary).
- **The old door.** Then a third gate, apart from the two, slow to arm. Walking
  in is the choice. It is only placed where it can be used (inside the walls,
  well clear of the gates, the library's door and THE MIRROR's shards); a room
  with nowhere for it goes without, and the first showing stays owed. The profile is locked (`opoLock`), the game comes apart
  newest first as he quotes it, and the run you left is filed.
- **The lock.** While `opoLock` is over `opoLift` and he is not beaten, the
  page boots into the first build, in a frame over the game (`OpoLock`), with
  none of today's menu or overlays. It syncs with the account, so it holds on
  every device; PvP's queues are shut while it holds (the `free` gate,
  `pvp/src/gates.js`).
- **The crack.** Every locked run has a crack in the top wall. Fire into it
  (about 20 s) and it gives; what you did is kept on the lock's save, and it
  widens by itself each locked run.
- **The fight.** VOIDRUNNER, carrying the cards that run took, against him:
  the floor split between the two renderers, his bar the record itself, five
  phases to today. Nothing in it is recorded, and nothing of the other
  finales follows you in (the Founder's tear, ROOT's key). Beaten, the lock lifts
  (`opoLift`) and `opoDone` is set; left or lost, the lock holds.
- **The way out for real trouble.** A copy that does not start within 15 s
  lifts the lock. A dev account can lift one by hand: `[\]` in the lock
  (the `opo-lift` perk, which `["dev"]` includes).

**The copy** is `onepointoh/first.html`: the first build's page with its
script byte for byte, made once from git by `npm run build:opo` and committed
(the game's Worker has no build step). Around the script:
- `onepointoh/seal.js` runs first: the first build saves under keys of the
  lock's own (never `voidrunner_save_v1`), its leaderboard post is answered
  in the frame from the lock's own runs, and nothing else is fetched. The
  page's Content-Security-Policy refuses Fireproof from esm.sh.
- `onepointoh/lock.js` runs after: it wraps the few functions the crack needs
  (`resetGame`, `update`, `updateBullets`, `gameOver`, `drawArena`, `render`)
  by name, without changing a line of the first build.

**The art** is every visual piece of the route, as a hook in `OPO_ART`
(`ONE POINT OH — art hooks` in `index.html`), plus three layers called every
frame of the route for the art's own debris and effects (`worldFx`,
`worldFlat`, `screenFx`; `lockFx` in the lock). Two renderers are kept apart:
the first build's (flat, unlit, his) and today's (lit, glowing), and where
they meet is drawn as a diff. `ONE-POINT-OH-HOOKS.md` maps where each hook is
defined and called, what each is handed, and what each draws.

**The art kit** (`OPO_KIT`, `ONE POINT OH — the art kit` in `index.html`) is
what the hooks draw with: three dimensions faked on the 2D canvas. Rigid
bodies that tumble and bounce under gravity, cast shadows and strike the
screen's glass (crack, stick, bounce or pass through); textured triangles with
perspective subdivision; fracture (radial glass, Voronoi rubble) that keeps
each piece's part of the picture; sheets that fold along any line, fold again,
curl, roll up and crumple, then break into bodies; the glass; scenes for state
across frames; and an event feed of what the route just did (`opoFx`). It is
drawing only, and the test proves the run is the same with it running hard.
`index.html?opo=bench` on your own server (or for a dev account) opens the art
bench (`onepointoh/bench.js`), which plays every part of the kit on its own.

```sh
npm run test:opo                           # about a minute: the copy, the seals, the whole route, the kit, the bench
```

The test checks the copy is `3af8b6d` byte for byte, boots it and plays it
(no write to today's key, nothing fetched), and plays the route end to end:
the coaxing, the door, the lock and the account carrying it, a copy that
fails, the crack, the fight to today, a fight left and a fight lost, and every
hook. Then all of it again for a returning player: a veteran's save from
before ONE POINT OH (THE FRACTURE open, the hub, a statue's run that died,
the Founder's story open, ROOT's key, escalated), the door in cramped rooms,
beside a library and among THE MIRROR's shards. `npm test` plays the portal rooms and the fight for determinism
(`opo-route`, `onepointoh`).

## First flight (the assisted first run)

THE WARDEN, the boss at the end of the first sector, is where new players got
stuck. So a browser's first flight is offered help: FIRST FLIGHT, in
`index.html`.

- **Asked once, at PLAY.** The first time PLAY is pressed on a browser, a card
  asks: FLY ASSISTED [ENTER] or NO THANKS [N]. [ESC] puts it down and asks
  again next time.
- **It lasts until THE WARDEN falls,** not for exactly one run, so a first run
  lost on wave 3 does not use it up before the boss. Dying keeps it on for the
  next run, with a fresh save.
- **What it does** (`ASSIST`): every hit on the pilot lands at 60%. The boss
  comes in with 65% of its health, attacks at 75% of its pace (so its tells
  last longer) and its shots fly at 85% speed. One save per run: the first
  blow that would end the run leaves the pilot at 60% instead, after the
  pilot's own revives.
- **The tour.** FLY ASSISTED opens the run on a tour of the HUD (`TUT_TOUR`):
  the ship, health, experience and level, the dash, score, wave and sector,
  credits, and, as ghosts of where they will be, the boss's bar, the build
  and the tips. Each part is lit in turn with a line about it. [ENTER] or a
  click goes on, [←] goes back, [ESC] or SKIP ends it. The run is held while
  it is up (state `tour`, which `update()` treats as pause), so it never moves
  the game. `drawHUD` publishes where it drew each part (`HUD_AT`), and the
  tour points there. It is shown once, on the run FLY ASSISTED starts.
- **The hints** are subtitles low on the screen. They teach moving, aiming
  and firing, experience, the cards and the dash, each waiting for the player
  to do it (and giving up after a while), then call out each of THE WARDEN's
  attacks as it starts it.
- **Opting out:** NO THANKS on the card, or TURN OFF THE ASSIST [O] on the
  pause screen. Either is remembered.
- **Only ordinary solo runs.** Never the daily, the rush, a challenge, co-op,
  freeplay, the hub or an outside pilot.
- **Nothing takes the menu first.** ALL HALLOWS' knock holds the menu for
  about twenty seconds, which on a first visit is when PLAY gets pressed. It
  waits while a first flight has the menu (`tutHoldsMenu`: never asked, or
  flying, and no ordinary run on the record yet), and knocks on the next
  visit to the menu once a run is filed. Veterans, and browsers that said
  NO THANKS, are knocked at once, as before.

It is decided by a **cookie, `vr_tut`**, on this browser, not by the save or the
account, and nothing about it is uploaded:

| Value | Means |
| --- | --- |
| (none) | Never asked: PLAY shows the card. |
| `on` | Assisted, until THE WARDEN falls. |
| `off` | Declined, on the card or from the pause screen. |
| `done` | THE WARDEN fell with the help, or this device's save has been past wave 5. |

A save that has been past wave 5 is never asked, and PLAY marks the browser
`done` when it sees one, so a veteran who later signs out (and gets a fresh
guest save) is not asked either. A save that keeps dying at THE WARDEN is asked: it is who this is for.
The cookie lasts 400 days (Chrome's limit) and is written again on every
visit. Where cookies are not kept (`file://`), the same value goes in local
storage (`voidrunner_tut`), and where neither is, it lasts as long as the page.

The run never reads the cookie. PLAY (`startRun`) hands the answer to the run
the way the seed is handed over (`runAssistNext`), and the run keeps its own
`assist`, so a continued run is still assisted and the determinism test holds.
To see the card again, delete the `vr_tut` cookie for the site (and the
`voidrunner_tut` local storage key, if it is there).

```sh
npm run test:tutorial                      # a few seconds
```

## Surveys (the menu's QUICK SURVEY)

Every few runs the menu asks a few multiple-choice questions about the run
just flown, and finishing them pays a challenge pass. The answers are what
the game is tuned from: which pilot feels weak, which boss feels cheap,
whether the pace is right. **Never in a run:** the survey is only ever a
card on the menu, between runs.

- **When it is offered** (SURVEYS in `index.html`): a run is counted when it
  ends, if it is worth asking about: an ordinary run, the daily, the rush, a
  challenge or an event area, a minute long or to wave 3. Never freeplay, an
  outside pilot, a run that went up, ONE POINT OH's fight or PvP. After
  `every` counted runs, `gapMin` minutes after the last survey, and at most
  `perDay` a day, a **QUICK SURVEY** card appears in the menu's left column,
  under CODEX. **Q** or a click opens it over the menu.
- **What it asks:** `ask` questions picked for that run: the lead question
  first (how hard was it), then the rest by weight among those whose `when`
  fits the run (the boss question only when a boss ended it, the shop
  question only once the run reached a shop, co-op only in co-op), the ones
  asked lately less often. `{pilot}`, `{boss}`, `{chal}` and `{sector}` in a
  question are the run's own. Each is answered with one press: a number key,
  the arrows and ENTER, a click or a tap.
- **What it pays:** finishing one pays `pay` challenge passes at once (kept as
  `surveyPaid` in the save, merged across devices like `passUsed`).
  `passesLeft` counts them with WELCOME BACK's, and they are spent the same
  way: CHALLENGES, pick one, **P** twice. LATER shuts the panel and leaves the
  card; SKIP lets that survey go unpaid, still sends what was answered, and
  starts the count again.
- **Tuning it:** the questions and those five numbers are all in
  **`src/survey-bank.js`**, the one place they are written. The game fetches
  the bank from `GET /api/survey`, so a deploy changes what is asked. The
  file's header says how to write a question. A question whose meaning
  changes gets a new id; answers are only ever added to the end of a list.
- **What is kept** (`src/survey.js`, table `survey_answers`, made on first
  use): each answer, with the run it is about (pilot, mode, solo or co-op,
  sector reached, the boss up at the end, the challenge, wave, time, score,
  the save's run count in bands, mouse, touch or pad, the game's version,
  beta or not) and a one-way hash of the account, or of the save's profile id
  for a guest. Multiple choice only: nothing a player types is ever kept. A
  survey sent twice is kept once. One save is held to 8 a day and one address
  to 400. Answers that cannot get through wait in the browser and go again
  from the menu.

**Reading the results.** Sign in to a dev account (`'dev'` perk) in the game.
Its menu then has **SURVEY RESULTS** under the LAB door, with how many came in
this week. It opens `/surveys/` on the same address, which only answers
admins:

- every question's answers, an ordered scale as one bar from one end (blue)
  through "just right" (gray) to the other (orange), with its average;
- **SPLIT BY** a row per pilot, mode, sector, boss, challenge, experience,
  device or version, and filters for each;
- the last 7, 30 or 90 days, a year or all time; beta builds left out unless
  asked for;
- **DOWNLOAD CSV**: every answer, labelled, for a spreadsheet.

The view is kept in the address, so a link to it can be passed to another
admin. Or from here:

```sh
npm run survey -- --remote                       # every question, the last 30 days
npm run survey -- --by pilot --days 7 --remote   # a line per pilot under each
npm run survey -- --pilot melee --question difficulty --remote
npm run test:survey                              # about five seconds
```

The test plays the whole loop on the real Worker and database: runs counted,
the card only on the menu, answered by key and by click, the pass paid, the
answers kept with their run, LATER, SKIP, offline, two devices merging, the
results split and filtered, the CSV, and the tool's own SQL.

## Bug reports (REPORT A BUG)

Players say what went wrong from inside the game, and every report lands in
one list that admins work through, so nothing has to be remembered.

- **Where a player finds it** (BUG REPORTS in `index.html`): **REPORT A BUG**
  at the foot of the pause screen (or **B** there), and in **SETTINGS** beside
  WHAT CHANGED, so it can be reached from a run or from the menu. It is a form
  over the game: what kind of bug (crashed, stuck, gameplay, looks wrong,
  sound, controls, save, something else) and what happened, in the player's
  own words. While it is up, every key and click is the form's. It asks them
  not to write anything personal.
- **What is sent with it:** where the game was the moment the form opened:
  the screen, and the run being flown (pilot, mode, sector, boss, wave,
  level, time, score, the run's **seed**, co-op, escalated) or, off a run,
  the last one; the game's version and beta or not; mouse, touch or pad; the
  browser's own name for itself, the window size, frames a second and how
  many effects are on; and the last eight script errors the page hit
  (`Bug.err`, the frame loop's included).
- **What is kept** (`src/bug.js`, table `bug_reports`, made on first use):
  the report and that context, cleaned to plain values, and a one-way hash
  of the account, or of the save's profile id for a guest, so one player's
  reports can be told apart without saying who. Sent twice, kept once. One
  save is held to 6 a day and one address to 60. A report that cannot get
  through waits in the browser and goes again from the menu.

**Handling them.** Sign in to a dev account (`'dev'` perk) in the game. Its
menu has **BUG REPORTS** under SURVEY RESULTS, with how many are open and how
many came in this week. It opens `/bugs/` on the same address, which only
answers admins:

- tabs for **OPEN**, FIXED, WON'T FIX, DUPLICATE and ALL, each with its count;
- each report whole: its kind, the words, the run as chips (pilot, sector,
  wave, boss, time, seed), the device and browser, and the errors it caught;
- **MARK FIXED**, **WON'T FIX**, **DUPLICATE** (or **OPEN AGAIN**), each with
  one press, and a note beside it; the admin's name and the time are kept;
- **DELETE** for spam, or a report with something personal written in it;
- a search (words, a sector, a pilot, a version, or `#12`), the last 7, 30
  or 90 days, and **DOWNLOAD CSV**.

The view is kept in the address, and `/bugs/#12` opens report #12.

**Told as they come in (optional).** Give the Worker a secret `BUG_WEBHOOK`
and every new report is posted to it: a Discord or Slack incoming webhook's
URL, or any URL that takes a plain-text POST (an ntfy.sh topic, for a
phone). The post has the report's number, its kind, where it happened, the
start of what was written and the link to it.

```sh
npx wrangler secret put BUG_WEBHOOK          # paste the webhook URL when asked
```

Or from here:

```sh
npm run bugs -- --remote                          # the open ones, newest first
npm run bugs -- --status all --find warden --remote
npm run bugs -- show 12 --remote                  # one whole: errors, run, browser
npm run bugs -- fixed 12 --note "in 2.2" --remote # or wontfix, dupe, reopen
npm run bugs -- note 12 waiting on a repro --remote
npm run bugs -- delete 12 --remote
npm run test:bugs                                 # a few seconds
```

The test plays it end to end on the real Worker and database: reports in
from the pause screen and from SETTINGS with their run, the form holding the
keys, the page's errors sent along, offline reports kept and sent once, the
daily limits, the webhook, the admin's list, search, marking, notes,
deleting, the CSV, the menu's door, and that filing one leaves the run
exactly as it was.

## Achievements (the line through the game)

After THE WARDEN, the game used to leave the player to find the rest of it.
ACHIEVEMENTS (`index.html`) is one line of goals, in the order the game is
meant to be walked, and each one says how it is done.

- **Six acts, 23 goals today** (`ACHIEVEMENTS`, `ACH_ACTS`): the five sectors;
  THE UNWRITTEN and THE AMALGAM; THE FRACTURE down to ROOT; THE FOUNDER, his
  tribunal and the Outsider; the pilots and their rites; ONE POINT OH. A
  pilot's rite is in the line only once it is built, so VOIDRUNNER's joins by
  itself when `RITES.runner` has a `start`.
- **The next goal** is the first in the line not done. The menu's door
  (ACHIEVEMENTS, **A**, under SOUNDTRACK) names it, the run report says it and
  how after every ordinary run, and the panel opens on it. Past it the panel
  shows only where each goal is, not what: no spoilers.
- **Read off the record,** the way the tales' pages are: each goal is a test of
  the profile, so an old save, a merged account or a dev grant already has
  whatever it has done. The profile keeps only the day each was first seen
  done (`ach`) and which the panel has shown (`achSeen`); `Save.merge` keeps
  the earlier day and the union.
- **Announced once.** A goal done in a run gets a card at the top right, there
  and then. One done anywhere else (on the menu, or merged in) is marked NEW.
  The first look at a profile, or a look that finds more than three at once (a
  record arriving), keeps them quietly.
- **Never the run.** It reads and writes the save, never `simRand`, and `Ach`
  is this machine's own. PvP's page has none of it.
- **The art** is blank hooks (`ACH_ART`); `ACHIEVEMENTS-HOOKS.md` says where
  each is and what it is handed. `ACH_PLAIN` draws a plain panel under them
  until the art lands.

```sh
npm run test:ach                           # under a second
```

## THE UNWRITTEN (the record's last entry)

The fight past the library's last door, rewritten on 15 Oct 2026. The first
cut was older than every other finale: a pool of 2.2 million behind a 95%
cut, tears that opened under you and killed outright, and an attempt that
sped up the longer it ran. It could not be closed without godmode. Now it is
built the way THE AMALGAM, ROOT and THE FOUNDER are (`THE UNWRITTEN` in
`index.html`).

- **Its health is lines.** Fifteen on a first attempt. Hitting a half fills
  its gash (shown as a ring round it); full, the half opens for three
  seconds. Open both at once and a line is written: the only thing that
  hurts it. The build decides how fast a gash fills, never how many lines
  there are. A line written throws both halves off for a moment, wipes the
  ink closest to you and mends each pilot a little. A line refused (a
  sequence holds its last until it has run its minimum) buys nothing.
- **Five sequences,** each with its banner, each adding a beat: A BLANK PAGE
  (ink from each half in turn, the seam pulled taut and cut), THE PAGE TEARS
  (the floor comes out in patterns, on a warning you can act on), IT WRITES
  YOU BACK (an ink draft of your hull, flying your weapon and copying your
  cards), IT CLOSES (both halves rush through you at once, then are winded)
  and THE LAST LINE (all of it, faster). Every attack tells you, commits,
  and leaves it out of position. What it lands is a share of your own
  health, so the depth you opened the library at changes nothing.
- **Dying rewinds.** Back to the start of the fight, never the end of the
  run, and the page is a tenth shorter for every death (it was a fiftieth),
  down to five lines. The sequences hold for less of it too, so the fight
  gets shorter as well as lighter. Never announced; the count is on the bar.
- **Co-op:** one pilot down is a knock-down, a line written stands it back
  up, and the fight rewinds for both only when both are down.

```sh
npm run test:unwritten                     # about ten seconds
```

The test checks the page, the wound, the rewind, co-op and RONIN's
execution, then flies a bot about as good as a person through it with each
of the four pilots, and a weak build too, and every one must close it: on
the build a run brings here, usually in two or three attempts and not
always the first. `npm test` plays it from IT CLOSES for determinism
(`unwritten`).

## The endgame's doors (10 Dec 2026)

Long-standing gaps in the way to the last fights, closed (`npm run test:endgame`):

- **THE SHOPKEEPER's library** is left only where libraries are: with THE
  FRACTURE open (`RUN.altPath`, as `maybeSpawnLibrary` asks), and never in a
  rush. It used to be left for every player, portals or not.
- **THE UNWRITTEN's door** (the Bookkeeper's talk, `keeperTalks`) wants a
  library from NULL on (or ROOT's, or THE FOUNDER's), never THE SHOPKEEPER's,
  and half the codex (`Codex.half`, `UNW_CODEX`: the entries a full codex owes,
  enemies, bosses and cards together). It had been reachable from THE
  SHOPKEEPER's library in the first sector, and before that wanted a truly
  full codex. Short of half, the Bookkeeper says how many entries to go.
- **THE AMALGAM, again.** Once he is down, the dev offers him in every run
  that reaches wave 25 (`devTalkWhy`, `DEV_AGAIN`), on a clear floor and never
  while a door stands in the room (a library, ONE POINT OH's); no puts it off
  for that run. It used to take ROOT's key and THE UNWRITTEN closed a second
  time. Closing THE UNWRITTEN always brings his own question (`unwWin`), with
  THE AMALGAM beaten or not, whatever was said earlier in the run: the first
  cut of the rematch cut in the moment NULL's room was clear, ahead of the
  library, and a no to it silenced him after THE UNWRITTEN (reported 10 Dec).
- **THE STANDS: THE FOUNDER, again.** Once THE TRIBUNAL is won, the hub keeps a
  door across the floor from THE OUTSIDER (`drawStandsDoor`, `standsGo`).
  Through it is his room, straight away, flown by the pilot selected at three
  times its starting health and damage (`STANDS_HULL`). Nothing is recorded
  or paid (`RUN.stands`: no boards, no CONTINUE, no library, no experience);
  won or lost, back to the hub. The way to him (ROOT's key, THE AMALGAM opened,
  four visits to the camp) does not come round again, so this is the way back.
- **The dev's question** is asked only in an ordinary run (`devTalkHere`). It
  is owed on the profile, so a daily, a rush, a challenge or an event run used
  to be cut into by it at its first clear floor.
- **The Bookkeeper keeps to your own runs.** A daily or a challenge can drop a
  library (for a save with THE FRACTURE open), and his door to THE UNWRITTEN
  and his own fight could be opened in one, a finale's score on a shared
  board. Neither opens there now (`keeperTalks`, `keeperWants`: `!Chal.on`).

The new lines (the dev's rematch, THE STANDS' card) are not voiced yet.

## The boss hall (10 Dec 2026)

PLAY's modes, **BOSS HALL** (THE BOSS HALL in `index.html`; `npm run test:endgame`):
every boss you have put down, fought again with a build picked by hand.

- **The hall** (THE BOSS HALL, AS A HALL: `enterHall`, `drawHallRoom`): a room
  you walk, built the way THE HOLE's is ("make it into a hall of statues with
  candles instead, like 'the hole'"). It runs inside the hole's own room
  (`inHub`, with `hubHall` saying which room it is), so it gets the hole's
  walking, camera, E and touch USE, and the hole's quiet: no wave clock, no run
  to save, no voice, no ads. A nave in the order a run meets them: four plinths a
  row, two each side of the aisle, THE FOUNDER at the head on a dais, the arch
  you came in by at the foot. Each boss put down stands on its plinth **as the
  game draws it** (`hallBossArt`: `drawCodexIcon`, so CODEX_ART's own drawing for
  THE FOUNDER, ROOT, THE UNWRITTEN, THE AMALGAM, THE BOOKKEEPER, THE SHOPKEEPER
  and THE OTHER, and the fight's own body for the rest, at its own proportions,
  its foot on the cap; `codexLiveBare` leaves out the fight's glow, which the
  codex's cards clip square). Round it, one candle for every time it has been
  put down (`hallCandleN`, nine at most). One not put down is the hole's sealed
  plinth: down in the floor, it strains halfway up when you come near, veiled,
  its candles cold. Stand at one that is up: its candles flare, the door in its
  base opens, and E is its build; ESC from the build walks you back in, standing
  at it (`hallKitBack`). The build's header shows the boss's real art too.

- **Who is in it** (`HALL`, `hallBeaten`): the five sectors' bosses, THE
  CURATOR, THE OTHER, THE SHOPKEEPER, THE BOOKKEEPER, THE UNWRITTEN, THE
  AMALGAM, ROOT and THE FOUNDER, each once FORGOTTEN TALES has counted it
  felled (`Tales.n['k:<boss>']`) or its ending is on the save (`trueEnd`,
  `amalgamDone`, `rootDone`, `tribunalDone`, `keeperDone`, `otherKills`). A
  sector's boss also counts once a run has gone past its wave (`bestWave`), for
  saves older than the tales. Never ONE POINT OH: his fight takes the whole game
  back to its first build until he is beaten. The mode only shows once
  somebody is in it (`hallAny`).
- **The build** (`hallkit`): the menu's pilot (‹ › or Z / C), the wave it is
  fought at (its home wave to start with: how deep a run meets it, which is what
  its health and blows read; ‹ › or Q / E, up to 60), and every card that pilot
  could be dealt (`hallPool`: `weaponOK`'s rule for any pilot, challenge rewards
  once earned), each clicked up to its cap (shift-click, or Backspace, for one
  less). CLEAR, EVERY CARD. Builds are kept per pilot until the page closes.
- **The fight** (`hallGo`, `hallStart`): a fresh run with those cards, in the
  boss's own sector (its floor, hazards and light) or its own room for the
  endgame ones, at the wave chosen, under the save's ruleset (2.0's boss pacing
  if the beta is on). A sandbox (`freeRun`: no score, no best, no boards, no
  codex, no tales, no CONTINUE, nothing written to the save, so a finale won
  here ends nothing), without freeplay's console, and no experience in it.
  Every way a boss goes down is caught before it pays or writes (`hallWon`:
  `onBossDefeat`, `unwWin`, `amalWin`, THE TRIBUNAL's end); won, lost
  (`hallLost`) or left from the pause screen, it is back to the build, so the
  next try is one key away. The statue's prompt shows how the last one went.
- THE STANDS, the door in the hub, stays as THE FOUNDER's own way back.

## Memory under fire

Very high fire rate used to crash the tab: every shot and hit started its own
Web Audio nodes, thousands a second, faster than Chrome frees them. Now:

- Sound effects wait their turn (`SFX_GAP`), and at most `SFX_VOICES` play at
  once. Music is never held back.
- Lightning arcs and rings are kept to the newest `ARC_MAX` and `RING_MAX`
  (only the drawing reads them, as with particles).
- At most `BULLET_MAX` (2,000) player shots are in the air. Past that the
  oldest go first. This one changes the game, so it is in the run (it holds
  in co-op and the determinism test).

## Ads

The game has room for one Google AdSense banner. It sits across the top of the
main menu and appears now and then: only after a finished run, at most once a
page load and once every 15 minutes, never during play, and only where it fits
beside the menu. It is off until it is given an ad unit id:

1. In AdSense, add the site `voidrunner.online` and get it approved. AdSense
   asks for a privacy policy; that is `https://voidrunner.online/privacy`.
2. Create one **display** ad unit. Keep **Auto ads off** for the site, or
   Google places its own ads anywhere, runs included.
3. If many players are under 13, turn on AdSense's child-directed treatment for
   the site.
4. In `index.html`, fill in `ADS.slot`. `ADS.client`, the
   `google-adsense-account` meta tag and `ads.txt` already carry the publisher
   id `pub-3461416270406814`; `.assetsignore` lets `ads.txt` through its rule
   against `.txt` files.

How often it shows is `ADS.every`; the smallest window it shows in is
`ADS.minW` × `ADS.minH`.

## VOIDRUNNER 2.0 (an opt-in beta)

The main loop, rebuilt (VOIDRUNNER 2.0 in `index.html`; the measurements and
the reasons are in `VOIDRUNNER-2-PLAN.md`). While it is a beta, a player
chooses it:

- **The question.** The menu asks once (a card, after anything else that
  asks): PLAY 2.0, with 500 VOID CREDITS for testing, or the normal game. The
  answer is `Save.profile.v2beta` (`'in'` or `'out'`, with `v2betaAt`; two
  machines' saves keep the later answer). The chip under PLAY's caption
  (`2.0 BETA ON` / `OFF`) asks again.
- **The run.** `runTake` sets `RUN.v2` from the save, and every 2.0 rule asks
  `v2On()`. A co-op guest plays the host's rules (`runPack` carries `v2`). A
  daily is never 2.0 while it is a beta, so one day's board is one game. A
  save that said no, or was never asked, plays the normal game exactly as it
  was. The voice acting is everyone's.
- **The gift.** The wallet's `v2-beta:tester` gift (`src/wallet.js`): 500
  VOID CREDITS, a *claimed* gift, paid only to a wallet read that asks for it
  (`?claim=v2beta`, which the game sends once its save is in). Signed in, once
  an account, spent on packs before anything else, like every gift. A guest is
  told to sign in to collect.
- **What 2.0 changes.** A run ends: wave 25 and THE WAY OUT, or into THE
  FRACTURE (open after two clears), out of any sector of it, and ROOT's own
  ending at the bottom. VOIDRUNNER INFINITE (opened by any final boss) is the
  old endless game on the 2.0 curve. Score is depth and speed, and a win pays.
  THE AMALGAM is mortal, sized to the run, and fights one piece at a time;
  losing to him re-arms his question. Card FUSIONS (two related cards maxed).
  Capped shop boosts, THE HOARD and THE CLIMB; calmer turrets, THE VAULT and
  THE ARCHIVIST; healers never mend each other.
- **Builds** (BUILDS in `index.html`). A round that kills stops there; every
  extra barrel (Split Barrel, Twin Link, Backdraft) costs range, steeply when
  stacked; a run holds sixteen different cards (`V2_SLOTS`), then deals only
  what it holds, then SPARES; one DOCTRINE a run from level 8 (MARKSMAN,
  BUCKSHOT, PENETRATOR, HIVE MIND, IRONCLAD, CONDUIT), each striking the cards
  that fight it; and SPECIALIST, MASTERY and CHOKE. None of these cards is in
  `UPGRADES`, so the codex is unchanged.
- **Elite bosses** (ELITE BOSSES). From the second sector a sector boss may come
  elite (`ELITE_CHANCE`, climbing with depth): 2.2 times the health
  (`V2.eliteHp`), quicker attacks, and an affix (ENRAGED, WARDED, UNDYING,
  HAILSTORM, HERALD). Double credits and a level.
- **After the first beta reports** (bug report #4, 9 Dec): a sector boss hits 30%
  softer and attacks 30% more often (`V2.bossHit`, `V2.bossPace`); a full hand's
  shop sells spares; a fusion welds its two cards into one slot; the curve past
  wave 25 climbs steeper. Then (the user): sixteen slots instead of twelve, and
  a counter priced against the purse it was opened with (`v2ShopPrice`): the
  whole of it costs the purse ÷ `V2.shopWealth` (1.5), so what a pilot carries
  buys about a shop and a half; never below the list prices, discounts kept.
- **Afflictions and covens** (AFFLICTIONS, 10 Dec). Ten enemies, sent only in
  COVENS of two to four from a 2.0 run's third wave (`covenOn`; never a boss
  wave, a room apart, the sandbox or an assisted first sector). A coven keeps
  one beat (`covenBeat`, 4.4 s quickening to 2.6 s): its members light up
  together for `COV_TELE` (0.9 s, a white thread between them, a ring closing
  on each) and strike at once. Six put their affliction on you when a hit of
  theirs lands (`AFF_DUR`: longer each sector deeper): HUSH SILENCE (the weapon
  stops: 0.8 s, +0.2 s a sector, at most 3 s), FLAYER DEEP CUT (double damage),
  BOG MIRE (half speed), CLAMP JAM (no dash), BLIGHT WITHER (nothing heals),
  HEXER HEX (hits 40% softer). Four casters, from the fourth sector, curse you
  the moment they arrive and for as long as they stand: VEIL SHROUD (you see
  250 round the hull; the VEIL shows through), BREACH EXPOSED (shields, the
  shell and armour do nothing), ANCHOR TETHER (chained, and hauled on its
  beat), SEER MARKED (every enemy round bends toward you). Two at once
  (`COMBOS`): EXECUTION (SILENCE + DEEP CUT: a mark that sets and falls, a
  sixth of your health and doubled), PINNED (MIRE + JAM: rooted a second), ROT
  (WITHER + HEX: 2.5% a second), FLAYED (DEEP CUT + EXPOSED: triple), HUNTED
  (SHROUD + MARKED: their rounds faster), DRAGGED (TETHER + MIRE: reeled in),
  BLACKOUT (SILENCE + SHROUD: drones and sentries stop too). Each coven is built
  to land one combo (`COVENS`). A shield, the shell, a dodge or a parry turns an
  affliction aside with its hit; a death cheated clears them; a coven killed
  whole pays. The state is on the pilot (`P.aff`, counted in `P.affN`) and every
  reader checks the count, so where none is sent nothing changes. No codex
  entry yet. `--set covens=false` turns them off in the simulator.

To make 2.0 everyone's game, `v2In()` returns true for every save (and the
card and the chip go).

```sh
npm run test:v2                                   # a few seconds: both sides of the gate
node scripts/balance.mjs --amalgam 25             # THE AMALGAM, met by the builds real runs make
node scripts/balance.mjs --route deep --open      # the fracture, as deep as the bot gets
```

## Running it locally

```sh
npm run dev          # http://localhost:8787
```

This serves a snapshot of the repo, filtered by `.assetsignore` exactly as a
deploy would be, so restart it after editing the game. It uses a local copy of
D1, not the real database. To try ALL HALLOWS outside its dates:
`npm run dev -- --var VIGIL_ANYTIME:1`. To fire the daily season close by hand:
`npm run dev -- --test-scheduled`, then open
`http://localhost:8787/__scheduled?cron=5+0+*+*+*`.

ALL HALLOWS' chapters II and III, THE HOUSE and THE YARD, have their own test.
Their art hooks are listed in `HALLOWS-HOUSE-HOOKS.md` and
`HALLOWS-YARD-HOOKS.md`, and both are drawn in `hl-art.js` (the test draws
them on the placeholders and again with the art file loaded):

```sh
npm run test:hallows                       # under a minute: THE HOUSE, DEAD GAME, THE YARD, THE RAGE QUIT, the epilogue, the medals, the hooks
```

## The determinism test

```sh
npm test                                   # about 5 minutes
node scripts/determinism.mjs --quick       # about 2 minutes
node scripts/determinism.mjs --only rush,keeper
node scripts/determinism.mjs --diagnose hacker --fields
node scripts/determinism.mjs --restore amalgam
```

Co-op is moving to lockstep: both machines run the same game and send only
their inputs. That only works if the same seed, inputs and run settings give
the same game, step for step, on any machine. The test plays 26 scenarios
twice: the four pilots, Boss Rush, the finales, the rites, ALL HALLOWS' three
areas, DEAD GAME, THE RAGE QUIT and its medals in an ordinary run, an assisted first flight, an outside pilot, and ONE POINT
OH's route (the portal rooms with his voice and door, and his fight). Run A is
never drawn and has every effect off. Run B is drawn to a stub canvas with
every effect on, at another window size, while the keyboard, mouse, autofire
and the save's flags are scrambled every step. The two must match at every
second of game time. It also checks that a different seed changes the run,
and that a planted unseeded roll is caught.

Run C checks the snapshots that lockstep's safety net sends. A second copy
of the game, loaded on its own, takes over a snapshot of run A a third of
the way in and plays the rest like run B. It must match run A from there on.
A snapshot holds every top-level `let` in the game and every container the
run writes into, apart from what is each machine's own (`SNAP_LOCAL`,
`SNAP_LOCAL_OBJS`: the screen, the menus, the link, the save, the drawing's
caches and particles). The game finds those names by reading its own script
(`snapScan`), so a new variable is included without being listed. `npm test`
starts Node with `--expose-internals` so the test can hold that reading to a
real parse.

If run C parts, the snapshot left out something the run needs.
`--restore name` prints the first field that differs. A value that cannot
travel (a closure made during the run, a canvas) fails the scenario and is
named.

It needs only Node, with no browser and no packages: the game's script runs
in a bare context with the canvas, audio, storage and network stubbed out.
`--diagnose` replays one scenario with each of run B's differences on its
own, to name the cause of a split. `--fields` then narrows a save-flag split
to the flag.

The rules it holds the game to:

- **Randomness:** what changes the game rolls `simRand` / `simRnd` /
  `simRndi` / `simPick`, the run's seeded stream. What only paints or sounds
  rolls `rnd` / `rndi` / `pick`.
- **Input:** the game reads a pilot only through its input record, `P.in`.
  Keys that act are queued (`inputPress`) and played on the next step
  (`playKey`).
- **Screen and clocks:** the game never reads the window, the camera or the
  wall clock. It uses `runView` for the window, `simAfter` and `simTick` for
  time, and never `setTimeout`. It never reads what the drawing wrote.
- **The save:** the save's flags are read from `RUN`, frozen when the run
  starts. Progress goes through `runSet`. Each run zeroes its counters in
  `resetGame`.
- **State is data:** the run keeps no closures. A delayed act is a name
  (`simAfter(sec, 'sitDown')`), and a shop item points at its table
  (`SHOP_SVC`). A table filled as the script loads goes in `SNAP_TABLES`.

## The lockstep test

```sh
npm run test:lockstep                      # about a minute
node scripts/lockstep.mjs --only bad --short
```

Co-op is lockstep: both machines run the whole game and send each other
only their inputs. The old mode, where the host streamed pictures of the
room to the guest, was removed on 3 Oct 2026. Two players need the same
build: the hello carries a hash of each side's script, and different builds
refuse to connect and ask both players to reload.

The test runs two copies of the game in one process, a host and a guest,
joined by a fake link with latency, jitter, reordering and packet loss. Each
copy has its own frame rate, window and save. A bot flies each pilot through
its own machine's input. The machines trade only the run's header (seed,
view, the host's `RUN`, both pilots, the input delay) and input records. Both
fingerprint the game every second of game time, and the fingerprints must
match. The four links are a LAN, an ordinary internet link, a bad one where
the guest's machine also freezes for almost two seconds, and two players
whose saves disagree. Both scripts load the game through
`scripts/lib/game-vm.mjs`.

Each player flies a whole pilot of their own: their character, weapon,
build, level and kit (TWO PILOTS in the game). The game was written for one
pilot, `P`, so each pilot's state lives in `PILOT_VARS`: P itself, its kit's
state, its cards, its gear, its sentries and its colours. Each part of a step
runs as the pilot it belongs to (`pilotUse`, `pilotsEach`, `pilotDo`): its
input, movement, weapons and kit, the bullets it fired, and the hits it
takes. The world (waves, enemies, the floor) runs once. Each machine draws
and listens as its own pilot (`pilotMine`). XP is shared, so both pilots
level together, and each picks from its own cards.

Menus are input too. A choice on a screen (a card, gear, the shop, the
planetarium, the library, the talks, the founder's choice, pause) goes
through `ui()`. Alone it acts at once. In lockstep it rides the input record
and lands on the same step on both machines, as the chooser's pilot. Each
player picks their own cards and gear, buys for their own ship and reads their
own sign at a planetarium; the host makes the run's other choices. Either
player can pause or resume the shared game, and can open the codex, settings
or graphics over the pause on their own machine. The host's
bot plays every screen through `handleKey`, and the guest's bot presses keys
on the host's screens, which must change nothing. Both pause, resume and
open their own screens over the pause, and the run must cover all of it.
Each scenario's seed is fixed, so a failure replays exactly.

The safety net: every second, both machines hash the game and send the hash
with their inputs. If the hashes for the same step differ, the host sends a
snapshot of its run, in 15 KB pieces over the reliable channel. The guest
takes it over and replays any steps it had already played past that point,
using the inputs they were first played with. A clean run must never need
it. The `parted` scenario knocks each machine out of step once, on purpose,
and both must be back in step within seconds. The `builds` check confirms
two different builds refuse to connect.

`lifecycle` plays a session the way people do. Pilots have ordinary hulls,
so they go down and stand back up, and both die. The host starts the next
run, and each side must record every run that ended on its own save. Then
the guest leaves partway through, and the host must play on alone. In `lan`
the host leaves, and the guest must land in the lobby. Every scenario draws
both machines as it goes, so a drawing error fails it too.

## Limits worth knowing (Workers Free plan)

- **Static files are free and unlimited.** Only `/api/*` calls count toward the
  100,000 Worker requests a day. Co-op rooms poll about every 0.6 s while two
  players are connecting, so co-op is the heaviest user of that allowance.
- **A live broadcast is the biggest single use of it.** Every viewer polls
  `/api/pvp/watch`, and each poll is one Worker request and one Durable
  Object request (the Free plan allows 100,000 of each a day, for the whole
  account). The relay holds all its viewers together to about 60 requests
  a second (up to 300 viewers, each then asking every 5 s), so a 10-minute
  fight costs about 36,000 of each. If the daily limit runs out, every `/api/*` call on the account
  fails with Error 1027 until midnight UTC, the match's own referee
  included. Workers Paid ($5/month) has no daily limit.
- **D1:** 5 GB, 5 million rows read and 100,000 rows written a day. Stale co-op
  rooms are swept out automatically.
- **CPU:** 10 ms per request. Ordinary API calls are light: mostly waiting on
  the database, and waiting does not count. The exception is signing in or
  up, whose scrypt password check takes about 45 ms. Cloudflare allows
  occasional overruns, and sign-ins are rare next to everything else (live
  sign-ins answered in about 0.25 s on 4 Oct 2026). If they ever fail with
  *Error 1102*, Workers Paid ($5/month) lifts the limit.
