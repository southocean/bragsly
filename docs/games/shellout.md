# Shell Out (`shellout`)

Game #15 on the roster (docs/ROSTER.md): **bet on a race**, lite. 2–8 players, about 15 minutes, under a minute to start. Built from the mechanics of Camel Up (racers that stack and carry each other, dice drawn from a container, leg bets and whole-race bets); names, numbers, theme, twist and art are ours.

**Pitch:** the village fête's snail derby, billed like a Grand Prix. Four garden snails race up a garden path to a lettuce leaf. Nobody owns a snail: everyone bets. Snails that land on each other ride piggyback, so the snail at the back can win the leg on someone else's shell. A slug goes the wrong way and leaves the path slippery.

**Brag hook:** "I pulled Moss out of the pot on purpose and he rode Ruby across the line."

## Name

| Option | For | Against |
|---|---|---|
| **Shell Out** (pick) | A pun that works twice: snails (shells) and betting (to shell out = to pay). Two short words, no clusters, easy in most accents. | An idiom: some non-native players won't get the pun (the snails still make sense) |
| Slow Lane | Funny with the racing poster | Says nothing about betting; a common phrase |
| Snail Stakes | Plain: snails + betting | Sounds like a kids' game; "st" clusters |

**Web check (6 Dec 2026):** no well-known party or board game is called Shell Out (the only hit is an obscure, long out-of-print 1939 hexagon board game by J. W. Patterson). Rejected on the way: **Piggyback** with pigs (The Piggyback Brigade, 2001, is a pig race where pigs ride each other: too close), goats (Mountain Goats is a known goat-climbing dice race), and turtles (Knizia's turtle race already stacks turtles).

**Id:** `shellout` (`shell` collides with `docs/games/SHELL.md` on Windows' case-insensitive disk). Global `ShellOut`, ui `ShellOutUI`, prefix `sh`, state `s.sh`, options `s.shOpts`.

## Research notes

**The original.** Camel Up (Steffen Bogen, 2014; second edition 2018): five camels on a 16-space track, a pyramid that releases one die at a time (each die moves its camel 1–3), camels that land on others climb on top and are carried, so the last camel can win from the top of a stack. A turn is one action: take a leg ticket, place a desert tile (+1/−1), take a pyramid die (and a coin), or bet on the overall winner or loser. The second edition added two crazy camels that run backwards with a grey die and a tangle of rules about which one moves. Our earlier take (Bubble Arena, read only, mechanics reference) shipped five racers, the desert tiles and the crazy racers as an option.

**What makes it fun**
- **The stack.** A racer at the back lands on the pack and leaps to the front. The whole table groans or cheers on one die.
- **Betting without owning a racer.** Nobody is out of the race; you can change sides every leg.
- **Timing.** The first ticket of a colour pays most, but the board is still uncertain; wait and the odds are clearer and the ticket is worth less.
- **The pyramid.** Releasing a die is theatrical; who rolls is part of the drama.

**What players complain about** (BGG threads; reviews at board-game.co.uk, Zatu, Shut Up & Sit Down, Dicebreaker)
1. **"Rolling is the default."** When nothing else is good you take the pyramid die: a turn without a decision.
2. **Luck with no control.** You bet, then you watch. "A lottery with friends."
3. **The crazy camels are fiddly** (second edition): two of them, one grey die, rules for which one moves when they're stacked.
4. **Desert tiles slow the start:** their placement rules are the most-asked question.
5. **Analysis paralysis late in a leg:** some players count every outcome before taking a ticket.
6. **Downtime at 7–8 players**, and 30–45 minutes is long for a party.

**How the apps handle it.** The digital Camel Up shows the dice already out in a tray, the ticket stacks with their top values, and the overall bets as face-down piles with a count. We copy the tray, the stacks and the face-down piles: they answer "what's left this leg" and "how many bet before me" at a glance.

## The lite cuts

| Complaint | The cut |
|---|---|
| Rolling is the default; no control | **Our twist: two from the pot** (below): a roll becomes a real choice. |
| Fiddly crazy racers | **One slug**, one rule: it crawls backwards, and the stack where it stops **slips back one stone**. It never carries anyone and is never bet on. Lobby switch (on by default). |
| Desert tile rules | **No spectator tiles.** Three actions only: roll, ticket, race bet. |
| Long; downtime | **Four snails, a 15-stone path, a turn clock** (20 / 30 / 45 s / Off, default 30 s; at zero the clock rolls for you). About four legs a race. |
| Analysis paralysis | The clock, plus fewer racers (4) and fewer tickets per snail (3). |

## The twist: two from the pot
**When you roll, two dice tumble out of the flowerpot, and you choose which one runs.** The other goes back in. You still earn your coin.
- **It fixes "rolling is the default".** A roll is now the most interesting action: "Do I push my Sky ticket forward, or drop Moss onto Ruby's back?"
- **Control without killing the luck.** You only choose between the two dice the pot gave you, and the dice still in the pot decide who runs next.
- **A table moment.** Everyone sees both dice before the pick. "You had a 4 and you moved the slug?!"
- **It arms the slug.** When the slug's die is one of the two, a roll becomes a weapon: slime the leader's stack.
- **It reads at once:** two big dice on the screen, tap one.

## Theme
**A village fête snail derby in an English summer garden, billed like a 1930s Grand Prix.** The comic contrast is the joke: speed streaks, a chequered flag and a roaring crowd for creatures that move three stones a turn. Snail racing is a real village sport (the long-running championship at Congham, Norfolk) and needs no explaining anywhere. A garden path of paving stones, a flowerpot of dice, a lettuce leaf at the finish, a slug that goes the wrong way.

**Vocabulary on screen:** **snail** (Ruby, Sky, Sunny, Moss, by shell colour), **the slug**, **the path**, **stone** (a space), **the lettuce** (the finish), **heat** (a round: Camel Up's "leg"; the engine's ids keep `leg`), **the pot** (the dice), **Roll**, **ticket** (heat bet), **race bet** **to win** / **to lose** (to finish last), **piggyback** (a stack), **slimed** (the slug's slip), **coins**.

## Our numbers ("Distance includes the numbers")

| | Camel Up (2nd ed.) | Shell Out |
|---|---|---|
| Racers | 5 camels | **4 snails** |
| Track | 16 spaces | **15 stones** |
| Racer die | 1, 1, 2, 2, 3, 3 | **1, 2, 2, 3, 3, 4** |
| Dice out per roll | 1 | **2, you pick 1** (the twist) |
| Leg ends | 5 of 6 dice out | **4 of 5** (3 of 4 without the slug) |
| Crazy racers | 2 camels, a grey die, they carry stacks backwards | **1 slug, its own die 2, 2, 3, 3, 4, 4**; never carries; the stack where it stops **slips back 1** |
| Leg tickets | 5 / 3 / 2 / 2 | **6 / 4 / 2** |
| Leg payout | first = ticket, second = 1, else −1 | **first = ticket, second = half the ticket (3 / 2 / 1, "each way"), else −1** |
| Spectator tiles | +1 / −1 | **none** |
| Overall bets | 8 / 5 / 3 / 2 / 1, wrong −1 | **10 / 6 / 4 / 2 / 1, wrong −1** |
| Roll pays | 1 | 1 |
| Start purse | 3 | **2** |

Tuned with the sim (see "Sim results").

## Rules as built
1. **Set-up.** 4 snails. Each starts on stone 1 or 2 (a die each, in random order; a later snail lands on top). The slug starts on stone 15, facing down the path. Everyone has 2 coins and four race cards (one per snail).
2. **A turn** is one of:
   - **Roll:** two dice come out of the pot; pick one. That snail (or the slug) moves its number. +1 coin. The other die goes back.
   - **Ticket:** take the top leg ticket of a snail (6, then 4, then 2).
   - **Race bet:** put one of your race cards face down **to win** or **to lose**. Each snail once per player.
3. **Moving.** A snail carries everything on its back and lands on top of whatever is on its target stone (piggyback). Higher in a stack is ahead.
4. **The slug** moves backwards by its die (below stone 1 it starts again from 15). The stack on the stone where it stops slips back one stone (on top of anything there; nothing slips off stone 1). It never carries a snail and never ranks.
5. **A leg ends** when four of the five dice have run (three of four without the slug). Tickets pay: the leading snail pays each of its tickets the full value, the second pays half (3 / 2 / 1), any other snail costs 1. Tickets go back, all dice go back in the pot, and play goes on round the table.
6. **The race ends** the moment a snail passes stone 15. That leg is scored, then the race bets: the right cards **to win** pay 10, 6, 4, 2, then 1 each, in the order they were laid; the right cards **to lose** the same; every wrong card costs 1.
7. **Winner:** the most coins. Coins never go below 0. Ties share the place.
8. **Clock:** a turn has 30 s by default (lobby: 20 / 30 / 45 / Off). At zero the clock rolls and picks for you. The pick has its own 12 s (at zero, the first die runs).

## Clocks (D12)
| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| turn | `turnSec` 20 / 30 / 45 / off | **Roll** (the default) on my turn; the wait slot otherwise | "Rolls for you" | "Linh · rolls for them at zero" |
| pick | `PICK_SEC` 12 s (clock on) | the hint slot | "First die runs" | "Linh · first die runs at zero" |
| run | `RUN_MS` + `HOP_MS` a stone | none (a moment to watch) | | |
| leg (heat) | `LEG_MS` | none (the heat board plays, then the next turn) | | |

## Strings (D13)
`games/shellout/strings.js` holds every player-visible string; log lines are `{ k: 'shellout.log.<key>', p }`; snail names are keys (`snail.r` …). Plurals use `{ one, other }`.

## Sim results (`node test/shellout-sim.js`, all green, about 70 s)
- Seats 2–8 (1 and 9 refused); the set-up (stones 1–2, the slug on 15 or none, 2 coins, four race cards, tickets 6 4 2).
- Moving and piggyback (riders carried, landing on top, higher is ahead); the slug (backwards, wrap from 1 to 15, the stack where it stops slips back one, never off stone 1, never carries, never ranks).
- Two from the pot: two dice out, only the roller picks, the other goes back, +1 coin, the faces of both dice; a leg ends at 4 of 5 (3 of 4 without the slug), and the pot never holds fewer than 2 at a roll.
- Leg tickets (6 4 2 then none; 1st in full, 2nd half, others −1; reset each leg), race cards (once per snail, only who laid it is public, 10 6 4 2 1 1…, wrong −1), coins never below 0, places share ties, the race ends the moment a snail passes 15 (the run plays, the leg is scored, then the cards).
- Turns round the seats skipping leavers, refusals, the clocks (turn 20/30/45/off rolls and picks the first at zero; the pick's own 12 s), leavers, the host's end, again.
- **420 mixed bot games** (2–8 players, every clock, slug on and off, lazy players timing out, a leaver in one game of seven): all end, purses never negative. Counting about 12 s a turn and 4 s a pick, plus the runs and leg boards:

| Players | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|
| Legs (median) | 4 | 4 | 4 | 4 | 4 | 5 | 4 |
| Turns | 43 | 44 | 47 | 45 | 47 | 50 | 49 |
| Minutes | 10 | 10 | 11 | 11 | 11 | 12 | 12 |
| Rolls | 33% | 31% | 30% | 30% | 28% | 29% | 28% |

- **Seats:** 3 players 115 / 92 / 94 wins of 300; 5 players 61 / 72 / 59 / 51 / 59 (the first player is random, so no seat leads).
- **Bots** beat three random players in 197 of 200 four-player games.
- **The twist is a real choice:** a bot that picks its die well beats an identical bot that picks at random in 209 of 286 decided two-player games (73%).

## Art direction
- **Mood:** cheeky, breathless, deadpan (a Grand Prix for snails, played straight).
- **Style reference:** **1930s Monaco Grand Prix posters (Geo Ham, Robert Falcucci) and Art Deco motor-racing bills**: flat screen-print colour, hard diagonals, extreme low-angle perspective, long parallel speed streaks, no outlines (shape meets shape), one hard-edged cast shadow. Played deadpan with garden snails. Unlike the other covers: no line art (Mutiny, Brew), no lithograph curves (Zingers), no paper texture (Hush, Drop), and a colour family no other tile has.
- **Palette** (flat, no gradients; the four racer colours appear nowhere else):
  - poster violet `#3B2D57` (the cover's ground, the TV's sky, dark plates);
  - stone cream `#F1E7D2` (the path, paper, text on violet);
  - Ruby vermilion `#E2472F`, Sky cobalt `#2F6FD6`, Sunny marigold `#F2B231`, Moss green `#4E9A49`;
  - slug ink `#2A2230` (the slug, type on cream), lettuce `#9CCB5A` (the finish only).
  - No pinks (keeps clear of Spin Cycle's tile). The coin is a flat marigold disc with a darker ring.
- **Light:** flat poster light; every snail casts one hard-edged violet shadow. No glow, gloss or rim light.
- **Empty space:** a lot. The cover is two-thirds plain violet; the phone's path sits on cream with wide gutters; the TV is a violet ground with one long cream path.
- **Cover subject:** **one Ruby snail at a low angle, charging diagonally out of the lower right toward the viewer, its vermilion shell a spiral like a spinning racing wheel, eye stalks swept back by the wind, cream speed streaks trailing off to the left edge.** Nothing else: no crowd, no flag, no text. Off-centre, cropped by the frame.
- **Pieces (all drawn in code, SVG):** the four snails (side view, facing right, the shell's spiral in the racer's colour, a cream body, two eye stalks), the slug (ink, facing left), the flowerpot, the dice (rounded squares in the snail's colour with the number as type, never pips), the heat tickets (a stub in the snail's colour with the value as type), the race cards (a snail on a card; the back violet with a cream chequer), the lettuce, coins.
- Numbers and names are always type (D13); no text inside drawings.

## UI as built
- **Phone (390 × 650 worst case, 8 players):** top strip (heat, the dice out this heat and the empty slots, Rules); status line; punters in one row (face, coins, this heat's tickets with their values, gold ring on whose turn); the path, four rows of four stones up and back with the lettuce top left; the **deck** (ticket stacks with the top value and dots for what's left, the two face-down race piles with a count, my four race cards); the button row.
- **The path is never covered.** The pick (the two dice, each saying where its racer would land, with a dashed ring in the racer's colour on that stone) and the heat board (podium, then every ticket paid, losses first) both take the deck's place.
- **Stacks:** a level climbs `--step` (0.4 of a snail); a stack of 3–4 squeezes its step so it never reaches the row above and fans forward along the stone, so every shell shows. Rank badges 1 and 2 sit on their own snail's shell, drawn above every stack, and wait for the landing.
- **Buttons:** Roll is always slot 1 and wears the turn clock. Tapping a ticket stack or a race card (two-step) adds Take ticket, or To win / To lose, and Roll turns ghost. The wait slot says only what's new ("You're up in 2 turns", "Your roll pays +1", "On the move…").
- **Moments:** snails hop stone by stone (WAAPI) from where they stood; Piggyback! / 3 high! / From the back! / Slimed! / Lettuce! stickers with boing, splat, shout, confetti; a jolt on the leap and the slime; tickets fly from the stack to the punter, race cards to their pile, coins from the heat board to the purse. A slimed stone keeps a slime mark.
- **Big screen:** two straights read like lines of text (1–8 above; 9–15 and the lettuce below, joined by a faint dashed line), so the snails can be big; the stone numbers sit under their stones; a cream rail above (heat, dice, tickets, piles); the status big in the middle; the lower third swaps the punters, the pick and the heat board. Never shows which snail a race card backs until the end.
- **End:** the purse winner's face and name as the headline ("Amara takes the purse"), the derby line under it ("Sky wins the derby · You finish 3rd"), the finish, race bets turning over (wrong first, then right from small to big), the purse, highlights; Back to room on 30 s and Play again.

## QA passes (Nam Int)
- **Pass 1** (admin/qa/shellout-pass1.md): culture clean, phone fits. Fixed: the pick and the heat board covered the path (moved into the deck); the TV was the phone board turned sideways (now a straight with a rail and a lower third); stacked shells hidden (taller step); "3th" (CLDR ordinals); TV end clipped; names said twice; "leg" was Camel Up's word (now "heat") and the engine header named Camel Up; payouts didn't move (flying tickets, cards, coins); the end celebrated the snail, not the purse winner; first-turn hint; Roll ghost on selection; darker stone numbers; ticket values at 8 players; a four-high scene.
- **Pass 2** (admin/qa/shellout-pass2.md): 13 of 19 fixed. Fixed after it: TV snails wider than a stone merged stacks (a snail is now no wider than its stone and the badges sit on the shells); a four-high stack climbed into the row above on the phone (tall stacks squeeze and fan); the clock chip's seconds clipped (chip width); TV end highlights clipped; landing rings looked like rank badges (now dashed rings, no number); TV names cut short at 8; the end art (purse winner's face); row titles said "Leg".
- **Pass 3** (admin/qa/shellout-pass3.md): **SHIP**, all pass-2 tickets fixed. P2 polish fixed after it: bigger TV snails (slimmer punter cards); in a tall stack the two leaders' badges sit side by side on their own shells; landing rings hug their stone and the slug's ring is cream; stickers in Baloo 2; TV stone numbers under the stones; the phone end at 650 with 8 players drops the highlights heading so the line shows; "You finish 3rd" on its own line. Left as is: the cover's road is a high camera rather than a true low angle.
- **Open:** the cover is a strong tile but could push the low-angle poster perspective further (P2). Motion (hops, flights, stickers) was checked in code, not in a recording (test/record.mjs not run by instruction).

## Sources (research)
- [Camel Up (BoardGameGeek)](https://boardgamegeek.com/boardgame/153938/camel-up) and the 2nd edition rulebook (2018): track, dice, tickets, payouts, crazy camels.
- Reviews at board-game.co.uk, Zatu, Shut Up & Sit Down and Dicebreaker: the stacking moment, "a lottery with friends", fiddly crazy camels and desert tiles.
- Snail racing: the World Snail Racing Championships, Congham, Norfolk.
- Bubble Arena (read only): docs/DUATRAU.md, games/duatrau/engine.js, mechanics only.
