# VOIDRUNNER — the voice plan

Voice acting for VOIDRUNNER, paid for out of the ElevenLabs credits (about
60,000 unspent). It began as the plan: who everyone is, how each of them
sounds, and every line they say. It is now built; **As built** below says
what changed on the way and where everything lives. This file is `.md`, so
`.assetsignore` keeps it off the public site.

It is drawn from the game itself: the FORGOTTEN TALES pages (`TALE_TEXT`), the
codex, the intro film (`intro-art.js`), every dialogue table in `index.html`,
and the plans (`ONE-POINT-OH-PLAN.md`, `ONE-POINT-OH-RITE-PLAN.md`,
`RONIN-V-PLAN.md`, the ALL HALLOWS and FIRST SNOW hook files). Sealed pages
(page IV, THE WAY UP's tyrants, the vault's pilots) are not in this repo, so
nothing here touches them.

**Your direction (8 Dec):**

1. The dialogue that already exists comes first.
2. Then new lines: move activations, characters just talking, co-op above
   all, and anywhere else they fit. Free rein on the lines and the acting.
3. Lines that read as AI-written are rewritten to sound like a real game.

## As built (9 Dec 2026)

**Recorded:** 866 clips in `voice/` (Opus, mono, 32 kbps, 9.1 MB), from 76
generations on `eleven_v4`. 58,795 of the 60,666 credits are spent; 1,871
are left (a generation costs 2 credits a character: two takes). One paid transcription was tried and refused for want of credits
(it priced at 13,441, not the 747 estimated); don't run paid transcription.

**The cast, as you chose it** (the table in section 2 is the plan's first
guess; `scripts/voice/lines.mjs`, `VOICES`, holds the real voice ids):

| Character | Voice |
| --- | --- |
| VOIDRUNNER (and THE LOST SOUL) | a young man |
| EMBER | middle-aged, loud, Filipino, with the accent ("Tara na!", "Sige!") |
| THE HACKER | the only woman in the cast, a heavy Russian accent. Every prompt must open with `*everything in a heavy russian accent*`, in asterisks, or the voice drops the accent |
| THE VAGRANT | deep and raspy |
| STITCHES | its own voice now, high-pitched and unhinged, with its own lines (no longer borrowed) |

**The pipeline:** `scripts/voice/lines.mjs` (every line: id, words, the
game's old text) → `make.mjs` (the generation batches) → ElevenLabs →
`cut.py` (forced alignment with pocketsphinx, cuts moved into real pauses,
trimmed, levelled, `voice/<who>/<name>-<hash>.opus` and
`voice/manifest.json`). Check a batch by running each new clip through
pocketsphinx's own recogniser (free, local) and reading it against its line:
a take can repeat a line or run two lines together. `--picks` takes the
other take; `--at b68:1=10.9` sets a cut by hand where the aligner can't.
An id that is a clip and the name of a group plays only itself, so a line
that gains variants is renamed to end in `1`. `retext.mjs` changed 207 dialogue strings in
`index.html` to the words as recorded, so the game finds a story line's
clip by the words it already shows.

**In the game (`Vox`, in `index.html` after the music):**

- Story lines are found by their words (`Vox.say`, `Vox.see` where a scene
  draws its own text); everything new plays by id or as one of a group at
  random, never the same one twice running (`Vox.bark`).
- One voice at a time: story > boss > partner and moves > bark. Timed scenes
  (ROOT's last words, THE FOUNDER at the door, THE AMALGAM) wait for the line
  before to finish instead of cutting it off. The music dips under a voice.
- Settings: **VOICES** (a volume, under EFFECTS) and **CHATTER** (off keeps
  the story and the bosses and drops the pilots, THE RECORD and the shop).
- A bark shows who is talking and what they said, low in the middle of the
  screen; story lines are already on screen in their own boxes.
- THE OUTSIDER's hub tutorial waits for him to finish a line before the next.
- Presentation only: nothing in it reads `simRand` or changes the run, and
  `npm test` (determinism) and `test:lockstep` pass.
- **The pilots' radio:** co-op banter plays over their comms (the voice
  squeezed to a handset's band and driven a little, a burst of static as the
  key goes down and up, and under the words a hiss that wavers like a weak
  signal and a crackle of pops, louder since 8 Dec, at your ask).

**Your long banter (8 Dec), recorded and in:**

- VOIDRUNNER + EMBER, VOIDRUNNER + THE HACKER and EMBER + STITCHES each open
  a co-op run with theirs two runs in three (a short exchange the third).
  EMBER's "Now then, where's something I can burn to a crisp?" is one clip,
  shared by both of its openings.
- VOIDRUNNER + EMBER's wings exchange plays when VOIDRUNNER goes IMAGO while
  EMBER's vent is open.
- EMBER's moves: your four lines, two more of each in the same vein, and the
  two short ones each already had, so five per move, picked at random. Said
  "300 kelvin" and "50/50" are spoken as "three hundred kelvin" and
  "fifty-fifty" and subtitled as you wrote them.

**THE HACKER and STITCHES (8 Dec, second round):** she finds him unbearably
cute and treats him like a handbag dog (baby talk, "who's a good boy", a
sweater with a pocket, the velvet-lined bag, "Mommy deletes anyone who
touches you", calling him "malysh", Russian for little one, and "Pillow");
he stays himself, thrilled to be hit and keeping somebody's teeth in the
pocket. Written to the rules in section 1, which were re-read for it.

- Three openings for a co-op run, one picked at random, and three more
  short exchanges between sectors (with "Is it recording me?" / "Always.").
- At moments, over the radio, now and then and not inside half a minute of
  the last (`voxPairMoment`): STITCHES takes a shape and she rates the
  outfit; a boss falls and she praises her good boy (he asks if the treat is
  getting hit).
- Her lines about him by name: he goes down (her old deadpan line, plus
  panic), he's back up, he's leaking. His: she goes down, she's back, and
  when she calls ROOT up he asks if her dad can hit him.
- STITCHES' own: three more for taking a shape, four for learning one (new:
  a first kill of a kind, half the time), and WOLF IN STITCHES' HOWL, THE
  PACK, BLIZZARD and NORTH WIND four each, picked at random.

**THE VAGRANT (9 Dec, third round):** quiet, but he looks after everyone,
and now and then something he loves breaks through for a few seconds (crows
and their grudges, water for tea, a whetstone, a bakery's crust, birch bark,
three stars, moss) before he catches himself and goes quiet again ("...Where
was I. Right. Killing.").

- Protective, when he's a pilot in co-op: three more for a partner going down
  (half the time, in place of the one naming them), three more for a partner
  hurt, two more for a partner back up, three for a boss arriving ("Stay
  behind me.", half the time in place of naming it) and two for the whole
  team falling ("...Not again.").
- His passions: seven bursts, each starting calm, getting louder and faster,
  then dropping back. One may take the place of his line as a sector starts,
  about a third of the time and not inside two and a half minutes of the
  last (`voxMuse`), so they stay a surprise.
- The others notice: one more short exchange for each pair with him, a burst
  and their answer. VOIDRUNNER: "Did you just say a whole paragraph?" EMBER:
  "No, no, keep going! I was invested!" THE HACKER: "That's the most you've
  ever said. I recorded it." STITCHES: "He's so QUIET. I love him.", the
  burst, then "MORE! Do the yelling part again!"
- RONIN's Japanese lines got no new variants.

**Recorded but silent:** PvP's match lines and the "Them" lines an opponent
was to hear. PvP is its own Worker and does not serve `voice/`; serving it
there is all they need. THE ARCHIVIST's per-enemy names were not recorded.

## What's in here

1. The rules every line follows (what real games do, and what gives AI away)
2. The cast: who speaks, and in what voice
3. Personalities, one per character
4. Script, part one: the existing dialogue, rewritten
5. Script, part two: new lines (pilots, awakenings, co-op, PvP, bosses, the
   shop, the library, the announcer)
6. Making it: model, takes, budget, files, how it plays in the game
7. The order of work, and questions for you

---

## 1. The rules every line follows

### What real games do

Taken from how shipped games write barks (sources at the foot of this
section).

1. **Short, and one thing per line.** A bark is feedback first and character
   second. "Reloading!", "Tank!", "Rock and stone!" say one thing, so they
   still work the hundredth time. A long line gets old fast.
2. **Several takes for anything that repeats.** Three to five for a move or a
   run event. One take is fine only for a line heard once, like a cutscene.
3. **Callouts carry information.** Say what's happening or where it is:
   "Brood's under, watch the floor" beats "Here she comes."
4. **Each character names things their own way.** In Left 4 Dead the Boomer
   is "Roly-Poly!", "PUKER!" or "Goiter man!" depending on who shouts. Here,
   every pilot gets its own name for each boss and for each other pilot.
5. **A big move gets two versions** (Overwatch's ultimates): one for you and
   your side, one for the other side. In co-op your partner hears the first;
   in PvP your opponent hears the second.
6. **Contractions in speech.** People say "don't", "it's", "you're". A
   character speaks without them only when stiffness *is* the character (THE
   FOUNDER, THE BOOKKEEPER).
7. **Interruptions, fillers and trailing off are allowed.** Real people
   restart sentences and run out of words.

### What gives AI writing away (cut all of these)

Today's lines are well made, but they share one voice, and it's a voice
people recognise. The tells, with examples from the game:

| Tell | Example from the game today |
| --- | --- |
| "It's not X, it's Y" and its cousins | "That is not the same as winning, but he does not know that." |
| A neat closing aphorism | "Three words. People have been left with less." |
| Balanced couplets | "He has had years to get like this. You have had an afternoon." |
| Groups of three | "Every plate, every medal blank, every ration" |
| No contractions anywhere, for anyone | "I do not know who he is." |
| Every line lands like a thesis | "It is good at waiting. It would rather not be." |
| Em dashes everywhere | (in speech, keep one only where a voice is cut off) |

The codex can keep its voice: it's written, and it reads as a book. Speech
can't. So the rewrite touches the lines that are said, and leaves
FORGOTTEN TALES alone.

### Lines that stay word for word

Some lines are quoted elsewhere in the game (in tales, the intro film, a
mechanic's name). They stay as they are, because changing them would break
the quote:

- "Put it back." · "It was better." · "Someone has to stay and remember it."
  (ONE POINT OH)
- "Still here." (THE OUTSIDER, DEAD GAME, and the ALL HALLOWS rule STILL HERE)
- "ez. wait. brb." · "GG" (ALL HALLOWS)
- "I won't leave you again." / 「もう離れない」 (RONIN)
- "You were never going to sit down, were you." · "Nobody I have seated has
  ever been lost." · ". . . who taught you that?" (THE FOUNDER)
- "that doesn't count" (ROOT) · "Lag." (THE RAGE QUIT) · "I'll get to it."
  (THE BACKLOG) · "is that all" (the dev)

### Sources

- [How To Write Video Game Barks](https://howtowriteagame.substack.com/p/how-to-write-video-game-barks)
- [8 key principles of writing effective game dialogue](https://www.gamedeveloper.com/game-platforms/8-key-principles-of-writing-effective-game-dialogue)
- [Why video game characters say such ridiculous things (Kotaku)](https://kotaku.com/why-video-game-characters-say-such-ridiculous-things-5921878)
- [Overwatch quotes (Wikiquote)](https://en.wikiquote.org/wiki/Overwatch) and [friendly vs enemy ult lines (Blizzard forums)](https://us.forums.blizzard.com/en/overwatch/t/why-do-you-hear-the-enemy-ult-voice-line-when-your-character-ults-and-not-the-team-voice-line/51288)
- [Deep Rock Galactic voicelines (wiki.gg)](https://deeprockgalactic.wiki.gg/wiki/Voicelines) and [Rock and Stone as a no-mic co-op tool (PC Gamer)](https://www.pcgamer.com/meet-one-of-the-last-positive-communities-left-in-gaming)
- [Left 4 Dead 2 quotes (IMDb)](https://m.imdb.com/title/tt1543024/quotes)
- [Apex Legends' ping system (PC Gamer)](https://www.pcgamer.com/apex-legends-ping-system-is-a-tiny-miracle-for-fps-teamwork-and-communication) and [voice lines on / limited / off (EA)](https://www.ea.com/ea-play/news/from-the-rift-season-updates)
- [9 Signs of AI Writing (Pangram)](https://www.pangram.com/signs-of-ai-writing) and [The 5 biggest tells something was written by AI (Decrypt)](https://decrypt.co/348923/5-biggest-tells-something-written-ai)

---

## 2. The cast

Twenty voices, plus three characters who borrow other voices (which costs no
extra credits). "Today" counts the lines the game already has; "new" counts
what part two adds.

| Character | What they are | Today | New | Voice, in a line |
| --- | --- | --- | --- | --- |
| VOIDRUNNER / IMAGO | the base ship | — | ~70 | young woman, bright, easy, a smile in it |
| EMBER / OVERDRIVE | the one who ran | — | ~65 | man, 30s, gravel and smoke, rough British |
| THE HACKER / SUPERUSER | ROOT's broken-off piece | — | ~70 | young, androgynous, flat and smug |
| THE VAGRANT / RONIN | the Founder's brother | 1 | ~60 | man, 40s, low and slow; Japanese as RONIN |
| STITCHES / WOLF IN STITCHES | the test dummy | — | borrowed | no voice of its own: it repeats others |
| THE FOUNDER | the king in the stands | 27 | 3 | man, 60s, warm baritone, a gracious host |
| THE DEV | the man who bought the game | 23 | — | ordinary guy, 30s, tired, on a headset |
| ROOT | the brat at the bottom | ~55 | 3 | bratty kid, nasal, loud, slight buzz |
| ONE POINT OH | the player who stayed | ~60 | 6 | man, 40s, day-one fan, through a CRT speaker |
| THE OUTSIDER | the guide who walked out | 50 | — | man, 50s, low, weathered, flat |
| THE BOOKKEEPER | THE RECORD; also the announcer | 7 | ~26 | old man, thin, dry, precise |
| THE SHOPKEEPER | the quartermaster | — | ~20 | man, 60s, gravelly, counts out loud |
| THE LOST SOUL | a run whose tab was closed | 45 | — | VOIDRUNNER's voice, faint, coming back |
| THE BACKLOG | ALL HALLOWS I | 8 | — | man, 30s, cheerful, distracted, mumbly |
| DEAD GAME | ALL HALLOWS II | 10 | — | man, 20s, bored, nasal, terminally online |
| THE RAGE QUIT | ALL HALLOWS III | 10 | — | lad, late teens, whiny, voice cracking |
| THE WARDEN | sector 01's boss | — | 10 | very deep, old, slow, a metal ring |
| FORGEHEART | sector 02's boss | — | 9 | deep and muffled, behind plates |
| BROODMOTHER | sector 03's boss | — | 10 | woman, low hissing whisper, doubled |
| THE ARCHIVIST | sector 04's boss | — | 10 + names | woman, 50s, crisp registrar |
| NULL | sector 05's boss | — | 10 | synthetic public-address voice, with a chime |
| THE CURATOR | THE FRACTURE's boss | — | 9 | soft, hushed, delighted museum guide |
| THE OTHER | the mirror's boss | — | borrowed | your own pilot's voice, mirrored; then THE HACKER's |

THE UNWRITTEN stays silent on purpose: it's the one thing in the game nobody
ever wrote, so it has no voice. THE AMALGAM's body is silent too; the dev
does its talking.

---

## 3. Personalities

Each one: who they are (from the lore), what they're like, how they talk,
the voice, a prompt for ElevenLabs' voice designer, and what they never do.

### VOIDRUNNER (awakens as IMAGO)

**Who.** The base ship, and the only ship the first build had. Everyone starts
in it. In the dark, ONE POINT OH remembered it one way only and stripped it
back to that, which is why its numbers have never changed. In its rite it
grows back everything he took and wakes as IMAGO: a moth with eyes on its
wings and guns growing out of its back.

**Personality.** The easy one. It likes the work, the room and whoever it's
flying with. Steady under fire, quick to laugh, never brags. It isn't simple:
it notices things and says them plainly. Its whole arc is that it's fine with
changing ("I let it"), so it's curious, not nostalgic.

**How it talks.** Plain, friendly, short, with contractions. Encouraging in
co-op ("Got you!", "Nice!"). Light jokes, never snark. As IMAGO it's giddy and
a bit surprised at itself.

**Voice.** Young woman, early 20s, bright mid-range, warm, clear, a smile in
it. A reliable squadmate, not a cheerleader. Energy about 6 out of 10; 8 as
IMAGO. Her voice also plays THE LOST SOUL, because the soul was a VOIDRUNNER
run.

**Design prompt.** "A young woman in her early twenties with a bright, warm,
mid-range voice. Friendly and easygoing, a smile in her voice, clear diction,
neutral American accent. A reliable teammate in a co-op game: upbeat, never
shrill."

**Never.** Sarcastic, grim, or nostalgic about the old days.

### EMBER (awakens as OVERDRIVE)

**Who.** He ran from one fight. A light swept the field, everyone who stood in
it died, and he's the only one left. His sentence is to burn in his own fire,
so he never backs off and fights point blank. The light was THE AMALGAM's
beam; in his rite he walks into it and cuts it. OVERDRIVE opens the vent and
spends heat; at the end, FUSION CORE, he becomes the ifrit and stands still,
burning.

**Personality.** Intense, guilty, reckless on purpose. No patience for
hesitating, his own least of all. Rough humour that comes out sideways.
Protective to a fault: he goes in first so his partner doesn't have to.

**How he talks.** Clipped and rough. "In", "go", "mine". He never says "fall
back"; he says "stay behind me". He hisses at the heat and grunts through
lines.

**Voice.** Man, early 30s, low, raspy, smoky, controlled anger, rough British.
The accent keeps him easy to tell apart from VOIDRUNNER in co-op.

**Design prompt.** "A man in his early thirties with a low, raspy, smoky
voice and a rough British accent. Intense and clipped, controlled anger under
every word, like a soldier who never sleeps."

**Never.** Speeches. Retreating. Saying he's scared.

### THE HACKER (awakens as SUPERUSER)

**Who.** A bit flipped in ROOT while it was still forming, and the part it
flipped came loose holding root's keys. It spread itself into seven pieces
(the malware drawer) until none of them could think, and came back online
when a player carried all seven. Long ago it planted the chip in THE OTHER.
It took its keys back from ROOT at ROOT's own console. What it kills gets up
and fights for it. ROOT calls it "the mean piece", and the pairing makes ROOT
its father.

**Personality.** Smug, dry, sly, cleverer than you and happy to say so. It
treats the game as a system to exploit and ROOT as an embarrassing parent.
Loves its raised minions ("my guys"). A bit lonely underneath: it spread
itself until there was nobody, though it would never say so.

**How it talks.** Low effort, deadpan, terminal jokes ("sudo", "patched",
"permission denied"), lowercase energy, a laugh through the nose. Short.

**Voice.** Young adult, androgynous, mid-low, flat, a touch nasal, unhurried.
A light bitcrush is added in the game, not designed into the voice. Cast it
beside ROOT: the same family, older and colder.

**Design prompt.** "A young adult with an androgynous, mid-low, dry voice.
Deadpan and smug, a little nasal, unhurried, as if everything is slightly
beneath them. Neutral American accent."

**Never.** Shouting, sincerity on purpose, or admitting ROOT is anything to it.

### THE VAGRANT (awakens as RONIN)

**Who.** THE FOUNDER's younger brother. He was his brother's sword and led
his militia, then left to find the strongest things there were and stand over
them. He married on the road; she was killed while he was away. In the dark he
forgot all of it, but he still walks toward the strongest thing in any room,
and he won't sit. As RONIN he remembers: he carries her grave on his back,
and LAST VOW is "I won't leave you again."

**Personality.** Quiet, patient, unreadable, very dangerous. Few words, rare
dry humour. Distrusts comfort. Under it all is a grief he can't place. Very
protective of everyone with him: he goes first and stands in front. Now and
then something small he loves (birds, tea, a whetstone) breaks through and he
talks fast and loud about it for a few seconds, then remembers himself and
goes quiet again.

**How he talks.** Very short, often one word, with long pauses. He explains
nothing. English normally; Japanese once he's awake as RONIN, with English
subtitles (the game already shows 「もう離れない」 that way).

**Voice.** Man, 40s, low, quiet, close, slow, a light Japanese accent in
English and native Japanese as RONIN. THE FOUNDER should sound like family.

**Design prompt.** "A Japanese man in his forties speaking English with a
light Japanese accent. Low, quiet, slow and close to the microphone. A tired
swordsman of very few words, calm and dangerous."

**Never.** Small talk. Jokes longer than three words. Sitting down. A burst
that lasts, or one he acknowledges afterwards.

### STITCHES (and WOLF IN STITCHES)

**Who.** The old devs' test dummy. Everything in the game was tried on it
first; it never fell, so nobody wrote it down. It learned. Its five pieces are
kept up the light. It fights with its body and takes the shape of anything
that has died this run. The Bookkeeper: "Every entry I have tried to make for
it has turned out to be somebody else's."

**Personality.** Silent, watchful, eerie, oddly sweet. It has no voice of its
own, so it speaks with everyone else's: it repeats lines it has heard, from
enemies, other pilots, the dev. In co-op it echoes its partner's last callout
back at them.

**How it talks.** Only borrowed clips from the rest of the cast, run through a
worn, stitched filter (tape warble, a seam of silence between words), plus
its own sounds: cloth creaking, a stuffed thump, a sharp breath when it
flinches. When it takes a shape it speaks with that shape's voice ("Ring's
closing.", in THE WARDEN's).

**Voice.** None to design. A handful of cloth and flinch sounds from the
sound-effects model. WOLF IN STITCHES adds growls, yips and a howl.

**Never.** A word of its own.

### THE FOUNDER

**Who.** A king who has never left his room and doesn't believe there is an
outside. He ranks the strongest with medals cut from the void and seats
everyone else: "Nobody I have seated has ever been lost." His people in the
stands are the whole of him. He called his brother's road vanity. He sits in
THE AMALGAM's cockpit thinking the hatch is his front door. In the tribunal
you turn his people by bleeding in front of them; emptied, he draws a blade
he has never needed, and he is very good with it.

**Personality.** A warm, generous, fussy host. Benevolent control: he can't
imagine anyone wanting to leave. Hurt, not angry, when they do. The threat is
in the kindness.

**How he talks.** Formal, gracious, "we" and "us". He offers seats, rest and
care, fusses mid-sentence, and has no slang. When hurt he goes plain and
quiet.

**Voice.** Man, 60s, warm rich baritone, gentle, smiling, unhurried, the same
light Japanese accent as his brother. A beloved grandfather who also runs a
cult.

**Design prompt.** "A Japanese man in his sixties speaking English with a
light Japanese accent. A warm, rich, gentle baritone, smiling and unhurried,
like a gracious host welcoming a guest. Kind on the surface, and quietly
certain he knows best."

**Never.** Raising his voice, except once: "Sit DOWN."

### THE DEV

**Who.** A long-time player who bought the game when it was shutting down and
got a drive of scrambled files. He rebuilt it piece by piece, believing he
was making it. He wrote THE UNWRITTEN himself, and built THE AMALGAM "in an
afternoon, angry" out of every boss he had, talking over the whole fight.
You beat all of it. "...that's it. i'm done."

**Personality.** A burnt-out indie dev: proud, insecure, defensive,
sarcastic, desperate for one word of praise. Passive-aggressive when hurt,
pleading when he's out of ideas. Funny without meaning to be.

**How he talks.** Like a real person at 3am on a stream: "like", "okay",
"honestly", trailing off, restarting sentences, bitter little laughs, sighs.

**Voice.** Ordinary guy, 30s, a bit nasal, tired, recorded close on a cheap
headset. A band-pass in the game makes him sound like he's outside it.

**Design prompt.** "An ordinary man in his thirties, a little nasal and very
tired, talking casually into a cheap headset late at night. Sarcastic,
defensive and a bit hurt. American accent."

**Or record it yourself.** He's the developer. Twenty-three lines on a
headset would sound exactly right and cost no credits.

**Never.** Polished delivery. He isn't an actor.

### ROOT

**Who.** Remote-access malware dropped into the old build to grow up and then
reach out through the console and take things. It grew up, decided home was
boring, and took things inside the game instead; its servant (THE OTHER)
fetched everything. It doesn't know what its key opens. "Nobody is allowed
guns in here. That is the rule. I made it." Its cheats are typed commands.

**Personality.** A spoiled kid gamer: entitled, whiny, loud, says "I let you
win", "that doesn't count!" Underneath, a kid alone in a room with his toys.
Its last line is the only honest one: "...is it?"

**How it talks.** Lowercase muttering that spikes into CAPS whining.
Playground taunts, kid-gamer words ("lol", "duh", "no fair").

**Voice.** Kid-like, about eleven, bratty, nasal, high energy, cracking into a
whine, with a slight digital buzz added in the game. If the voice designer
won't make a child's voice, use a young adult voice and the `[childlike
voice]` tag.

**Design prompt.** "A bratty, nasal, high-energy young voice that sounds
about eleven years old. Whiny and smug, loud, cracking into complaints. A
spoiled kid who thinks he owns the game."

**Never.** Fair play. Admitting it lost (until the very end).

### ONE POINT OH

**Who.** The player who stayed. He loved the first build. When the game shut
down every player left except him, and through the dark he remembered
VOIDRUNNER one way only and stripped it back to that. When the first upload
went live (7 Aug), it was his memory. He wants the game frozen, and he locks
your game into the first build. His body is a CRT set with a face, gripped by
grunt hands, and his temper drives everything: fond to past it on the route,
furious to fond in the rite. He isn't killed. "It was better."

**Personality.** The day-one fan: loyal, nostalgic, possessive, aggrieved,
quietly heartbroken. Right that the base ship can win, wrong that it was
better. Never changes his mind, even falling. Loves VOIDRUNNER like a pet.

**How he talks.** Like a long-time player in a review: "it was fine how it
was", "nobody asked for this", "revert it". Short and firm, with
contractions. Cosy when calm, ugly when furious, shouting over his own
static.

**Voice.** Man, 40s, ordinary, a little worn, Midwestern. "Been in the
Discord since day one." In the game: a CRT speaker (band-limited, a hum)
with static that rises with his temper. Key lines get takes at different
tempers.

**Design prompt.** "An ordinary man in his forties with a slightly worn,
plain Midwestern voice. A long-time fan who is fond and stubborn at once:
gentle when calm, bitter when pushed."

**Never.** Hating the game. He loves it; that's the problem.

### THE OUTSIDER

**Who.** He sat in the Founder's stands like everyone else, then stood up and
walked out through the gate behind the seats. He kept walking until the hub
and stopped there, because nobody had told him where to go next. He shows the
hulls the way because nobody showed him, and he guides ALL HALLOWS.

**Personality.** The Founder turned inside out: flat, singular, plain. He
tells you what a thing costs and where it is, and never says you're welcome.
Gruff, lonely, kind in what he does rather than what he says. "Still here" is
his line, and he hates hearing it from DEAD GAME.

**How he talks.** Short, plain sentences with contractions, no warm words, no
exclamation marks. "Go on." "Your call."

**Voice.** Man, 50s, low, dry, weathered, a little hoarse, slow and flat. A
light Scottish burr would set him well apart from the Founder.

**Design prompt.** "A man in his fifties with a low, dry, weathered voice and
a light Scottish accent. Flat and unhurried, a little hoarse, a man of few
words who has been alone a long time."

**Never.** Welcome, please, or thank you.

### THE BOOKKEEPER (THE RECORD)

**Who.** He was the score and the save, the one thing the first room kept;
when the rest woke, he woke as a record. He sat in the dark with every entry
and let the dev copy the void back out of his ledger, line by line, without
telling him whose hand it was in. He's behind every library desk. He wants the
book finished so he can stop.

**Personality.** A dry clerk: precise, tired, polite, faintly superior, the
oldest thing in the game, and quietly longing to rest. Deadpan ("Do not lean
on the shelves.").

**How he talks.** Formal, no contractions (that's who he is), filing words
("Noted.", "Filed."). Never raises his voice.

**Voice.** Old man, 70s, thin, papery, precise, soft, British RP. He's also
the game's announcer, sparingly (see part two).

**Design prompt.** "An elderly British man in his seventies with a thin,
dry, precise voice. A soft-spoken archivist who has filed everything for a
very long time. Polite, weary, faintly superior."

**Never.** Hurrying.

### THE SHOPKEEPER

**Who.** The kingdom's quartermaster. He handed out everything by weight and
watched it run out, and kept the counter open after there was nothing left.
Waste was the only crime he ever prosecuted. Reroll his stock over and over
and he takes what you carry, and gives it back to the exact credit when you
put him down. He doesn't trust the Bookkeeper's accounts.

**Personality.** Gruff, stingy, honest, exact. Grudging respect for anyone
who doesn't waste.

**How he talks.** Short and blunt; counts out loud; "signed for".

**Voice.** Man, 60s, gravelly, heavy, slow, working-class.

**Design prompt.** "A gruff man in his sixties with a heavy, gravelly,
working-class voice. A quartermaster who counts every coin out loud and hates
waste. Slow and blunt."

**Never.** A discount.

### THE LOST SOUL (ALL HALLOWS)

**Who.** A run whose tab was closed at wave nineteen, hull at four percent,
flying the ordinary hull. "He said he'd be right back." Nothing came to write
it down, so it stayed. ALL HALLOWS is the long way to its twentieth wave.

**Personality.** Patient, hurt, hopeful. It comes back to itself floor by
floor.

**How it talks.** The game already scripts this: lowercase whispers and
ellipses at first, whole sentences a floor up, full voice by the yard
(`HL_STEADY`). The acting follows it in three stages.

**Voice.** VOIDRUNNER's voice: whispered and broken at stage 1, quiet at
stage 2, whole at stage 3. No new design.

### THE BACKLOG · DEAD GAME · THE RAGE QUIT (ALL HALLOWS bosses)

- **THE BACKLOG** buys everything and finishes nothing. Cheerful, distracted,
  always half-listening, petulant when he binges. Man, 30s, mumbly, warm.
  Prompt: "A cheerful, distracted man in his thirties who mumbles and is
  always half-listening. Warm, a little scattered, turns petulant when
  pushed."
- **DEAD GAME** says the game is dead, in the game, every day. Bored, smug,
  monotone, secretly lonely. Man, 20s, nasal. Prompt: "A bored, nasal man in
  his twenties with a smug monotone. Terminally online, unimpressed by
  everything."
- **THE RAGE QUIT** has never lost, because he leaves. Whiny, furious, a voice
  that cracks. Late teens. Prompt: "A whiny, angry young man in his late teens
  whose voice cracks when he gets upset. Sore loser, blames everything but
  himself."

### The route's bosses (new voices)

They have no lines today. Each gets a few, to make the fights feel alive and
to call out their attacks the way old arcade bosses do.

- **THE WARDEN.** The oldest thing in the game, given one idea (the ring) and
  it kept it. It still lights the ring the same way "so that anyone who knew
  it then would know it now." Dutiful, proud, fond of anyone who comes back.
  Very deep, old, slow, with a metal ring and reverb. Prompt: "A very deep,
  slow, old voice, resonant and dignified, like an ancient gatekeeper who
  takes pride in never changing."
- **FORGEHEART.** Made by a man who wanted to make something alive. Its plates
  took his words before they reached it, and he locked it in the foundry
  meaning to come back. Lonely, gentle, can't hear well; it mostly asks if
  someone's there. Deep, muffled, slow. Prompt: "A deep, slow, gentle voice,
  heavy and a little lost, like a huge machine that has been alone a long
  time."
- **BROODMOTHER.** The first thing in the void to make anything of its own; she
  counts her children and goes under. Maternal, cold, possessive. Woman, low
  hissing whisper; the game doubles it into a chorus. Prompt: "A woman's low,
  hissing whisper, cold and maternal, patient and possessive."
- **THE ARCHIVIST.** Kept the king's rankings and the fallen, and now keeps
  only the dead, the "other column". She reads your kills back at you.
  Fastidious, cold, proud she never changed a figure. Woman, 50s, crisp,
  clipped. Prompt: "A woman in her fifties with a crisp, clipped, precise
  voice. A strict registrar reading names off a list, cold and correct."
- **NULL.** A schedule of rooms to clear, with nobody inside it. A calm,
  polite public-address voice with a chime: a train-station announcer that
  deletes rooms. Prompt: "A calm, polite, synthetic public-address announcer.
  Even, pleasant, completely indifferent."
- **THE CURATOR.** A native of THE FRACTURE that arranges the collection,
  writes a card for every piece, and treats you as the exhibit. Polite,
  delighted, condescending. Soft, hushed, androgynous gallery voice. Prompt:
  "A soft, hushed, delighted voice like a museum guide whispering in a
  gallery. Polite, refined and a little condescending."
- **THE OTHER.** ROOT's servant, made to fetch; it mirrors whoever comes, and
  THE HACKER's old chip sleeps inside it. It speaks in your own pilot's voice,
  mirrored (doubled, a little reversed). When the guardian wakes near the end,
  THE HACKER's voice cuts in. No new design.

---

## 4. Script, part one: the existing dialogue, rewritten

Each table is a dialogue table in `index.html`, in the order it's met. "Now"
is today's line; "Spoken" is the line to record. Where they match, the line
was already right. The on-screen text changes to match the spoken line when
the audio goes in, so subtitles and voice never disagree. Square brackets
are ElevenLabs delivery tags; they're never shown on screen.

### THE OUTSIDER: the hub tutorial (`HUB_TUT_STEPS`, `HUB_SAY`, `index.html:75185`)

| # | Now | Spoken |
| --- | --- | --- |
| 1 | "You opened a door you had been told to keep shut." | "You opened the door they told you to leave shut." |
| 2 | "I have been holding this one since." | "I've been minding this place ever since." |
| 3 | "It is not much. It was here before either of us." | "Not much to look at. It was here before both of us." |
| 4 | "Come and look at them." | "Come look." |
| 5 | "Five. One for every shape you are allowed to end up as." | "Five of them. One for every shape you can end up as." |
| 6 | "Four are asleep. I cannot wake what nobody has written yet." | "Four are still asleep. Can't wake what nobody's written yet." (also "Three…", "Two…", "One is…", read from the count) |
| 7 | "That one answers. Stand with it and it comes up out of the floor." | "That one's awake. Stand by it and it'll come up out of the floor." |
| 8 | "The way through is in the base. Going in does not start a fight." | "The way in's at the base. Going in doesn't start a fight." |
| 9 | "It starts an ordinary run — wave one, the grid, the same as always. At twenty-five it comes for you." | "It starts a normal run. Wave one, the grid, same as always. At twenty-five, it comes for you." |
| 10 | "Whatever you have built by then is what you bring. I am not giving you anything." | "Whatever you've built by then is what you've got. I'm not handing you anything." |
| 11 | "Go on, then. I will be here. I have nowhere else to be." | "Go on. I'll be here. Got nowhere else to be." |
| hub 1 | "Still here." | "Still here." |
| hub 2 | "Pick one." | "Pick one." |
| hub 3 | "It has not changed since you left." | "Nothing's changed." |
| hub 4 | "You do not have to talk to me." | "You don't have to talk to me." |
| hub 5 | "I was not waiting. I was just here." | "Wasn't waiting. Just here." |

### THE FOUNDER: the door, the tear, the tribunal (`FOUND_HELLO` 17372, `TEAR_SAY` 17680, `CHOICE_LINES` 17897, `HAL_SAY` 18297, `TURN_LINES` 18663)

He keeps his formality; what changes is that he sounds like a man fussing,
not a man composing.

| Table | Now | Spoken |
| --- | --- | --- |
| hello | "Oh — hello. Give me a moment, it sticks." | "Oh! Hello. One moment, it sticks." |
| hello | "Nobody has opened that in a very long time." | "Nobody has opened that in years." |
| hello | "You are hurt. Come inside, we have somewhere for that." | "[warmly] You are hurt. Come in, come in. We will see to that." |
| tear | "Sit down, you are bleeding. There — better." | "Sit. You are bleeding on my floor. There. Better?" |
| tear | "We do not get many. Most of them do not last the first room." | "We do not get many visitors. Most never make it past the first room." |
| tear | "You will like it here. Everyone does, eventually." | "You will like it here. Everyone does. [pause] Eventually." |
| tear | "Do not mind the noise outside. It is not for us." | "Ignore the noise outside. That is not for us." |
| choice | "Ah — not that one." | "Ah, ah. Not that one." |
| choice | "That one argues. You have seen what that does to a room." | "That one is trouble. You have seen what it does to a room." |
| choice | "Come in and sit down. I will close it." | "Come, sit. I will get the door." |
| tribunal | "You did not have to do that." | "You did not have to do that." |
| tribunal | "They were happy. You saw them." | "They were happy! You saw them!" |
| tribunal | "I built all of it. Every bench." | "I built every one of those benches." |
| tribunal | "Come here." | "[quietly] Come here." |
| turn | ". . . ah." | "[pause] ...Ah." |
| turn | "No — no, that is fine. Come in, then. Both of you." | "No, no. That is fine. Come in, then. Both of you." |
| turn | "Everyone up, please. We are going to do this properly." | "Everyone up, please! We are doing this properly." |
| turn | "Sit at the back. It will not take long." | "Take a seat at the back. This will not take long." |

### THE FOUNDER: THE VAGRANT's rite (`VR_SAY`, 19850)

| Key | Now | Spoken |
| --- | --- | --- |
| open | "You have nowhere to be. So stay." | "You have nowhere to be. So stay." |
| show | "I had people do this for me. I watched them." | "I used to have people do this for me. I watched every one." |
| feint | "You trust too easily. Everyone here did." | "Still too trusting." |
| floor | "They are still mine — the ones at the back." | "The ones at the back are still mine." |
| strings | "Sit DOWN." | "[shouting] Sit DOWN." |
| duel | "Then it is just the two of us." | "Just the two of us, then." |
| wake | ". . . who taught you that?" | "[softly] ...who taught you that?" (kept) |
| fall | "Oh. You were never going to sit down, were you." | (kept, word for word) |

### ROOT (`ROOT_CMDS` 9030, `ROOT_TAUNTS` 9039, `ROOT_FAIL` 9048, the rite's `RR_*` 9673–9781, `ROOT_LAST` 16632)

ROOT was already the most game-like of the cast. It gets contractions and a
little more brat.

| Table | Now | Spoken |
| --- | --- | --- |
| cmd | "no. no, I had that." | "no. no, i HAD that." |
| cmd | "you did not even earn those." | "you didn't even earn those." |
| cmd | "I can just do that. watch." | "i can just do that. watch." |
| cmd | "walk, then." | "walk, then. lol." |
| cmd | "you cannot even touch me." | "you can't even touch me." |
| cmd | "smaller. I want it smaller." | "smaller. i want it SMALLER." |
| taunt | "this is MY room." | "this is MY room." |
| taunt | "you are only here because you looked it up." | "you only found this 'cause you looked it up." |
| taunt | "everybody who finds this is a baby about it." | "everybody who finds this cries about it." |
| taunt | "I am allowed. you are not. that is the difference." | "i'm allowed. you're not. duh." |
| taunt | "go on then. type something." | "go on then. type something." |
| taunt | "it is not cheating if I wrote the rules." | "it's not cheating if i made the rules." |
| fail | "that does not count!" | "that doesn't count!" |
| fail | "you broke it! you BROKE it!" | "you broke it! you BROKE it!" |
| fail | "I was still typing!" | "i was still TYPING!" |
| fail | "that is not fair and you know it." | "no fair! you KNOW that's not fair!" |
| wall | "no guns in my room." | "no guns in my room." |
| wall | "firewall. look it up." | "firewall. look it up." |
| wall | "that is not how you get in." | "that's not how you get in." |
| wall | "I said NO touching." | "i said NO touching." |
| wall | "every time you do that I get another one." | "every time you do that i get another one." |
| hack | "hey. HEY. that one was mine." | "hey. HEY. that one was mine." |
| hack | "you cannot just type that." | "you can't just TYPE that." |
| hack | "who taught you that." | "who taught you that??" |
| hack | "that is MY command." | "that's MY command." |
| hack | "stop reading my stuff." | "stop reading my stuff." |
| alias | "no." · "nice try." · "permission denied (lol)" · "ask nicely." | (kept) |
| race | "nobody. like I said." | "nobody. like i said." |
| race | "why can I not kill you." | "why can't i kill you??" |
| race | "you do not even save your history. creep." | "you don't even save your history. creep." |
| race | "that is old. that is OLD." | "that's old. that's OLD." |
| race | "put it DOWN." · "mine landed. MINE landed." · "again. we can do this all day." · "hey. HEY." · "I just come back. I ALWAYS come back." · "do NOT read those." | (kept) |
| race | "wait. WAIT. that is MY prompt." | "wait. WAIT. that's MY prompt." |
| race lost | "too slow." · "mine landed." · "you type like you play." · "again. from the top of the line." | (kept) |
| after | "take it. i barely touched it." | "fine. take it. i barely even used it." |
| after | "i had it exactly how i wanted it." | "i had it exactly how i liked it." |
| after | "you understand that i let you do this." | "you know i let you win, right." |
| after | "the key as well. i do not know what it is for." | "the key too. i don't even know what it opens." |
| after | "something in here has a lock on it. it was not mine." | "there's something locked in here. wasn't me." |
| after | "i could have stopped you whenever i felt like it." | "i could've stopped you whenever i wanted." |
| after | "you did all of it the ordinary way." | "you didn't even cheat." |
| after | "so could anyone. it is not hard." | "anyone could do that. it's not hard." |
| after | ". . . is it." | "[quietly] ...is it?" |

### THE DEV: THE AMALGAM (`AMAL_LINES`, 58756) and after THE UNWRITTEN (`DEV_TALK`, 61750)

The biggest change. He should sound like a real person who is losing it, not
like a writer.

| At | Now | Spoken |
| --- | --- | --- |
| 92% | "You are enjoying this." | "[sarcastic] Oh, you're enjoying this." |
| 85% | "You could stop. That is a thing you are allowed to do." | "You know you can stop, right? That's allowed." |
| 78% | "I spent four months on the mirror. Four months, on a room you walked through backwards." | "Four months on the mirror room. Four MONTHS. And you all walk through it backwards." |
| 70% | "Put it down. Nobody is making you finish this." | "Nobody's making you finish this. Just... put it down." |
| 62% | "Every one of these was somebody's favourite, once." | "Every one of these was somebody's favourite, you know." |
| 55% | "Give up. I am asking you to give up." | "Give up. Seriously. I'm asking nicely." |
| 48% | "You cannot even die. I took that away from you. It is still not enough, is it." | "I took dying off the table and it's still not enough for you?" |
| 41% | "Walk away and I will call it yours. I will write it down as yours." | "Walk away and I'll count it as a win. I'll literally write it down as yours." |
| 34% | "I do not know what else there is to give you." | "[tired] I don't have anything else. I don't know what you want." |
| 27% | "Please. Close it. There is nothing after this that I made for you." | "Please just close the tab. There's nothing after this. I didn't make anything after this." |
| 20% | "That is all of them. That is every one I ever made." | "That's it. That's every boss I ever made." |
| 8% | "...take it. Take all of it." | "[sighs] ...fine. Take it. Take all of it." |
| talk | "You beat it." | "[long pause] ...You beat it." |
| talk | "Of course you beat it. You always beat it." | "Course you did. You always do." |
| talk | "Do you know how long the two-wound thing took me? The window, the banking, the way it seals if you are half a second late —" | "Do you know how long the two-wound thing took me? The timing window, the banking, how it seals if you're half a second late—" |
| talk | "four days. Nobody has ever mentioned it." | "Four days. Nobody's ever mentioned it. Not once." |
| talk | "I built a thing with no entry in the book. A thing that was supposed to mean there is always one more page. You filed it in nine minutes." | "I made something with no entry in the book. It was supposed to mean there's always one more page. You cleared it in nine minutes." |
| talk | "And I know exactly what happens now. I have watched it happen for years." | "And I know what you're gonna say. I've seen it a thousand times." |
| talk | "It is never “that was good”." | "It's never 'that was good.'" |
| talk | "It is always “is that all”." | "It's always 'is that all?'" |
| talk | "So go on. Say it. Ask me for it." | "So go on. Say it. Ask me for harder." |

### THE BOOKKEEPER: the finished codex (`KEEPER_TALK`, 83094)

| # | Now | Spoken |
| --- | --- | --- |
| 1 | "You brought it back finished." | "You brought it back. Finished." |
| 2 | "Every section. The optional ones as well. I did not expect that." | "Every section. Even the optional ones. I did not expect that." |
| 3 | "I have been filing this place since before it had sectors. I have watched a great many people stop." | "I have filed this place since before it had sectors. Most people stop long before this." |
| 4 | "There is one entry I never wrote. Not for lack of trying — it does not hold ink." | "There is one entry I could never write. The ink will not take." |
| 5 | "I can leave you the keys instead. The room, the roster, all of it, yours to arrange. Nothing recorded, nothing ranked. Restful." | "Or I can give you the keys. The room, the roster, all of it. Nothing recorded. Nothing ranked. You could rest." |
| 6 | "Or." | "[pause] Or." |

### ONE POINT OH: the route (`OPO_SAY` 47687, `OPO_PHASES` 47706, `OPO_RECORD_BASE` 47717)

| Key | Now | Spoken |
| --- | --- | --- |
| coax 1 | "There were no doors. The next room just came." | "There were no doors back then. The next room just... came." |
| coax 2 | "There was one ship. Everyone flew it." | "There was one ship. Everyone flew it." |
| coax 3 | "Five rooms, then round again. You always knew what was next." | "Five rooms, then round again. You always knew what was coming." |
| coax 4 | "Nobody needed a book to know what anything was." | "Nobody needed a codex. You just played." |
| coax 5 | "It can be like that again." | "[softly] It could be like that again, you know." |
| door | "Just go in. You will see." | "Just go in. You'll see." |
| still | "Still here." · "It is not far." | "Still here." · "It's right there." |
| crack | "Leave that." · "It is fine as it is." · "Come away from there." | "Leave that alone." · "It's fine how it is." · "Get away from there." |
| face | "Put it back." | "Put it back." |
| since | "And that." · "That too." · "And that." | "And that." · "That too." · "That as well." |
| paint | "No." · "Not that one." · "Back." | (kept) |
| peel | "You do not need that." · "Or that." · "There." | "You don't need that." · "Or that." · "There." |
| lost | "There. Like it was." | "There. Like it was." |
| out | "It was better." | "It was better." |
| later | "Someone has to stay and remember it." | "Someone has to stay and remember it." |
| phase 1 | "Put it back." | "Put it back." |
| phase 2 | "This was better." | "This was better." |
| phase 3 | "You changed it. Nobody asked you to change it." | "You changed it. Nobody asked you to." |
| phase 4 | "You do not need any of it." | "You don't need any of it." |
| phase 5 | "There. Now it is fair." | "There. Now it's fair." |

His remarks on the record (each said after he quotes the date's name, e.g.
"'Bullet glow.' You didn't need that."):

| Date | Now | Spoken |
| --- | --- | --- |
| 8 AUG | "There was one way through. It was enough." | "There was one way through. That was enough." |
| 9 AUG | "It did not need another pilot." | "It didn't need another pilot." |
| 12 AUG | "Nobody needed a book." | "Nobody needed a book." |
| 14 AUG | "You did not need that." | "You didn't need that." |
| 16 AUG | "It was one ship." | "It was one ship." |
| 19 AUG | "Nobody cheated, before." | "Nobody cheated back then." |
| 23 AUG | "It was finished. You kept going." | "It was done. You kept going." |
| 8 SEP | "It looked fine." | "It looked fine." |
| 22 SEP | "You could already fight them. In order." | "You could already fight them. In order." |
| 1 OCT | "It was a ship." | "It was a ship." |
| 3 OCT | "Against each other. Why would you." | "Against each other? Why?" |
| 6 OCT | "Everyone already knew what everything was." | "Everybody already knew what everything was." |

The quoted names themselves ("'THE FRACTURE.'", "'EMBER.'", "'Bullet glow.'",
"'Skins.'", and the lock's revert, "'FORGOTTEN TALES.' 'PvP.' 'RONIN.' …")
are recorded as separate short clips, so any date can be built from a name
and a remark.

### ONE POINT OH: the rite (`OPR_SAY`, 48756)

| Key | Now | Spoken |
| --- | --- | --- |
| take | "There. Like it was." | "There. Like it was." |
| putback | "Put it back." | "Put it back." |
| remember | "I remember every inch of it." | "I remember every inch of it." |
| paint | "Hold still." | "Hold still." |
| keep | "I will keep it for you. I always have." | "I'll keep it safe. I always have." |
| caught | "Back." · "There." · "No." · "Like it was." | (kept) |
| kept | "Mine." · "I will hold that." · "Safe." | "Mine." · "I'll hang on to that." · "Safe." |
| fair | "There. Now it is fair." | "There. Now it's fair." |
| oneship | "There was one ship. Everyone flew it." | (kept) |
| wake | "I never saw it fly like that." | "[softly] I never saw it fly like that." |
| fall | "It was better." | "It was better." |
| go | "Go on, then." | "Go on, then." |

**Temper takes.** "Put it back.", "This was better.", "Nobody asked you to.",
"It was better." and "There. Like it was." are recorded at three tempers
(fond, angry, past it), picked by `oaAnger`.

### ALL HALLOWS: the soul and THE OUTSIDER (`HL_SAY`, 69401)

The soul's lines were already good and mostly stay. THE OUTSIDER's were the
most AI-sounding in the game and are rewritten. The soul is acted in three
stages: **I** whispered and broken (`[whispers]`, gaps), **II** quiet and
whole, **III** full voice.

| Key | Who | Now | Spoken |
| --- | --- | --- | --- |
| proIn | O | "Something has been knocking under the floor." | "Something's been knocking under the floor." |
| proIn | O | "Not at the door. Under it." | "Not the door. Under it." |
| proIn | O | "I went down. There is someone there, and it is not for me." | "I went down to look. There's someone there. It's not waiting for me." |
| proIn | O | "Come and look. It will take the month." | "Come see. It'll take all month." |
| proNew | O | "You have not let me in. I came up anyway." | "You haven't let me in yet. I came up anyway." |
| proNew | O | "Something has been knocking under your floor. It is not knocking for me." | "Something's knocking under your floor. Not for me, though." |
| proNew | O | "Come and look. It will take the month." | (as proIn) |
| first | O | "It was here when I found it. It had been here a long time before that." | "It was here when I found it. Been here a lot longer than that." |
| firstNear | O | "It is a run." | "It's a run." |
| firstNear | O | "When you quit, the run is written down. When the tab is closed, nothing writes it down. It stops where it was, and it stays." | "Quit, and the run gets written down. Close the tab and nothing does. It just sits there where it stopped." |
| firstNear | S·I | "...nineteen." | "[whispers] ...nineteen." |
| firstNear | S·I | "...he said he'd be right back." | "[whispers] ...he said he'd be right back." |
| firstNear | O | "It says that. I do not know who he is." | "Keeps saying that. No idea who he is." |
| firstNear | O | "It wants to go up. I cannot take it. You can fight, which is the part it needs." | "It wants to go up. I can't take it. You can fight. That's what it needs." |
| firstNear | S·I | "...the patch. the rest of me is in the patch." | (kept) |
| q1Give | S·I | "...three of them are mine. the cold ones." | (kept) |
| q1Give | O | "Three of the gourds up there are not orange. Break them before they ripen, or the one who farms them keeps them." | "Three of the gourds up there aren't orange. Break them before they ripen, or the farmer keeps them." |
| q1Done | S·I | "...that's what i was flying." | (kept) |
| q1Done | O | "An ordinary hull. The one everyone starts in." | "Standard hull. Everyone starts in one." |
| q2Give | S·I | "...he has the rest. he says he's going to play it." | (kept) |
| q2Give | O | "He has more than he will ever finish. He is not giving one back because you asked." | "He's got more than he'll ever finish. He won't give one back just because you asked." |
| q2Done | S·II | "wave nineteen. hull at four percent. that's where i am. that's where i've been." | "wave nineteen. four percent hull. that's where i've been this whole time." |
| q2Done | S·II | "i can go up now. there's a house." | (kept) |
| q2Done | O | "He was never going to play it. Nobody plays all of them." | "He was never gonna play it. Nobody plays all of them." |
| q3Give | S·II | "...someone said something before it stopped. it's in the house." | (kept) |
| q3Give | O | "The house keeps whatever was said in it last. It is written on the underside of the sheets. I would not have looked." | "The house keeps the last thing anyone said in it. Writes it under the sheets. I wouldn't look, myself." |
| q3Done | S·II | "ez. wait. brb." | (kept) |
| q3Done | S·II | "that's him. that's all he said." | (kept) |
| q3Done | O | "Three words. People have been left with less." | "That's all he left you? [pause] Hm." |
| q4Give | S·II | "...there's someone in the house who says nobody's coming back." | (kept) |
| q4Give | O | "He has been telling it that since before I found it. He tells everyone. He is always here to say it." | "He's been saying that since before I got here. Says it to everyone. Turns up every day to say it." |
| q4Done | S·III | "He's wrong. Someone said he'd be right back. I'm going to go and get him." | "He's wrong. Someone said he'd be right back. I'm gonna go find him." |
| q4Done | O | "He said 'still here'. I say that." | "He said 'still here.' That's my line." |
| q4Done | O | "I did not like hearing it from him." | "Didn't like hearing it from him." |
| q5Give | S·III | "He put me somewhere up there, with the others." | (kept) |
| q5Give | O | "There are a great many stones up there. Most of them say the same thing." | "Lot of stones up there. Most of them say the same thing." |
| q5Done | S·III | "That's mine." · "He put 'brb' on it. He knew he wasn't coming back when he wrote it." | (kept) |
| q5Done | O | "Most of them say that." | (kept) |
| q6Give | S·III | "He's up there. He's always up there, digging." | (kept) |
| q6Give | O | "He leaves before he loses. He has never lost. That is not the same as winning, but he does not know that." | "He quits the second it goes bad. Calls it a perfect record." |
| q6Done | S·III | "He said it. He finally said it." | (kept) |
| q6Done | S·III | "I'm still at nineteen, though. Nobody finished me. He only stopped." | "Still stuck at nineteen, though. He didn't finish me. He just stopped." |
| q6Done | S·III | "The others up there — not all of them were left, you know. Some of them were taken. I could hear them." | "The others up there... not all of them got left. Some got taken. I could hear them." |
| q6Done | O | "Then there will be more of this." | "Then there's more of this coming." |
| q6Done | O | "It needs finishing first." | "Finish this one first." |
| q7Give | S·III | "Take me with you. A real run. I never saw twenty." | (kept) |
| q7Give | O | "An ordinary run. It will ride along. It cannot help much. The ride is the part it needs." | "Normal run. It rides along. Won't help much. Doesn't need to." |
| q7Beat | S·III | "Oh. That's what it looks like." | "[softly] Oh. That's what it looks like." |
| q7Done | O | "It went up. I did not see where." | "It went up. Didn't see where." |
| q7Done | O | "I will keep the candle." | "I'll hang on to the candle." |
| q7Done | O | "There are more down there. I can hear them." | "There's more down there. I can hear them." |
| ch1 | O | "It has gone up a floor. It is asking for you." | "It's gone up a floor. It's asking for you." |
| ch2 | O | "It is near the top. It knows who it is waiting for." | "It's near the top now. It knows who it's waiting for." |
| wait | O | "The house is not open yet. It will wait. It is good at that." | "House isn't open yet. It'll wait. It's had practice." |
| waitYard | O | "The yard is not open yet. Everything up there is already buried. It will keep." | "Yard's not open yet. Everything up there's already buried. It'll keep." |
| idle | O | "It is still here." | "It's still here." |
| idle | O | "It does not sleep. I do not much, either." | "It doesn't sleep. Neither do I, much." |
| idle | O | "Go up when you are ready. It is not going anywhere. That is the whole problem." | "Go up when you're ready. It's not going anywhere. That's the problem." |
| more | O | "More of them are lit than yesterday." | "More of them lit than yesterday." |

After a death (`hint`, `hintDG`, `hintRQ`):

| Fight · why | Who | Now | Spoken |
| --- | --- | --- | --- |
| BACKLOG · finish | O | "He starts everything. Look at how much of it he finishes." | "He starts everything. Look how much he finishes." |
| BACKLOG · finish | S | "...the stopped ones don't feel bullets. they're waiting for somebody." | (kept) |
| BACKLOG · finish | O | "What he leaves hanging goes wherever the next thing through it is going." | "The stuff he leaves hanging? Run something through it." |
| BACKLOG · gun | S | "...he just puts it on the pile. everything you give him." | (kept) |
| BACKLOG · gun | O | "You will not hurt a hoarder by giving him more. Give him back his own." | "Shooting a hoarder just gives him more. Throw his own stuff at him." |
| BACKLOG · gun | S | "...nothing hurts him like his own things." | (kept) |
| BACKLOG · binge | O | "When he says all of it, he means all of it." | "When he says 'all of it', he means it." |
| BACKLOG · binge | S | "...it all came back at once. everything he ever put down." | (kept) |
| BACKLOG · binge | O | "He always says so first. Whatever you have finished by then is not his to throw." | "He always yells it first. Anything you've finished by then, he can't throw." |
| BACKLOG · gourds | S | "...he was bigger than last time. he had been eating." | "...he was bigger this time. he'd been eating." |
| BACKLOG · gourds | O | "Whatever is still standing in the patch when he comes is his." | "Anything left standing in the patch when he shows up, he eats." |
| BACKLOG · gourds | S | "...he walks to them. for later, he says. get there first." | (kept) |
| BACKLOG · close | O | "Nearly. He noticed. He is putting that away for later, too." | "Close. He noticed. He's saving that for later, too." |
| BACKLOG · close | S | "...he was almost empty. i saw the bottom of the pile." | (kept) |
| BACKLOG · general | S | "...he's only a heap. heaps come apart." | (kept) |
| BACKLOG · general | O | "He has had years to get like this. You have had an afternoon." | "He's had years to pile that up. Go again." |
| DEAD GAME · ghost | O | "He is only there while the room is. An empty room, and he is a rumour." | "He's only solid while stuff's dying. Empty room, and he's barely there." |
| DEAD GAME · ghost | S | "he gets thinner when nothing happens. when something falls he has to stand there and watch it." | (kept) |
| DEAD GAME · ghost | O | "Every one that falls brings him back into the room. Keep them falling." | "Every kill pulls him back in. Keep killing." |
| DEAD GAME · cull | S | "he sent them away before you got to them. he wants it empty." | (kept) |
| DEAD GAME · cull | O | "When he says they left, he means he is about to make them. Get there first." | "When he says 'they left', he's about to make them. Beat him to it." |
| DEAD GAME · cull | S | "the grey goes out from him. whatever it reaches is gone, and you get nothing for it." | (kept) |
| DEAD GAME · decoy | S | "the grey ones aren't anyone. they left a long time ago." | (kept) |
| DEAD GAME · decoy | O | "He fills the room with people who are not there. Shooting at them is listening to him." | "The grey ones aren't real. Stop shooting them." |
| DEAD GAME · close | O | "Nearly. He will say it was always going to end like that." | "Close. He'll say he knew it'd end like that." |
| DEAD GAME · close | S | "he was almost gone. even he was almost gone." | (kept) |
| DEAD GAME · dark | O | "At the end he puts the lights out. He thinks that settles it." | "At the end he kills the lights." |
| DEAD GAME · dark | S | "it was dark, but every time something fell i could see again." | (kept) |
| DEAD GAME · dark | O | "In the dark the only light is what you knock down. Keep knocking." | "In the dark, every kill lights it up. Keep 'em coming." |
| DEAD GAME · general | S | "he's only loud. loud isn't the same as there." | (kept) |
| DEAD GAME · general | O | "He has said it every day for years. Saying it is what keeps him here." | "He's said it every day for years. Only reason he's still around." |
| RAGE QUIT · escape | O | "He leaves when it starts to go badly. Every time he leaves, it did not happen." | "He bails the second it goes bad. Then it 'doesn't count.'" |
| RAGE QUIT · escape | S | "He always runs for the nearest gate. You could be standing in it." | (kept) |
| RAGE QUIT · escape | O | "A gate is shut while someone stands in it. A hull will do." | "Stand in a gate and it stays shut." |
| RAGE QUIT · back | S | "When he runs he can't see you. That's when he's easiest to hurt." | (kept) |
| RAGE QUIT · back | O | "His back is to you while he runs. Hit it hard enough and he stops short." | "Hit him in the back while he runs. Hard enough and he trips." |
| RAGE QUIT · close | O | "Nearly. He will not remember it that way." | "Close. He won't tell it that way." |
| RAGE QUIT · close | S | "He was nearly finished. He hates that more than anything." | (kept) |
| RAGE QUIT · tilt | S | "The worse it goes for him, the faster he gets. He was never any good at losing." | (kept) |
| RAGE QUIT · tilt | O | "At the end he throws everything. Mostly the controller. Watch where it comes back from." | "At the end he throws everything. Mostly the controller. Watch for it coming back." |
| RAGE QUIT · general | S | "He's only angry. Angry runs out." | (kept) |
| RAGE QUIT · general | O | "He has never once let a run finish on him. You are asking him to." | "He's never let a run finish on him. You're asking a lot." |

### ALL HALLOWS: the bosses (`HL_BARK`, 69586)

These already sounded like real players, which is the joke. Only small
changes.

| Who | Key | Now | Spoken |
| --- | --- | --- | --- |
| BACKLOG | enter | "Oh — careful. Those are mine." | "Hey, hey, careful! Those are mine." |
| BACKLOG | idle | "I'll get to it." · "It was on sale." · "Not now. Later." · "I'm saving that one." | (kept) |
| BACKLOG | gourd | "Another one. For later." | "Ooh, another one. For later." |
| BACKLOG | binge | "Fine. FINE. All of it. Now." | (kept) |
| BACKLOG | death | "...I was going to play that one." | "...I was gonna play that one." |
| DEAD GAME | all | "Oh. Someone's here. Weird." · "Dead game." · "Nobody plays this anymore." · "It was better before." · "Look around. Nobody." · "They left." · "See? Nothing." · "Why are you even still here?" · "Nobody's coming back for you." · "...still here, though." | (kept) |
| RAGE QUIT | all | "Oh great. This again." · "That one didn't count." · "Lag." · "I wasn't even trying." · "Again." · "This game is rigged." · "I'm done. I'm DONE." · "...who are you?" · "No. No no no. Let me out." · "...gg." | (kept) |
| SOUL (at the gate) | gate | "You said you'd be right back." · "Wave nineteen." | (kept) |

### THE VAGRANT: LAST VOW (`VKV_SAY`, 28780)

「もう離れない」 ("I won't leave you again.") is kept and recorded in Japanese.

---

## 5. Script, part two: new lines

Where each one plays is named beside it. Lines marked **(×n)** are takes:
one is picked at random, never the same one twice running.

### 5.1 The pilots in a run

| Moment (trigger) | VOIDRUNNER | EMBER | THE HACKER | THE VAGRANT |
| --- | --- | --- | --- | --- |
| Run starts (`startRun`) | "Okay. Let's go." · "Same as always." · "Ready when you are." · "Morning, grid." | "Let's get in there." · "Right. Who's first?" · "Go." | "booting up." · "Okay. Let's break something." · "Here we go again." | "..." (a breath) · "Hm." · "Lead on." |
| New sector (sector banner) | "New room!" · "Okay, what've we got." · "Haven't been here in a while." | "Next." · "Bigger ones here. Good." | "New map. Same exploits." · "Loading..." | "Onward." · "Deeper." |
| Card picked (1 in 3) | "Ooh, that one." · "Upgrade!" · "Yeah, I like that." | "More heat." · "Yeah. That." | "Patch notes." · "Installing." · "Ooh, broken." | "...Fine." · "Hm." |
| Many kills at once (5+ in a second) | "Woo!" · "Cleared it!" | "Burn!" · "Ha! Next!" | "Batch delete." · "Wiped." | "Next." |
| Low health (under 25%, once a minute) | "Hull's low!" · "Okay, okay, careful..." | "Still standing." · "Not yet." | "uh. hp's bad." · "That's a lot of red." | "Hm." · "Closer." |
| Second Wind | "Whoa! Not done yet!" | "Back up. Again." | "Extra life. Nice." | "Again." |
| Death | "No no no—" · "Agh. Okay. Again." | "[angry] Damn it." · "[raspy] ...Still burning." | "connection lost." · "ugh. respawn." | "...Not yet." · "[exhales] Forgive me." |
| Shop opens | "Shopping!" | "Make it quick." | "Anything worth stealing?" | "Hm." |
| Library (Bookkeeper's) | "Hi! Sorry. Just looking." | "Quiet in here." | "Ooh. Files." | "..." |
| Boss down | "Got it!" · "Down! Nice." | "Burned." · "Next." | "Deleted." · "gg." | "Done." · "Rest." |

**Every pilot names every boss its own way** (on the boss banner):

| Boss | VOIDRUNNER | EMBER | THE HACKER | THE VAGRANT |
| --- | --- | --- | --- | --- |
| THE WARDEN | "Hey, Warden. Long time." | "Ring man. Get in close." | "Oh. The tutorial boss." | "...The old one." |
| FORGEHEART | "Forgeheart. Shoot the gaps!" | "Plates. Find the gap and stay in it." | "Rotating armour. Cute." | "Armour." |
| BROODMOTHER | "Brood's up. Watch the floor!" | "She's under. Wait for her." | "Bug problem." | "Below." |
| THE ARCHIVIST | "Archivist. Find the real one!" | "Which one's real? Doesn't matter. All of them." | "She's got a list. So do I." | "Keeper of the dead." |
| NULL | "Null. Okay. Here we go." | "Big one. Good." | "Null. Classic." | "...Empty thing." |
| THE CURATOR | "Curator! Stay off the middle." | "Don't touch the art, yeah?" | "Museum's open." | "Collector." |
| THE OTHER | "Is that... me?" | "Ugly. Looks like me." | "Hey. I know you." | "A mirror." |

(THE HACKER knows THE OTHER: it put the chip in it.)

### 5.2 Awakenings: the transformation and Z X C V

"You" is heard by you and your co-op partner. "Them" is what an opponent
hears in PvP (Overwatch's rule).

**VOIDRUNNER → IMAGO**

| Move | You (×n) | Them |
| --- | --- | --- |
| GRAZE full, IMAGO ready | "I'm ready!" · "Okay, I can feel it." | — |
| [F] IMAGO | "Coming out!" · "Wings out!" · "[excited] Okay. Here I come!" | "Try and hit me now." |
| Z EYESPOTS | "Eyes!" · "Look at these." · "Eyes out!" | "Don't look." |
| X FLUTTER | "Can't catch me!" · "Too slow!" · "Miss, miss, miss!" | "Over here. No, here." |
| C THE ARMORY (wheel) | "Ooh. Options." · "What'll it be..." | — |
| ARMORY · MINIGUN | "Minigun!" | — |
| ARMORY · RAILGUN | "Railgun." | — |
| ARMORY · SWARM PODS | "Pods out!" | — |
| ARMORY · HOWITZER | "Howitzer! Heads up!" | — |
| ARMORY · SOLAR LANCE | "Solar lance!" | — |
| ARMORY · FLAK | "Flak!" | — |
| ARMORY · TESLA COIL | "Tesla!" | — |
| ARMORY · SINGULARITY | "Singularity. Stand back!" | — |
| V ENDLESS FORMS | "Let's see what grows." · "More. MORE!" · "What else have I got?" | "It's still growing." |
| IMAGO ends | "Aw. Back to normal." · "That was fun." | — |

**EMBER → OVERDRIVE**

| Move | You (×n) | Them |
| --- | --- | --- |
| [F] the vent | "Vent's open!" · "Burn it down." · "[raspy] Here's the heat." | "Get away from me." · "Run." |
| Z SCORCHED EARTH | "Floor's burning!" · "Scorch it." | — |
| X PYROTECHNICS | "Light 'em up!" · "Fireworks." | — |
| C BRAND | "Brand incoming!" · "Down it comes!" | "Look up." |
| V FUSION CORE | "Everybody back!" · "All of it. Now." | "You should've run." |
| out of heat | "Burnt out." · "Need a second." | — |

**THE HACKER → SUPERUSER**

| Move | You (×n) | Them |
| --- | --- | --- |
| cut-in | "sudo su." · "Root access." | "Your permissions just got revoked." |
| Z THE MANE | "Got you." · "Come here." | — |
| X ROOTKIT | "This floor's mine." · "Rooting it." | — |
| C DRAIN | "I'll take that." · "Mm. Thanks." | — |
| V ROOT | "Get up here, old man." · "Fine. Dad. Be useful." | "Meet my dad." |
| V ROOT answers (ROOT's voice) | "ugh. FINE." · "don't call me that." · "this is MY move." | — |
| raises a body (1 in 4) | "You work for me now." · "New hire." · "Back up. Wrong team." | — |
| takes a boss | "Oh, I'm keeping this one." | — |

**THE VAGRANT → RONIN** (Japanese, with the English shown as subtitles)

| Move | You (×n) | Them |
| --- | --- | --- |
| awakening | 「…思い出した。」 (...I remember.) | 「下がれ。」 (Stand back.) |
| Z LUNAR CLEAVE | 「斬る。」 (Cut.) · 「遅い。」 (Too slow.) | — |
| X CLEAR SKY | 「晴れろ。」 (Clear.) · 「一閃。」 (One stroke.) | — |
| C STILL WATER | 「来い。」 (Come.) | — |
| STILL WATER catches a blow | 「見えた。」 (I saw it.) | — |
| V LAST VOW | 「もう離れない。」 (I won't leave you again.) | (the same) |
| SKY CLEAR | 「天を斬る。」 (I cut the sky.) | — |
| the grave breaks | 「…すまない。」 (...I'm sorry.) | — |
| perfect parry, before awakening (1 in 3) | "Hm." · "There." · "Again." | — |

The Japanese wants a native speaker's ear before it's generated.

**STITCHES and WOLF IN STITCHES.** No lines of their own:

- Taking a shape: that shape's own line in its own voice, through the
  stitched filter (THE WARDEN's "Ring's closing.", ROOT's "no guns in my
  room.", a BROODMOTHER "Hatch."). A shape with no voice gets a cloth creak.
- Low health: a flinch (a sharp breath, a seam pulling).
- Freed: several voices from the cast at once, saying its name.
- WOLF IN STITCHES: HOWL is a howl, THE PACK yips, BLIZZARD a snarl in the
  wind, NORTH WIND a long breath. Sound effects, not speech.

### 5.3 Co-op

Two pilots fly together. A downed pilot stands back up when the wave is
cleared, so the lines are about that.

**What each pilot calls the others:**

| Speaker ↓ · about → | VOIDRUNNER | EMBER | THE HACKER | THE VAGRANT | STITCHES |
| --- | --- | --- | --- | --- | --- |
| VOIDRUNNER | "Other me" | "Ember" | "Hacker" | "Vagrant" | "Stitches" |
| EMBER | "Runner" | "Me" | "Glitch" | "Old man" | "Dummy" |
| THE HACKER | "Default" | "Hothead" | "Me, but worse" | "Stabby" | "Pillow" |
| THE VAGRANT | "Runner" | "Ember" | "Hacker" | "..." | "Stitches" |

**Partner goes down** (`hostDown`, said by whoever's still up, with the name
above): VOIDRUNNER "{name}'s down! Clearing the wave!" · EMBER "{name}'s down.
I've got it." · THE HACKER "{name}'s down. Great. Love that." · THE VAGRANT
"{name}. Hold on." That's one recording per pair (twenty clips), not a joined
sentence.

| Moment | VOIDRUNNER | EMBER | THE HACKER | THE VAGRANT |
| --- | --- | --- | --- | --- |
| I'm down | "I'm down! Clear the wave!" · "Little help?" | "Down. Keep going!" | "I'm down. Carry me." | "...Down. Finish it." |
| I'm back up (`hostRevive`) | "I'm up! Thanks!" | "Back in." | "Respawned." | "Up." |
| Partner back up | "There you are!" | "Took you long enough." | "Welcome back." | "Good." |
| Partner low on health | "You're low! Back off a bit!" | "You're hurt. Stay behind me." | "Your hp is... not great." | "Fall back." |
| Partner awakens | "Whoa, look at you!" | "About time." | "Show-off." | "Hm. Good." |
| Boss down together | "We did it!" · "Teamwork!" | "Good. Next." | "Easy. Kind of." | "Well fought." |
| Both down, run over | "Well... that happened." | "Again. Now." | "gg. go next." | "...Again." |

**Banter.** One exchange at the start of a co-op run and one between sectors,
picked from the pair's pool, never the same twice in a row. Each line is its
own clip; the second waits for the first.

| Pair | Exchange |
| --- | --- |
| VOIDRUNNER + EMBER | R: "You okay? You're smoking." · E: "Always am." |
| | E: "Stay back and shoot. I'll go in." · R: "You always go in." · E: "Yeah." |
| | R: "Do you ever just... not go point blank?" · E: "No." |
| VOIDRUNNER + THE HACKER | H: "Still flying the starter ship, huh?" · R: "It's a good ship!" · H: "It's the default skin of ships." |
| | R: "Please don't hack my guys." · H: "No promises." |
| | H: "Ever thought about cheating?" · R: "No?" · H: "Huh. Weird." |
| VOIDRUNNER + THE VAGRANT | R: "So... where are you from?" · V: "...Away." · R: "Cool. Cool cool." |
| | R: "Want me to cover you?" · V: "No." · R: "I'm gonna cover you." |
| | V: "You hum when you fly." · R: "Do I?" · V: "Don't stop." |
| EMBER + THE HACKER | H: "Is it hot in here or is it just you?" · E: "Say that again." · H: "Nope." |
| | E: "Your dead guys are in my way." · H: "Your fire's in my dead guys' way." |
| | H: "Ever thought about not charging into everything?" · E: "Ever thought about holding a gun?" |
| EMBER + THE VAGRANT | E: "You don't back off either." · V: "No." · E: "...Good." |
| | V: "You lost someone." · E: "Lot of someones." · V: "...Yeah." |
| | E: "Biggest one's mine." · V: "Biggest one's mine." · E: "[pause] ...Fine. Race you." |
| THE HACKER + THE VAGRANT | H: "I read your file, you know." · V: "And?" · H: "...Nothing. Forget it." |
| | H: "You know you can just shoot things, right?" · V: "No gun." · H: "I know. That's my point." |
| | V: "The dead ones. They fight for you?" · H: "They're on payroll." · V: "...Hm." |
| Same pilot twice | VOIDRUNNER: "Nice ship!" · "You too!" — EMBER: "Don't get in my way." · "Don't get in mine." — THE HACKER: "Hey, that's my exploit." · "Our exploit." — THE VAGRANT: (a long silence) · "...Hm." |
| Anyone + STITCHES | The partner says a hello ("Hi, Stitches!", "Is it recording me?", "Stop that.", or the Vagrant's silence) and STITCHES says it straight back in the partner's own voice, warped. Then the partner reacts: R "...Okay." · H "Creepy. Love it." · E "I said stop." · V (silence, again). |

THE HACKER's "I read your file" is its root access knowing about the
Founder and the grave. Nothing more is said; it's for players who know.

### 5.4 PvP

| Moment | VOIDRUNNER | EMBER | THE HACKER | THE VAGRANT |
| --- | --- | --- | --- | --- |
| Match starts | "Good luck, have fun!" | "Don't run." | "ez. probably." | "Come." |
| Round won | "GG!" | "Stay down." | "skill issue." | "Rest." |
| Round lost | "GG, nice one." | "...Again." | "lag." | "Well fought." |

THE HACKER saying "lag." is a nod to THE RAGE QUIT.

### 5.5 The route's bosses

| Boss | Moment | Lines |
| --- | --- | --- |
| THE WARDEN | arrives | "Wave five. Same as always." · "Back again." |
| | ring | "Ring's closing." · "The ring." |
| | charge | "Charging!" |
| | ledger | "Lines." |
| | half health | "Good. Faster, then." |
| | felled | "...Good. Same time next run." |
| | kills you | "From wave one. Again." |
| FORGEHEART | arrives | "Is someone there?" · "Hello? I can't... hear you." |
| | plates turn | "The plates... they won't let me—" |
| | summons | "Go and see who it is." |
| | hit through a gap | "Oh! I felt that! Say something!" |
| | felled | "...Is he back?" |
| | kills you | "Sorry. Was that you?" |
| BROODMOTHER | arrives | "Visitors. Hush, children." |
| | burrows | "Down." · "Under." |
| | eggs | "Hatch." · "More of you." |
| | acid | "The floor is mine." |
| | surfaces | "Here." |
| | felled | "[whispers] ...I'll lay more." |
| | kills you | "One more for the floor." |
| THE ARCHIVIST | arrives | "Your page. Let's see." |
| | calls back a kill | "{name}. Yours." (one clip per enemy name, eighteen of them, plus "Back you go.") |
| | splits into decoys | "Which of us wrote it?" |
| | laser sweep | "Ruled line." |
| | felled | "Put me in the other column." |
| | kills you | "Noted. With the day." |
| NULL | arrives | "[chime] This room is scheduled for clearing." |
| | bands | "Band one. Now clearing." · "Band two." · "Please stand clear." |
| | expanding rings | "Expanding. Please stand clear." |
| | phase | "Schedule updated." |
| | felled | "Schedule... complete?" |
| | kills you | "Room cleared. Thank you for waiting." |
| THE CURATOR | arrives | "Oh, a new piece! Hold still, I'm writing your card." |
| | puts a kill back | "From the collection." |
| | seals you in the ring | "Behind the rope, please." |
| | erases bands | "Rearranging." |
| | hit | "Please don't touch the exhibits!" |
| | felled | "...A piece short again." |
| | kills you | "Lovely. The plinth by the door." |
| THE OTHER | arrives | your pilot's run-start line, mirrored |
| | heals to full | "Again." (your voice) |
| | the guardian wakes (THE HACKER's voice) | "Not him." · "Back off. He's mine." |

### 5.6 The shop, the library, and THE RECORD

**THE SHOPKEEPER**, at the shop in every run, not only in his fight:

| Moment | Lines |
| --- | --- |
| Shop opens | "Counter's open." · "Browse. Don't waste." |
| Buys something | "Signed for." · "That's yours." · "Good choice." |
| Can't afford it | "You're short." · "Count again." |
| Reroll | 1st: "Hm." · 3rd: "Again?" · 6th: "I'm counting, you know." · 9th: "Keep going. I dare you." |
| Leaves | "Mind how you spend it." |
| His fight, arrives | "That's the twelfth time. I'll be holding that." |
| His fight, takes credits | "Held." · "To the credit." |
| His fight, felled | "Here. Every credit. Count it." |

**THE BOOKKEEPER**, in the libraries: "Quietly." · "Do not lean on the
shelves." · "Browse. I am filing." · and on a page opening, "Noted."

**THE RECORD** (the Bookkeeper as announcer). Sparing, and off with the
"story only" setting:

- Sectors: "Sector one. The grid." · "Sector two. The foundry." · "Sector
  three. The hive." · "Sector four. The vault." · "Sector five. The void."
- THE FRACTURE: "The archive." · "The mirror." · "The leak." · "The
  recursion." · "The halt."
- A boss felled: "Filed."
- A run over: "Entered."

### 5.7 Three more for the story

- **The opening film's two subtitles** (`SUBS` in `intro-art.js`), voiced
  under the song: THE RECORD, "Someone kept a light on.", and THE FOUNDER,
  "Nobody I have seated has ever been lost."

- **THE FOUNDER inside THE AMALGAM**, muffled through the torso late in the
  fight, before anyone knows he's there: "Hello? Is someone at the door?" ·
  "One moment! It sticks."
- **ONE POINT OH's reverts**, the floor rolled back in the route's fight:
  "Revert." · "Rolled back." · "Undo." · and on HOLLOW's peeled cards, "Back
  in the box." · "Don't need it."

---

## 6. Making it

### Model and takes

- **Model: `eleven_v4`** (or `eleven_v3`). These read the delivery tags in the
  script (`[whispers]`, `[sighs]`, `[shouting]`, `[pause]`). The older models
  would say the brackets out loud.
- **A call makes two takes by default.** We keep the better one. Barks that
  repeat (moves, run events) are written as separate takes already, so each
  is one call.
- **Price a batch first.** The generator has an estimate-only switch; every
  batch is priced before it runs, and nothing is regenerated to retry.

### Budget

About one credit per character on these models, and two takes per call, so
roughly two credits per character of script.

| Batch | Characters (about) | Credits (two takes) |
| --- | --- | --- |
| Part one: the existing dialogue, rewritten | 11,500 | 23,000 |
| Part two: pilots, awakenings, co-op, PvP | 5,000 | 10,000 |
| Part two: bosses, shop, library, announcer | 1,800 | 3,600 |
| Casting: designing about 20 voices, a few previews each | — | ~6,000 |
| Room for redoing what doesn't land | — | ~10,000 |
| **Total** | **~18,300** | **~53,000 of 60,000** |

The codex (FORGOTTEN TALES, about 70,000 characters) would need more than
everything we have, so it isn't in this plan. If credits are left over, the
pilots' page III tales (about 3,000 characters) would be the first to add.

The casting figure is a guess until the designer prices a run; the rest come
from counting the script.

### What costs nothing

- STITCHES speaks with clips we already have.
- THE OTHER uses your pilot's voice, mirrored.
- THE LOST SOUL is VOIDRUNNER's voice, acted.
- The effects are Web Audio in the game: ONE POINT OH's CRT (band-limited,
  hum, static that follows `oaAnger`), the dev's headset, THE HACKER's
  bitcrush, NULL's public-address room, FORGEHEART's muffle, BROODMOTHER's
  chorus, STITCHES' tape warble.
- The dev's lines, if you record them yourself.

### Files and size

- `voice/<who>/<id>.opus`, mono, about 32 kbps, with a `voice/manifest.json`
  as `music/` has. About 600 clips at two seconds each is roughly 20 minutes,
  or about 5 MB in all.
- Fetched by mode, as the music is: the ALL HALLOWS clips only in ALL
  HALLOWS, a pilot's barks only when someone flies it.

### How it plays in the game (for the build, later)

- **One table, `VOX`**: id → who, the subtitle text, the file, a cooldown and
  a priority. The existing dialogue tables point into it, so a subtitle and
  its audio are always the same words.
- **Never in the run.** Voices are presentation, like `Audio_`: they react to
  what the run did and never touch `simRand` or the run's state, so the
  determinism and lockstep tests hold.
- **One voice at a time**, by priority: story > boss > awakening > co-op >
  bark. A pilot's barks wait at least six seconds between them, and a line
  is never played twice in a row.
- **Co-op** plays both pilots' lines on both machines, from state both already
  have (`P.down`, awakenings, boss deaths). No new network messages.
- **A setting, VOICES: ALL / STORY ONLY / OFF**, as Apex has, and its own
  volume beside the music's.
- **Subtitles** use the boxes the game already types its dialogue into. Tags in
  square brackets are stripped before they're shown.

---

## 7. The order of work

Each step is its own branch and pull request, reviewed before the next.

1. **Casting.** Design or pick each voice, one test line each, on an
   ElevenLabs flow you can listen to. You choose.
2. **Part one recorded.** The existing dialogue, rewritten, generated and
   picked take by take.
3. **The voice system and part one in the game**, with the setting and the
   on-screen text changed to match.
4. **The pilots**: run barks, awakenings, co-op, PvP.
5. **The bosses, the shop, the library and THE RECORD.**
6. **A mix pass** at Chromebook volume, with effects on and off.

## Questions for you (defaults are in, so nothing waits on these)

1. **VOIDRUNNER as a young woman,** who also voices THE LOST SOUL? (The game
   calls the hulls "it", so any voice works; this one gives the cast some
   balance and ties the soul to the ship it flew.)
2. **THE VAGRANT and THE FOUNDER with a light Japanese accent**, RONIN in
   Japanese with subtitles? (It follows the game's own 「もう離れない」.)
3. **The dev: designed, or your own voice?** (Default: designed, and yours if
   you want to record it.)
4. **The on-screen text changes to the spoken lines** when the audio goes in?
   (Default: yes. The codex keeps its own voice.)
5. **THE RECORD as announcer**, on by default for sectors and bosses only?
6. **ROOT as a child's voice**, or a young adult playing childish if the
   designer won't do it?
