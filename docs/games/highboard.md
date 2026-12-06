# High Board (`highboard`)

Game #19 on the roster (docs/ROSTER.md): **a push-your-luck card race**, lite. 2–8 players, about 5–15 minutes, under a minute to start. Built 6–7 Dec 2026: research, this doc, `games/highboard/engine.js`, `strings.js`, `test/highboard-sim.js` (all green), then the UI, the art and the cover, the scenes and rows, and two Nam Int passes (see the end of this doc).

**Pitch:** a summer lido, a diving tower, and everyone climbing their own ladder one card at a time. Each card is a rung. **Climb** to flip another, **Dive** to bank what you have. Flip a rung you already hold and you **belly flop**: nothing this round. Six different rungs is the **top board**: a bonus, and the round ends for everyone. The best dive of each round wins **Gold**. First past the goal wins.

**Brag hook:** "Five rungs, 30% to flop, and I climbed. Top board."

## Name

| Option | For | Against |
|---|---|---|
| **High Board** (pick) | Says the place and the dare at once; two short words everyone knows; "board" doubles as a game board; no other game by this name came up in a web search (Dec 2026) | A little plain; doesn't name the flop |
| Belly Flop | Funny; names the bust | **Taken:** a published card game (Miniature Market, BLG09336) |
| Top Board | The goal of every round | Sounds like a leaderboard app |
| Cannonball | Fun, loud | A known kids' game name; the move is a jump, not a climb |

Id `highboard` (state `s.hb`, options `s.hbOpts`, prefix `hb`).

## Research notes

**Flip 7** (The Op, 2024): each turn you flip a card from a shared deck onto your own row or stop. A number you already have busts you for the round. Seven different numbers is a bonus and ends the round. Number cards 0–12 with N copies of N (79 cards), score modifiers (+2 to +10, ×2), and three action cards (Freeze, Flip Three, Second Chance). First to 200.

What reviewers love: it teaches in a minute, every flip is a small drama the whole table watches, the deck composition makes the odds feel readable, and it plays 3–18 people. What they complain about:
1. **Luck is heavy**: the best strategy is barely better than a coin flip at times.
2. **Downtime for the busted**: once you bust, you watch the rest of the round.
3. **Multiplayer solitaire**: the only interaction is the three action cards; you mostly ignore each other.
4. **Score tracking** with pen and paper is fiddly and slows the rounds.

Bubble Arena's Bày Lá was read as a mechanics reference only (its round flow and its odds chip idea); no text, theme or art came across.

## The lite cuts

- **No opening deal.** Flip 7 deals one card to everyone at the start of a round; here the first move of every turn is yours (you must climb at least once). One less rule, and round 1 starts with a decision.
- **Six rungs, not seven.** Rounds are shorter and the top board is reachable (about 7% of rows).
- **Three action cards, two copies each, not three.** Fewer interruptions; the round stays about climbing.
- **The app keeps score.** Every total, the round gain, the bar to the goal (complaint 4, gone).

## The twist: Gold

At the end of every round, the **best dive** (highest round score; ties share) earns **Gold: +8**. It answers complaint 3: the last climber of the round knows exactly what to beat, the turn order matters, and a modest dive can still steal a round. It answers complaint 2 a little too: a flopped player still watches a race for Gold. In the sim the leader after round 3 loses 25–55% of games (more at more players), so the race stays open.

## Distance from Flip 7 ("distance includes the numbers")

| | Flip 7 | High Board |
|---|---|---|
| Numbers | 0–12, N copies of N (79 cards) | **1–12, ceil(N/2) copies (42 cards)** |
| Modifiers | +2, +4, +6, +8, +10, ×2 | **Style +3 ×2, Style +5 ×2, Twist ×2 ×1** |
| Actions | Freeze, Flip Three, Second Chance (3 each) | **Whistle, Splash (flip two), Ring (2 each)** |
| Bonus | 7 different: +15 | **6 different: +12** |
| Twist | none | **Gold: +8 for the best dive of each round** |
| Deck | 94 cards | **53 cards** |
| Target | 200 | **Auto: 150, or 120 at 7–8 players (lobby: Auto / 100 / 150 / 180)** |
| Start | one card dealt to everyone | **no deal: climb first** |
| Theme | abstract numbers | **a lido diving tower** |

## Theme

A summer lido on a hot afternoon: the tower, the ladder, the pool. Climbing is daring, diving is poise, and the belly flop is the slapstick everyone cheers. The mood is sunny, poised and a little cheeky, the opposite of Boom Brew's spooky slapstick in a cauldron. Nothing in it is tied to one country.

## Art direction

**Matisse's late paper cut-outs** (the *papiers découpés*, 1943–54): flat shapes cut from painted paper, laid on a chalk-white ground, no outlines, no shading, edges a little wobbly from the scissors.
- **Palette:** chalk paper #F6F1E6, ultramarine #2340A8 (the water, the rungs), coral #E5603F (the board, the flop), lemon #F0C23B (Gold, the top board, my turn), sea green #2F8A68 (the Ring), ink #1A2238 for text only.
- **Rules:** at least half of every frame is empty paper; each shape is one flat colour; no strokes, no gradients, no glow, no gloss; shapes overlap without blending.
- **Cover:** the diver tipping nose-down halfway between the board and the water, arms flung wide; the coral board and a two-rail ladder (six rungs) at the top left; a lemon sun top right; a band of water with paper-white wave marks. The only cover on the shelf with a white ground, no outlines and saturated ultramarine.
- **In play:** the cards are cut tiles with a slight tilt each; the end screen shows the winner standing on the board, arms up in a V (winner's phone and the TV), and the coral flopper on every other phone; the big screen's pool runs along the bottom.
- Everything is hand-made SVG in `games/highboard/art.js`; the cover is rendered by `art/highboard/make_cover.py` from the same shapes.

## Rules as built

- **Players** 2–8. **Goal** Auto / 100 / 150 / 180 (default Auto: 150 at 2–6 players, 120 at 7–8, so every default game ends inside 15 minutes; the lobby button reads "Auto · 150" or "Auto · 120" for the table in the room). **Turn clock** 10 / 15 / 20 s / off (default 15).
- **The deck:** 53 cards: rungs 1–12, ceil(N/2) copies each (1×1, 1×2, 2×3, 2×4 … 6×12), and the specials. Cards in play stay out until the deck runs out, then the discard is shuffled back in.
- **A round:** the dealer moves one seat each round; turns go round from the seat after the dealer. On your turn: **Climb** (flip the top card onto your ladder) or **Dive** (bank your score; you must have climbed at least once). A climb is a short beat (1.3 s) so everyone sees the card.
- **Belly flop:** a rung you already hold: your round scores 0 and you sit out the rest of it.
- **Top board:** six different rungs: +12, and the round ends for everyone (climbers bank what they have).
- **Score:** the rungs summed, doubled by the Twist, plus the Style cards, plus the top-board bonus.
- **Specials:**
  - **Ring** (green): saves one flop (the repeat is thrown away). A second Ring must be given to a climber without one (lost if nobody qualifies).
  - **Whistle:** pick a climber (yourself included): they dive now with what they have.
  - **Splash:** pick a climber (yourself included): they flip two cards at once. A Whistle or Splash that turns up during a Splash waits and is played after it.
  - **Style +3 / +5, Twist ×2:** added to the ladder.
  - With one possible target the pick is automatic.
- **Gold:** +8 to the best round score (ties share; 0 gets nothing).
- **The end:** after a round, if someone is at or past the goal and leads alone, they win. A tie at the top plays another round.
- **Leavers** dive at once and sit out; their total stays but they can't win. Fewer than two left: the game ends.

## Clocks (D12)

| Stage | Clock | At zero | Label |
|---|---|---|---|
| My turn, nothing yet | the turn clock | climb | "You climb" (ring on Climb) |
| My turn, rungs | the turn clock | dive | "You dive" (ring on Dive) |
| Someone else's turn | the turn clock | their turn passes | "Turn passes" (wait chip) |
| A pick (Whistle / Splash / Ring) | the turn clock, or 15 s when off | the first climber is picked | "Picked for you" / "Picked at zero" |
| The round result | 15 s | the next round starts | "Next round starts"; ✓ from everyone starts it sooner |
| The flip, the whistle | a beat, no clock | — | — |

## Strings (D13)

All player-visible text is in `games/highboard/strings.js` (English). Plurals use `{one, other}`. Log lines are `{k: 'highboard.log.<key>', p}`; the sim checks every key written in 300 games exists.

## Bots

EV-based: a bot climbs while the chance of a flop times what it would lose is less than the expected gain from one more rung, with a per-name nerve (some are bolder), plus a push when its score would not take Gold. It dives at once when banking wins the game, and almost always climbs with a Ring on. Picks: the Whistle freezes the bot's own good row when the odds turn (18+ points, 20%+ to flop), otherwise stops a rival with a small row (leaders first); the Splash goes to the rival with the most to lose; the spare Ring goes to the climber furthest behind.

## Sim results (`node test/highboard-sim.js`, all green)

Rules tests (turns, flops, the Ring, Twist, top board, Gold, Whistle, Splash and its queue, the spare Ring, clocks, the end and ties, leavers, the host, the reshuffle, string keys), then 600 bot games at each size on the Auto goal (150, or 120 at 7–8 players). The length check fails if the median passes 15 minutes or the 90th percentile passes 16. Length model: 4 s a decision, 1.3 s a flip, 8 s a result.

| Players | Rounds | Flop | Top board | Banked avg | Median length (10–90%) | Leader after round 3 lost |
|---|---|---|---|---|---|---|
| 2 | 5.1 | 23% | 4.3% | 28.9 | 4.4 min (3.4–5.5) | 26% |
| 3 | 4.8 | 26% | 6.4% | 30.4 | 6.1 min (4.8–7.7) | 35% |
| 4 | 4.6 | 28% | 7.1% | 31.0 | 7.8 min (5.5–9.9) | 39% |
| 5 | 4.7 | 28% | 6.8% | 30.8 | 9.8 min (7.3–12.2) | 48% |
| 6 | 4.5 | 29% | 7.3% | 31.1 | 11.3 min (7.7–14.3) | 50% |
| 7 (goal 120) | 3.5 | 29% | 6.6% | 30.2 | 9.5 min (6.4–12.7) | 34% |
| 8 (goal 120) | 3.4 | 30% | 6.5% | 30.1 | 10.9 min (7.1–13.9) | 34% |

Wins by seat are even (within a few points at every size). Goal 100 gave only ~3 rounds, too short for a comeback; 150 gives 4–5. At 7–8 players a round is long, so 150 ran 14.8 min median and 18.7 at the 90th percentile (the table before Auto: 7 players 13.2 min, 9.4–16.5; 8 players 14.8, 10.3–18.7). Auto drops it to 120 there: about 3.5 rounds, with a leader still caught a third of the time. A host who picks 150 or 180 at 7–8 players chooses a longer game on purpose.

## Engine interface

`make(Engine)` returns `{start, again, act, tick, due, needed, botMove, kick, view}` plus the constants, `buildDeck`, `scoreOf`, `oddsOf`, `botClimb`, `botTarget`. Moves: `climb`, `dive`, `target {to}`, `next`, `endgame`. Stages: `turn`, `flip` (a beat), `target`, `result`, `done` (a beat), then the phase `over`. `view()` gives every row in full (everything is public but the deck order), `last` (the newest flip: who, the card, res = add / flop / saved / top / lost / wait / give / pick), `pick`, `splash`, `odds {p, dup}` for the climber, `hist` (per round: scores, gain, gold, flops, totals), `stats` at the end.

## UI as built

- **Phone** (D11): the top strip (round, goal, Rules) · the status line · everyone else as a tower (their rungs stacked bottom up in six slots, the round score on top, avatar, name, total), in turn order from the seat after mine · the middle band (the deck, the newest card flying in with a caption, the flop odds for the climber, or "Ring on") · my ladder (six steps rising left to right, the sixth marked +12; extras; this round; my total of the goal) · buttons: [💬] [Dive] [Climb], the clock on Climb with nothing yet and on Dive after.
- **The flip:** the newest card is held back from the ladder until it lands (700 ms into the beat), so nothing is spoiled; it pops in once and never replays on a re-render.
- **Picks:** the climbers pulse; tap one, then the Whistle / Splash / Give button (it wears the clock).
- **The result:** a panel over the play area (tap to tuck it away): rows by total, the round gain growing on the bar, Gold, Flop, the goal line, ✓ when ready.
- **The end:** the swan (or the flopper), the winner, every round as a segment of each bar, highlights (highest dive, top boards, most Gold, most flops, the biggest splash, Ring saves, most Whistles).
- **Big screen:** every tower side by side above the pool; a side column with the deck, the flip, the odds and the standings; the clock plate; the result panel over it.
- **Sound:** flip, snap, splat + thump + shake on a flop (the big shake only on your own phone), saved, win + confetti on the top board, boing for a Splash, thump for a Whistle, chip + coin for a dive, chipsWin for Gold. With a TV in the room, phones play only their own moments.

## Pass 1 fixes (Nam Int, 6 Dec 2026)

Verdict: culture, distance and English clean; 24 tickets. All fixed except where noted.
1. **The top board showed 0 during its own beat:** `view()` sent a stale `r.score`; it now always sends `scoreOf(r)` (and `flip()` sets it). A sim check covers it.
2. The TV end's gain column cut "Flop": the end has no gain column now (the bars carry every round).
3. **Gold was invisible during a round:** the best banked dive so far wears the Gold medal on its tower (phone and TV), and my ladder says "Gold: beat N", "Gold if you dive" or "Gold so far".
4. The pick button keeps its card name (Whistle / Splash / Give), dimmed until a climber is tapped; the status line asks.
5. During a pick the special card stays in the middle band with one line of help, and every phone and the TV outline who can be picked.
6. The round result: bigger rows, and the round's story under them (top board, Gold with the best dive, belly flops).
7. The phone end: bigger rows and art, highlights at 15 px; the space is used.
8. Towers grow: larger cards at 2–3 others and at 6–8 on tall phones.
9. Said once: no "Belly flop!" status on top of the caption; "Banked. Watch the climb" instead of repeating the score; "No choice: both cards land" when splashed.
10. One name: Gold (rules, result, highlights).
11. During my own flip the status says "Here comes your card…"; after a Whistle, "Sofia blew the Whistle".
12. The end art is per seat: the winner's phone and the TV show the diver's clean entry (redrawn: arms past the head, hands together), every other phone the coral flopper.
13. The cover: the diver is now halfway down from the board (height and the coming flop read at 300 px), the pool's fronds are gone for a lemon sun.
14. Icons: Climb is a coral ladder, Dive a light-blue drop that shows on the navy button, the odds chip is text only.
15. The Goal chip has no icon (the medal is Gold's alone).
16. The rules modal sets the `--guide-*` colours (ink title on chalk).
17. Long-locale captions wrap to two lines.
18. The flopped repeat now lands on top of its tower in the stack (no overlap with "Flop" or "+12"); my ladder is hidden under the result panel (no coral sliver).
19. Rules line 4 (with the real goal of the table): "When someone reaches 150, the top total wins (a tie climbs again)."
20. A tucked result comes back from a "Scores" chip on the status line.
21. TV result: the side column hides, the status names the round once.
22. The end rows have no last-round gain (it read as the whole game).
23. The TV says who splashed whom ("Mateo splashes Sofia: two cards").
24. Tower totals 13 px ink.
New scenes: a spare Ring to give, being whistled, two players.

## Pass 2 fixes (Nam Int, 6 Dec 2026)

Verdict NOT YET: one P1 and 20 P2s, nothing blocking play; 13 of the pass 1 tickets fully fixed, 10 partly. All fixed:
- **P1 the winner's end art read as a quill:** now a standing diver on the end of the board, arms up in a V, the head clear of the body, under the sun.
- The cover's diver tips nose-down.
- Icons: the Ring has narrow bands and a big open hole; the Splash is three drops jumping from a water line.
- The Gold pill is short ("Ahead of 27" / "Gold: beat 27" / "Gold so far"), wraps inside my side column, ink on lemon when it is mine; "Ahead of" no longer promises Gold while others still climb.
- The ✓ ready badge sits top-left on the avatar, off the name.
- The gain column is wider (long-locale "Flop" fits); the result rows are taller at 5 players, and taller again (with bigger avatars) at 2–3; the 2-player end shows up to six highlights.
- 2–3 player towers really grow now (the rule lost on specificity), and shrink back at 650 so names stay.
- After my card lands the status says "Out for this round" (flop) or "Top board!" instead of "Here comes your card…".
- My ladder is outlined when I could be picked; the picked climber turns lemon with a blue edge.
- The round story's text sits in its own span (no stray spaces); the flop line has a coral "Flop" tag instead of a tiny icon.
- No last-round Gold medal on the end rows.
- TV plate: "Mateo picks · auto at zero".
- While someone picks, my wait row says "You might be picked" or "Watch the pick" (not the status again).
- A disabled Dive/Climb is dimmed during beats.
- The TV result hides the towers behind the panel.
- Row hb12 waits for the card to land.

## Before pass 3 (coordinator, 6 Dec 2026)

- **Length:** the Auto goal (150, or 120 at 7–8 players) is the default; the sim checks the median is at most 15 minutes and the 90th percentile at most 16 at every size (8 players: 10.9 min, 7.1–13.9). See Sim results.
- **Scenes and rows:** a reshuffle (hb29; the flip that reshuffles says "Deck reshuffled · N cards shuffled back in"), a Ring nobody can take (hb30), a Whistle during a Splash and then its pick (hb31, hb32), a 2-player TV (hb61), a Whistle waiting on the TV (hb62).
- **Cover:** the flopper's feet taper to points; the head joins the arm (no hairline gap).
- **The 2-player TV:** the phone's n1/n2 card size leaked onto the TV; the TV towers at 2–3 players are now no wider than a tower, with bigger cards.

## Pass 3 fixes (Nam Int, 6 Dec 2026)

Verdict was SHIP AFTER FIXES (no P0; one P1); the verification pass after these fixes says **SHIP** (every ticket fixed; its one new P2, V1, fixed too). Report: admin/qa/highboard-pass3.md.

1. **P1, tower names cut at 390×650:** the name's `overflow:hidden` let flex shrink it to nothing. Name, total, avatar, score and chips are `flex:none`; only the ladder gives (its empty top slots clip first).
2. **The board jumped** when the Gold pill or my Ring chip came and went: my score column has a fixed minimum height (122 px), and the English pill fits one line ("Beat 27", "Ahead of 27"). Measured: my panel is 132 px in every state at 650.
3. **The Ring icon** is a white life ring with four coral bands and an open hole (was green on green, read as a propeller).
4. **"Here comes your card…"** gives way once the card lands: on the phone the line goes back to the turn and the caption beside the card owns the moment (nothing twice; the verification's V1). On the TV a flop or the top board heads the board ("Erik belly flops!", "Mateo reaches the top board!").
5. **The lobby rules** promise the lobby's own goal: Auto by the seats claimed (120 at 8), or the host's pick.
6. **"Biggest splash"** is now "Hardest flop" (the Splash is a card).
7. **The TV caption** is bigger (3.8vh title, 2.4vh line) and wraps to three lines.
8. **Long languages:** "Flop" and "Left" in the result's gain column shrink to fit (`data-fit`); captions get a third line.
9. **The round result** rows grow from under the title to fill the panel.
10. **The end at 2–3 players:** bigger art over the title, taller rows.
11. **After a pick** the other climbers stop pulsing (still tappable).
12. **The winner** stands on the board (was floating 2 units above).
13. A reshuffle on a flop keeps its line ("… · 20 cards shuffled back in").
14. Rows: hb07 (eight seated, Auto 120), hb63 (3-player TV).

Left as is: "Auto · 150" and "150" are the same game at 2–6 players; Auto still moves to 120 when the 7th player joins, so both stay.

## Sources (research)

- [Flip 7 review (What's Eric Playing?)](https://whatsericplaying.com/): the core loop, the luck.
- [Flip 7 review (Meeple Mountain)](https://www.meeplemountain.com/): table drama, the downtime after a bust.
- [Flip 7 review (Tabletop Gaming)](https://www.tabletopgaming.co.uk/): the deck composition, the actions as the only interaction.
- [Flip 7 review (Board Game Review)](https://www.boardgamereview.co.uk/) and [Hexagamers](https://hexagamers.com/): multiplayer solitaire, scoring with pen and paper.
- [Zatu blog](https://www.board-game.co.uk/): player counts, the 200 target.
- Bubble Arena (read only): docs/BAYLA.md and its engine, for the round flow and the odds chip.
