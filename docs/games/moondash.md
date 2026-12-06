# Moon Dash (`moondash`)

A **push-your-luck card race played all at once**, lite. 2–8 players, about 10–12 minutes by the bot model (closer to 15 with people talking), under a minute to start. Built 6–7 Dec 2026: research, this doc, `games/moondash/engine.js`, `strings.js`, `test/moondash-sim.js` (all green), then the UI, the art and the cover, the scenes and rows, and three Nam Int passes (see the end of this doc).

**Pitch:** a launch pad, a row of home-made rockets, and the Moon. Every launch, all rockets lift off together. Each count, everyone picks in secret: **Burn** another fuel cell, or **Coast** and bank the launch. Burn a number you already hold and your engine **fizzles**: nothing this launch. And a fizzled pilot turns **Gremlin**, with one jinx to throw at a rocket that is about to coast. First past the Moon wins.

**Brag hook:** "Four cells, a 7 on board, 40% to fizzle, and I coasted. The gremlin guessed wrong."

## Why a second Flip 7 game, and how it differs

High Board (`highboard`) is already our turn-based Flip 7: one climber at a time, a shared deck, targeted action cards. Boom Brew (`brew`) is our push-your-luck *elimination* game. Moon Dash is the third shape of the motif, and it is built to feel different from both:

| | Boom Brew | High Board | **Moon Dash** |
|---|---|---|---|
| Who acts | one player at a time | one climber at a time | **everyone at once, every count** |
| The bust | you are out of the game | you lose the round | you lose the launch **and turn Gremlin** |
| The deck | one shared pile | one shared deck | **a crate per rocket, the same cards for everyone** |
| Interaction | attack cards | Whistle, Splash, Ring | **secret picks; the fizzled jinx the flyers** |
| Win | last one standing | first past the goal | **first past the Moon** |
| Look | cartoony storybook, green | Matisse cut-outs, chalk white | **risograph print, cream and orange on blue dots** |

## Name

| Option | For | Against |
|---|---|---|
| **Moon Dash** (pick) | Says the race and the place; two short words; reads well on a tile; a web search (Dec 2026) found no published game by this name (only unrelated mobile games called Moonrush, Moonship, Tap to the Moon) | A little generic |
| Moon or Bust | Names the bust | **Taken:** a 2021 student-designed game, *Moon or Bust!* (Wesleyan) |
| Fizzle | Names the bust | Sounds like a failure; not a race |
| Liftoff / Blast Off | Lively | Many kids' games and apps by these names |
| Gremlins | The twist | A film trademark |

Id `moondash` (state `s.md`, options `s.mdOpts`, prefix `md`).

## Research notes

**Flip 7** (The Op, 2024): turn by turn, flip from one shared deck onto your own row or stop; a number you already hold busts you; seven different numbers is a bonus and ends the round; cards 0–12, N copies of N, modifiers and three action cards; first to 200. What players love: it teaches in a minute, every flip is a small drama, the deck composition makes odds feel readable. What they complain about: heavy luck, **downtime once you bust**, **multiplayer solitaire** (only the action cards touch other players), and pen-and-paper scoring.

Its best descendants and cousins solve those two complaints in two ways, and Moon Dash borrows the shape of both:
- **Diamant / Incan Gold** (2005): everyone decides *at the same moment* and *in secret* whether to stay or leave, then all hands open together. No waiting for one player, and the reveal is a table moment.
- **The Quacks of Quedlinburg** (2018) and **Cubitos** (2021): everyone pushes their luck *at once* from their *own* bag or dice, and the scores race along a track. No downtime, and the odds of your own bag are yours to read.

Bubble Arena's Bày Lá was read as a mechanics reference only (its round flow); no text, theme or art came across.

## The lite cuts

- **No action cards that pick a target.** The only targeting is the gremlin's one jinx, and it is a secret pick in the same count as everyone else's, so the game never stops for one player's choice.
- **No "N different" bonus that ends the round.** In a simultaneous game there is no reason to cut others short.
- **One card on liftoff, never a decision:** the first cell can't fizzle, so the first real choice is count 1.
- **The app keeps score.** Every total, the launch's gain, the track to the Moon.

## The twist: Gremlins

When your rocket fizzles you are not out of the fun: you turn **Gremlin** for the rest of the launch, with **one jinx**. Every count you secretly either **fire it at a rocket still flying, or wait**. If that rocket picked Coast this count, it must **burn one more cell before it coasts** (one, however many gremlins jinxed it). If that cell fizzles it, you score **Gotcha: +10**. If the rocket burned anyway, the jinx is spent for nothing.

It answers Flip 7's two big complaints at once: the busted player has a decision every count (downtime), and the flyers have to read each other ("Erik has 30 and a 7 on board; he'll coast now"), and the gremlins have to read the flyers (solitaire). It also turns the end of every launch into a little duel of guesses.

## Our numbers (distance includes the numbers)

| | Flip 7 | Moon Dash |
|---|---|---|
| Deck | one shared deck, 94 cards | **a crate per rocket, 32 cards, the same in every crate, fresh each launch** |
| Numbers | 0–12, N copies of N (higher = more copies) | **1–13 in a bell: 1 1 2 2 3 3 4 3 3 2 2 1 1 (28 cells)**: the middle numbers run hot, the ends are safe (a 1 or a 13 can never repeat) |
| Modifiers | +2, +4, +6, +8, +10, ×2 | **Booster +5 ×2; Slingshot ×1 (your biggest cell counts twice)** |
| Actions | Freeze, Flip Three, Second Chance | **Parachute ×1 (a fizzle keeps half)**; no targeted actions |
| Bonus | 7 different: +15, ends the round | **none**; **Gotcha +10** for a gremlin's jinx that fizzles a rocket |
| Turns | one player at a time | **everyone at once, secret picks, one reveal** |
| Target | 200 | **The Moon at 400 (lobby: 250 / 400 / 550)** |
| Theme | abstract numbers | **a home-made rocket race to the Moon** |

Why a bell: the risk of a cell is how many copies of it are left, so the colour of a cell (warm = many copies) tells you how dangerous it is to hold. A 7 in your row is a hot coal; a 13 is pure profit. "Always stop at N cards" plays badly because two rows of four cells can have very different odds. The sim checks it (Fairness).

## Theme

A summer-night science fair gone big: home-made rockets on a launch pad, a crate of fuel cells each, and the full Moon. Burning is daring, coasting is poise, a fizzle is a cough of smoke and a parachute, and the gremlin is the little nuisance every pilot blames. Playful and quick, not epic. Nothing in it is tied to one country.

## Art direction

- **Mood:** brisk, cheeky, hopeful.
- **Style reference:** **risograph print**, the two- and three-ink look of riso zines and mid-century science picture books: inks overprint (multiply), flat shapes, halftone dots for shade and sky, a slight misregistration between inks (one ink sits a pixel or two off), a little paper grain. No outlines on the shapes; text is set in the shell's Baloo 2.
- **Palette (four inks on paper):** cream paper `#F7EFDD`; federal blue `#2B4593` (the sky dots, the text, the cool cells); fluorescent orange `#FF6A3D` (flames, the hot cells, fizzles, the primary button); sunflower `#FFC23A` (the Moon's glow, Gotcha, my turn, the warm cells); and blue at 25% as the light tint. No other colours.
- **Light:** flat. Shade is only ever halftone dots of the same ink.
- **Empty space:** at least half of every frame is plain paper or plain dotted sky.
- **The cards:** fuel cells, cream tiles with a rounded cap like a battery; the number big in ink, the cell's band coloured by its copies: 1 copy blue, 2 light blue, 3 sunflower, 4 orange.
- **The gremlin:** a small blue imp with big ears and orange eyes, holding a spanner: the only character in the game, drawn in two inks.
- **Cover:** a federal-blue night with cream halftone dots that grow towards a fat cream launch plume; one orange rocket lifting off nearly straight up; the gremlin dangling from its fin over the plume; the sunflower Moon top right (craters printed as orange dots, not paper holes, so it never reads as a cookie). The rocket and the gremlin sit on a paper knock-out so blue stays readable on blue. The first draft (cream paper, diagonal climb) read as High Board's twin at 300 px and was redrawn after Nam Int pass 1.
- **In play:** the phone is cream paper with a band of dotted sky at the top; lanes for every rocket; the TV puts every lane on the left and the race to the Moon (a dotted sky column with a rocket per player climbing to the Moon) on the right.
- Everything is hand-made SVG in `games/moondash/art.js`; the cover is rendered by `art/moondash/make_cover.py` from the same shapes.

## Rules as built

- **Players** 2–8. **The Moon** 250 / 400 / 550 (default 400: the game lasts about the same at every size, because everyone flies at once; 250 is a 7-minute quickie, 550 a long evening race). The first tuning had the Moon at 250, which the model put at 7 minutes; the brief asked for about 15, so the default moved to 400. **Each count** 6 / 10 / 15 s / off (default 10).
- **A launch:** every rocket gets a fresh crate (the same 32 cards, shuffled) and lifts off with one cell. Then counts: every flyer picks Burn or Coast in secret; every gremlin with its jinx picks a rocket or waits. When every pick is in (or the clock runs out: flyers coast, gremlins wait), a short beat shows every tick, then everything is revealed at once.
- **Burn:** flip the top cell of your crate onto your row. **Coast:** bank this launch's score.
- **Fizzle:** a number you already hold. This launch scores 0 (half with the Parachute) and you turn Gremlin.
- **Score:** the cells summed, plus the biggest cell again with the Slingshot, plus 5 a Booster.
- **Gremlins:** one jinx a launch, fired or held each count. A jinxed rocket that coasts burns one cell first, then coasts if it survives. A fizzle by jinx: Gotcha, +10 to every gremlin who jinxed it.
- **The launch ends** when no rocket is flying.
- **The end:** after a launch, if someone is at or past the Moon and leads alone, they win. A tie at the top flies another launch.
- **Leavers** coast at once and sit out; their total stays but they can't win. Fewer than two left: the game ends.

## Clocks (D12)

| Stage | Clock | At zero | Label |
|---|---|---|---|
| A count, I'm flying | the count clock | I coast | "You coast" (ring on Coast) |
| A count, I'm a gremlin with a jinx | the count clock | I wait | "You wait" (ring on Wait) |
| A count, I've picked / I'm out of it | the same clock | the count locks | "Count locks" (wait chip) |
| The launch result | 15 s | the next launch starts | "Next launch starts"; ✓ from everyone starts it sooner |
| Liftoff, the lock, the reveal | beats, no clock | — | — |

## Strings (D13)

All player-visible text is in `games/moondash/strings.js` (English). Plurals use `{one, other}`. Log lines are `{k: 'moondash.log.<key>', p}`; the sim checks every key written in 300 games exists.

## Bots

EV-based: a bot burns while (1 − p) × the expected gain of one more cell (its own crate's make-up) × its nerve is more than p × what a fizzle costs (half with the Parachute). Its nerve is steady per name, rises when it trails or the leader nears the Moon, and armed gremlins make coasting a little scarier. It coasts at once when coasting wins. A gremlin bot fires its jinx at a rocket whose odds say "coast now" (20%+ to fizzle), the leader first, and otherwise waits.

## Privacy

Hidden: the order of every crate (it never leaves the server: the view has no crates, only the odds), and this count's picks (my own pick and who has locked in, never what anyone else picked, until the reveal). The sim checks every view in 300 games.

## Sim results (`node test/moondash-sim.js`, all green)

Rules tests (liftoff, the secret count and its reveal, fizzles, Parachute, Slingshot, Boosters, the gremlins' one jinx, the forced cell, Gotcha, a whiff, the clocks, the end and ties, leavers, the host, privacy, string keys), then 600 bot games at each size. Length model: a count lasts as long as its slowest picker (1.5–4.5 s each), plus the lock and reveal beats; a launch result 8 s. The length check fails if the median passes 15 minutes or the 90th percentile 16; the seat check fails if any seat's wins stray more than four standard deviations from fair.

### Sim results, full run (7 Dec 2026, the Moon at 400, 600 games a size)

| Players | Launches | Counts a launch | Fizzled rows | Avg coast | Gotchas a launch | Length median (10–90%) | Wins by seat | Leader after launch 3 lost |
|---|---|---|---|---|---|---|---|---|
| 2 | 16.8 | 4.9 | 34% | 32.0 | 0.04 | 10.4 min (9.0–12.1) | 51 49 | 34% |
| 3 | 16.0 | 5.3 | 37% | 33.1 | 0.10 | 11.0 min (9.3–12.7) | 30 36 34 | 50% |
| 4 | 15.5 | 5.7 | 38% | 33.6 | 0.16 | 11.1 min (9.6–13.0) | 25 27 25 24 | 57% |
| 5 | 15.1 | 5.9 | 39% | 34.2 | 0.22 | 11.5 min (9.8–13.0) | 21 19 18 20 22 | 60% |
| 6 | 14.7 | 6.1 | 40% | 34.7 | 0.30 | 11.6 min (10.0–13.2) | 19 16 16 14 17 18 | 69% |
| 7 | 14.6 | 6.2 | 41% | 35.0 | 0.35 | 11.7 min (10.1–13.4) | 15 17 14 12 13 15 15 | 70% |
| 8 | 14.3 | 6.4 | 42% | 35.2 | 0.41 | 11.7 min (10.2–13.3) | 13 14 14 13 12 12 12 10 | 73% |

Fixed strategies against the adaptive field (1,200 games each):

| Strategy | 2 players (fair 50%) | 4 players (fair 25%) | 6 players (fair 17%) |
|---|---|---|---|
| stop at 3 cells | 26% | 6% | 2% |
| stop at 4 cells | 47% | 19% | 12% |
| stop at 5 cells | 43% | 20% | 13% |
| stop at 6 cells | 27% | 10% | 8% |
| stop at 25 | 44% | 14% | 8% |
| stop at 30 | 47% | 21% | 12% |
| stop at 35 | 46% | 22% | 13% |
| never jinx | 49% | 22% | 14% |

Nothing beats fair. The length is the bot model's: people talk and hesitate, so a real table should land near the 15 minutes the brief asked for. The Moon at 250 gives 6–7 minutes, 550 about 16.

## Fairness (no dominant strategy)

One player follows a fixed rule; everyone else plays the adaptive bots; seats and names are shuffled every game. No fixed rule may win more than its fair share (plus sampling noise). The best fixed rules (stop at 4–5 cells, stop at 30) come close to fair; none beats the adaptive field, because the bell crate makes the *same* number of cells very different in risk. Never jinxing costs a few points of win rate, so the gremlin's choice matters.

## Engine interface

`make(Engine)` returns `{start, again, act, tick, due, needed, botMove, kick, view}` plus the constants, `buildCrate`, `rawOf`, `scoreOf`, `oddsOf`, `gainOf`, `botBurn`, `botJinx`. Moves: `burn`, `coast`, `jinx {to|null}`, `next`, `endgame`. Stages: `flip` (liftoff or a reveal, a beat), `count`, `lock` (a beat), `result`, `done` (a beat), then the phase `over`. `view()` gives every row in full, each flyer's odds, `locked` per player during a count, `myPick` (mine only), `last` (the newest reveal: every flip with its result, forced or not and by whom, every coast, the jinxes), `hist` (per launch: scores, gain, Gotchas, fizzles, totals), `stats` at the end.

## Nam Int passes

Reports (git-ignored): `admin/qa/moondash-pass1.md`, `-pass2.md`, `-pass3.md`.

- **Pass 1** (21 tickets): a strong first pass; the loop teaches itself in one count and feels unlike High Board and Boom Brew. Fixed: the reveal pre-showed the gremlin's Gotcha (`pres()` now rewinds the gremlins too); stickers covered the cell that explains them; the cover was High Board's twin (redrawn night-blue); the Gotcha plural; 8 lanes at 650; the TV hid its race behind the result (now beside it, rockets twice the size, names); a TV Gotcha splash; my jinx target marked; readable Burn/Coast icons; the coasted look; the Launch label; the rules title contrast.
- **Pass 2** (17 tickets): the big fixes landed. Fixed: stickers moved to the lane's top edge and replace the state they repeat; result and end rows fill the panel; the TV end keeps the race; the victim is told who jinxed them ("Gotcha! Erik jinxed you"); 2 players at 650 (lane rules scoped to the phone); TV rockets fly above the names; the splash lists every victim; shorter wait lines; the cover's gremlin over the plume.
- **Pass 3** (11 tickets, verdict "not yet" for two P1s, both fixed after): the phone end's blank bottom third (the end now grows, highlights at the bottom); the TV race never reached the Moon (tracks run up under it, the winner lands with a sunflower flash). Also fixed: stickers hide the whole lane state they repeat, "Parachute!", a two-line wait slot for long locales, bigger 2–3 player lanes on tall phones.
- **Left open on purpose:** result rows don't animate a re-sort; no gremlin→victim arc on the phone (the TV splash names both); a faint arc at the result panel's top-left (source not found in stills); a design note that a pilot who coasts at count 1 watches 4–6 counts (the gremlin role fixes it only for those who fizzle).
