# Who Goes Boo? (`whoboo`)

Game #18 on the roster (docs/ROSTER.md): **explore, then a traitor**, lite. 3–8 players, a night of about 5–8 minutes at a talking table (play two), under a minute to start. Built 6 Dec 2026: research, this doc, `games/whoboo/engine.js`, `strings.js`, `test/whoboo-sim.js` (all green), then the UI, the art and the cover, the scenes and rows, and the Nam Int passes (see the end of this doc).

**Pitch:** a creaky old house, one candle each, and a grandfather clock in the Hall. Everyone explores at once, one room a round: dark rooms light up and hand over keys, salt, a camera, or one of four cursed objects. Every cursed object moves the clock an hour. **At midnight one of you is secretly possessed.** Nobody knows who, so you go on exploring together, until somebody shouts **BOO!**

**Brag hook:** "I carried the Lullaby Box all night, walked them up to the Attic, sat down in their circle, and said BOO."

## Name

| Option | For | Against |
|---|---|---|
| **Who Goes Boo?** (pick) | Says the twist (one of you is the ghost) and the big moment (BOO) at once; a play on "who goes there?"; three short words any English speaker reads; funny, not grim. A web search (Dec 2026) found no game of this name (the nearest are *Boo Who?*, a one-card game on The Game Crafter, and the alien-deduction game *Who Goes There?*: different titles and different games) | A question mark in the name (fine on a cover) |
| Under the Sheet | The sheet ghost with a friend under it: the twist in one picture; free as a game name (Dec 2026) | Reads as an innuendo to some English speakers ("under the sheets") |
| Creaky Manor | Mood | Says nothing about the traitor; close to the video game *Creaks* |

Id `whoboo` (state `s.wb`, options `s.wbOpts`, CSS and act prefix `wb`, engine `window.WhoBoo`, screens `window.WhoBooUI`).

## Research notes

**Betrayal at House on the Hill** (Avalon Hill, 2004; 2nd edition 2010, 3rd edition 2022). 3–6 explorers build a haunted house tile by tile. Walking through a door into the unknown draws a room tile; its symbol draws an **item**, an **omen** or an **event** card. Each explorer has four traits (Speed, Might, Sanity, Knowledge) on a dial with a skull at the bottom; tests roll special dice (faces 0, 0, 1, 1, 2, 2). After every omen someone rolls six dice for the **haunt**: below the number of omens found, the haunt begins. A chart (omen × room) picks one of 50 scenarios; usually one explorer becomes the **traitor**, and each side leaves the table to read its own secret rules in its own book (*Secrets of Survival* / *Traitor's Tome*), then they race. Descendants: *Betrayal at Baldur's Gate* (2017, D&D monsters), *Betrayal Legacy* (2018), *Betrayal: Deck of Lost Souls* (2020: a short card game with a hidden traitor), and family editions (*Scooby-Doo*, *Marvel*).

**What makes it fun**
- **The house is different every time**, and you build it yourselves: every door is a small gamble.
- **The slow dread**: omens pile up, the haunt roll gets closer, nobody knows when it will flip.
- **A friend turns on the table**: the moment the traitor is named is the story everyone retells.
- **Stories, not optimisation**: a tense, silly, cinematic race after the haunt.

**What players complain about** (reviews, forum threads, the 3rd-edition notes)
1. **Long:** 60–90 minutes, with a slow first half; the haunt sometimes comes on turn 3 (too early to have items) or never (the house runs out).
2. **Reading the haunt books:** both sides stop to read pages of rules, the traitor leaves the room, and rules questions follow.
3. **Unbalanced haunts:** some scenarios are near-unwinnable for one side; errata pages exist for the original.
4. **Stat tracks and dice math:** four traits, skull lines, damage types, dice per trait: fiddly bookkeeping for a party.
5. **The traitor is alone and named at once:** the deduction is over the moment the haunt starts, and one player plays a different game against everyone.
6. **Player count:** 3–6, and the house is a big table footprint.

**How the apps handle it.** The official companion app reads the haunt rules out; Tabletop Simulator copies the board. Neither solves a phone held in portrait. Bubble Arena's Nhà Ma (read only, mechanics reference) kept a fixed house grid, the omen-driven haunt roll and an open traitor; we keep the fixed grid (it fits a phone) and leave the rest.

## The lite cuts

| Complaint | The cut |
|---|---|
| Long; a slow first half | **Everyone moves at once**, every round (no turn order, no waiting). The first rooms open in the first ten seconds; midnight comes after about four rounds. A night lasts 7–10 rounds. |
| Too early / never | **A clock, not a dice roll.** It starts at 8; each omen moves it an hour; midnight at 12. Four omens hide in eleven rooms, so midnight always comes, and two quiet rounds strike an hour on their own (nobody can stall). |
| Reading the haunt books | **Two haunts, one line each.** The midnight omen picks the haunt; each side's phone shows its own goal in one sentence. |
| Unbalanced haunts | **Tuned with the sim**: each haunt and each table size sits near half (table below). |
| Stat tracks, dice math | **No traits, no dice.** One step a round (two with the Master Key); a scare sends you back to the Hall. Salt saves one scare. That's the whole combat. |
| The traitor named at once | **Our twist** (below): the traitor is secret until they choose to come out. |
| 3–6 players, a big table | 3–8 players; the house is a 3 × 4 doll's house that fits a phone, and the TV shows it big. |

## The twist: one of you is the ghost (and nobody knows who)

At midnight the house picks someone, **in secret**. One ticket each, plus one ticket for every cursed object you hold, so the collectors are likelier (and everyone can see who holds what). Every phone shows the same card face; only the possessed one reads "You are possessed!".

- **The ghost plays along.** It moves like a hero, opens rooms, carries things, even photographs people. It wins by keeping the heroes from their goal.
- **BOO!** Instead of moving, the possessed player can shout BOO: everyone in its room is scared at once and runs to the Hall. From then on the ghost is out: it flies two rooms a round through walls, scares a hero it catches alone, and is shooed to the Boiler Room by two heroes together.
- **So: stick together, but not too close.** Two heroes are safe from a ghost that's out, but a crowd is exactly what a hidden ghost wants for its BOO. That one tension is the whole haunt.
- **The tells.** The séance only works with two real heroes in the circle: when the candles sputter, someone in the Attic isn't who they seem. A hero who keeps a cursed object away from the Attic looks suspicious. The **Camera** photographs someone in your room: the ghost is exposed on the spot (no BOO that round), anyone else is cleared in public.
- **Every phone has a BOO! button after midnight.** Heroes can tap it too (it asks "Sure?", then shakes with no words), so nobody can tell the ghost's phone from across the table.

## Distance from Betrayal ("distance includes the numbers")

| | Betrayal at House on the Hill | Who Goes Boo? |
|---|---|---|
| Players | 3–6 | **3–8** |
| Turns | one explorer at a time, Speed in rooms | **everyone at once**, one room (two with the Key) |
| The house | ~44 room tiles, laid as you go, three floors | **12 rooms in a fixed 3 × 4 doll's house; what is inside each is shuffled** |
| Cards | 13 omens, 22 items, 45 events | **4 omens, 4 items (Key, Salt ×2, Camera), 3 of 5 events** |
| Traits | Speed, Might, Sanity, Knowledge, dice per trait | **none** |
| The haunt | a 6-dice roll after each omen | **a clock: 8 to midnight, an hour per omen** (or per two quiet rounds) |
| Scenarios | 50, each with two rule books | **2, one line per side** |
| The traitor | named at once, often the omen's finder | **secret** (weighted by omens held) until it says BOO or is photographed |
| Combat | trait rolls, damage to traits | **a scare: back to the Hall**; two heroes shoo the ghost |
| Theme | a 1970s-horror mansion | **a doll's-house farce: sheets, false teeth, biscuits** |

## Theme

A tall, crooked old house on a windy night: four floors in a doll's-house cut-away, the Attic and the Turret on top, the Wine Cellar and the Boiler Room at the bottom, and a grandfather clock in the Hall. You're a group of friends spending the night for a dare. The cursed objects are funny before they're scary: **the Portrait** (its eyes follow you, so does its frown), **the Lullaby Box** (plays by itself, badly), **the Dummy** (a ventriloquist's dummy whose lips moved) and **the Teeth** (false teeth chattering in a glass). Events are slapstick: **Bats!** (run screaming to the Hall), **the Dumbwaiter** (it carries you off), **the lights flicker** (the clock jumps), **Sleepwalking** (you wake up where somebody else was), **Biscuits** (nothing happens; lovely). The ghost is a bedsheet with eye holes and a pair of very ordinary shoes underneath. Nothing in it belongs to one country.

**Our vocabulary on screen:** **hero**, **the ghost**, **possessed**, **BOO!**, **scared**, **shoo**, **cursed objects** (the omens), **the circle** (the séance), **dawn**, **cleared**; the haunts **the Séance** and **the Long Night**.

## Art direction
- **Mood:** creaky, cosy, cheeky. Spooky like a ghost-train ride, never gory.
- **Style reference:** **the mid-century New Yorker gag cartoon in pen and ink wash** (the tradition of Charles Addams's haunted-house cartoons): a loose, confident brush-pen line of slightly uneven weight, flat washes of grey laid inside it, the joke in one silhouette, and a lot of white. Here the wash is the **night**: dark rooms are a deep blue-grey wash with the brush line showing through; a room you open turns into **cream paper lit by one candle-yellow pool**. The mechanic (dark rooms lighting up) is the look.
  - Why this and not Gorey-style crosshatch: Mutiny (#9) is fine white-line engraving and Pencil (#5) is graphite; a third fine-line ink game would blur into them. Brush and flat wash is broad, soft and dark, a clearly different signature, and the funny silhouettes (a sheet with shoes) carry from the TV to a 300 px thumbnail.
- **Palette** (flat, no gradients except the wash's own two tones):
  - night wash `#2E3440` (dark rooms, the sky), its lighter wash `#4A5263`;
  - ink `#16181D` (the brush line, text on paper);
  - cream paper `#F2EAD8` (lit rooms, cards);
  - candle yellow `#F2C14E` (light, "me", the clock's hand, a lit room's pool; the only warm colour in the night);
  - ghost mint `#BFE3D0` (the ghost's sheet once it's out, the BOO splash; never on a hero's screen before the reveal);
  - scare red: the shell's `--red`, only for a scare.
- **Light:** one candle per lit room, drawn as a flat pool of yellow on the floor and wall, never a glow. No rim light, haze, particles or lens effects.
- **Empty space:** a lot. The house sits on plain night; each room holds one furniture silhouette (a bathtub on feet, a cot, a wine rack, a boiler), never clutter.
- **Cover subject:** **a sheet ghost standing in a lit doorway, arms up mid-BOO, with a pair of ordinary brown lace-up shoes and striped socks showing under the sheet.** Off-centre, the doorway a tall yellow rectangle in the dark wall, the rest night wash and a crooked banister. One subject, one joke (it's one of your friends). No hands, no faces beyond two eye holes.
- **Pieces, all hand-drawn SVG in `games/whoboo/art.js`:** the house frame and roof; a furniture silhouette per room (12); the four cursed objects, three items and five events as ink icons; the sheet ghost (hidden-shoes and out versions); the grandfather clock face for the strip; the cover (rendered by `art/whoboo/make_cover.py` from the same code); the end vignettes (sunrise over the roof, or the ghost waving from the Turret).
- **Shapes and line:** one brush line weight (about 2.2 px at phone size), wobbly by a seeded jitter so it looks hand-drawn, never ruled; flat fills; nothing glossy.

## Rules as built
1. **Players** 3–8. **Lobby:** the move clock 20 / 30 / 45 s / Off (default 30).
2. **The house:** 12 rooms on four floors (Attic, Box Room, Turret / Nursery, Landing, Bathroom / Library, **Hall**, Kitchen / Wine Cellar, Boiler Room, Laundry). Everyone starts in the Hall, the only lit room. The other eleven hide 4 omens, 4 items and 3 of the 5 events, shuffled.
3. **A round:** everyone picks a room next door (or their own: stay) and taps **Go**; picks are hidden and final. Two steps with the Master Key, but never through a dark room. When all are in (or at zero: stay put), the round plays out on every screen.
4. **Finds:** a dark room you walk into lights up; the first one in (by tap order) gets what's inside. Items and omens go into your pocket (public). Events happen at once.
5. **The clock:** starts at 8. Each omen found before midnight moves it an hour; so does the flicker; so do two quiet rounds (nothing opened). **Midnight (12)** ends the round: the possession (one ticket each plus one per omen held), and the midnight omen picks the haunt: the Portrait and the Lullaby Box wake **the Séance**, the Dummy and the Teeth **the Long Night**. Everyone reads their card (Got it, or 25 s).
6. **The haunt:** rounds go on the same way. Unopened rooms can still be opened.
   - **The Séance.** Heroes: put {need} cursed objects in the Attic before dawn. Objects go down at the end of a round when at least two heroes sat in the Attic the whole round (were there when it began and still are); every cursed object carried by anyone sitting there goes into the circle, a hidden ghost's too. A hidden ghost in the Attic doesn't count towards the two (the candles sputter). **If nobody in the circle carried a cursed object in, the circle calls one** from the pocket nearest the Attic (seat order breaks ties), so a hidden ghost can't win by sitting on an object far away. Ghost: keep it from happening until dawn.
   - **The Long Night.** Heroes: last until dawn. Ghost: scare {n} heroes first (each scare counts, the same hero twice too).
7. **BOO** (the possessed, instead of moving, once): every hero in its room is scared before anyone moves (runs to the Hall, keeping their things; Salt saves one). The ghost drops what it carried and is out.
8. **The ghost, out:** flies up to two rooms through anything (it opens nothing, carries nothing). At the end of a round, in a room with exactly one hero: that hero is scared (Salt instead shoos the ghost to the Boiler Room and is used up). With two or more heroes: it's shooed to the Boiler Room. Not in the round it came out.
9. **The Camera** (once, after midnight, while the ghost is hidden, instead of moving): photograph a player in your room. The ghost is exposed (out, drops everything, no BOO that round); anyone else is cleared, in public.
10. **Dawn:** the round count to dawn is on the clock. At dawn the Séance is the ghost's, the Long Night the heroes'. A player who left can't win; their side can.

| Players | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|
| The Séance: objects needed | 3 | 4 | 4 | 4 | 4 | 4 |
| The Séance: rounds to dawn | 5 | 5 | 5 | 5 | 5 | 5 |
| The Long Night: scares | 2 | 2 | 2 | 2 | 3 | 3 |
| The Long Night: rounds to dawn | 8 | 8 | 6 | 6 | 9 | 9 |

## Clocks (D12)
| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| move | `moveSec` 20 / 30 / 45 / off (default 30) | **Go** (the ring) before I lock in; the wait slot after | "Moves lock" (`clock.move`) | "Moves lock · 3/6 in" |
| beat | `DONE_MS` 0.9 s | none | | |
| show | the sum of its beats (1–10 s) | none (a moment to watch) | | |
| haunt | `HAUNT_SEC` 25 s (clock on) | **Got it** | "The night goes on" (`clock.haunt`) | "The night goes on" |

## Sim results (`node test/whoboo-sim.js`, all green)
- Seats 3–8 (2 and 9 refused); the house (12 rooms, 4 + 4 + 3 hidden, dark rooms show nothing); reach (one step, the Key's two through lit rooms only, the ghost's two through anything); the round (hidden final picks, the beat, first-in gets the find, the show's beats each carry a snapshot); every event; midnight (four hours by omens, the flicker or quiet rounds; the weighted possession, measured; the haunt card).
- **Privacy:** before the ghost is out, for every hero, moving the possession to each other player leaves that hero's view byte-identical (at the haunt card and during a round, including the ghost's hidden BOO pick); no hero view contains the ghost's goal, its scare target or its name; spectators see nothing. After the BOO the ghost and its goal are public.
- BOO (scares before moving, Salt, the drop), the ghost out (scare, shoo, Salt, no second BOO, nothing in the reveal round), the Camera (expose, clear, the rules), the séance (sitting a round, the hidden ghost not counting, everything in the circle goes down, the win), both dawns, the scares win, the winning moment before the end, clocks and no-clock, leavers, the host, strings.
- **1200 mixed bot games** (3–8 players, every clock, a leaver in one game of seven, lazy players timing out): all end; 8.6 rounds a night (3.9 before midnight); the ghost comes out in about 67% of nights.
- **Fairness** (2000 seeded bot games per table size; the test asserts heroes 40–62% overall and each haunt 33–67%):

| Players | Heroes | Ghost | The Séance: heroes | The Long Night: heroes |
|---|---|---|---|---|
| 3 | 55% | 45% | 50% | 61% |
| 4 | 54% | 46% | 54% | 55% |
| 5 | 52% | 48% | 54% | 50% |
| 6 | 47% | 53% | 52% | 42% |
| 7 | 58% | 42% | 55% | 62% |
| 8 | 56% | 44% | 56% | 56% |

- **Length:** a 6-player night where everyone takes 15 s a round runs about 3 minutes at the median (1.5–4); a table that talks for the whole 30 s clock after midnight runs 5–8. That is shorter than the roster's "about 15": a night is one short story, and the end screen's Play again makes it two or three. **Tonight's tally** carries across Play again (the ghost's win scores 2, each winning hero 1), so a table has a reason to play the next night. Watch the first real tables; if nights feel too short, raise the dawn rounds (the sim keeps the balance).
- Caveat: bots don't talk, so they can't accuse, bluff or share a photo. The hero bots don't even suspect anyone. Human heroes will read the tells (the sputtering circle, the hoarder), and a human ghost will bluff better. Watch the first tables and move a dawn number if one side runs away.

## Engine interface
- `require('games/whoboo/engine.js')(E)` / `window.WhoBoo = make(window.Engine)`; the standard set `start, again, act, tick, due, needed, botMove, kick, view`, plus `DEFAULTS` (`moveSec: 30`), `OPTS_OK`, `ROOMS`, `HALL`, `ATTIC`, `BOILER`, `OMENS`, `ITEMS`, `EVENTS`, `SCENARIO`, `DAWN`, `NEED`, `SCARES`, the timings, `reach`, `nbrs`, `dist`, `botPick`, `kindOf`.
- Moves: `{ type: 'go', act: 'move', to }`, `{ type: 'go', act: 'stay' }`, `{ type: 'go', act: 'boo' }` (the hidden ghost only), `{ type: 'go', act: 'photo', target }`, `{ type: 'seen' }` (the haunt card), `{ type: 'endgame' }` (host).
- Events: `start`, `round`, `locked`, `show` (its beat kinds), `found`, `photo`, `boo`, `scare`, `salt`, `shoo`, `placed`, `fizzle`, `haunt`, `seen`, `gameover`.
- View: mine only: `role` (`hero` / `ghost`, after midnight), `myGoal`, `myPick`, `mySeen`, `reach`; the ghost also gets `ghostGoal` and `scareGoal` before it is out. The table: `players[]` (`done`, `ghost` once out, `cleared`), `stage`, `round`, `hour`, `night`, `dawn`, `haunted`, `scenario`, `heroGoal`, `need`, `revealed`, `ghost`, `midnightBy`, `rooms[]` (`lit`, `thing` once lit, `by`), `pos`, `hold`, `floor`, `placed`, `scares`, `cleared`, `show` (`beats[]`: `k`, `p`, `ms`, `snap` = the board after that beat), the timing fields, and at the end `side`, `winners`, `why`, `stats`, `story`.

## Nam Int notes
- **Pass 1** (admin/qa/whoboo-pass1.md): the held card now looks the same for both sides (the same clock picture, the same height, a line each); BOO names who was scared and bursts on the ghost's room; the end screen is a timeline of the night (R-tags, staggered) plus tonight's tally; avatars get two letters when initials collide; a midnight stamp and jolt; a clock hand; the player-facing words are "cursed object" and "the house wakes" (no omen/haunt vocabulary from Betrayal on screen); the cover's night is plum and the ghost wears striped socks. The Séance needs 4 objects at 4+ players with a later dawn, so nights run longer. Left: the engine's English start errors (the lobby gates counts, as in Mutiny) and the shell lobby's seating line (shell code).
- **Pass 2** (admin/qa/whoboo-pass2.md): the rules hole (a hidden ghost hoarding one of the four objects blocked the Séance) is closed by the circle's call, with the dawn retuned (fairness above); the end screen fits one phone screen (who was who carries tonight's points on the same chip, the last five moments, two highlights; at 650 smaller head and one highlight), and on the TV who-was-who, the points and highlights share the left column; the ghost-win picture has its waving ghost back (the wave was fighting the group's transform); the TV caption sits in the side column and the phone's "Everyone moves" goes in the status line, so no caption covers the house's bottom row; the lock-in ring shows again; the BOO burst sits higher in the room; tokens spread wider in rooms of two or three and the ghost's sheet is bigger; cleared is a mint badge and the photo pick a red ring; story lines say "found the Teeth" and end in a whole sentence; "Nosiest guest" and "the Lullaby Box" replace two Betrayal echoes; the haunt plate hides the room labels it would slice; scene shots stretch the beat they show, so they land on it.
- **Pass 3** (admin/qa/whoboo-pass3.md): no P0s. The heroes are "guests" on screen and the Skeleton Key is the Master Key (two Betrayal words gone); a caption with no room (midnight, dawn) goes to the half of the house with fewer people; the end story shows up to 8 moments (the oldest hidden first on a short phone); the rules sheet explains tonight's points; the status line says "Watch the house" while a round plays out; captions say "puts down the Dummy" and "The lights flicker. The clock…"; tokens in rooms of two or three spread wider; the photo pick is a cream ring; BOO! is a size smaller. Left: TV scene shots can still land a beat early (shots only, not the game); the long locale clips the found caption's clock line; placed objects sit over the Attic furniture; watch night length at real tables (the Séance's dawn is 5 rounds; the bot median is about 3 minutes, and the points across Play again are what carry an evening).
