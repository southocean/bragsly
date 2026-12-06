# Mutiny (`mutiny`)

Game #9 on the roster (docs/ROSTER.md): **hidden traitors, team missions**, lite. 5–10 players, about 10–15 minutes, under a minute to start. Phase 1 (6 Dec 2026): research, this doc, `games/mutiny/engine.js`, `games/mutiny/strings.js` and `test/mutiny-sim.js` (all green). Phase 2 (same day): the UI, art and cover (see "UI as built"). Nam Int pass 1 came back NOT YET; its whole backlog is fixed (see "Pass 1 fixes").

**Pitch:** a merchant ship on a five-night crossing, and a few of the crew are mutineers. Each night the captain picks the watch, the whole ship says **Aye** or **Nay**, and the watch goes on deck, where each sailor secretly **holds** the rope or **cuts** it. Three good nights and the ship makes port; three cut ropes and the mutineers take her. Some of the crew have heard a **whisper**.

**Brag hook:** "I cut the rope on the last night and you all voted Aye."

## Name

| Option | For | Against |
|---|---|---|
| **Mutiny** (pick) | One word everyone knows, in most languages too (mutinerie, Meuterei, motín); says the whole game; three open syllables, no consonant clusters; a great end-screen word ("Mutiny!") | A common word, so other products use it (fine: only our text and art matter); doesn't name the twist |
| Aye or Nay | Names the core moment and the vote buttons; playful; no clusters | Sounds like a quiz or a voting app; hides the traitors |
| Rat Aboard | Funny; says "there's a traitor on the ship" | Slang that doesn't travel well; "rat" is unpleasant on a cover; a soft cluster at the end ("-rd") |

Id `mutiny` (state `s.mu`, options `s.muOpts`, prefix `mu`) works for all three.

## Research notes

**The genre.** Mafia (1986) gave the secret minority; The Resistance (2009) replaced player elimination with **team missions**: a leader proposes a team, everyone votes, the team secretly passes or fails the mission, first side to three. Avalon (2012) added roles: one loyal player who sees the traitors, and an assassin who can steal a loyal win by naming them. Secret Hitler (2016) kept the vote-a-government loop with a policy deck. Bubble Arena has two of our own (Nội Gián, Nó Thần). The engine is a free motif (docs/GAME-MOTIFS.md); only names, text and art belong to anyone.

**What makes it fun**
- **Nobody is ever out.** Unlike Werewolf, every player plays to the end. This is why the genre took over game nights.
- **Hard facts, soft people.** Every failed mission is a fact ("one of these three cut"), every vote is on the record. The fun is fitting faces to the facts.
- **The flip.** Cards turning over one by one, and the room going quiet before the fail card, is the genre's best moment.
- **Being the traitor:** voting Aye on your own team with a straight face, and being picked because you "seemed so sure".
- **Short rounds, rising stakes:** each mission is two or three minutes, and the fourth and fifth are tense.

**What players complain about** (reviews, strategy write-ups, forum threads; sources at the end)
1. **Long discussions and analysis paralysis.** Talk is the game, but with no time limit a table can argue for ten minutes over a two-person team. Experienced players make it worse: the logic gets heavy and quiet players stop talking.
2. **The first mission is random.** The loyal side knows nothing, so the first teams are guesses, and it's common for the first four proposals to be voted down. Players call the opening dead time.
3. **The leader-vote loop.** Proposal, reject, proposal, reject. The five-reject rule is meant to stop it, but it's also an instant loss nobody sees coming, and new players don't understand why rejecting is risky.
4. **The assassin.** In Avalon, the loyal side can win three missions and still lose to one guess. The seer has to play half-blind so as not to be found, which many find frustrating, and the guess is one player deciding while everyone else watches.
5. **Rules overhead.** Avalon's role menu (seer, assassin, the seer's helper, the fake seer, the hidden traitor, the unknown traitor) is what slows the start. A lite game can't spend five minutes explaining roles.
6. **No information for the crew, all of it for the traitors.** The traitors know each other from the start, the loyal side knows nothing. That asymmetry is what makes the first rounds feel like guessing.

**How the big apps handle it.** ProAvalon and the BGA versions show a vote record per mission (who proposed, who went, who voted against), turn missions into a track of five tokens, and stage the mission cards one at a time. We copy the record and the staging (they solve a real problem: nobody remembers who voted what) and adapt them to portrait.

**Our two previous takes** (Bubble Arena, read only): Nội Gián (base game plus a "secret letter" that lets the leader read one player's side) and Nó Thần (the Avalon roles in the An Dương Vương legend). What worked and carries over: votes are final once cast; a missing vote counts as Aye (never let an absent player push a reject); no side colour anywhere except your own held card; bad news last on the flip; the "last ✓ shows" beat (§5b); a history strip on the phone. What we leave behind: the role menu and the last-chance guess (complaint 4), the letter mechanic (one player decides alone, it's our Nội Gián twist), and the five-reject loss (complaint 3).

## The lite cuts

| Complaint | The cut |
|---|---|
| Long talk, analysis paralysis | A **talk clock** on the captain's pick (lobby: 60 / 90 / 120 s / off, default 90). At zero, the watch the captain has marked so far is kept and the rest filled in. Votes and cards have short clocks of their own (20 s, 15 s). |
| The leader-vote loop, the five-reject loss | **The third call sails.** Each leg has at most three proposals; the third goes without a vote. No surprise loss, no endless loop, and voting Nay on the second call now has a visible cost ("the next captain sends whoever they like"). |
| The assassin, Avalon's role menu | **No special roles.** Two sides, one twist. No last-chance guess: three legs made is a win. |
| The random first mission; the crew knows nothing | **The whisper** (our twist, below): some of the crew start with one hard fact, so the first proposal has something to argue about. |
| Slow start | The deal is one card ("You are crew" / "You are a mutineer", plus your whisper or your fellow mutineers), one Got it, and the first captain is already picking. |

Kept from the genre: team sizes per table and leg, the two-cut leg at 7+ players, votes from everyone, strict majority sails, a tie is turned down, crew can only hold.

## The twist: the whisper
**At the deal, a set number of the crew each hear a whisper: two names, and exactly one of them is a mutineer; the other is crew.** "Linh or Erik is a mutineer. Not both." The number of whispers aboard is public (it depends on the table size), so everyone knows how many true whispers exist.
- **It fixes the dead opening.** The first proposal now has something to argue about: "I heard Linh or Erik, so neither of them goes until we know."
- **It gives quiet players something to say.** A whisper is a fact you hold, and sharing it (or keeping it) is a choice.
- **It's a bluff, not a seer.** Mutineers can claim a whisper too. Each mutineer gets a ready-made **cover** on the deal card (two crew names to claim as a whisper), so a new player can bluff without inventing one. Because the number of whispers is public, **too many claims means someone is lying**: "There are two whispers aboard and three of you heard one." That is the table moment.
- **It spreads the information.** Instead of one player who sees everything (and must hide it, then gets assassinated), a few people each hold one small, checkable fact. Nobody has to play half-blind.
- **It's tuned per table size**, like team sizes: 3 / 1 / 4 / 1 / 4 / 1 whispers at 5 / 6 / 7 / 8 / 9 / 10 players. The sim shows whispers move the crew's win rate from 37–49% (off) to 48–55% (on).
- **Theme:** voices below deck, a rumour passed in the galley.

The whispers can be turned off in the lobby (classic play).

## Theme
**A merchant brig on a five-night crossing, about 1800, North Atlantic.** Lanterns, rope, rain, a long dark sea. The captain's hat passes from sailor to sailor (it's a lite game: nobody is in charge for long). Each night a **watch** goes on deck; a cut rope means a sail lost, a course drifted, a night gone wrong. Make three nights and you see the harbour lights; lose three and the mutineers run up their own flag.

The sea and a ship are understood everywhere, a mutiny needs no explaining, and "Aye" and "Nay" make the vote feel like a deck, not a meeting.

**Our vocabulary on screen:** **crew**, **mutineer**, **captain** (the leader), **the watch** (the team), **leg** (the mission; "night" in flavour), **Aye / Nay** (the vote), **Hold / Cut** (the cards), **whisper**, **cover**, **the third call** (the forced proposal), **home port** (crew win), **Mutiny!** (mutineer win).

## Art direction
- **Mood:** hushed, salty, suspicious.
- **Style reference:** **Thomas Bewick's wood-engraved vignettes** (Newcastle, c. 1790–1820): white-line engraving on end-grain boxwood, small scenes that fade out into blank paper at the edges instead of sitting in a frame. Printed in black with **one spot colour** laid on as a second block, slightly misregistered. Dark but not heavy: the darkness is in the engraved night sea, and the paper does the breathing.
  - Why this and not a bold black woodcut: #10 (Bluff and call) is down as "ink and woodcut tavern". Two games side by side in heavy black woodcut would look like one game. Fine wood engraving with vignette edges gives us a clearly different signature: delicate, nocturnal, lots of paper.
- **Palette** (one ink, one paper, three accents; flat, no gradients):
  - lamp black `#1E1C1A` (the engraving itself);
  - bone paper `#EEE7D7` (the ground, and the white lines);
  - sea slate `#3F5B63` (water, night sky; the crew's quiet colour);
  - oxblood `#8C2B1F` (only for a cut: the frayed rope, the knife's shadow, the mutineers' flag at the end);
  - lantern brass `#B38B3F` (the captain's hat badge, the lantern, the home-port lights).
  - No pinks or purples (magenta keying, and they'd break the period). Side colours never appear on shared screens during play (Nội Gián's rule): oxblood shows up on the table only when a cut card turns.
- **Light:** one lantern, drawn the engraver's way: a pool of cut-away white lines around the flame, not a glow. Everything else is night, made of fine parallel lines. No glow, rim light, haze, particles or lens effects.
- **Empty space:** a lot. Every piece is a vignette that dissolves into paper on at least two sides; at least half of every card and the cover is plain paper. The TV table is a sheet of bone paper with a faint engraved horizon low down, nothing else; the faces sit on the paper.
- **Cover subject:** **a taut rope crossing the frame on a diagonal, a knife blade halfway through it, the cut strands fraying in oxblood.** Off-centre, cropped tight, a sliver of engraved night sea behind, the rest paper. No hands, no faces (no AI-hand risk; the rope tells the story). One subject, one colour moment.
- **Pieces to make:** the cover (16:9); two card faces, **Hold** (the rope in a clean knot, slate) and **Cut** (the frayed rope, oxblood); the deal-card heads, **Crew** (a sailor's knitted cap and coiled rope) and **Mutineer** (a knife in a belt, an oxblood rag); the **captain's hat** token (brass badge); a **lantern** for the whisper card; the **whisper** as a small vignette (two heads close together in the dark); the five-leg track as five small engraved nights along a dotted course, with **home port** lights at the end; the end vignettes, **home port** (harbour lights, brass) and **Mutiny!** (an oxblood flag at the masthead). Leg results (made / lost) are drawn in code as a knot or a cut on the track.
- **Shapes and line:** one engraving texture (fine parallel white lines) at one density on every piece; objects slightly heavy and simple; edges that fade, never outlined boxes.
- Generation follows docs/ART-RECIPE.md: a STYLE block from this section + RESTRAINT + MAGENTA (no WACKY: this is a quiet game). AI-tells check at phone size, especially the rope strands (no melted twists) and the knife (one blade, one edge).

## Rules as built
1. **Seats and sides.** 5–10 players. Mutineers 2 / 2 / 3 / 2 / 3 / 3 at 5 / 6 / 7 / 8 / 9 / 10 players; the rest are crew. Mutineers know each other.
2. **The deal.** Everyone looks at their card: side, plus fellow mutineers (mutineers), a whisper (some crew; see the twist), or a cover (mutineers, when whispers are on). Got it from everyone (a beat), or the clock (25 s).
3. **Pick.** The captain (first one random; the hat moves one seat after every proposal; players who left are skipped) taps faces for the watch: exactly the leg's size. Taps are **marks**, shown to everyone as they happen (the table argues over the live draft), then **Send the watch**. Talk clock at zero: marks kept, the rest filled for them, flagged "picked for you".
4. **Vote.** Everyone votes **Aye** or **Nay** at once, final once cast; a ✓ shows who has voted. At zero, a missing vote is Aye. Then a beat, and the votes turn over on every face. **More Ayes than Nays: the watch sails.** Otherwise (ties too) the hat moves and the next captain picks.
5. **The third call.** The third proposal of a leg sails without a vote.
6. **Sail.** Each member of the watch secretly plays **Hold** or **Cut**. Crew can only hold (the engine refuses a crew Cut; the UI should shake the card with no words, Nội Gián's rule, so nothing leaks over a shoulder). At zero, a missing card is Hold.
7. **Flip.** The cards turn one by one, holds first and cuts last (one hold sometimes after the first cut, so the last card isn't a given). **One cut loses the leg**; at 7+ players, **leg 4 needs two cuts**.
8. **The end.** Three legs made: **home port**, the crew win. Three legs lost: **Mutiny!**, the mutineers win. Every role and every whisper turns over. A player who left can't win, but their side can.

| Players | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|
| Mutineers | 2 | 2 | 3 | 2 | 3 | 3 |
| Whispers | 3 | 1 | 4 | 1 | 4 | 1 |
| Watch size, legs 1–5 | 2 3 3 2 3 | 2 3 4 4 4 | 2 2 3 3\* 4 | 4 4 5 6\* 6 | 3 4 4 4\* 5 | 3 4 5 5\* 5 |

\* needs two cuts to lose.

**Where we differ from the published numbers** (The Resistance's table, checked row by row in Nam Int pass 1; ours are tuned with the sim so both sides win about half the time with bots on both sides, inside the 40–62% band the test asserts). The shape of the rule is the same (five legs, first to three, a two-cut leg 4 at 7+); the numbers are ours at every size:

| Players | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|
| Resistance spies | 2 | 2 | 3 | 3 | 3 | 4 |
| Our mutineers | 2 | 2 | 3 | **2** | 3 | **3** |
| Resistance teams | 2 3 2 3 3 | 2 3 4 3 4 | 2 3 3 4\* 4 | 3 4 4 5\* 5 | 3 4 4 5\* 5 | 3 4 4 5\* 5 |
| Our watches | **2 3 3 2 3** | 2 3 4 **4** 4 | 2 **2** 3 **3**\* 4 | **4 4 5 6\* 6** | 3 4 4 **4\*** 5 | 3 4 **5** 5\* 5 |
| Our whispers (the second knob) | 3 | 1 | 4 | 1 | 4 | 1 |

- **5:** the short watch moves to leg 4 (2 3 3 2 3), so the middle of the game is the hard part; three whispers keep the crew level (52%).
- **8:** two mutineers, not three, on big watches (4 4 5 6\* 6): a mutineer is on almost every watch, and the two-cut leg 4 needs both of them aboard. One whisper (53%).
- **9:** a gentler leg 4 (4\*, not 5\*): the two-cut leg is easier to get both cuts onto, which balances the extra seat (48%).
- **10:** three mutineers, not four (four was 28% crew even with every crew member whispered), and the long run of five-seat watches starts at leg 3 (51%).
- **6, 7:** smaller watches than the published ones (6: leg 4 is 4; 7: legs 2 and 4 are 2 and 3\*), as in phase 1.

- **Whispers off at 5, 7 and 9:** without whispers the crew is blinder, so these sizes get their own watches: 5 sails 3 2 3 2 3 (2 3 3 2 3 left the crew on 37–38%), 7 sails 2 2 2 4 4 (2 2 3 3 4 left it on 44%), 9 sails 3 3 4 5 5 (3 4 4 4 5 sat on 41–45%). The sim asserts the 40–62% band for both settings at every size, on seeded games.

These are numbers in a table, so they cost nothing to explain; the lobby shows only the count of mutineers and whispers.

## Clocks (D12)
| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| deal | `DEAL_SEC` 25 s (clock on) | the **Got it** button (ring) | "Voyage starts" (`clock.deal`) | "Voyage starts" |
| pick | `talkSec` 60 / 90 / 120 / off (lobby; default 90) | the captain's **Send the watch** button; everyone else's wait slot | "Watch picked for you" (`clock.pick`) | "Linh · watch picked at zero" |
| vote | `VOTE_SEC` 20 s (clock on) | **Aye** (the default at zero) before I vote; the wait slot after | "Votes lock" (`clock.vote`) | "Votes lock · 4/7 in" |
| beat | `DONE_MS` 0.9 s | none | | |
| votes | `REVEAL_MS` 3.2 s | none (a moment to watch) | | |
| sail | `SAIL_SEC` 15 s (clock on) | **Hold** (the default) for the watch; the wait slot for the rest | "Cards lock" (`clock.sail`) | "Cards lock · 2/3 in" |
| flip | 1.3 s + 1 s a card + 2.6 s | none (a moment to watch) | | |

With the talk clock off, nothing is timed except the shows (votes reveal, flip); players who left are acted for at once.

## Strings (D13)
- `games/mutiny/strings.js` holds every string so far (86): name and blurb, roles and the deal card, the whisper and cover lines, the cards, status lines, buttons, clock labels (phone and TV), reveal stamps, end titles, highlights, the play-by-play, lobby options and the rules sheet (four lines).
- **The engine writes no text.** Log lines are `{ k: 'mutiny.log.<key>', p }`; roles, cards and stages are keys. Error strings returned by `act` stay English like the other engines (developer-facing).
- Plurals (`deal.mates`, `deal.count`, `whisper.count`, `flip.lost`, `log.start`, `log.sails`, `log.rejected`, `log.lost`, `log.timeup`, `hl.*`) use `{ one, other }`.
- Buttons are one word where possible (Aye, Nay, Hold, Cut, Got it) for the 40% growth rule; "Send the watch" is the longest.
- The sim loads the table and checks every log key the engine wrote in 1200 games exists, and that every value is a string or a one/other pair.

## Bots
- **Crew** reason over every way the mutineers could be seated (at most C(9,3) = 84 worlds), weighted by what they know: their own side, their whisper (exactly one of the two), each leg (a leg with k cuts had at least k mutineers on the watch; a mutineer on a watch cuts about 80% of the time) and, mildly, the vote record (mutineers back watches that carry them a little more often). A crew captain sends themselves plus the least suspicious faces. A crew voter says Aye when the watch is about as clean as the one they would send, more leniently on the second call (a Nay hands the next captain a watch with no vote).
- **Mutineers** blend in: they vote as a crew member would from the public record, except that they back a watch carrying enough mutineers, turn down clean watches when the crew is one leg from home, and say Nay on the second call when the next captain is a mutineer. As captain, they send themselves (plus a second mutineer when the leg needs two cuts) and the cleanest-looking crew. On a watch, mutineers share the work (the first ones on the watch list cut, the rest hold), lie low on the first leg now and then, and always cut when a leg decides the game.
- A player who times out gets the clock's default (Aye, Hold, or the bot's watch). A player who leaves keeps the seat; the hat skips them and the bots vote and play their card.

## Sim results (`node test/mutiny-sim.js`, all green, ~20 s)
- Seats 5–10 (4 and 11 refused); the deal at every size (mutineer counts, whisper counts, each whisper one mutineer + one crew and never yourself, covers of two crew).
- **Role privacy in `view()`** at deal, pick, vote, votes, sail and flip: for each crew member, swapping the roles of two other players (one crew, one mutineer) leaves their view byte-identical. Votes and cards of others are not in the view until they're public; the flip shows card kinds, never owners; spectators see nothing private; roles and whispers turn over only at the end.
- Every phase: deal (one ✓ each, the beat, the clock), pick (captain only, exact size, marks public, the hat moving one seat each proposal), vote (final, tie turned down, reveal, history), the third call, sail (members only, crew can only hold, hidden cards), flip (cuts last, the occasional hold after a cut, leg 4 needing two at 7+), all three endings.
- Timeouts (marks kept and filled, Aye, Hold), no-clock games, leavers (hat skips, bots act, leavers never win, one left ends it), host end, reserved message types.
- **1200 mixed bot games** (5–10 players, every clock option, a leaver in one game of seven, lazy players timing out): all end. Per game: 4.0 legs, 6.9 proposals, 2.9 turned down, 0.7 third calls.
- **Fairness (2000 seeded bot games per table size with whispers on, 1000 with them off, so every run gives the same numbers; the test asserts 40–62% for both):**

| Players | Crew | Mutineers | Crew, whispers off |
|---|---|---|---|
| 5 | 53% | 47% | 54% (watches 3 2 3 2 3) |
| 6 | 53% | 47% | 50% |
| 7 | 51% | 49% | 50% (watches 2 2 2 4 4) |
| 8 | 52% | 48% | 48% |
| 9 | 47% | 53% | 53% (watches 3 3 4 5 5) |
| 10 | 50% | 50% | 48% |

- **Length** (the sim now takes the median of 40 games; the old "about 13 minutes" was one random game, not a typical one): a 7-player game where each captain talks 45 s runs **9 minutes** at the median (4–12); if every captain uses the whole 90 s default, about **16 minutes** (6–25). Real tables fall between, so the pitch's 10–15 minutes holds.
- Caveat: bots don't talk, so they can't share or fake whispers. Human tables will use whispers more (shared claims help the crew; fake claims help the mutineers). Watch the first real games: if the crew wins too easily, drop a whisper at that size.

## Engine interface (for the UI phase)
- `require('games/mutiny/engine.js')(E)` / `window.Mutiny = make(window.Engine)`; the standard set: `start, again, act, tick, due, needed, botMove, kick, view`, plus `DEFAULTS` (`talkSec: 90, whispers: 1`), `OPTS_OK` (`talkSec: [60, 90, 120, 0]`, `whispers: [1, 0]`; numbers, because the shell's lobby options set numbers), `MUT`, `WHISPERS`, `SIZES`, `needOf`, the timing constants, and the bot helpers.
- Moves: `{ type: 'seen' }` (deal), `{ type: 'mark', team: [names] }` (captain, up to the size), `{ type: 'propose', team: [names] }` (captain, exactly the size), `{ type: 'vote', aye: bool }`, `{ type: 'card', cut: bool }`, `{ type: 'endgame' }` (host).
- Events: `deal`, `seen`, `pick` (leg, tries, captain, forced), `mark`, `proposed`, `forced`, `voted`, `votes` (ok, ayes, nays), `sail`, `played`, `flip` (leg, ok, cuts), `gameover` (side, winners, why).
- View: mine only: `role`, `mates`, `whisper`, `cover`, `myVote`, `myCard`, `seen`. The table: `players[]` (`captain`, `done`, `onTeam`, `vote` during the reveal, `role` only at the end), `stage`, `leg`, `sizes`, `needs`, `mutCount`, `whisperCount`, `tries`, `maxTries`, `forced`, `captain`, `size`, `marks`, `team`, `auto`, `made`, `lost`, `results` (legs: team, captain, cuts, need, ok, forced), `hist` (every proposal: leg, try, captain, team, ayes, nays, ok, forced), `reveal` (votes stage), `flip` (order, cuts, need, ok), the timing fields, and at the end `side`, `winners`, `why`, `roles`, `whispers`, `stats` (per player: `legs`, `cuts`, `picked`, `sharp`, `fooled`, `blind`).
- `games/mutiny/meta.js`: id `mutiny`, global `Mutiny`, ui `MutinyUI`, prefix `mu`, state `mu`, opts `muOpts`, players [5, 10], cap 10.

## Open UI questions (for the UI phase and Nam)
1. **Name:** Mutiny (proposed), Aye or Nay, or Rat Aboard? And is the theme (a brig, about 1800) and the art direction (Bewick wood engraving, one spot colour) right next to #10's tavern woodcut?
2. **The cover:** show mutineers a ready-made fake whisper on the deal card (proposed: it gets new players bluffing in seconds), or leave bluffing to them?
3. **Whisper count on screen:** where does "2 whispers aboard" live so the "too many claims" deduction works without a panel? Proposed: on the deal card for everyone, and as a small lantern count in the status strip.
4. **The deal card** holds side + mates or whisper or cover. Is it the held card from Nội Gián (press to see, always in the left slot), or shown once and then kept as a small chip in my zone? It must never show side colour to someone looking over a shoulder.
5. **Seats at 10 players on 390×650:** faces around an oval table with the captain's hat, the live marks, ✓ seals and vote tokens. Nó Thần's per-count seat bands are the reference; check they fit with the whisper lantern too.
6. **The history** (every proposal: captain, watch, Nays, result): a strip under the table like Nội Gián, folding older legs to "the watch that sailed + N turned down"? It's the most important information in the game (P1: no panel).
7. **The third call:** how loud? Proposed: the status line turns brass ("Third call: this watch sails, no vote") and the captain's button reads "Send the watch" with no vote stage after it; the TV shows the hat stamping the order.
8. **Crew tapping Cut:** the card shakes with no words, as in Nội Gián. Should the Cut card even be shown to crew? (Showing both on every phone keeps phones identical from across the table: proposed.)
9. **Juice:** a cut card turning is the impact moment (oxblood strands snapping, a rope-twang sound, a short shake); a made leg gets a calm knot-tightening; the end gets the full show (home port lights or the flag going up). Phones stay quiet when a TV is in the room, as in Nội Gián.
10. **The end screen:** roles turn over one by one (mutineers last, a stamp each), then the whispers ("Linh heard: Erik or Mai") and the timeline of legs, then highlights from `stats` (most trusted, sharpest knife, sharp eye, easy to fool, never caught).
11. **Sounds:** rope creak, a knife through rope, a ship's bell for each new leg, a gavel-like "Aye" stamp, rain under the talk clock (very low). They go into the sound kit with the UI.
12. **Shell:** the TV log needs to `t()` the `{ k, p }` entries (same open item as Picnic Pass). `log.propose` / `log.forced` carry `team` and `log.win.*` carry `names` as arrays; the UI turns them into faces.

## UI as built (phase 2)
Files: `games/mutiny/ui.js` (phone, TV, end, rules, events), `mutiny.css`, `art.js` (every drawing is code: an SVG sprite of engraved symbols plus the sea and the cover), `art/mutiny/make_cover.py` (renders `cover.webp` from `art.js`). Harness: `test/scenes/mutiny.js` (scenes `mu*`, recording `mutinyrec`), `test/rows/mutiny.mjs` (phone mu01–mu42, TV mu50–mu61).

Phone, top to bottom: the track (five leg medallions with team size, a ring for two-cut legs, three call pips, home port; knife + lantern counts; Rules), the status line, the table (seats on a rounded oval, me at the bottom; captain's hat, live marks as a slate ring, ✓ after the deal, Aye/Nay tokens at the reveal, leg dots under each name), the plate in the middle of the table (whatever the stage is about), the log of the last calls, my held card, then the shell's action slot.

### UI choices (the open questions, settled the player-friendly way)
Each one is a flag in `MutinyUI.CHOICE` or one small block in `ui.js`, so any can be changed.
1. **Name:** Mutiny kept. Bewick wood engraving: ink + one oxblood spot (slate for the crew's knot, brass for the third call) on bone paper.
2. **The cover:** shown to mutineers on the deal card (`CHOICE.cover`).
3. **Counts:** knife (mutineers) and lantern (whispers) counts always in the track (`CHOICE.countsInTrack`), and spelled out on the deal plate and the held card.
4. **The deal card:** the held card (`CHOICE.holdToSee`): press and hold the bar at the bottom; on a laptop a click opens it for 4 s (and any stage change closes it). Closed, it's a plain engraved card back. Open, both sides are the same size and the same ink (grey art, ink title; the whisper shows its two faces the way a mutineer's card shows the mates), so nothing reads across the table.
5. **Seats at 10 on 390×650:** fit without scroll (rounded-oval seats, smaller faces at 9–10).
6. **History:** leg dots under each name (`CHOICE.legDots`: hollow = not aboard, slate = aboard a made leg, oxblood diamond = aboard a lost leg) plus the log (`CHOICE.logSailed`): one row per sailed leg, kept all game, plus the latest turned-down call of the leg in hand. A row is the leg medallion with the call as pips, the captain, the watch, ✓ / ✗ / 3 (no vote), and the Nay faces. Tap the log for every call over the table. The TV log shows every call; the end screen shows who voted each leg through.
7. **Third call:** the status line underlined in brass ("Third call: this watch sails, no vote"; not a pill, which read as a button); the captain's plate says it once more; the vote stage is skipped. The call count lives in the plate only ("Call 2 of 3"); the track has no pips.
8. **Cut for crew:** both cards on every phone; a crew Cut shakes with no words (`CHOICE.showCut`). During the sail nobody sees who has played: no ✓, no names or count in the wait slot ("The cards go in face down" / "Card played"), no x/y on the TV plate, no tick per card; every card back on the plate looks the same.
9. **Juice:** new leg gong, hat knock, forced thump + slam, each flip card a flip sound, a cut a snap + thump + jolt of the table, made leg a chip, end a win or attack/shout. Phones stay quiet when a TV is in the room (`CHOICE.quietPhones`). The flip is staged (holds first, cuts last, then the stamp); the track and leg dots don't spoil it.
10. **End:** home port's lights come on one by one (a soft chime each), or the flag runs up the mast; roles turn over crew first, mutineers last with a stamp; each whisper on its row ("heard Erik or You"); the crossing, one row per leg: the captain, the watch and who said Aye, mutineers ringed in oxblood; the deciding line ("Decided on leg 4: 8 Ayes put Yusuf, Chloé on the watch"); highlights from `stats` (2 on a short phone).
11. **Sounds:** only the existing kit (no `app.js` edits); the rope/bell/knife sounds are a later job.
12. **TV log:** drawn by the UI from `hist` (faces, not the shell's text log).

## Pass 1 fixes (Nam Int, 6 Dec 2026)
- **A (privacy and the record):** #1 no per-seat ✓, names or count during the sail; #2 the open card is one size and one ink for both sides; #3 the log keeps every sailed leg (tap for all calls); #4 8–10 seats sit on a rectangle's edge on the phone (even spacing), 30 px faces at 9–10 on a short phone; #5 log rows can't overflow (✓ / ✗ icons, overlapping faces, the Nay label capped); #6 the rules' Close is ink on bone, the text clear of the scrollbar, long words wrap.
- **B:** #7 our own numbers (table above).
- **C (the show):** #8 the end's vote story, deciding line, lights and flag; #9 TV flip cards about 30 vh with the stamp across the plate, the log at 2.6 vh text and 4 vh faces in a wider column, leg dots 1.8 vh; #10 the cover redrawn (a broad sheath knife with a riveted wooden grip, its edge in the rope; four thick oxblood strands springing from each cut end; a black night sea in white-line engraving fading into the paper).
- **D (polish):** #11 the log's height is reserved from the deal and the status line has one height; #12 the newest call joins the log after the tally lands; #13 "You said Nay · 4 to go", "Card played", "Leg 4 next"; #14 the tally plain with a stamp, the result as an icon, the pips gone from the track; #15 brass underline instead of a pill; #16 a leg medallion with call pips instead of "3·1", the hat inside the row; #17 46 px faces at 5–7; #18 "You" in whisper text, overlapping faces on the crossing; #20 the laptop peek closes after 4 s and on any stage change; #21 a knitted watch cap, a plain card back; #22 unused strings deleted (`card.crewOnly` among them), a left seat says "left"; #23 the English lines applied, Mutiny kept; #24 the length figure (above).
- **Not done:** #19 (TV end: Back to room beside the plate) is the shell's own TV end bar (`style.css` `.tv-end-bar`: "the button to its left"), shared by every game; left for the shell.

## Pass 2 fixes (Nam Int, 6 Dec 2026)
- **N1:** Nay faces cap at 5 (4 + "+n"); sailed rows carry no mark, so a row can't outgrow its width.
- **N2:** the phone log's height is reserved for five rows from the deal; at four or five rows they go dense (18 px, 17 px on a short phone). Scene `muleg5` (10 players, legs 1–4 sailed, leg 5's first watch turned down) proves five rows fit at 650 and 760 (mu29, TV mu59). The TV log shows the 8 newest calls (what fits; 9 was a row too many, pass 3).
- **N3:** the crossing shows the smaller side of each vote (Nays when fewer, labelled), faces barely overlapping; the label never truncates.
- **N4–N12:** no ✓ on sailed log rows; the TV log at 5 vh faces in a 38 vw column; the TV votes stamp on one line; a readable disabled Send the watch; the end title no longer rotates into "You won"; end rows give the name priority over the stamp and ellipsise whispers; marked rings clear of names at 8–10 seats; whispers off at 5 tuned (above); "Yusuf and Chloé", "heard you or Erik".
- **N13:** the cover redrawn as white-line engraving: a black block cut with bone lines (sky tint, the night sea) breaking into the paper at its edges; the rope in white line, parting under a sheath knife that saws across it, the last strand stretched thin; the cut strands solid oxblood with frayed tips.

## Pass 3 fixes (Nam Int SHIP, 6 Dec 2026)
- **Q1:** the disabled Send the watch reads as dim bone on the dark fill (the shell's `.btn.timed:disabled` mixes the gold button's dark ink).
- **Q2:** end-row whispers wrap to a second line instead of losing the second name.
- **Q3:** a unanimous leg says "All Aye" in quiet text, not a black "Nay 0" chip. **Q4:** crossing rings no longer clipped. **Q6:** highlights join with "and". **Q8:** the TV log keeps the 8 newest calls.
- **Q7 cover:** the cut strands are bundles of oxblood fibres splaying from the cut (frayed rope, not tubes); the black block is laid in horizontal strokes, crisp on the top and right and breaking up into the paper on the left and bottom.
- **Q9:** the sim's fairness games are seeded (same numbers every run); whispers off gets its own watches at 7 (2 2 2 4 4) and 9 (3 3 4 5 5) as well as 5.
- **Q10:** the TV flip's cards and stamp sit inside the oval, clear of the seats.
- Open: Q5 (top seats close to the status line at 8–10), Q11 (the third call looks like any pick for its captain).

## Sources (research)
- [The Resistance (Wikipedia)](https://en.wikipedia.org/wiki/The_Resistance_(game)): rules, team sizes, the five-reject rule.
- [Avalon tips (boardgaming.com)](https://boardgaming.com/gametips/the-resistance-avalon): players on random early teams and how the assassin reads them.
- [Resistance and Avalon strategy (Mark My Words)](https://markmywords.substack.com/p/resistance-and-avalon-strategy-analysis): why approving info-less early teams only helps the spies; the first proposals are often all turned down.
- [Avalon review (board-game.co.uk)](https://board-game.co.uk/the-resistance-avalon-review) and [Zatu review](https://zatu.com/en-us/blogs/reviews/the-resistance-avalon-review): what players love (no elimination, debate) and find heavy (the roles, long talk).
- [Training an assassin AI for Avalon (arXiv 2209.09331)](https://arxiv.org/abs/2209.09331) and [Avalon game statistics (UCL)](https://www.homepages.ucl.ac.uk/~ucacyna/fun/avalonstats.pdf): how much the assassination decides games.
- Bubble Arena (read only): docs/NOIGIAN.md, docs/NOTHAN.md, games/nothan/engine.js.
