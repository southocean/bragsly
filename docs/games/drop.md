# Fox & Owl (`drop`)

**Renamed 6 Dec 2026:** was "Dead Drop". "Dead Drop" is a published 2015 spy card game in the same space and "[Redacted]" a 2014
word party game, so both are out. Fox & Owl names the two rings; the dossier art carries the spy mood. The id `drop`, its
folders, the `dd` prefix and the code globals (`DeadDrop`, `DeadDropUI`, `DeadDropWords`, `DeadDropArt`) stay as they are.

Game #16 on the roster (docs/ROSTER.md): **team word clue**, lite. Built from the mechanics of Codenames (2015); every name,
word, rule text and picture is ours. 4–10 players in two rings, about 12–15 minutes, under a minute to start.

Phase 1 (6 Dec 2026): research, this doc, `games/drop/words.js`, `engine.js`, `strings.js`, `test/drop-sim.js` (all green).
Phase 2 (same day): the UI, the art in code, scenes and shot rows (see "UI as built").

**Pitch:** two rival spy rings work the same table of twenty typed index cards. Each ring's **handler** knows which cards are
its seven **drops**. Both handlers write a one-word clue **at the same time**; then each ring's agents argue, pin a card and
open it. A drop: keep going. A **blank**: the turn ends. The other ring's drop: you just helped them. The **burn**: your ring
is blown and loses on the spot.

**Brag hook:** "I said BANK for three and they opened the river, the money and the park bench."

## Name

| Option | For | Against |
|---|---|---|
| Dead Drop (first pick, dropped) | The real spy term for a hidden handover point, and exactly what the cards are: places where your ring left something. Two short, punchy words with a beat ("Dead Drop!"), easy in any accent, a good cover title. Says spy without saying the famous game. | A known term, so other products use it (a 2015 spy card game is called Dead Drop: only names of the famous game in our genre are off limits, but Nam should know). "Dead" is mildly grim (it's the term; nobody dies). |
| **Fox & Owl** (pick, 6 Dec) | Names the two rings: friendly, visual, international; a lovely end line ("Owl wins") | Says nothing about clues or spies; sounds like a children's book |
| Redacted (out: a 2014 word party game) | Names the blanks (a black bar over the word); sharp, one word | Less known to non-native speakers; reads like a puzzle about censorship |

Id `drop` (state `s.dd`, options `s.ddOpts`, prefix `dd`, globals `DeadDrop` / `DeadDropUI` / `DeadDropWords` / `DeadDropArt`).

## Research

**The genre.** One clue, read my mind (docs/GAME-MOTIFS.md): Password (TV, 1961) and Dixit (2008) gave the clue-giver who
has to land a mind on a target. Codenames (Vlaada Chvátil, 2015) made it a team race on a word grid: two spymasters see a key
card, give one word plus a number, their teammates touch words; the other team's words, bystanders and one assassin are the
traps. Its descendants: Codenames Pictures and Duet (co-op), Decrypto (2018: intercept the other team's code), Just One
(2018), So Clover! (2021). Bubble Arena's Mật Mã (read only, mechanics) took Codenames almost as is (5 × 5, 9/8/7/1).

**What makes it fun**
- **The clue that links three things nobody else would link.** The whole room groans or cheers at a good one.
- **Thinking out loud.** The agents' argument is the show; the handler has to sit and watch them get it wrong.
- **Near misses and gifts.** Opening the other team's word is funny; the assassin is a delicious fear.
- **Short rules, deep play:** anyone can play in a minute, and good clue-givers get visibly better.

**What players complain about** (reviews and forums; sources at the end)
1. **Spymaster downtime.** The clue-giver thinks for minutes while everyone waits, especially the other team; the official
   sand timer is optional and mostly unused. Reviewers name this as the main flaw.
2. **Analysis paralysis and pressure on the spymaster.** Long thinking kills the momentum; new spymasters freeze.
3. **The assassin.** It can end a game early on one slip; some say it makes spymasters too careful.
4. **Uneven teams and quiet players.** One loud guesser takes over; a team of two means one guesser alone.
5. **Clue disputes.** "Is SNOWMEN allowed when SNOWMAN is on the table?" Rules arguments at the table.
6. **The first team's edge**, fixed by giving them one more word (9 vs 8), which feels arbitrary to new players.
7. **Length:** 25 words is a long game when the clues are slow.

**How the apps handle it.** The official online version and fan sites show the clue log, let teammates mark a card before
someone touches it, and colour revealed cards. We copy the pins (they solve a real problem: who wants which card, seen on the
table) and the clue log, adapted to portrait: two columns, one per ring.

## The lite cuts

| Complaint | The cut |
|---|---|
| Spymaster downtime | **The dispatch (our twist):** both handlers write at the same time, on a clock (lobby: 60 / 90 / 120 s / off, default 90). Nobody waits for the other handler, ever. At zero a clue is written for a late handler (flagged). |
| Clue disputes | The phone checks the clue: one word, letters only, not a word on the table or one that starts like it (SNOW for SNOWMAN, SNOWMEN for SNOWMAN). The handler sees why before sending. |
| First team's edge (9 vs 8) | **Equal rings (7 + 7)** and the guessing order **alternates every round**. Fairness by the sim: 50–53% for the ring that guesses first. |
| Length | **20 cards in a 4 × 5 grid** (portrait: four words fit across a phone), 6 rounds on average. |
| Slow start | One brief card ("Fox ring · handler Erik"), Got it, and the handlers already see the key while the others read. Rings and handlers are dealt; anyone can switch ring or take the handler's seat in the brief. |
| Number rules | The number is a picker, 1 to 4. A ring may open up to the number plus one. |
| One loud guesser | Pins: every agent can pin a card for the table to see; any agent opens. |

Kept from the genre: one word and a number, the extra guess, a wrong card ends the turn, the other side's card helps them,
one card loses the game, opening all your words wins even when the other ring opened the last one.

## Distance (the numbers)

| | Codenames | Codenames Pictures | Mật Mã (BA) | **Fox & Owl** |
|---|---|---|---|---|
| Grid | 5 × 5 = 25 | 5 × 4 = 20 | 5 × 5 | **4 × 5 = 20, portrait** |
| Team words | 9 / 8 (first team 9) | 8 / 7 | 9 / 8 | **7 / 7** |
| Neutral | 7 | 4 | 7 | **5 blanks** |
| Instant loss | 1 assassin | 1 | 1 | **1 burn** |
| Clue timing | one spymaster at a time | same | same | **both at once** (the dispatch) |
| Turn order | strict alternation, first team fixed | same | same | **pairs per round, alternating who leads** |
| Number | 0–9 or unlimited | same | 0–9 | **1–4** |

## The twist: the dispatch
**Both handlers write at the same time; then the rings guess one after the other, and the ring that guessed second guesses
first next round.**
- **It kills the downtime.** The worst wait of the genre (a handler thinking while 6 people watch) is now shared: both
  handlers think together, and the agents of both rings talk over the table meanwhile ("what did they get?").
- **It is a tension, not just a speed-up.** Your clue was sealed before you saw the other ring's turn. If they open one of
  your drops (a gift) your clue may now point at one fewer; if they open a blank you were steering around, you can't use it.
  Handlers learn to clue the safest group, not the cleverest chain.
- **The reveal is a moment.** Both clues turn over together on the TV: "SEA 3" against "METAL 2". The room reads both at once
  and the second ring starts plotting while the first one guesses.
- **Fairness without 9 vs 8.** Alternating who leads each round lets both rings hold 7 drops.

## Theme
**Two rival rings in a 1960s European city, one shared dossier.** The table is a manila folder of typed index cards; the
handlers have the key in the back of the file. Opened cards get the ring's rubber stamp (a round office stamp with a fox's or
an owl's head), a blank gets a black redaction bar, the burn is a scorched hole through the card. Typewriter, carbon paper,
paperclips, kraft folders: an office, not a gadget film.

**Our vocabulary on screen:** **ring** (team: **Fox** and **Owl**), **handler** (the clue-giver), **agents** (the guessers),
**drop** (one of your ring's cards), **blank** (neutral), **burn** (the card that loses), **clue**, **pin** / **open**,
**the dispatch** (both clues at once; flavour only), **round**.

Why fox and owl: two clear silhouettes that read at stamp size, both everyday European animals, no flags or nations, and
colour-blind-safe inks (amber against teal; never red against blue). No crane, no dragon, no red seal: the stamps are round
double-ring office stamps, not square seals.

## Art direction
- **Mood:** hushed, clever, papery.
- **Style reference:** **mid-century office ephemera** as found in a declassified file: typewritten index cards (Courier-like
  slab type with uneven ink), round rubber stamps printed slightly off-register, a kraft manila folder, black redaction bars
  laid on with a marker. Flat print, no illustration "rendering": it is a document, photographed flat.
  - Why not a spy movie poster: #9 Mutiny already owns the dark, nocturnal mood; this game should read as daylight, paper
    and ink, the calm of a desk where something sharp is going on.
- **Palette** (flat, no gradients):
  - manila `#E6D6A8` (the folder, the TV desk), kraft `#C9A86A` (tabs, edges);
  - card stock `#F4EEDD` (the index cards), typewriter ink `#23211D` (the words, the redaction bars);
  - **Fox amber** `#C46A2B` and **Owl teal** `#2D6F78` (the two stamp inks; the only colours that mean a ring);
  - the burn, scorched umber `#4A2A1A`.
  - No reds (the burn is umber, not red), no purples or pinks.
- **Light:** flat, shadowless office light; at most a hard 1–2 px drop shadow under a card. No glow, vignette or haze.
- **Empty space:** generous. The table is the cards on plain manila; the TV is a desk with the folder and nothing else.
  Cards carry one faint ruled line, never a pattern behind the word.
- **Type:** the words on the cards in a typewriter face (`"Courier New", Courier, ui-monospace`), bold, caps. It is the
  game's art, like a card face; every other label stays Baloo 2 (the shell's type).
- **Cover subject:** **one index card, tilted, with its typed lines blacked out by redaction bars, and a round amber fox
  stamp struck across a corner; a paperclip bites the top edge.** On plain manila, off-centre, a lot of empty folder around
  it. No words anywhere (redaction bars instead of text), no hands, no faces.
- **Pieces, all drawn in code** (SVG/CSS, `games/drop/art.js`): the fox and owl stamps (head silhouettes in a double ring),
  the burn (an irregular scorched hole), the redaction bar (a marker stroke with ragged ends), the paperclip, the handler's
  key marks (a coloured corner tab per card), the card stock and ruled line, the folder tab, the cover.
- **Juice:** an opened drop gets its stamp slammed on (stamp sound: knock), a blank gets the bar swiped across (a marker
  squeak; `flick`), a gift gets the other ring's stamp and a nudge (`nope`, shake 1), the burn scorches the card and shakes
  the table (shake 3, a red-free umber edge on the guilty ring's phones, `megaBoom`). The win: the ring's stamp slams on the
  folder, the other ring's cards fade.
- Nothing here needs painting. If an art pass ever wants a painted desk for the rules sheet, note it here first.

## Rules as built
1. **Rings.** 4–10 players, dealt into Fox and Owl (sizes differ by at most one, two or more each). One handler per ring.
   The same people next game keep their rings and the handler's seat moves one on.
2. **The table.** 20 words from our list (415 words), none from the room's last boards; the key: 7 Fox drops, 7 Owl drops,
   5 blanks, 1 burn. The handlers see the key from the brief on.
3. **Brief.** Everyone sees their ring and handler. Switch ring (a ring keeps two), or take your ring's handler seat. Got it
   from everyone (a beat), or the clock (30 s).
4. **The dispatch.** Both handlers write one word and a number (1–4) at once. Checked: one word, letters, at most 16, not a
   face-down word or one sharing its start (both ways; or 5+ letters in common but the last two). At zero, a clue is written
   for whoever hasn't sent (the bot's, flagged). When both are in: a beat, then both clues turn over together.
5. **Guess.** The round's first ring: its agents pin cards (public, one pin each, tap again to unpin) and any of them opens
   one. Own drop: go on, up to the number + 1. A blank or the other ring's drop: the turn ends. The burn: that ring loses.
   Stop after at least one card. Clock 60 s: at zero the turn ends. Then the second ring guesses with its clue.
6. **Next round.** Both handlers write again; the ring that guessed second guesses first.
7. **The end.** A ring whose 7 drops are open wins (whoever opened the last one). The deciding card lands on screen first.
   The host can end the game; a ring with nobody left loses.

## Clocks (D12)
| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| brief | `BRIEF_SEC` 30 s (clock on) | **Got it** (ring) | "Game starts" | "Game starts" |
| write | `clueSec` 60 / 90 / 120 / off (default 90) | the handler's **Send** (ring); agents' wait slot | "Clue written for you" / "Clues lock" | "Clues lock · 1/2 sealed" |
| beat | `DONE_MS` 0.9 s | none | | |
| reveal | `REVEAL_MS` 3.4 s | none (a moment to watch) | | |
| guess | `GUESS_SEC` 60 s (clock on) | **Stop** (zero stops) for the agents; the wait slot for the rest | "Turn ends" | "Fox · turn ends at zero" |
| after a card | `MISS_MS` 1.7 s / `HIT_MS` 1.1 s / `END_MS` 2.2 s | none | | |

## Strings (D13)
- `games/drop/strings.js` holds every string (111 in phase 1). The engine writes no text: log lines are
  `{ k: 'drop.log.<key>', p }`; rings, kinds and stages are keys. Plurals use `{ one, other }`.
- The board words are content, in `games/drop/words.js` (per language later).
- Buttons are one or two words (Got it, Switch ring, Send, Open, Stop).

## Bots
- **Words carry themes** (`words.js` THEMES: 65 themes such as SEA, METAL, CIRCUS; a word can sit in several). A bot handler
  clues with a theme's key: the theme covering most of its face-down drops, never one holding the burn, penalising the
  others it covers; the number is how many drops it covers (max 4). It only sends a legal clue.
- **Bot agents** open face-down cards of that theme in random order (14% of the time a hunch: any card), stop when the
  clue's number is found. A human clue that is not a theme: a random card, then usually stop.
- A player who leaves: the handler's seat passes to a teammate; a ring with nobody to open is played by the bots; a ring
  with nobody left loses.

## Sim results (`node test/drop-sim.js`, all green, ~25 s)
- Seats 4–10 (3 and 11 refused); the deal (20 different words, 7/7/5/1, rings of 2+, a handler each, no theme key or game
  word on the board); the brief (switch, handler seat, ready, beat).
- The clue check (board words both ways, other endings, one word, letters, length, the number); the dispatch (handlers
  only, once; a clue hidden from everyone but its handler until both are in; the beat; both revealed together).
- **Key privacy:** agents and the TV get `key: null`; swapping two face-down kinds leaves an agent's view byte-identical.
- The guess (pins public and toggled; own drop goes on; number + 1 ends it; blank, gift and stop end it; alternating order).
- The ends (own last drop, a gift of the last drop, the burn, host, a ring gone, one player left), clocks (auto clue, turn
  ends at zero, clock off), leavers, again (same rings, handler moves on, fresh words).
- **2100 mixed bot games** (4–10 players, every clock option, lazy players, leavers): all end. Endings: ~74% all drops,
  ~16% burn, ~10% the last drop given away.
- **Fairness (seeded, 1500 bot games per size):** the ring that guesses first wins **53% / 52% / 50% / 52%** at 4 / 6 / 8 /
  10 players (asserted 42–58%). 6.2 rounds and 12.7 opened cards a game: about 12–15 minutes with real clue times.

## Engine interface
- `require('games/drop/engine.js')(E)` / `window.DeadDrop = make(window.Engine, window.DeadDropWords)`; the standard set
  `start, again, act, tick, due, needed, botMove, kick, view`, plus `DEFAULTS` (`clueSec: 90`), `OPTS_OK`, the sizes and
  timings, `norm`, `clueError(words, open, word, n)` (the UI uses it), `botClue`, `botGuess`.
- Moves: `ready`, `switch`, `lead` (brief); `clue` `{ word, n }` (handler, write); `pick` `{ i }`, `open` `{ i }`, `stop`
  (the agents of the ring on turn); `endgame` (host).
- Events: `brief`, `ready`, `switch`, `lead`, `write` (round, order), `sent` (team), `reveal` (both clues), `turn` (team,
  clue), `pick`, `open` (i, kind, team, by, word), `gameover` (side, why, winners).
- View: `myTeam`, `iLead`, `canOpen`; `teams`, `lead`, `words`, `open` (kind per card once open), `by`, `key` (handlers and
  the end only), `left`, `sent`, `clues` (this round's: public from the reveal; before it only the writer's own), `picks`,
  `opened`, `hist` (every clue: word, n, auto, by, team, round, opened, end), timing fields, and at the end `side`, `why`,
  `winners`, `burnBy`, `stats` (per player: `opens`, `right`, `blank`, `gift`).

## UI as built
- **Phone (D11 zones, 390 × 650 is the budget):** the top strip (each ring's stamp, drops left, seven pips; Rules) · the
  status line · **the wire** (two halves, Fox left, Owl right, all game: the handler's face on the ring stamp, then
  "writing" with a pen, "sealed" with an envelope, or the clue in typewriter caps + its number; FIRST / NEXT tags; under
  each clue, number + 1 slots that fill in the colour of each card it opened) · **the table** (4 × 5 index cards that fill
  the space left) · the clue log (a column per ring, two newest) · my zone (the handler's 1–4 while writing) · the
  button row.
- **Brief:** the two rings as panels (who, ✓ ready, HANDLER); tap your own row to take the handler seat; Got it (wears the
  clock) + Switch ring (off when the ring has two).
- **Write:** the handler sees the key as corner tabs (ring ink, hatched for a blank, umber and an umber frame for the burn)
  and types in the button row: the input, then Send (wears the clock). The number chips sit just above. A refused word
  says why in that line and Send stays off. Agents wait (the chip says "Clues lock"). At 650 px high the log hides while
  the handler writes, so the cards keep their size.
- **Guess:** agents tap a card to pin it (their face on it, for everyone, the TV too), then Open (pick, then confirm, §5a);
  Stop wears the clock and wakes after the first card. An opened card keeps its word, small at the top; under it the
  ring's stamp slams on, a marker bar swipes across a blank, the burn scorches a hole. The handler and the other ring wait.
- **Beats (§5b):** after a miss or the deciding card the table holds (MISS 1.7 s / END 2.2 s) with "Turn over" / "That
  decides it" in the wait slot. The burn jolts the table and edges the guilty ring's phones in umber (no red).
- **The end:** the winning ring's stamp, why, won/lost; the key on every card (unopened ones show their tab and tint);
  every clue in order (stamp, handler, word, number, coloured squares; TV adds the words); highlights (best clue,
  sharpest agent, the burn, most generous).
- **TV:** the two dossiers down the sides (stamp, drops left, handler, agents with their pinned word, the ring's clues),
  the status, the wire and the cards in the middle; the clock plate (D12). The key never shows on the TV before the end.
- **Moments (after Nam Int pass 1):** every opened card gets a pill over it for 1.5 s (Drop! / Blank / Wrong ring! /
  Burned! and who opened it) and keeps the opener's face in its corner; the burn throws a full-screen splash (scorch,
  "Burned!", the ring) on phones and TV and the status turns to "Burned! Fox is blown"; on the TV the reveal lifts both
  clues big over the dimmed table, 380 ms apart, then they settle into the wire. A player who leaves gets a toast.
- **Shots:** `test/scenes/drop.js` (fixed rings, handlers and board) and `test/rows/drop.mjs` (phone, end, long locale,
  TV); all fit at 390 × 760 and 390 × 650 with no panel overflow.

## Sources (research)
- [GamesRadar+ review](https://gamesradar.com/tabletop-gaming/codenames-review), [Roll to Review](https://rolltoreview.com/?p=22188),
  [board-game.co.uk](https://board-game.co.uk/codenames-review), [Meeple Like Us](https://meeplelikeus.co.uk/codenames-2015/):
  spymaster downtime as the main complaint, the assassin making clues cautious, the sand timer.
- [J. Ericson on Codenames](https://jlericson.netlify.app/2024/02/15/codenames) and
  [Dan Luu: how good can you be at Codenames without knowing any words?](https://danluu.com/codenames/): how much the key
  layout and the first team's tempo matter.
- Bubble Arena (read only, mechanics): docs/MATMA.md, games/matma/engine.js (pins, the clue log in two columns, the TV dossiers).
