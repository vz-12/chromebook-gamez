/* VOIDRUNNER's voice lines (VOICE-PLAN.md): every clip the game can play.

   One line per clip:   id | spoken [| now: game text today] [| sub: subtitle]

   - `spoken` is what the voice says. [tags] are ElevenLabs delivery
     directions and are never shown; the subtitle is `spoken` without them,
     unless `sub:` gives one (RONIN's Japanese is subtitled in English).
   - `now:` is the text the game shows for this line today. scripts/voice/
     retext.mjs swaps it for the subtitle in index.html, so what is said and
     what is shown are always the same words, and the game finds the clip by
     those words (Vox.say).
   - A clip with no `now:` is new, and the game plays it by id (Vox.bark).

   scripts/voice/make.mjs builds the generation batches from this file, and
   scripts/voice/cut.py cuts the batches back into clips and writes
   voice/manifest.json. */

// who → the voice that reads them. The first nine were designed for this
// game; the rest are ElevenLabs' own voices.
export const VOICES = {
  vr:       { name: 'VOIDRUNNER',   voice: 'tAS75WON5kFpwwKadXZm' },
  soul:     { name: 'THE LOST SOUL', voice: 'tAS75WON5kFpwwKadXZm' },
  ember:    { name: 'EMBER',        voice: 'AJQzPSqHLlPJ5a8SvV8L' },
  // the voice only holds its accent when the prompt asks for it like this
  hacker:   { name: 'THE HACKER',   voice: 'V53ndsXYFjo0YGWsHsup', pre: '*everything in a heavy russian accent*' },
  vagrant:  { name: 'THE VAGRANT',  voice: 'G87c0HBboFEpW3Qzg1Y6' },
  stitches: { name: 'STITCHES',     voice: '3pWejgIe8j6cewR5mFkb' },
  founder:  { name: 'THE FOUNDER',  voice: 'LnjhZ9Z1stuwwquDrktv' },
  opo:      { name: 'ONE POINT OH', voice: 'aBae5yFVhvhPDbqFH7WF' },
  root:     { name: 'ROOT',         voice: 'K4J1mFFiqj1YR3Ol4GpP' },
  out:      { name: 'THE OUTSIDER', voice: 'htQBPemnQOrafdatj3o7' },
  keeper:   { name: 'THE BOOKKEEPER', voice: 'JBFqnCBsd6RMkjVDRZzb', pre: '[elderly voice]' },   // George
  shop:     { name: 'THE SHOPKEEPER', voice: 'pqHfZKP75CvOlQylNhV4', pre: '[gruff]' },        // Bill
  dev:      { name: 'THE DEV',      voice: 'iP95p4xoKVk53GoZ742B' },                          // Chris
  backlog:  { name: 'THE BACKLOG',  voice: 'bIHbv24MWmeRgasZH58o' },                          // Will
  deadgame: { name: 'DEAD GAME',    voice: 'TX3LPaxmHKxFdv7VOQHJ', pre: '[bored]' },          // Liam
  ragequit: { name: 'THE RAGE QUIT', voice: 'SOYHLrjzK2X1ezoPC6cr', pre: '[whiny]' },         // Harry
  warden:   { name: 'THE WARDEN',   voice: 'cPoqAvGWCPfCfyPMwe4z', pre: '[slowly]' },          // Kallixis
  forge:    { name: 'FORGEHEART',   voice: 'nPczCjzI2devNBz1zQrb', pre: '[slowly]' },          // Brian
  brood:    { name: 'BROODMOTHER',  voice: 'N2lVS1w4EtoT3dr4eOWO', pre: '[whispers]' },        // Callum
  archivist:{ name: 'THE ARCHIVIST', voice: 'onwK4e9ZLuTAKqWW03F9' },                         // Daniel
  null:     { name: 'NULL',         voice: 'SAz9YHcvj6GT2YYXdXww', pre: '[calm]' },            // River
  curator:  { name: 'THE CURATOR',  voice: 'ib8aaABAPZQpTo6hx8Jr', pre: '[softly]' },          // Severin
};

/* Each block is one voice, and one generation batch per block (make.mjs cuts
   long blocks in two). A block may start with `@ [tag]`, which colours every
   line in it. */
export const SCRIPT = String.raw`

# out tutorial
out.tut1 | You opened the door they told you to leave shut. | now: You opened a door you had been told to keep shut.
out.tut2 | I've been minding this place ever since. | now: I have been holding this one since.
out.tut3 | Not much to look at. It was here before both of us. | now: It is not much. It was here before either of us.
out.tut4 | Come look. | now: Come and look at them.
out.tut5 | Five of them. One for every shape you can end up as. | now: Five. One for every shape you are allowed to end up as.
out.tut6a | Four are still asleep. Can't wake what nobody's written yet. | now: Four are asleep. I cannot wake what nobody has written yet.
out.tut6b | Three are still asleep. Can't wake what nobody's written yet. | now: Three are asleep. I cannot wake what nobody has written yet.
out.tut6c | Two are still asleep. Can't wake what nobody's written yet. | now: Two are asleep. I cannot wake what nobody has written yet.
out.tut6d | One is still asleep. Can't wake what nobody's written yet. | now: One is asleep. I cannot wake what nobody has written yet.
out.tut6e | None of them are asleep. Can't wake what nobody's written yet. | now: None are asleep. I cannot wake what nobody has written yet.
out.tut7 | That one's awake. Stand by it and it'll come up out of the floor. | now: That one answers. Stand with it and it comes up out of the floor.
out.tut8 | The way in's at the base. Going in doesn't start a fight. | now: The way through is in the base. Going in does not start a fight.
out.tut9 | It starts a normal run. Wave one, the grid, same as always. At twenty-five, it comes for you. | now: It starts an ordinary run — wave one, the grid, the same as always. At twenty-five it comes for you.
out.tut10 | Whatever you've built by then is what you've got. I'm not handing you anything. | now: Whatever you have built by then is what you bring. I am not giving you anything.
out.tut11 | Go on. I'll be here. Got nowhere else to be. | now: Go on, then. I will be here. I have nowhere else to be.
out.hub1 | Still here. | now: Still here.
out.hub2 | Pick one. | now: Pick one.
out.hub3 | Nothing's changed. | now: It has not changed since you left.
out.hub4 | You don't have to talk to me. | now: You do not have to talk to me.
out.hub5 | Wasn't waiting. Just here. | now: I was not waiting. I was just here.

# founder
founder.hello1 | Oh! Hello. One moment, it sticks. | now: Oh — hello. Give me a moment, it sticks.
founder.hello2 | Nobody has opened that in years. | now: Nobody has opened that in a very long time.
founder.tear1 | Sit. You are bleeding on my floor. There. Better? | now: Sit down, you are bleeding. There — better.
founder.tear2 | We do not get many visitors. Most never make it past the first room. | now: We do not get many. Most of them do not last the first room.
founder.tear4 | Ignore the noise outside. That is not for us. | now: Do not mind the noise outside. It is not for us.
founder.choice1 | Ah, ah. Not that one. | now: Ah — not that one.
founder.choice2 | That one is trouble. You have seen what it does to a room. | now: That one argues. You have seen what that does to a room.
founder.choice3 | Come, sit. I will get the door. | now: Come in and sit down. I will close it.
founder.hal1 | You did not have to do that. | now: You did not have to do that.
founder.hal3 | I built every one of those benches. | now: I built all of it. Every bench.
founder.turn2 | No, no. That is fine. Come in, then. Both of you. | now: No — no, that is fine. Come in, then. Both of you.
founder.turn4 | Take a seat at the back. This will not take long. | now: Sit at the back. It will not take long.
founder.vr.open | You have nowhere to be. So stay. | now: You have nowhere to be. So stay.
founder.vr.show | I used to have people do this for me. I watched every one. | now: I had people do this for me. I watched them.
founder.vr.feint | Still too trusting. | now: You trust too easily. Everyone here did.
founder.vr.floor | The ones at the back are still mine. | now: They are still mine — the ones at the back.
founder.vr.duel | Just the two of us, then. | now: Then it is just the two of us.
founder.vr.fall | Oh. You were never going to sit down, were you. | now: Oh. You were never going to sit down, were you.
founder.intro | Nobody I have seated has ever been lost.
founder.amal1 | Hello? Is someone at the door?
founder.amal2 | One moment! It sticks.

# founder (tagged)
founder.hello3 | [warmly] You are hurt. Come in, come in. We will see to that. | now: You are hurt. Come inside, we have somewhere for that.
founder.tear3 | You will like it here. Everyone does. [pause] Eventually. | now: You will like it here. Everyone does, eventually.
founder.hal2 | [hurt] They were happy! You saw them! | now: They were happy. You saw them.
founder.turn3 | [brightly] Everyone up, please! We are doing this properly. | now: Everyone up, please. We are going to do this properly.
founder.turn1 | [pause] ...Ah. | now: . . . ah.
founder.hal4 | [quietly] Come here. | now: Come here.
founder.vr.wake | [softly] ...who taught you that? | now: . . . who taught you that?
founder.vr.strings | [shouting] Sit DOWN. | now: Sit DOWN.

# root
root.cmd1 | no. no, i HAD that. | now: no. no, I had that.
root.cmd2 | you didn't even earn those. | now: you did not even earn those.
root.cmd3 | i can just do that. watch. | now: I can just do that. watch.
root.cmd4 | walk, then. lol. | now: walk, then.
root.cmd5 | you can't even touch me. | now: you cannot even touch me.
root.cmd6 | smaller. i want it SMALLER. | now: smaller. I want it smaller.
root.cmd7 | put those DOWN. | now: put those DOWN.
root.taunt1 | this is MY room. | now: this is MY room.
root.taunt2 | you only found this 'cause you looked it up. | now: you are only here because you looked it up.
root.taunt3 | everybody who finds this cries about it. | now: everybody who finds this is a baby about it.
root.taunt4 | i'm allowed. you're not. duh. | now: I am allowed. you are not. that is the difference.
root.taunt5 | go on then. type something. | now: go on then. type something.
root.taunt6 | it's not cheating if i made the rules. | now: it is not cheating if I wrote the rules.
root.fail1 | that doesn't count! | now: that does not count!
root.fail2 | you broke it! you BROKE it! | now: you broke it! you BROKE it!
root.fail3 | i was still TYPING! | now: I was still typing!
root.fail4 | no fair! you KNOW that's not fair! | now: that is not fair and you know it.
root.wall1 | no guns in my room. | now: no guns in my room.
root.wall2 | firewall. look it up. | now: firewall. look it up.
root.wall3 | that's not how you get in. | now: that is not how you get in.
root.wall4 | i said NO touching. | now: I said NO touching.
root.wall5 | every time you do that i get another one. | now: every time you do that I get another one.
root.hack1 | hey. HEY. that one was mine. | now: hey. HEY. that one was mine.
root.hack2 | you can't just TYPE that. | now: you cannot just type that.
root.hack3 | who taught you that?? | now: who taught you that.
root.hack4 | that's MY command. | now: that is MY command.
root.hack5 | stop reading my stuff. | now: stop reading my stuff.
root.alias1 | no. | now: no.
root.alias2 | nice try. | now: nice try.
root.alias3 | permission denied. lol. | now: permission denied (lol)
root.alias4 | ask nicely. | now: ask nicely.

# root race
root.race1 | nobody. like i said. | now: nobody. like I said.
root.race2 | why can't i kill you?? | now: why can I not kill you.
root.race3 | you don't even save your history. creep. | now: you do not even save your history. creep.
root.race4 | that's old. that's OLD. | now: that is old. that is OLD.
root.race5 | put it DOWN. | now: put it DOWN.
root.race6 | mine landed. MINE landed. | now: mine landed. MINE landed.
root.race7 | again. we can do this all day. | now: again. we can do this all day.
root.race8 | wait. WAIT. that's MY prompt. | now: wait. WAIT. that is MY prompt.
root.race9 | hey. HEY. | now: hey. HEY.
root.race10 | i just come back. i ALWAYS come back. | now: I just come back. I ALWAYS come back.
root.race11 | do NOT read those. | now: do NOT read those.
root.race12 | those took me AGES. | now: those took me AGES.
root.race13 | ...it doesn't. | now: ...it does not.
root.lose1 | too slow. | now: too slow.
root.lose2 | mine landed. | now: mine landed.
root.lose3 | you type like you play. | now: you type like you play.
root.lose4 | again. from the top of the line. | now: again. from the top of the line.
root.su1 | ugh. FINE.
root.su2 | don't call me that.
root.su3 | this is MY move.

# root after
root.last1 | fine. take it. i barely even used it. | now: take it. i barely touched it.
root.last2 | i had it exactly how i liked it. | now: i had it exactly how i wanted it.
root.last3 | you know i let you win, right. | now: you understand that i let you do this.
root.last4 | the key too. i don't even know what it opens. | now: the key as well. i do not know what it is for.
root.last5 | there's something locked in here. wasn't me. | now: something in here has a lock on it. it was not mine.
root.last6 | i could've stopped you whenever i wanted. | now: i could have stopped you whenever i felt like it.
root.last7 | you didn't even cheat. | now: you did all of it the ordinary way.
root.last8 | anyone could do that. it's not hard. | now: so could anyone. it is not hard.
root.last9 | [quietly] ...is it? | now: . . . is it.

# dev amalgam
dev.amal2 | You know you can stop, right? That's allowed. | now: You could stop. That is a thing you are allowed to do.
dev.amal3 | Four months on the mirror room. Four MONTHS. And you all walk through it backwards. | now: I spent four months on the mirror. Four months, on a room you walked through backwards.
dev.amal4 | Nobody's making you finish this. Just... put it down. | now: Put it down. Nobody is making you finish this.
dev.amal5 | Every one of these was somebody's favourite, you know. | now: Every one of these was somebody's favourite, once.
dev.amal6 | Give up. Seriously. I'm asking nicely. | now: Give up. I am asking you to give up.
dev.amal7 | I took dying off the table and it's still not enough for you? | now: You cannot even die. I took that away from you. It is still not enough, is it.
dev.amal8 | Walk away and I'll count it as a win. I'll literally write it down as yours. | now: Walk away and I will call it yours. I will write it down as yours.
dev.amal10 | Please just close the tab. There's nothing after this. I didn't make anything after this. | now: Please. Close it. There is nothing after this that I made for you.
dev.amal11 | That's it. That's every boss I ever made. | now: That is all of them. That is every one I ever made.
dev.amal1 | [sarcastic] Oh, you're enjoying this. | now: You are enjoying this.
dev.amal9 | [tired] I don't have anything else. I don't know what you want. | now: I do not know what else there is to give you.
dev.amal12 | [sighs] ...fine. Take it. Take all of it. | now: ...take it. Take all of it.

# dev talk
dev.talk2 | Course you did. You always do. | now: Of course you beat it. You always beat it.
dev.talk3 | Do you know how long the two-wound thing took me? The timing window, the banking, how it seals if you're half a second late— | now: Do you know how long the two-wound thing took me? The window, the banking, the way it seals if you are half a second late —
dev.talk4 | Four days. Nobody's ever mentioned it. Not once. | now: four days. Nobody has ever mentioned it.
dev.talk5 | I made something with no entry in the book. It was supposed to mean there's always one more page. You cleared it in nine minutes. | now: I built a thing with no entry in the book. A thing that was supposed to mean there is always one more page. You filed it in nine minutes.
dev.talk6 | And I know what you're gonna say. I've seen it a thousand times. | now: And I know exactly what happens now. I have watched it happen for years.
dev.talk7 | It's never "that was good." | now: It is never “that was good”.
dev.talk8 | It's always "is that all?" | now: It is always “is that all”.
dev.talk9 | So go on. Say it. Ask me for harder. | now: So go on. Say it. Ask me for it.
dev.talk1 | [long pause] ...You beat it. | now: You beat it.

# dev rage
dev.rage3 | You want the Warden? Here. Have two of him. | now: You want the warden? Have two of him.
dev.rage4 | Take the forge. Take the heart right out of it. | now: Take the forge. Take the heart straight out of it.
dev.rage5 | She had kids. They're arms now. Say thank you. | now: She had children. They are arms now. Say thank you.
dev.rage6 | The archivist kept records. Now it keeps score. | now: The archivist kept records. It can keep score instead.
dev.rage7 | The curator liked arranging things. Let it arrange itself. | now: The curator arranged things. Let it arrange itself.
dev.rage8 | And the one with no ink? That's the spine. Hope it was worth nine minutes. | now: And the one that held no ink — that is the spine. I hope it was worth nine minutes.
dev.rage1 | [annoyed] Fine. | now: Fine.
dev.rage2 | [shouting] FINE. | now: FINE.
dev.rage9 | [shouting] THERE. | now: THERE.
dev.rage10 | [shouting] Is that ENOUGH? | now: Is that ENOUGH?

# keeper
keeper.talk1 | You brought it back. Finished. | now: You brought it back finished.
keeper.talk2 | Every section. Even the optional ones. I did not expect that. | now: Every section. The optional ones as well. I did not expect that.
keeper.talk3 | I have filed this place since before it had sectors. Most people stop long before this. | now: I have been filing this place since before it had sectors. I have watched a great many people stop.
keeper.talk4 | There is one entry I could never write. The ink will not take. | now: There is one entry I never wrote. Not for lack of trying — it does not hold ink.
keeper.talk5 | Or I can give you the keys. The room, the roster, all of it. Nothing recorded. Nothing ranked. You could rest. | now: I can leave you the keys instead. The room, the roster, all of it, yours to arrange. Nothing recorded, nothing ranked. Restful.
keeper.talk6 | Or. | now: Or.
keeper.lib1 | Quietly.
keeper.lib2 | Do not lean on the shelves.
keeper.lib3 | Browse. I am filing.
keeper.lib4 | Noted.
keeper.rec.s1 | Sector one. The grid.
keeper.rec.s2 | Sector two. The foundry.
keeper.rec.s3 | Sector three. The hive.
keeper.rec.s4 | Sector four. The vault.
keeper.rec.s5 | Sector five. The void.
keeper.rec.archive | The archive.
keeper.rec.mirror | The mirror.
keeper.rec.leak | The leak.
keeper.rec.recursion | The recursion.
keeper.rec.halt | The halt.
keeper.rec.filed | Filed.
keeper.rec.entered | Entered.
keeper.intro | Someone kept a light on.

# opo route
opo.coax1 | There were no doors back then. The next room just... came. | now: There were no doors. The next room just came.
opo.coax2 | There was one ship. Everyone flew it. | now: There was one ship. Everyone flew it.
opo.coax3 | Five rooms, then round again. You always knew what was coming. | now: Five rooms, then round again. You always knew what was next.
opo.coax4 | Nobody needed a codex. You just played. | now: Nobody needed a book to know what anything was.
opo.door | Just go in. You'll see. | now: Just go in. You will see.
opo.still1 | Still here. | now: Still here.
opo.still2 | It's right there. | now: It is not far.
opo.crack1 | Leave that alone. | now: Leave that.
opo.crack2 | It's fine how it is. | now: It is fine as it is.
opo.crack3 | Get away from there. | now: Come away from there.
opo.face | Put it back. | now: Put it back.
opo.since1 | And that. | now: And that.
opo.since2 | That too. | now: That too.
opo.since3 | That as well. | now: And that.
opo.paint1 | No. | now: No.
opo.paint2 | Not that one. | now: Not that one.
opo.paint3 | Back. | now: Back.
opo.peel1 | You don't need that. | now: You do not need that.
opo.peel2 | Or that. | now: Or that.
opo.peel3 | There. | now: There.
opo.lost | There. Like it was. | now: There. Like it was.
opo.out | It was better. | now: It was better.
opo.later | Someone has to stay and remember it. | now: Someone has to stay and remember it.
opo.ph2 | This was better. | now: This was better.
opo.ph3 | You changed it. Nobody asked you to. | now: You changed it. Nobody asked you to change it.
opo.ph4 | You don't need any of it. | now: You do not need any of it.
opo.ph5 | There. Now it's fair. | now: There. Now it is fair.
opo.coax5 | [softly] It could be like that again, you know. | now: It can be like that again.

# opo record
opo.rec.fracture | 'The Fracture.' There was one way through. That was enough. | now: There was one way through. It was enough.
opo.rec.ember | 'Ember.' It didn't need another pilot. | now: It did not need another pilot.
opo.rec.codex | 'The codex.' Nobody needed a book. | now: Nobody needed a book.
opo.rec.amalgam | 'Bullet glow.' You didn't need that. | now: You did not need that.
opo.rec.coop | 'Co-op.' It was one ship. | now: It was one ship.
opo.rec.hacker | 'The Hacker.' Nobody cheated back then. | now: Nobody cheated, before.
opo.rec.root | 'Root.' It was done. You kept going. | now: It was finished. You kept going.
opo.rec.patch | 'Skins.' It looked fine. | now: It looked fine.
opo.rec.rush | 'Boss rush.' You could already fight them. In order. | now: You could already fight them. In order.
opo.rec.ronin | 'Ronin.' It was a ship. | now: It was a ship.
opo.rec.pvp | 'PvP.' Against each other? Why? | now: Against each other. Why would you.
opo.rec.tales | 'Forgotten Tales.' Everybody already knew what everything was. | now: Everyone already knew what everything was.
opo.rec.first | 'Version one.'
opo.rec.vagrant | 'Daily runs.'
opo.rev1 | Revert.
opo.rev2 | Rolled back.
opo.rev3 | Undo.
opo.rev4 | Back in the box.
opo.rev5 | Don't need it.

# opo rite
opo.r.remember | I remember every inch of it. | now: I remember every inch of it.
opo.r.paint | Hold still. | now: Hold still.
opo.r.keep | I'll keep it safe. I always have. | now: I will keep it for you. I always have.
opo.r.caught4 | Like it was. | now: Like it was.
opo.r.kept1 | Mine. | now: Mine.
opo.r.kept2 | I'll hang on to that. | now: I will hold that.
opo.r.kept3 | Safe. | now: Safe.
opo.r.go | Go on, then. | now: Go on, then.
opo.r.wake | [softly] I never saw it fly like that. | now: I never saw it fly like that.

# out hallows
out.h.proIn1 | Something's been knocking under the floor. | now: Something has been knocking under the floor.
out.h.proIn2 | Not the door. Under it. | now: Not at the door. Under it.
out.h.proIn3 | I went down to look. There's someone there. It's not waiting for me. | now: I went down. There is someone there, and it is not for me.
out.h.proIn4 | Come see. It'll take all month. | now: Come and look. It will take the month.
out.h.proNew1 | You haven't let me in yet. I came up anyway. | now: You have not let me in. I came up anyway.
out.h.proNew2 | Something's knocking under your floor. Not for me, though. | now: Something has been knocking under your floor. It is not knocking for me.
out.h.first | It was here when I found it. Been here a lot longer than that. | now: It was here when I found it. It had been here a long time before that.
out.h.near1 | It's a run. | now: It is a run.
out.h.near2 | Quit, and the run gets written down. Close the tab and nothing does. It just sits there where it stopped. | now: When you quit, the run is written down. When the tab is closed, nothing writes it down. It stops where it was, and it stays.
out.h.near3 | Keeps saying that. No idea who he is. | now: It says that. I do not know who he is.
out.h.near4 | It wants to go up. I can't take it. You can fight. That's what it needs. | now: It wants to go up. I cannot take it. You can fight, which is the part it needs.
out.h.q1g | Three of the gourds up there aren't orange. Break them before they ripen, or the farmer keeps them. | now: Three of the gourds up there are not orange. Break them before they ripen, or the one who farms them keeps them.
out.h.q1d | Standard hull. Everyone starts in one. | now: An ordinary hull. The one everyone starts in.
out.h.q2g | He's got more than he'll ever finish. He won't give one back just because you asked. | now: He has more than he will ever finish. He is not giving one back because you asked.
out.h.q2d | He was never gonna play it. Nobody plays all of them. | now: He was never going to play it. Nobody plays all of them.
out.h.q3g | The house keeps the last thing anyone said in it. Writes it under the sheets. I wouldn't look, myself. | now: The house keeps whatever was said in it last. It is written on the underside of the sheets. I would not have looked.
out.h.q4g | He's been saying that since before I got here. Says it to everyone. Turns up every day to say it. | now: He has been telling it that since before I found it. He tells everyone. He is always here to say it.
out.h.q4d1 | He said 'still here.' That's my line. | now: He said 'still here'. I say that.
out.h.q4d2 | Didn't like hearing it from him. | now: I did not like hearing it from him.
out.h.q5g | Lot of stones up there. Most of them say the same thing. | now: There are a great many stones up there. Most of them say the same thing.
out.h.q5d | Most of them say that. | now: Most of them say that.
out.h.q6g | He quits the second it goes bad. Calls it a perfect record. | now: He leaves before he loses. He has never lost. That is not the same as winning, but he does not know that.
out.h.q6d1 | Then there's more of this coming. | now: Then there will be more of this.
out.h.q6d2 | Finish this one first. | now: It needs finishing first.
out.h.q7g | Normal run. It rides along. Won't help much. Doesn't need to. | now: An ordinary run. It will ride along. It cannot help much. The ride is the part it needs.
out.h.q7d1 | It went up. Didn't see where. | now: It went up. I did not see where.
out.h.q7d2 | I'll hang on to the candle. | now: I will keep the candle.
out.h.q7d3 | There's more down there. I can hear them. | now: There are more down there. I can hear them.
out.h.ch1 | It's gone up a floor. It's asking for you. | now: It has gone up a floor. It is asking for you.
out.h.ch2 | It's near the top now. It knows who it's waiting for. | now: It is near the top. It knows who it is waiting for.
out.h.wait | House isn't open yet. It'll wait. It's had practice. | now: The house is not open yet. It will wait. It is good at that.
out.h.waitYard | Yard's not open yet. Everything up there's already buried. It'll keep. | now: The yard is not open yet. Everything up there is already buried. It will keep.
out.h.idle1 | It's still here. | now: It is still here.
out.h.idle2 | It doesn't sleep. Neither do I, much. | now: It does not sleep. I do not much, either.
out.h.idle3 | Go up when you're ready. It's not going anywhere. That's the problem. | now: Go up when you are ready. It is not going anywhere. That is the whole problem.
out.h.more | More of them lit than yesterday. | now: More of them are lit than yesterday.
out.h.q3d | That's all he left you? [pause] Hm. | now: Three words. People have been left with less.

# out hints
out.hb1 | He starts everything. Look how much he finishes. | now: He starts everything. Look at how much of it he finishes.
out.hb2 | The stuff he leaves hanging? Run something through it. | now: What he leaves hanging goes wherever the next thing through it is going.
out.hb3 | Shooting a hoarder just gives him more. Throw his own stuff at him. | now: You will not hurt a hoarder by giving him more. Give him back his own.
out.hb4 | When he says 'all of it', he means it. | now: When he says all of it, he means all of it.
out.hb5 | He always yells it first. Anything you've finished by then, he can't throw. | now: He always says so first. Whatever you have finished by then is not his to throw.
out.hb6 | Anything left standing in the patch when he shows up, he eats. | now: Whatever is still standing in the patch when he comes is his.
out.hb7 | Close. He noticed. He's saving that for later, too. | now: Nearly. He noticed. He is putting that away for later, too.
out.hb8 | He's had years to pile that up. Go again. | now: He has had years to get like this. You have had an afternoon.
out.hd1 | He's only solid while stuff's dying. Empty room, and he's barely there. | now: He is only there while the room is. An empty room, and he is a rumour.
out.hd2 | Every kill pulls him back in. Keep killing. | now: Every one that falls brings him back into the room. Keep them falling.
out.hd3 | When he says 'they left', he's about to make them. Beat him to it. | now: When he says they left, he means he is about to make them. Get there first.
out.hd4 | The grey ones aren't real. Stop shooting them. | now: He fills the room with people who are not there. Shooting at them is listening to him.
out.hd5 | Close. He'll say he knew it'd end like that. | now: Nearly. He will say it was always going to end like that.
out.hd6 | At the end he kills the lights. | now: At the end he puts the lights out. He thinks that settles it.
out.hd7 | In the dark, every kill lights it up. Keep 'em coming. | now: In the dark the only light is what you knock down. Keep knocking.
out.hd8 | He's said it every day for years. Only reason he's still around. | now: He has said it every day for years. Saying it is what keeps him here.
out.hr1 | He bails the second it goes bad. Then it 'doesn't count.' | now: He leaves when it starts to go badly. Every time he leaves, it did not happen.
out.hr2 | Stand in a gate and it stays shut. | now: A gate is shut while someone stands in it. A hull will do.
out.hr3 | Hit him in the back while he runs. Hard enough and he trips. | now: His back is to you while he runs. Hit it hard enough and he stops short.
out.hr4 | Close. He won't tell it that way. | now: Nearly. He will not remember it that way.
out.hr5 | At the end he throws everything. Mostly the controller. Watch for it coming back. | now: At the end he throws everything. Mostly the controller. Watch where it comes back from.
out.hr6 | He's never let a run finish on him. You're asking a lot. | now: He has never once let a run finish on him. You are asking him to.

# soul whispers
@ [whispers]
soul.near1 | ...nineteen. | now: ...nineteen.
soul.near2 | ...he said he'd be right back. | now: ...he said he'd be right back.
soul.near3 | ...the patch. the rest of me is in the patch. | now: ...the patch. the rest of me is in the patch.
soul.q1g | ...three of them are mine. the cold ones. | now: ...three of them are mine. the cold ones.
soul.q1d | ...that's what i was flying. | now: ...that's what i was flying.
soul.q2g | ...he has the rest. he says he's going to play it. | now: ...he has the rest. he says he's going to play it.
soul.hb1 | ...the stopped ones don't feel bullets. they're waiting for somebody. | now: ...the stopped ones don't feel bullets. they're waiting for somebody.
soul.hb2 | ...he just puts it on the pile. everything you give him. | now: ...he just puts it on the pile. everything you give him.
soul.hb3 | ...nothing hurts him like his own things. | now: ...nothing hurts him like his own things.
soul.hb4 | ...it all came back at once. everything he ever put down. | now: ...it all came back at once. everything he ever put down.
soul.hb5 | ...he was bigger this time. he'd been eating. | now: ...he was bigger than last time. he had been eating.
soul.hb6 | ...he walks to them. for later, he says. get there first. | now: ...he walks to them. for later, he says. get there first.
soul.hb7 | ...he was almost empty. i saw the bottom of the pile. | now: ...he was almost empty. i saw the bottom of the pile.
soul.hb8 | ...he's only a heap. heaps come apart. | now: ...he's only a heap. heaps come apart.

# soul quiet
@ [softly]
soul.q2d1 | wave nineteen. four percent hull. that's where i've been this whole time. | now: wave nineteen. hull at four percent. that's where i am. that's where i've been.
soul.q2d2 | i can go up now. there's a house. | now: i can go up now. there's a house.
soul.q3g | ...someone said something before it stopped. it's in the house. | now: ...someone said something before it stopped. it's in the house.
soul.q3d1 | ez. wait. brb. | now: ez. wait. brb.
soul.q3d2 | that's him. that's all he said. | now: that's him. that's all he said.
soul.q4g | ...there's someone in the house who says nobody's coming back. | now: ...there's someone in the house who says nobody's coming back.
soul.hd1 | he gets thinner when nothing happens. when something falls he has to stand there and watch it. | now: he gets thinner when nothing happens. when something falls he has to stand there and watch it.
soul.hd2 | he sent them away before you got to them. he wants it empty. | now: he sent them away before you got to them. he wants it empty.
soul.hd3 | the grey goes out from him. whatever it reaches is gone, and you get nothing for it. | now: the grey goes out from him. whatever it reaches is gone, and you get nothing for it.
soul.hd4 | the grey ones aren't anyone. they left a long time ago. | now: the grey ones aren't anyone. they left a long time ago.
soul.hd5 | he was almost gone. even he was almost gone. | now: he was almost gone. even he was almost gone.
soul.hd6 | it was dark, but every time something fell i could see again. | now: it was dark, but every time something fell i could see again.
soul.hd7 | he's only loud. loud isn't the same as there. | now: he's only loud. loud isn't the same as there.

# soul whole
soul.q4d | He's wrong. Someone said he'd be right back. I'm gonna go find him. | now: He's wrong. Someone said he'd be right back. I'm going to go and get him.
soul.q5g | He put me somewhere up there, with the others. | now: He put me somewhere up there, with the others.
soul.q5d1 | That's mine. | now: That's mine.
soul.q5d2 | He put 'brb' on it. He knew he wasn't coming back when he wrote it. | now: He put 'brb' on it. He knew he wasn't coming back when he wrote it.
soul.q6g | He's up there. He's always up there, digging. | now: He's up there. He's always up there, digging.
soul.q6d1 | He said it. He finally said it. | now: He said it. He finally said it.
soul.q6d2 | Still stuck at nineteen, though. He didn't finish me. He just stopped. | now: I'm still at nineteen, though. Nobody finished me. He only stopped.
soul.q6d3 | The others up there... not all of them got left. Some got taken. I could hear them. | now: The others up there — not all of them were left, you know. Some of them were taken. I could hear them.
soul.q7g | Take me with you. A real run. I never saw twenty. | now: Take me with you. A real run. I never saw twenty.
soul.hr1 | He always runs for the nearest gate. You could be standing in it. | now: He always runs for the nearest gate. You could be standing in it.
soul.hr2 | When he runs he can't see you. That's when he's easiest to hurt. | now: When he runs he can't see you. That's when he's easiest to hurt.
soul.hr3 | He was nearly finished. He hates that more than anything. | now: He was nearly finished. He hates that more than anything.
soul.hr4 | The worse it goes for him, the faster he gets. He was never any good at losing. | now: The worse it goes for him, the faster he gets. He was never any good at losing.
soul.hr5 | He's only angry. Angry runs out. | now: He's only angry. Angry runs out.
soul.gate1 | You said you'd be right back. | now: You said you'd be right back.
soul.gate2 | Wave nineteen. | now: Wave nineteen.
soul.q7b | [softly] Oh. That's what it looks like. | now: Oh. That's what it looks like.

# backlog
backlog.enter | Hey, hey, careful! Those are mine. | now: Oh — careful. Those are mine.
backlog.idle1 | I'll get to it. | now: I'll get to it.
backlog.idle2 | It was on sale. | now: It was on sale.
backlog.idle3 | Not now. Later. | now: Not now. Later.
backlog.idle4 | I'm saving that one. | now: I'm saving that one.
backlog.gourd | Ooh, another one. For later. | now: Another one. For later.
backlog.binge | Fine. FINE. All of it. Now. | now: Fine. FINE. All of it. Now.
backlog.death | ...I was gonna play that one. | now: ...I was going to play that one.

# deadgame
deadgame.enter1 | Oh. Someone's here. Weird. | now: Oh. Someone's here. Weird.
deadgame.enter2 | Dead game. | now: Dead game.
deadgame.enter3 | Nobody plays this anymore. | now: Nobody plays this anymore.
deadgame.enter4 | It was better before. | now: It was better before.
deadgame.enter5 | Look around. Nobody. | now: Look around. Nobody.
deadgame.cull | They left. | now: They left.
deadgame.fade1 | See? Nothing. | now: See? Nothing.
deadgame.fade2 | Why are you even still here? | now: Why are you even still here?
deadgame.soul | Nobody's coming back for you. | now: Nobody's coming back for you.
deadgame.death | ...still here, though. | now: ...still here, though.

# ragequit
ragequit.enter1 | Oh great. This again. | now: Oh great. This again.
ragequit.enter2 | That one didn't count. | now: That one didn't count.
ragequit.enter3 | Lag. | now: Lag.
ragequit.enter4 | I wasn't even trying. | now: I wasn't even trying.
ragequit.enter5 | Again. | now: Again.
ragequit.enter6 | This game is rigged. | now: This game is rigged.
ragequit.bolt | I'm done. I'm DONE. | now: I'm done. I'm DONE.
ragequit.gate | ...who are you? | now: ...who are you?
ragequit.shut | No. No no no. Let me out. | now: No. No no no. Let me out.
ragequit.death | ...gg. | now: ...gg.

# vr run
vr.start1 | Okay. Let's go.
vr.start2 | Same as always.
vr.start3 | Ready when you are.
vr.start4 | Morning, grid.
vr.sector1 | New room!
vr.sector2 | Okay, what've we got?
vr.sector3 | Haven't been here in a while.
vr.card1 | Ooh, that one.
vr.card2 | Upgrade!
vr.card3 | Yeah, I like that.
vr.multi1 | Woo!
vr.multi2 | Cleared it!
vr.low1 | Hull's low!
vr.low2 | Okay, okay, careful...
vr.wind | Whoa! Not done yet!
vr.death1 | No no no—
vr.death2 | Agh. Okay. Again.
vr.shop | Shopping!
vr.library | Hi! Sorry. Just looking.
vr.bossdown1 | Got it!
vr.bossdown2 | Down! Nice.
vr.boss.warden | Hey, Warden. Long time.
vr.boss.forge | Forgeheart. Shoot the gaps!
vr.boss.brood | Brood's up. Watch the floor!
vr.boss.archivist | Archivist. Find the real one!
vr.boss.null | Null. Okay. Here we go.
vr.boss.curator | Curator! Stay off the middle.
vr.boss.other | Is that... me?

# vr imago
vr.im.ready1 | I'm ready!
vr.im.ready2 | Okay, I can feel it.
vr.im.go1 | Coming out!
vr.im.go2 | Wings out!
vr.im.goThem | Try and hit me now.
vr.im.z1 | Eyes!
vr.im.z2 | Look at these.
vr.im.z3 | Eyes out!
vr.im.zThem | Don't look.
vr.im.x1 | Can't catch me!
vr.im.x2 | Too slow!
vr.im.x3 | Miss, miss, miss!
vr.im.xThem | Over here. No, here.
vr.im.c1 | Ooh. Options.
vr.im.c2 | What'll it be...
vr.im.minigun | Minigun!
vr.im.rail | Railgun.
vr.im.swarm | Pods out!
vr.im.howitzer | Howitzer! Heads up!
vr.im.lance | Solar lance!
vr.im.flak | Flak!
vr.im.tesla | Tesla!
vr.im.hole | Singularity. Stand back!
vr.im.v1 | Let's see what grows.
vr.im.v2 | More. MORE!
vr.im.v3 | What else have I got?
vr.im.vThem | It's still growing.
vr.im.end1 | Aw. Back to normal.
vr.im.end2 | That was fun.
vr.im.go3 | [excited] Okay. Here I come!

# vr coop
vr.down.vr | Other me's down! Clearing the wave!
vr.down.ember | Ember's down! Clearing the wave!
vr.down.hacker | Hacker's down! Clearing the wave!
vr.down.melee | Vagrant's down! Clearing the wave!
vr.down.stitches | Stitches is down! Clearing the wave!
vr.imdown1 | I'm down! Clear the wave!
vr.imdown2 | Little help?
vr.up | I'm up! Thanks!
vr.pup | There you are!
vr.plow | You're low! Back off a bit!
vr.pwake | Whoa, look at you!
vr.coboss1 | We did it!
vr.coboss2 | Teamwork!
vr.wipe | Well... that happened.
vr.pvp.start | Good luck, have fun!
vr.pvp.win | GG!
vr.pvp.lose | GG, nice one.
vr.b.e1 | You okay? You're smoking.
vr.b.e2 | You always go in.
vr.b.e3 | Do you ever just... not go point blank?
vr.b.h1 | It's a good ship!
vr.b.h2 | Please don't hack my guys.
vr.b.h3 | No?
vr.b.v1 | So... where are you from?
vr.b.v2 | Cool. Cool cool.
vr.b.v3 | Want me to cover you?
vr.b.v4 | I'm gonna cover you.
vr.b.v5 | Do I?
vr.b.s1 | Hi, Stitches!
vr.b.s2 | ...Maybe later.
vr.b.same1 | Nice ship!
vr.b.same2 | You too!

# ember run
ember.start1 | Tara na! Let's go!
ember.start2 | Okay! Who's first?!
ember.start3 | Let's get in there!
ember.sector1 | Next room! Sige!
ember.sector2 | Bigger ones here. GOOD!
ember.card1 | More fire!
ember.card2 | Ayan! That one!
ember.multi1 | BURN! Ha!
ember.multi2 | Ayan! Next!
ember.low1 | I'm still standing!
ember.low2 | Not yet! NOT YET!
ember.wind | Back up! AGAIN!
ember.death1 | Ay, putek!
ember.death2 | ...Still burning.
ember.shop | Make it quick, ha?
ember.library | Shh! Okay, okay. Quiet.
ember.bossdown1 | BURNED!
ember.bossdown2 | Panalo! Next!
ember.boss.warden | Ring man! Get in close!
ember.boss.forge | Plates! Find the gap and STAY in it!
ember.boss.brood | She's under! Wait for her!
ember.boss.archivist | Which one's real? Doesn't matter. Burn them ALL!
ember.boss.null | Big one! Good!
ember.boss.curator | Don't touch the art, ha?
ember.boss.other | Ugly! Looks like me!

# ember overdrive
ember.od.go1 | Vent's open!
ember.od.go2 | BURN IT DOWN!
ember.od.go3 | Here's the heat!
ember.od.goThem1 | Get away from me!
ember.od.goThem2 | RUN!
ember.od.z1 | Floor's burning!
ember.od.z2 | Scorch it!
ember.od.x1 | Light 'em up!
ember.od.x2 | Fireworks!
ember.od.c1 | Brand incoming!
ember.od.c2 | Down it comes!
ember.od.cThem | Look UP!
ember.od.v1 | Everybody back!
ember.od.v2 | All of it! NOW!
ember.od.vThem | You should've run!
ember.od.out1 | Burnt out!
ember.od.out2 | Wait, wait. Need a second.
ember.od.z3 | One big ass beam, coming right up!
ember.od.z4 | Hold still! This beam doesn't do warning shots.
ember.od.z5 | Ayan! Everything in a straight line is toast!
ember.od.x3 | Watch out! Your feet are about to go from a midsummer night to three hundred kelvin! | sub: Watch out! Your feet are about to go from a midsummer night to 300 kelvin!
ember.od.x4 | Hope you like dancing, 'cause the floor's about to get spicy!
ember.od.x5 | Hot floor! Hot floor! Don't say I didn't warn you!
ember.od.c3 | Is this a bad time to mention that I have a fear of heights... and air strikes?
ember.od.c4 | Going up! Whatever's under me, say your prayers!
ember.od.c5 | Mark the spot! I'm coming down hard!
ember.od.v3 | This is an experimental seal. Who knows? It's a fifty-fifty on whether I get vaporized. | sub: This is an experimental seal. Who knows? It's a 50/50 on whether I get vaporized.
ember.od.v4 | Everybody back! I've never finished this one without exploding!
ember.od.v5 | Breaking the seal. If I blow up, tell them I meant to!

# ember coop
ember.down.vr | Bata's down! I got it!
ember.down.ember | Other me's down! I got it!
ember.down.hacker | Glitch is down! I got it!
ember.down.melee | Pare's down! I got it!
ember.down.stitches | Dummy's down! I got it!
ember.imdown | I'm down! Keep going!
ember.up | Back in!
ember.pup | Took you long enough!
ember.plow | You're hurt! Stay behind me!
ember.pwake | About time!
ember.coboss | Good! Next!
ember.wipe | Again! NOW!
ember.pvp.start | Don't run!
ember.pvp.win | Stay down!
ember.pvp.lose | ...Again!
ember.b.r1 | Always! Don't worry about me, bata!
ember.b.r2 | Stay back and shoot. I'll go in!
ember.b.r3 | YES!
ember.b.r4 | NO!
ember.b.h1 | Say that again!
ember.b.h2 | Your dead guys are in my way!
ember.b.h3 | Ever thought about holding a gun?!
ember.b.v1 | You don't back off either, pare.
ember.b.v2 | ...Good.
ember.b.v3 | Lot of someones.
ember.b.v4 | Biggest one's mine!
ember.b.v5 | ...Fine! Race you!
ember.b.s1 | Stop staring, dummy!
ember.b.s2 | ...Stop that too!
ember.b.same1 | Don't get in my way!
ember.b.same2 | Don't get in MINE!

# hacker run
hacker.start1 | booting up.
hacker.start2 | Okay. Let's break something.
hacker.start3 | Here we go again.
hacker.sector1 | New map. Same exploits.
hacker.sector2 | Loading...
hacker.card1 | Patch notes.
hacker.card2 | Installing.
hacker.card3 | Ooh, broken.
hacker.multi1 | Batch delete.
hacker.multi2 | Wiped.
hacker.low1 | uh. hp's bad.
hacker.low2 | That's a lot of red.
hacker.wind | Extra life. Nice.
hacker.death1 | connection lost.
hacker.death2 | ugh. respawn.
hacker.shop | Anything worth stealing?
hacker.library | Ooh. Files.
hacker.bossdown1 | Deleted.
hacker.bossdown2 | gg.
hacker.boss.warden | Oh. The tutorial boss.
hacker.boss.forge | Rotating armour. Cute.
hacker.boss.brood | Bug problem.
hacker.boss.archivist | She's got a list. So do I.
hacker.boss.null | Null. Classic.
hacker.boss.curator | Museum's open.
hacker.boss.other | Hey. I know you.
hacker.su.go1 | sudo su.
hacker.su.go2 | Root access.
hacker.su.goThem | Your permissions just got revoked.
hacker.su.z1 | Got you.
hacker.su.z2 | Come here.
hacker.su.x1 | This floor's mine.
hacker.su.x2 | Rooting it.
hacker.su.c1 | I'll take that.
hacker.su.c2 | Mm. Thanks.
hacker.su.v1 | Get up here, old man.
hacker.su.v2 | Fine. Dad. Be useful.
hacker.su.vThem | Meet my dad.
hacker.raise1 | You work for me now.
hacker.raise2 | New hire.
hacker.raise3 | Back up. Wrong team.
hacker.raiseBoss | Oh, I'm keeping this one.
hacker.other1 | Not him.
hacker.other2 | Back off. He's mine.

# hacker coop
hacker.down.vr | Default's down. Great. Love that.
hacker.down.ember | Hothead's down. Great. Love that.
hacker.down.hacker | My copy's down. Great. Love that.
hacker.down.melee | Stabby's down. Great. Love that.
hacker.down.stitches1 | Pillow's down. Great. Love that.
hacker.imdown | I'm down. Carry me.
hacker.up | Respawned.
hacker.pup | Welcome back.
hacker.plow | Your hp is... not great.
hacker.pwake | Show-off.
hacker.coboss | Easy. Kind of.
hacker.wipe | gg. go next.
hacker.pvp.start | ez. probably.
hacker.pvp.win | skill issue.
hacker.pvp.lose | lag.
hacker.b.r1 | Still flying the starter ship, huh?
hacker.b.r2 | It's the default skin of ships.
hacker.b.r3 | No promises.
hacker.b.r4 | Ever thought about cheating?
hacker.b.r5 | Huh. Weird.
hacker.b.e1 | Is it hot in here, or is it just you?
hacker.b.e2 | Nope.
hacker.b.e3 | Your fire's in my dead guys' way.
hacker.b.e4 | Ever thought about not charging into everything?
hacker.b.v1 | I read your file, you know.
hacker.b.v2 | ...Nothing. Forget it.
hacker.b.v3 | You know you can just shoot things, right?
hacker.b.v4 | I know. That's my point.
hacker.b.v5 | They're on payroll.
hacker.b.s1 | Is it recording me?
hacker.b.s2 | Creepy. Love it.
hacker.b.same1 | Hey, that's my exploit.
hacker.b.same2 | Our exploit.

# vagrant
@ [slowly]
vagrant.start1 | Hm.
vagrant.start2 | Lead on.
vagrant.sector1 | Onward.
vagrant.sector2 | Deeper.
vagrant.card1 | ...Fine.
vagrant.multi | Next.
vagrant.low | Closer.
vagrant.wind | Again.
vagrant.death1 | ...Not yet.
vagrant.bossdown1 | Done.
vagrant.bossdown2 | Rest.
vagrant.boss.warden | ...The old one.
vagrant.boss.forge | Armour.
vagrant.boss.brood | Below.
vagrant.boss.archivist | Keeper of the dead.
vagrant.boss.null | ...Empty thing.
vagrant.boss.curator | Collector.
vagrant.boss.other | A mirror.
vagrant.parry2 | There.
vagrant.down.vr | Runner. Hold on.
vagrant.down.ember | Ember. Hold on.
vagrant.down.hacker | Hacker. Hold on.
vagrant.down.melee | Hold on.
vagrant.down.stitches | Stitches. Hold on.
vagrant.imdown | ...Down. Finish it.
vagrant.up | Up.
vagrant.pup1 | Good.
vagrant.plow1 | Fall back.
vagrant.pwake | Hm. Good.
vagrant.coboss | Well fought.
vagrant.pvp.start | Come.
vagrant.b.r1 | ...Away.
vagrant.b.r2 | No.
vagrant.b.r3 | You hum when you fly.
vagrant.b.r4 | Don't stop.
vagrant.b.e1 | You lost someone.
vagrant.b.e2 | ...Yeah.
vagrant.b.e3 | Biggest one's mine.
vagrant.b.h1 | And?
vagrant.b.h2 | No gun.
vagrant.b.h3 | The dead ones. They fight for you?
vagrant.b.h4 | ...Hm.
vagrant.death2 | [exhales] Forgive me.

# ronin
vagrant.ro.wake | 「…思い出した。」 | sub: ...I remember.
vagrant.ro.wakeThem | 「下がれ。」 | sub: Stand back.
vagrant.ro.z1 | 「斬る。」 | sub: Cut.
vagrant.ro.z2 | 「遅い。」 | sub: Too slow.
vagrant.ro.x1 | 「晴れろ。」 | sub: Clear.
vagrant.ro.x2 | 「一閃。」 | sub: One stroke.
vagrant.ro.c | 「来い。」 | sub: Come.
vagrant.ro.catch | 「見えた。」 | sub: I saw it.
vagrant.ro.v | 「もう離れない。」 | sub: I won't leave you again.
vagrant.ro.sky | 「天を斬る。」 | sub: I cut the sky.
vagrant.ro.grave | 「…すまない。」 | sub: ...I'm sorry.

# stitches run
stitches.start1 | Again! Again again again!
stitches.start2 | Ooh, are we testing? We're TESTING!
stitches.start3 | Hit me first! I won't fall. I never fall!
stitches.sector1 | New room! New things to get hit by!
stitches.sector2 | Ooh, I remember this one. They tried it on me first.
stitches.card1 | Ooh! Try it on me!
stitches.card2 | Gimme gimme gimme.
stitches.card3 | Shiny!
stitches.multi1 | They FELL! Ha! They fell!
stitches.multi2 | Down they go! Not me, though!
stitches.low1 | Ooh, that stings! Do it again!
stitches.low2 | I'm leaking! I'm leaking STUFFING!
stitches.wind | Still standing! STILL STANDING!
stitches.death1 | Oh! I FELL!
stitches.death2 | That's... new. Write it down! Somebody WRITE IT DOWN!
stitches.shop | What's this one do? Can it hit me?
stitches.bossdown1 | It fell! Not me. IT!
stitches.bossdown2 | Bye bye!
stitches.shape1 | Look, look! I'm somebody else now!
stitches.shape2 | New face!
stitches.shape3 | Who am I now? Who am I NOW?
stitches.boss.warden | Old Ringy! He hit me first, you know.
stitches.boss.forge | Clanky! Hi, Clanky!
stitches.boss.brood | Ooh, the bugs! They tickle!
stitches.boss.archivist | She never wrote ME down!
stitches.boss.null | Nobody in there! Hello? HELLO?
stitches.boss.curator | Ooh, put me on a plinth!
stitches.boss.other | Hey! That's a copy! Copies are MY thing!
stitches.wolf.howl1 | Awoooooo!
stitches.wolf.pack1 | Puppies! Get 'em!
stitches.wolf.storm1 | Brrr! Snow day!
stitches.wolf.wind1 | Whoooosh!

# stitches coop
stitches.down.vr | Runner fell! I mean... oh no!
stitches.down.ember | Loud one fell! I mean... oh no!
stitches.down.hacker1 | Sparky fell! I mean... oh no!
stitches.down.melee | Swordy fell! I mean... oh no!
stitches.down.stitches | I fell! Wait, no, the OTHER me fell!
stitches.imdown | I fell! Somebody write it down!
stitches.up | Up again! Like always!
stitches.pup | You're back! Again!
stitches.plow | You're leaking! Like me!
stitches.pwake | Ooh, you changed! I do that!
stitches.coboss | We did it! Do it again!
stitches.wipe | Everybody fell! Again!
stitches.pvp.start | Hit me! I dare you!
stitches.pvp.win | You fell! Not me!
stitches.pvp.lose | Oh! I FELL!
stitches.b.r | HI! Hit me!
stitches.b.e | I'm not staring. I'm REMEMBERING.
stitches.b.v | He's so QUIET. I love him.
stitches.b.same1 | Hit me!
stitches.b.same2 | No, hit ME!
stitches.b.h | [whispers] Always.
stitches.library | [whispers] They never wrote me down...
stitches.low3 | [giggles] Ow.

# warden
warden.arrive1 | Wave five. Same as always.
warden.arrive2 | Back again.
warden.ring1 | Ring's closing.
warden.ring2 | The ring.
warden.charge | Charging!
warden.ledger | Lines.
warden.half | Good. Faster, then.
warden.fell | ...Good. Same time next run.
warden.kill | From wave one. Again.

# forge
forge.arrive1 | Is someone there?
forge.arrive2 | Hello? I can't... hear you.
forge.plates | The plates... they won't let me—
forge.summon | Go and see who it is.
forge.hit | Oh! I felt that! Say something!
forge.fell | ...Is he back?
forge.kill | Sorry. Was that you?

# brood
brood.arrive | Visitors. Hush, children.
brood.burrow1 | Down.
brood.burrow2 | Under.
brood.eggs1 | Hatch.
brood.eggs2 | More of you.
brood.acid | The floor is mine.
brood.surface | Here.
brood.fell | ...I'll lay more.
brood.kill | One more for the floor.

# archivist
archivist.arrive | Your page. Let's see.
archivist.call | Back you go.
archivist.split | Which of us wrote it?
archivist.laser | Ruled line.
archivist.fell | Put me in the other column.
archivist.kill | Noted. With the day.

# null
null.arrive | This room is scheduled for clearing.
null.band1 | Band one. Now clearing.
null.band2 | Band two.
null.band3 | Please stand clear.
null.rings | Expanding. Please stand clear.
null.phase | Schedule updated.
null.fell | Schedule... complete?
null.kill | Room cleared. Thank you for waiting.

# curator
curator.arrive | Oh, a new piece! Hold still, I'm writing your card.
curator.back | From the collection.
curator.rope | Behind the rope, please.
curator.erase | Rearranging.
curator.hit | Please don't touch the exhibits!
curator.fell | ...A piece short again.
curator.kill | Lovely. The plinth by the door.

# shop
shop.open1 | Counter's open.
shop.open2 | Browse. Don't waste.
shop.buy1 | Signed for.
shop.buy2 | That's yours.
shop.buy3 | Good choice.
shop.short1 | You're short.
shop.short2 | Count again.
shop.reroll1 | Hm.
shop.reroll3 | Again?
shop.reroll6 | I'm counting, you know.
shop.reroll9 | Keep going. I dare you.
shop.leave | Mind how you spend it.
shop.f.arrive | That's the twelfth time. I'll be holding that.
shop.f.take1 | Held.
shop.f.take2 | To the credit.
shop.f.fell | Here. Every credit. Count it.

# vr long banter
vr.lb.e1 | Whoa there, bud! Didn't I tell you to try and tone down the casualties?
vr.lb.e2 | Oh yeah! Guess who just grew a pair... of wings, that is. Aren't I just the best?
vr.lb.h1 | Oh yeah, new run! Let's hit it, partner!
vr.lb.h2 | Hey, where's your team spirit? Come on, get hyped!

# ember long banter
ember.lb.open | Now then, where's something I can burn to a crisp?
ember.lb.r1 | My fire can't help but burn brighter when someone tries to quench it. Now, who's ready to get flambéed?
ember.lb.r2 | Get in line, newbie. You're not the only one with wings here.
ember.lb.s | Well... thanks for the invitation, but I think I'll stick to whatever wayward shard I happen to come upon. I guarantee making them into charcoal is a lot more fuel-efficient.

# stitches long banter
stitches.lb.e | I'm right here for you! Hit me with your worst... and a little more after. I can take it!

# hacker long banter
hacker.lb.r1 | God, I hate the loud types. If you wanna be a nuisance, at least be quiet about it.
hacker.lb.r2 | Are you sure we evolved from the same Root? Because I really hope you have no relation to me at all.

# stitches special
stitches.shape4 | Wearing it! I'm WEARING it!
stitches.shape5 | Ooh, this one's still warm!
stitches.shape6 | [giggles] Nobody look! I'm changing!
stitches.learn1 | Ooh! I'll have THAT one!
stitches.learn2 | Mine now! Your face is mine now!
stitches.learn3 | Got it! I remember how you go!
stitches.learn4 | [whispers] I'm keeping you.
stitches.wolf.howl2 | Freeze! Everybody FREEZE! Nobody move!
stitches.wolf.howl3 | Stay! STAY! Good monsters!
stitches.wolf.howl4 | [howls] Owooo! Frozen solid!
stitches.wolf.pack2 | Go, puppies! Bite their faces!
stitches.wolf.pack3 | Snow puppies! Fetch! Fetch their LEGS!
stitches.wolf.pack4 | Sic 'em! Bring me back a piece!
stitches.wolf.storm2 | Round and round and round! Spinny ice!
stitches.wolf.storm3 | Come closer! The snow bites!
stitches.wolf.storm4 | Wheee! Everything's getting sliced!
stitches.wolf.wind2 | Blow AWAY! Bye bye!
stitches.wolf.wind3 | Big cold breath! HAAAH!
stitches.wolf.wind4 | Go fly! Fly far away and FREEZE!

# stitches and hacker
stitches.lb.h1 | ME! I'm ready! Are we going? Are you gonna hit me? You can hit me first!
stitches.lb.h2 | [giggles] Delete them slowly. I wanna watch.
stitches.lb.h3 | A POCKET! I'm gonna keep a tooth in it! Not my tooth. I don't have teeth. Somebody's!
stitches.lb.h4 | Sparky! Sparky, watch! I'm gonna let the big one sit on me!
stitches.lb.h5 | What's in the bag? Is it dark in there? Is it SPIKY in there?!
stitches.b.h2 | Is it me? Is it ME? Hit me if it's me!
stitches.b.h3 | I ate a bolt.
stitches.b.h4 | Take it while something's hitting me! That's my best face!
stitches.hs.shape1 | I'm wearing a dead guy! Spinning!
stitches.hs.shape2 | I'm the thing I killed! Best game EVER!
stitches.hs.shape3 | Too late! I'm somebody else now! Somebody ANGRY!
stitches.hs.boss1 | ME! Make it come back! I wanna do it AGAIN!
stitches.hs.boss2 | It fell! It fell and I DIDN'T!
stitches.hs.treat | Is the treat getting hit? Please say it's getting hit!
stitches.hs.dad1 | Is that your DAD? Can he hit me? Ask him!
stitches.hs.dad2 | Hi, Sparky's dad! She keeps me in a bag!
stitches.down.hacker2 | Sparky fell! Who's gonna carry me in the bag NOW?!
stitches.pup.hacker1 | Sparky's back! Pat me! Pat me HARD!

# hacker and stitches
hacker.lb.s1 | [baby talk] Oh my God, look at his little face. Who's ready? Who's ready to go?
hacker.lb.s2 | Nobody's hitting you, malysh. Mommy deletes anyone who touches you.
hacker.lb.s3 | I got you a little sweater. It has a pocket. You can keep a grenade in it.
hacker.lb.s4 | [laughs] Okay. Pocket's for teeth. Good boy.
hacker.lb.s5 | No, no, no, you'll get dirty. Come here. Get in the bag.
hacker.lb.s6 | It's lined with velvet, you little freak. Get in.
hacker.b.s3 | [baby talk] Who's a good boy?
hacker.b.s4 | [laughs] So weird. So cute.
hacker.b.s5 | Spit it out. Spit it... okay, he swallowed it.
hacker.b.s6 | Hold still. I'm taking a picture for my wallpaper.
hacker.hs.shape1 | Ooh, new outfit! Spin for me!
hacker.hs.shape2 | [baby talk] Aww, he dressed up! Who are you supposed to be?
hacker.hs.shape3 | No. Change back. The other one matched my nails.
hacker.hs.boss1 | [baby talk] Who killed the big scary boss? Who did it?
hacker.hs.boss2 | Good boy. Good, good boy. You get a treat.
hacker.down.stitches2 | NO! Not my baby! Who touched him?!
hacker.down.stitches3 | Pillow, get up! Mommy's coming!
hacker.pup.stitches1 | [baby talk] There he is! Who's back? You're back!
hacker.pup.stitches2 | Oh, thank God. Never do that to me again.
hacker.plow.stitches1 | He's leaking! Somebody's hurting my baby!
hacker.plow.stitches2 | Pillow, come here, you're getting stuffing everywhere.

# vagrant protective
vagrant.down1 | Nobody touches them.
vagrant.down2 | Stay down. I've got you.
vagrant.down3 | [growls] Get away from them.
vagrant.plow2 | Get behind me.
vagrant.plow3 | You're hurt. Stay close.
vagrant.plow4 | Back. I'll hold them.
vagrant.pup2 | There you are.
vagrant.pup3 | Stay close this time.
vagrant.guard1 | Stay behind me.
vagrant.guard2 | Let me go first.
vagrant.guard3 | Keep back. It'll want me.
vagrant.wipe1 | ...I should have been faster.
vagrant.wipe2 | ...Not again.

# vagrant passions
vagrant.muse1 | Crows remember faces. [excited] They hold grudges for years! They teach their children who to hate! Incredible animals! [quietly] ...Onward.
vagrant.muse2 | Water for tea should never boil. [excited] Never! You wait for the small bubbles, the ones like crab eyes, and THEN you pour! [quietly] ...Hm.
vagrant.muse3 | [excited] Most people sharpen a blade too fast! You let the stone talk! Forty strokes a side, slow, and you LISTEN! [clears throat] ...Never mind.
vagrant.muse4 | There was a bakery in the north. Stone ovens. [excited] The crust! You could HEAR the crust! [quietly] ...Deeper.
vagrant.muse5 | [excited] Birch will light even when it's soaking wet! You peel the bark like paper and it just goes! [quietly] ...Anyway.
vagrant.muse6 | Old sailors found their way home with three stars. [excited] Three! No maps, no... [sighs] ...It doesn't matter.
vagrant.muse7 | [excited] Moss grows thickest on the north side! Mostly! It depends on the rain, the valley, the... [quietly] ...Where was I. Right. Killing.

# vr on the vagrant
vr.b.vm | Did you just say a whole paragraph?

# ember on the vagrant
ember.b.vm | No, no, keep going! I was invested!

# hacker on the vagrant
hacker.b.vm | That's the most you've ever said. I recorded it.

# stitches on the vagrant
stitches.b.vm | MORE! Do the yelling part again!
`;

/* Banter: who opens, and the exchange, line by line. Keyed by the pair, the
   pilots sorted by these names (runner, ember, hacker, melee, stitches). */
export const BANTER = {
  'runner+ember':    [['vr.b.e1', 'ember.b.r1'], ['ember.b.r2', 'vr.b.e2', 'ember.b.r3'], ['vr.b.e3', 'ember.b.r4']],
  'runner+hacker':   [['hacker.b.r1', 'vr.b.h1', 'hacker.b.r2'], ['vr.b.h2', 'hacker.b.r3'], ['hacker.b.r4', 'vr.b.h3', 'hacker.b.r5']],
  'runner+melee':    [['vr.b.v1', 'vagrant.b.r1', 'vr.b.v2'], ['vr.b.v3', 'vagrant.b.r2', 'vr.b.v4'], ['vagrant.b.r3', 'vr.b.v5', 'vagrant.b.r4'],
                      ['vagrant.muse', 'vr.b.vm']],
  'runner+stitches': [['vr.b.s1', 'stitches.b.r', 'vr.b.s2']],
  'ember+hacker':    [['hacker.b.e1', 'ember.b.h1', 'hacker.b.e2'], ['ember.b.h2', 'hacker.b.e3'], ['hacker.b.e4', 'ember.b.h3']],
  'ember+melee':     [['ember.b.v1', 'vagrant.b.r2', 'ember.b.v2'], ['vagrant.b.e1', 'ember.b.v3', 'vagrant.b.e2'], ['ember.b.v4', 'vagrant.b.e3', 'ember.b.v5'],
                      ['vagrant.muse', 'ember.b.vm']],
  'ember+stitches':  [['ember.b.s1', 'stitches.b.e', 'ember.b.s2']],
  'hacker+melee':    [['hacker.b.v1', 'vagrant.b.h1', 'hacker.b.v2'], ['hacker.b.v3', 'vagrant.b.h2', 'hacker.b.v4'], ['vagrant.b.h3', 'hacker.b.v5', 'vagrant.b.h4'],
                      ['vagrant.muse', 'hacker.b.vm']],
  'hacker+stitches': [['hacker.b.s1', 'stitches.b.h', 'hacker.b.s2'], ['hacker.b.s3', 'stitches.b.h2', 'hacker.b.s4'],
                      ['stitches.b.h3', 'hacker.b.s5'], ['hacker.b.s6', 'stitches.b.h4']],
  'melee+stitches':  [['stitches.b.v', 'vagrant.b.h4'], ['stitches.b.v', 'vagrant.muse', 'stitches.b.vm']],
  'runner+runner':   [['vr.b.same1', 'vr.b.same2']],
  'ember+ember':     [['ember.b.same1', 'ember.b.same2']],
  'hacker+hacker':   [['hacker.b.same1', 'hacker.b.same2']],
  'stitches+stitches': [['stitches.b.same1', 'stitches.b.same2']],
};

/* Long banter (the user's, 8 Dec): the longer exchanges, played over the
   pilots' radio. start: at a co-op run's start, for the pair; imago: when
   VOIDRUNNER grows his wings while EMBER's vent is open. */
export const BANTER_LONG = {
  start: {
    'runner+ember':    ['ember.lb.open', 'vr.lb.e1', 'ember.lb.r1'],
    'ember+stitches':  ['ember.lb.open', 'stitches.lb.e', 'ember.lb.s'],
    'runner+hacker':   ['vr.lb.h1', 'hacker.lb.r1', 'vr.lb.h2', 'hacker.lb.r2'],
    // THE HACKER and STITCHES (8 Dec): she treats him like a handbag dog; he wants to be hit. One of three.
    'hacker+stitches': [['hacker.lb.s1', 'stitches.lb.h1', 'hacker.lb.s2', 'stitches.lb.h2'],
                        ['hacker.lb.s3', 'stitches.lb.h3', 'hacker.lb.s4'],
                        ['stitches.lb.h4', 'hacker.lb.s5', 'stitches.lb.h5', 'hacker.lb.s6']],
  },
  imago: { 'runner+ember': ['vr.lb.e2', 'ember.lb.r2'] },
  // THE HACKER and STITCHES, at a moment: he takes a shape; a boss falls
  shape: { 'hacker+stitches': [['hacker.hs.shape1', 'stitches.hs.shape1'], ['hacker.hs.shape2', 'stitches.hs.shape2'],
                               ['hacker.hs.shape3', 'stitches.hs.shape3']] },
  boss:  { 'hacker+stitches': [['hacker.hs.boss1', 'stitches.hs.boss1'], ['stitches.hs.boss2', 'hacker.hs.boss2', 'stitches.hs.treat']] },
};

// parse SCRIPT into [{ id, who, say, now, sub, block, tag }]
export function lines() {
  const out = [];
  let block = '', tag = '';
  for (const raw of SCRIPT.split('\n')) {
    const l = raw.trim();
    if (!l) continue;
    if (l.startsWith('# ')) { block = l.slice(2); tag = ''; continue; }
    if (l.startsWith('@ ')) { tag = l.slice(2).trim(); continue; }
    const f = l.split(' | ');
    const id = f[0].trim(), say = f[1].trim();
    const L = { id, who: id.split('.')[0], say, block, tag };
    for (const x of f.slice(2)) {
      if (x.startsWith('now: ')) L.now = x.slice(5);
      else if (x.startsWith('sub: ')) L.sub = x.slice(5);
    }
    if (!L.sub) L.sub = subOf(say);
    out.push(L);
  }
  return out;
}

// the words on screen: no [tags], no *directions*
export function subOf(s) {
  return s.replace(/\[[^\]]*\]/g, '').replace(/\*[^*]*\*/g, '').replace(/\s+/g, ' ').trim();
}
