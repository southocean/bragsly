# Fleeced (`fleeced`)

Game #20 on the roster (docs/ROSTER.md): **a narrated village of wolves**, lite. Built from the mechanics of Mafia (Dimitry
Davidoff, 1986) and its descendants; every name, word, rule text, number and picture is ours. 5–12 players, about 10–15
minutes, under a minute to start. **The app is the narrator:** nobody sits out to moderate. Night choices happen in secret
on the phones, on screens that look the same whatever your role; the day talk happens in the room; the vote happens on the
phones; the big screen is the narrator's stage.

**Pitch:** a moonlit meadow and a nervous flock. A few of the sheep are wolves in sheep's clothing. Every night everyone
chooses a face on their phone: the wolves take theirs, the Sheepdog sniffs theirs, and the sheep stand beside theirs; enough
sheep beside the wolves' choice and the flock **huddles** them safe. Every day the meadow argues and votes someone off. The
taken drift up and become **clouds**: they keep talking, and their shadow puts an extra vote on a face.

**Brag hook:** "I saved the Sheepdog in a huddle and you still voted me off."

## Name

| Option | For | Against |
|---|---|---|
| **Fleeced** (pick) | One word, a pun that says the whole game (sheep, wool, and being swindled); ends nicely on the wolves' win screen ("Fleeced!"); easy in every accent | A common word. A 2007 Wallace & Gromit family board game was called "Fleeced!" (sheep rustling, 2–6 players, not a party or deduction game, long out of print): no clash in our space, but worth a note for Nam |
| Wool Over | "Pulling the wool over their eyes"; no hits as a game name | Reads oddly without the rest of the idiom |
| Counting Sheep | Night, sleep, sheep | Sounds like a sleep app; hides the wolves |

Web check (6 Dec 2026): no well-known party or social-deduction game is called Fleeced; the sheep-and-wolf deduction games
out there are "Wooolf!!" (a small 2020s card game) and itch.io projects called "Wolf in Sheep's Clothing". We avoid
"Werewolf", "Mafia", "One Night" and every standard role name. Id `fleeced` (state `s.fc`, options `s.fcOpts`, prefix `fc`).

## Research notes

**The genre.** Mafia (1986) gave the shape: an informed minority kills at night, an uninformed majority votes by day.
Werewolf (Andrew Plotkin's 1997 retheme) added the moon and the seer; Les Loups-garous de Thiercelieux (2001) and Ultimate
Werewolf (2008) piled on roles; One Night Ultimate Werewolf (2014) cut the game to one night and one vote so nobody sits
out; Town of Salem (2014) moved it online with last wills and a dead chat; Blood on the Clocktower (2022) lets the dead keep
talking and keep one vote. Bubble Arena's Ma Sói (read only, mechanics only) has a human narrator with the app as script,
plus an online mode where the app narrates and the night is one stage where each role acts on its own phone at once.

**What makes it fun**
- The morning: the narrator's story, the name, and the card turning over.
- Accusing, defending, and the vote that lands on the wrong person.
- Being the wolf: voting with the flock against your own packmate to look clean.
- Hard facts from soft people: the seer's claim, the vote record, who defended whom.

**What players complain about** (reviews, forum threads, strategy write-ups; sources at the end)
1. **Elimination.** The first player killed sits out the rest of the game, often after one minute. The most common complaint.
2. **Someone has to moderate.** The best social player spends the night as a narrator instead of playing.
3. **Night noise.** Eyes-closed nights leak: rustling, a chair creaking, the narrator looking at someone. Players argue over
   "I heard you move".
4. **The random first day.** Nobody knows anything; the first lynch is a coin flip and quiet players get voted.
5. **Long games and role menus.** A table of twelve with eight special roles takes an hour and a page of rules.
6. **The seer's dilemma.** One player holds all the information and gets killed the moment they share it.

**How the apps solve it.** Werewolf apps (Wolvesville, Werewolf Online) give every role a private night screen, keep the
dead in a ghost chat, and keep a vote record. We copy the private night screen (it solves complaints 2 and 3) and the vote
record (nobody remembers who voted for whom), and adapt them to one room: everyone is on their phone at night, so nobody has
to close their eyes, and the screens must be identical so a glance across the room says nothing.

## The lite cuts

| Complaint | The cut |
|---|---|
| Elimination | **Clouds.** The taken keep talking (they only lose their day vote), and every night they cast a **shadow**: one extra vote against a face. Nobody sits idle: every phone, dead or alive, has a choice every night and something to watch every day. |
| Someone has to moderate | **The app narrates.** The big screen is the stage (the narrator's lines, the cards turning over, the clock); without one, every phone shows the same lines. |
| Night noise | **Everyone chooses at night.** Wolves, the Sheepdog, sheep and clouds all tap a face and press Choose on the same screen. Nobody closes their eyes; nobody has a reason to be the only one busy. |
| The random first day | **The Sheepdog sniffs on night 1**, and **the huddle** gives the flock a decision of its own every night ("who do we stand beside?"), so there is something to argue about from the first morning. |
| Long games, role menus | Four cards: Wolf, Sheepdog, Sheep, Black Sheep (from 7, can be turned off). Talk clock 90 s by default. Most games end in three or four nights. |
| The seer's dilemma | The huddle lets the flock protect a Sheepdog who comes out, but **never the same sheep two nights running**, so the wolves still have a window. |

Kept from the genre: wolves know each other, the day vote, the chased-off card turning over, the two win conditions.

## The twist: the huddle
**Every sheep's night choice is a place to stand.** If the pack chooses a sheep and enough of the flock chose to stand
beside that sheep, the wolves find the flock huddled close and take nobody. It can't save the same sheep two nights running.
- It gives plain sheep a real choice every night (in the genre, villagers just sleep).
- It turns the day into planning: "everyone stand beside Mia tonight" is a plan the wolves also hear.
- It keeps the screens honest: a sheep's tap matters, so a sheep taps with the same care as a wolf.
- How many it takes is a number in the table (one at 5, 8 and 11 players, two elsewhere), tuned with the sim.

## Theme
**A moonlit hillside meadow, any year, anywhere with sheep:** stone walls, a big moon, a sheepdog, wool everywhere. The idiom
"a wolf in sheep's clothing" is understood in every European language and most others; no culture-bound premise. The narrator
is a warm, slightly dramatic voice ("The meadow sleeps.", "In the night, the wolves took Erik.").

**Our vocabulary on screen:** the **flock** (the good side), **sheep**, **wolf / wolves**, the **Sheepdog** (sniffs), the
**Black Sheep**, **night** and **day**, **Choose** (the night tap), **stand beside**, the **huddle**, **taken** (killed at
night), **clouds** (the taken), the **shadow** (the clouds' extra vote), **chased off the meadow** (voted out), **Fleeced!**
(the wolves' win), **the flock is safe** (the flock's win).

## Art direction
- **Mood:** cosy, moonlit, suspicious.
- **Style reference:** **cut-paper collage, after Leo Lionni's picture books (Swimmy, Frederick) and Matisse's late
  papiers découpés.** Flat shapes cut with scissors, slightly irregular edges, no outlines, each colour a sheet of paper laid
  on another with a tiny hard offset shadow. The fun comes from the shapes (a sheep is a fat white cloud with four sticks and
  a face; a wolf in disguise is the same cloud with a grey tail and one pointed ear sticking out).
  - Why this: the roster's neighbours are a Bewick engraving (Mutiny), a spy dossier (Fox & Owl), Venetian masks, a cabaret
    poster, a quiet ink studio. Big flat white wool shapes on a deep indigo night are none of those, and read at 300 px.
- **Palette** (flat, matte, no gradients):
  - night indigo `#1D2540` (the night sky, the night phone);
  - wool `#F2EDE2` (sheep, the day paper, text at night);
  - moss `#4E6A3B` (the meadow, the day's hills);
  - moon ochre `#E2B54A` (the moon, the sun, my choice, the primary button glow);
  - wolf grey `#6E7079` (wolves' tails and ears, clouds);
  - berry `#A8402E`, only for a taking (the claw marks) and the stamp on a chased-off wolf.
- **Light:** one flat moon disc at night, one flat sun by day; no glow, no rays, no haze, no particles.
- **Empty space:** most of the night is plain indigo sky. The meadow is one low hill line. Seats sit on the paper with room.
- **Cover subject:** **a line of fat white sheep walking right along a dark hill at night, under a huge cropped moon; the
  third sheep has a grey wolf's tail and one pointed ear poking out.** Off-centre, no text, no faces turned to camera, one
  joke. Indigo, wool, moss, ochre, one grey.
- **Pieces, all drawn in code (SVG/CSS):** the sheep (wool cloud + legs + face), the wolf-in-wool (same with tail and ear),
  the Sheepdog (a collie head), the Black Sheep (the same sheep, indigo-black wool), the cloud (a taken sheep, grey-blue
  wool, closed eyes), the moon and sun, the hill line, three claw marks (berry), the huddle (three wool puffs), the cover.
- **Shapes and line:** one scissor-edge (a slightly wobbly path) on every shape, the same small offset shadow everywhere,
  no outlines, no gloss.

## Rules as built
1. **Seats and cards.** 5–12 players. One shuffled card each: wolves (they know each other), the Sheepdog (two at 9, 11 and 12), the
   Black Sheep (from 7, lobby on/off), the rest sheep.
2. **The deal.** Everyone holds their card to look; Got it from everyone (a beat), or the clock (25 s).
3. **Night.** Everyone in the room chooses one face (never themselves) and presses Choose, on the same screen.
   - **Wolves:** the pack takes the face most wolves chose (a split is settled at random). A wolf can't choose a packmate (the
     tap shakes, no words). A pack that chooses nobody takes nobody.
   - **Sheepdog:** sniffs their choice: "wolf" or "sheep" on their card (the Black Sheep sniffs as a sheep).
   - **Sheep and the Black Sheep:** stand beside their choice. **The huddle:** if enough of the flock stand beside the pack's
     choice (the table below), nobody is taken; never the same sheep two nights in a row.
   - **Clouds** (the taken and the chased off): cast their shadow on a living face. The face most clouds chose (a clear lead)
     carries one extra vote at the next vote.
   - The night ends when everyone in the room has chosen, clouds included (a beat), or at the clock (30 s): a missing choice
     is no choice. Once the living are done, the clouds get 8 s more at most; the night never ends before 12 s, so the end
     never shows who chose last (pass 1).
4. **Dawn.** The narrator tells it: who was taken and their card, or who the flock huddled, or a quiet night; then the shadow.
5. **Talk.** The room talks. Anyone alive taps **Vote now**; more than half ready, or the talk clock (60 / 90 / 120 / 180 s
   / off; default 90), starts the vote.
6. **Vote.** Everyone alive votes for a face at once (hidden until all are in; a missing vote is no vote). The face with the
   most votes, at least 2, the shadow counting as one, is chased off and their card turns over. A tie, or fewer than 2,
   chases nobody.
7. **The end.** The flock wins when no wolf is left; the wolves win when they are as many as everyone else alive. The Black
   Sheep wins **as well** if the flock ever votes them off (the game goes on). Every card and every night's choices turn
   over at the end. A player who leaves wanders off (out, card turned over) and can't win; their side still can.

| Players | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|
| Wolves | 1 | 1 | 1 | 2 | 2 | 2 | 3 | 3 |
| Sheepdogs | 1 | 1 | 1 | 1 | 2 | 1 | 2 | 2 |
| Black Sheep (option) | – | – | 1 | 1 | 1 | 1 | 1 | 1 |
| Huddle (flock beside to save) | 1 | 2 | 2 | 1 | 2 | 2 | 1 | 2 |

**Distance (the numbers are ours).** The shape of the rule is the genre's (a minority kills, the majority votes). The table
above is not a published one: Ultimate Werewolf's starter counts put 2 wolves at 7 and 3 from 10, Mafia's usual third is 2 at
6–8 and 3–4 at 9–12; we run one wolf up to 7 and two up to 10, balanced by our own knobs (the huddle size and a second
Sheepdog at 11), and the vote needs at least 2 with the shadow counting as one. Our roles are four cards with our own names
and powers: no seer that learns roles (the Sheepdog only learns wolf or sheep), no doctor (the huddle is the whole flock's
power), no witch, hunter, cupid or mayor. The Black Sheep is the genre's "wants to be voted out" role, but wins alongside
whoever wins, not instead of them.

## Clocks (D12)
| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| deal | `DEAL_SEC` 25 s | **Got it** (ring) | "Night falls" | "Night falls" |
| night | `NIGHT_SEC` 30 s; never under `MIN_NIGHT_MS` 12 s; once the living are done the clouds get `CLOUD_GRACE_MS` 8 s | **Choose** (ring; at zero the phone presses it if a face is picked) | "Dawn breaks" | "Dawn breaks" (no count: a slow phone is a tell) |
| dawn | `DAWN_MS` 8.5 s | none (a moment to watch) | | |
| talk | `talkSec` 60 / 90 / 120 / 180 / off | **Vote now** (ring); clouds: the wait slot | "Vote starts" | "Vote starts · 3/7 ready" |
| vote | `VOTE_SEC` 25 s | **Vote** (ring; pressed at zero if a face is picked); after: the wait slot | "Votes lock" | "Votes lock · 4/7 in" |
| verdict | `VERDICT_MS` 7 s | none (a moment to watch) | | |

The lobby's "Off" switches off the talk clock only: the deal, the night and the vote are always timed, so one idle phone
never stalls the table (pass 1).

## Keeping the night screens identical (privacy)
- One night screen for everyone in the room, wolf, Sheepdog, sheep, Black Sheep or cloud: the same status ("Night 2 ·
  everyone chooses"), the same narrator line, the same grid of faces, the same gold Choose button, the same wait slot
  after ("Chosen. The night goes on"). What a choice *means* is on the card, which is private.
- No ✓ on any face at night, no count of who has chosen, on the phone or the TV: a slow phone is a tell.
- The wolves' live choices ("Erik wants Mia") and the Sheepdog's results live only inside the held card. The held card is one
  fixed size and one ink for every role: every card wears the same fleece (wolves in sheep's clothing), faces on it are in
  grey, and only the words differ, so a glance at an open card across the room says little. Every role's card has the same
  layout line for line: a two-line goal, a two-line night line and exactly three one-line ruled rows (the wolf's pack and
  the pack's pick, the Sheepdog's last two sniffs, flavour lines for the sheep and the Black Sheep, then everyone's own
  choice), so the number of lines is no tell either.
- Every card has a night line ("Tonight: not chosen yet", then "Tonight you chose Lukas"), so everyone has a reason to hold
  the card at night, not only the wolves.
- At dawn every card has a new line (your choice last night, your sniff, the pack's choice), so everyone has a reason to peek.
- A packmate's face does nothing for a wolf, exactly like your own face does nothing for anyone: no wolf-only shake or buzz.
- The night never ends sooner than 12 s, so a fast end doesn't show who chose last.
- The engine view (`view()`) carries only the viewer's own role, choices and results; the sim swaps two other players'
  roles and checks a sheep's view is byte-identical at every stage, and checks that another player's choice never changes it.

## UI as built
- **Phone (D11 zones):** the top strip (moon or sun, "2 wolves left · 7 on the meadow", Rules) · the status line · the
  narrator's line · the meadow (every face on a cut-paper sheep, three across up to 9 players, four from 10; tap a face at
  night and at the vote) · the record strip (a chip per night and day; tap for every vote) · my card (hold to see it; a
  click opens it for 4 s on a laptop) · the button row ([💬] [Choose ◔]). While no face is picked the button reads "Tap a
  face" (disabled); at zero the clock presses it for you if a face is picked.
- **The narrator in beats (pass 1):** dawn is "Dawn breaks over the meadow…" → "The flock counts heads…" → the name with the
  claw (2.2 s) → the card turns over (3.4 s) → the shadow. The verdict is "The votes turn over…" → the counts and the voters'
  faces under each face (1.2 s) → the name and the stamp (2.4 s) → the card. Lines fade in turn in one box, driven by
  negative animation delays from `stageAgo`, so a re-render never restarts them. The TV adds a second line ("Lukas was a
  sheep. The clouds' shadow falls on Noah.").
- **Clouds:** a taken face turns grey with its card shown; the shadowed face wears a cloud and dims; +1 shows in the count.
- **TV:** the sky (moon drifting at night, sun by day) over the hill; the status and the narrator large; the meadow with
  names on wool pills; the record in a 24vw column (the last three rounds, every vote); the clock plate (no count at night).
  At night the sheep doze (a slow breath, staggered by seat, never by choices).
- **The end:** the end art and title, the Black Sheep line, you won / lost; "Who was who" turning over sheep first, wolves
  last with a stamp; "The nights and days": per round the night (taken / huddled / quiet, the Sheepdog's sniffs) and the day
  (who went off, with the count), and a second line that turns the night's choices over (the pack → its choice, and who
  stood beside them); highlights. Back to room and Play again pinned at the bottom.
- **Sound:** the night gong, the claw (attack + shake on the taken phone), the huddle (saved), a quiet night (turn), the
  verdict (flip, then thump + poppers for a wolf, thump + miss for a sheep, boing + laugh for the Black Sheep, blocked for a
  tie), the end (win / attack). Phones stay quiet when a TV is in the room, except for your own moves and a hit on you.

## Nam Int passes
- **Pass 1** (admin/qa/fleeced-pass1.md): no P0. Fixed:
  - the held card shows the same fleece for every card, with faces in grey, and a night line for every role;
  - a packmate's face no longer gives a wolf-only shake or buzz;
  - the night waits for clouds (8 s grace once the living are done) and lasts at least 12 s;
  - the deal, night and vote clocks are always on;
  - the narrator's dawn and verdict beats, with the name last;
  - voters' faces under each face at the verdict;
  - the TV's second line;
  - the end's night-by-night line;
  - bigger meadow tiles with the wool showing;
  - record chips as icons;
  - the top strip in words;
  - a narrower TV record and names on wool pills over the hill;
  - the night TV breathes;
  - a bigger shadow, mentioned at dawn;
  - shorter cloud wait copy, lower-case roles in sentences, "Black Sheep" everywhere;
  - the rules' night paragraph split per card;
  - the log plural and the engine header.
- **Pass 2** (admin/qa/fleeced-pass2.md): no P0; 14 of pass 1's 20 fixed, 6 partly. Fixed:
  - a fresh face greys, and the head count drops, only when the narrator says the name (CSS on the same delays);
  - every animation delay comes from the stage clock frozen at the first draw, so a re-render (holding the card,
    another phone's Play again) never pulls the beats forward;
  - the end's story rows at 650 no longer overlap;
  - the held card keeps one block of lines for every role;
  - the 12 s minimum night keeps the night clock on "All in";
  - the TV has no empty record slab before the first record, one sky, and the role on the day's voted-off face;
  - the rules give one line per card;
  - the `chose` event no longer says who;
  - wolf record chips on berry;
  - the doc's night rule.
- **Pass 3** (admin/qa/fleeced-pass3.md): NOT YET, on one slipped edit. Fixed:
  - the record overlay crashed (a stray variable in `fullRecord`);
  - the TV record showed the voted-off role before the name;
  - a fresh face's fleece faded and its tile shifted before the name;
  - the end story now uses icons with full names;
  - the end fills a tall phone (the frame's `flex: none` had held it at content height).

  Left as P2:
  - the open card's inner rows still differ by role (same size, fleece and ink): fixed after pass 3, every role now
    shows the same three ruled rows;
  - the TV end still has a band.

## Strings (D13)
`games/fleeced/strings.js` holds every string: name and blurb, the four cards and their lines, the narrator's lines, status
lines, buttons, clock labels (phone and TV), stamps, wait lines, the record, the end, highlights, the play-by-play, lobby
options and the rules sheet. The engine writes no text (log lines are `{ k, p }`); plurals use `{ one, other }`.

## Bots
Bots can't talk, so the sim gives them a stand-in for table talk (`g.bot.claims`, never in a view): a Sheepdog who found a
wolf speaks up now and then; a wolf may answer with a false claim; the flock trusts a lone claim and picks one when two
contradict. Sheep read the vote record (who voted a sheep off is suspect, who voted a wolf off is cleared) and stand beside
a claimed Sheepdog; wolves follow the pack's first choice and go for a claimed Sheepdog; clouds shade a claimed wolf (or, for
wolf clouds, a sheep).

## Sim results (`node test/fleeced-sim.js`, all green, about 5 s)
- Seats 5–12 (4 and 13 refused); the deal at every size and both Black Sheep settings.
- **Privacy:** at deal, night, dawn, talk, vote and verdict a sheep's view is byte-identical when two other players' roles
  swap; another player's night choice or vote never changes it; the pack sees the pack, the Sheepdog its sniffs; cards turn
  over only on leaving the meadow, everything at the end; the TV (spectator) view has no role.
- Every rule above: one choice each, never yourself, no packmates, the split pack, the huddle and its two-nights rule, the
  quiet night, the shadow (and the clouds' 8 s grace, never under a 12 s night), clouds can't vote, the vote and its ties and
  minimum, Vote now from more than half, every ending (with the Black Sheep winning alongside), the host, leavers, no-clock
  games, reserved message types, every log key in strings.js.
- **1600 mixed bot games** (5–12 players, every clock, Black Sheep on and off, a leaver in one game of nine, lazy players
  timing out): all end; 3.1 nights a game, 0.9 huddle saves, 0.9 shadows.
- **Fairness** (1500 seeded bot games per size, the test asserts 40–62% for the flock with the Black Sheep on and off):

| Players | Flock | Wolves | Black Sheep voted off | Flock, Black Sheep off | Nights |
|---|---|---|---|---|---|
| 5 | 56% | 44% | – | – | 2.0 |
| 6 | 59% | 41% | – | – | 2.1 |
| 7 | 60% | 40% | 21% | 62% | 2.5 |
| 8 | 52% | 48% | 24% | 50% | 3.2 |
| 9 | 53% | 47% | 20% | 56% | 3.3 |
| 10 | 56% | 44% | 23% | 56% | 3.7 |
| 11 | 55% | 45% | 22% | 57% | 4.4 |
| 12 | 51% | 49% | 20% | 54% | 4.3 |

9 and 12 players first measured 42% and 45% for the flock with one Sheepdog; a second Sheepdog at both brings them to 53%
and 51%.

- **Length:** 8 players with 60 s of real talk a day run 5 minutes at the median (4–10) with bots; a table that uses the
  90 s default every day and takes its time at night lands at 8–12 minutes, inside the 15-minute brief.
- Caveat: bots can't talk, so claims and huddle plans are modelled. Watch the first real tables: if the flock wins too
  easily, raise the huddle at that size.

## Engine interface (for the UI)
- `require('games/fleeced/engine.js')(E)` / `window.Fleeced`; the standard set `start, again, act, tick, due, needed,
  botMove, kick, view`, plus `DEFAULTS` (`talkSec: 90, black: 1`), `OPTS_OK`, `WOLVES`, `DOGS`, `HUDDLE`, `BLACK_FROM`, the
  timing constants.
- Moves: `{ type: 'seen' }`, `{ type: 'choose', target }` (night, alive or cloud), `{ type: 'ready' }` (talk),
  `{ type: 'vote', target }`, `{ type: 'endgame' }` (host).
- Events: `deal`, `seen`, `night`, `chose` (never drawn), `dawn` (taken, role, saved, shadow), `talk`, `ready`, `vote`,
  `voted`, `verdict` (out, role, tie), `left`, `gameover`.
- View, mine only: `role`, `alive`, `mates` (wolves), `packPicks` (wolves, at night), `sniffs` (Sheepdog), `myPick`, `myVote`,
  `myReady`, `lastPick`, `seen`. The table: `players[]` (`alive`, `out`, `done`, `role` once turned over), `stage`, `round`,
  `wolfCount`, `dogCount`, `black`, `huddleNeed`, `lastHuddle`, `shadow`, `readyCount`, `livingCount`, `dawn`, `verdict`,
  `nights`, `days` (votes, tally, out), timing fields; at the end `side`, `blackWon`, `winners`, `roles`, `story` (every
  night's choices), `allSniffs`, `stats`.

## Sources (research)
- [Mafia (party game), Wikipedia](https://en.wikipedia.org/wiki/Mafia_(party_game)): origin, the day/night shape, the moderator.
- [The Werewolves of Millers Hollow, Wikipedia](https://en.wikipedia.org/wiki/The_Werewolves_of_Millers_Hollow) and [Ultimate Werewolf (BGG)](https://boardgamegeek.com/boardgame/38159/ultimate-werewolf-ultimate-edition): roles and table counts.
- [One Night Ultimate Werewolf review (Wargamer)](https://www.wargamer.com/one-night-ultimate-werewolf/review): no elimination, one night.
- [Blood on the Clocktower (BGG)](https://boardgamegeek.com/boardgame/240980/blood-on-the-clocktower): the dead keep talking and keep one vote.
- [My top 5 social deduction games (Zatu)](https://zatu.com/blogs/features/my-top-5-favourite-social-deduction-games): what players love and complain about.
- Bubble Arena (read only): docs/MASOI.md (the online mode: the night as one stage on every phone).
