# Spin Cycle (`spin`)

Game #14 on the roster (docs/ROSTER.md): **shed your hand first**. Match the card on top by its load or its garment, pile the
washing on your neighbour, and be the first with an empty basket. Built from the mechanics of the colour-matching shedding
family (Crazy Eights, 1930s; its best-known commercial descendant, 1971); every name, number, picture and word is ours.
2–8 players, about 6–12 minutes at the default settings (2 hands), explained in one sentence.

Built 6–7 Dec 2026 in one go: research, this doc, `games/spin/engine.js`, `strings.js`, `art.js`, `ui.js`, `spin.css`,
`meta.js`, `test/spin-sim.js` (all green), harness scenes `test/scenes/spin.js` (recording scene `spinrec`), shot rows
`test/rows/spin.mjs` (prefix `sc`), the cover (`art/spin/make_cover.py`).

**Pitch:** laundry day at the launderette. Your hand is your laundry basket. Put down a card that matches the load in the
machine (its colour and pattern) or the garment on top (sock on sock). Dump a Heap on the next player, answer their Heap with
a bigger one, and when someone hits **Spin**, the drum turns round and everyone's washing moves one seat along.

**Brag hook:** "I piled an Overflow on top of two Heaps and Lukas took eleven."

## Name

| Option | For | Against |
|---|---|---|
| **Spin Cycle** (pick) | Names the twist (the Spin card turns the table and spins everyone's cards round) and the world in two common words. Reads well on a cover, says "laundry" at once, a little cheeky. | Two words where some of ours are one; "cycle" is a soft cluster in some accents (still easy). |
| Wash Day | Plain, warm, says the world. | Says nothing about what you do; sounds like a chore. |
| Basket Case | A joke on the hand as a basket, and on the panic of a +11. | An idiom many non-native players won't know; mildly unkind. |
| Heap! | One word, the shout of the attack card. | Says the attack, not the goal; easy to misread as a chore list. |

## Research: why the shedding-and-matching family works, and what players complain about

What makes it work (from reviews, rule-variant forums and family-game write-ups):
- **One rule to start**: match colour or face. Anyone gets it in ten seconds, and every turn has a yes/no answer.
- **Hate cards**: skip, draw-two, draw-four are where the laughs live: a turn aimed at a person.
- **Stacking** (house rule, not in the official rules): the most-played variant by far, because it turns a draw into a hot
  potato that grows. Officially banned, which is why so many players think it is the rule.
- **The comeback**: one bad draw doesn't end you; the person nearly out is the target of everyone's attacks.

Complaints we design against:
- **Too long**: official play goes to 500 points over many hands; a single hand of 4 can drag past 15 minutes with a
  108-card deck and 7 cards each. → Smaller deck (85), smaller hand (6), a fixed number of hands (1/2/3), score = cards
  left (no face-value maths).
- **The "call it" rule**: forgetting to shout at one card is a penalty game between friends; on phones it is a button race
  that punishes the slow and the deaf. → Cut. A basket on its last card shows **Last card!** on its seat for everyone.
- **Drawing until you can play** (a common house rule) makes hands run forever. → Draw one; if it fits you may put it down.
- **Nothing to do off-turn**: you watch 5 other people play. → The Spin makes everyone act at once, and the pile can land on
  you any turn.
- **Colour-only reading**: red/green players can't tell some cards apart. → Every load is a colour and a pattern.

## The deck (and what is not the commercial game's)

| | Commercial original | Spin Cycle |
|---|---|---|
| Cards | 108 | **85** |
| Suits | 4 colours (red, yellow, green, blue) | **5 loads**, each a colour + pattern: Whites (plain), Orange (stripes), Teal (checks), Violet (zigzags), Darks (near-black, cream stitching) |
| Faces | numbers 0–9 | **6 garments** (sock, undies, tee, jeans, dress, hoodie), two of each per load: 60 |
| Skip | 2 a colour | **Out of Order**: 2 a load (10) |
| Reverse | 2 a colour | **Spin**: 1 a load (5): reverses **and** everyone passes a card along |
| Draw two | 2 a colour | **Heap**: +3, 1 a load (5) |
| Wild | 4 | **Bleach**: 3 |
| Wild draw four | 4 | **Overflow**: +5, 2 |
| Hand | 7 | **6** |
| Stacking | not allowed | **Pile on**, a lobby option, on by default: any Heap or Overflow on any pending pile |
| Call at one card | yes, with a penalty | **none**: the seat shows Last card! |
| Scoring | face values, to 500 | **1 point a card left** in the other baskets; 1, 2 or 3 hands (default 2) |
| Look | ovals on four flat colours, numbers | pop-art laundry: garments, patterns, Ben-Day dots |

## Rules as built

- 2–8 players, six cards each; the first top card is always a plain garment. The player after the dealer starts; the
  dealer moves one seat each hand.
- **Your turn**: put down a card that matches the **load in play** or the **garment** on top (an action matches the same
  action: Spin on Spin), or a wild. Can't or won't: **Draw** one. If it fits you may put it down at once, otherwise (or
  **Keep**) your go ends. An empty deck reshuffles the pile under the top card.
- **Out of Order**: the next player misses a go (with 2 players you go again).
- **Heap** (+3) and **Overflow** (wild, +5): with Pile on, the next player either piles another Heap or Overflow on top (the
  pile grows and moves on) or takes the lot, and their go ends. With Pile on off, the next player takes it at once and
  misses their go. A Heap played as your last card still lands.
- **Bleach** (wild): pick the load. Overflow picks the load too.
- **Spin** (the twist, below).
- **Going out**: the first empty basket wins the hand and scores a point for every card left in the other baskets.
  Most points after the last hand wins; ties share.
- Leavers: their basket goes under the deck; the turn and the Spin skip them; under 2 players the game ends.

## The twist: the Spin

A Spin turns the direction round, then the drum spins: everyone at once picks one card from their basket, and every
picked card tumbles one seat along in the **new** direction. Counts never change; who holds what does. It gives everyone
something to do off-turn, it lets you dump your least useful card (and hand someone your Out of Order you couldn't use),
and it can break someone's perfect basket. The clock (15 s) passes your least useful card for you (never a wild). With
2 players the two cards swap. A Spin as your last card simply wins.

## Lite version (about 15 minutes at most)

The default (2 hands, 20 s turns, Pile on) runs about 4–9 minutes from 2 to 8 players at the sim's bot pace, and
about 6–12 at a real table; 6–8 players are capped at 2 hands, so the longest promise is 5 players at 3 hands, about 15 minutes. The hands option was 1/3/5 in the
first build; the shots showed the lobby promising 31 minutes for 8 players at 5 hands, so it became 1/2/3 with 2 as the
default. Cut from the full game: the call at one card, face-value
scoring, draw-until-you-can, playing a drawn card that doesn't fit, challenge on the +4, jump-ins, seven-swap / zero-rotate.
The lobby minutes line is hands × (2.6 + 0.45 × players).

## Theme

A launderette after dark, painted as pop art. Machines with round doors, baskets, a pile of washing that only grows. The
cards are garments in five loads; the actions are things that go wrong at a launderette (a machine out of order, a heap of
someone else's washing on your chair, bleach, the drum overflowing). Universal: nothing local, every garment worn
everywhere, no words on the cards.

## Art direction

- **Style**: pop art in the manner of the early 1960s consumer-object paintings: thick even ink outlines (#1B1720), flat
  fills, Ben-Day dots for tone, hard offset shadows, no gradients, no gloss, no glow. Bold and loud, but each card has one
  picture with room round it.
- **Signature**: hot pink (#FF6FAE field, #F2559B dots). No other cover in the set is pink; it reads at thumbnail size next
  to navy, green, brown, cream, saffron, black, teal and red/yellow.
- **Palette**: cream cards (#FFF4DE) with ink rims; load fills Whites #FFFFFF, Orange #FF8A1F with cream stripes, Teal
  #12A594 checks, Violet #7A4BD6 with lilac zigzags, Darks #26222E with cream stitching. Every load is colour + pattern, so a
  colour-blind player reads them.
- **Cards**: the garment large in the middle, filled with its load; a small index top-left (the same picture, or +3 / +5);
  actions and wilds are pictures too (a crossed-out machine, a curling arrow drum, a heap of washing, a bleach bottle, a
  foaming drum). The back: ink with a cream porthole and pink Ben-Day dots behind the glass.
- **Table**: a big machine door in the middle; the pile sits behind its glass, the load in play is the door's glass tint,
  the direction rides on the rim as chevrons. The others sit round the top (phone) or the oval (TV).
- **Motion**: cards fly from a seat to the door; a pile taken bursts toward the taker (bigger burst for bigger piles: 6+
  shakes, 10+ shakes harder); the Spin turns the rim and slides cards one seat along.
- **Cover** (`art/spin/cover.webp`, from `make_cover.py`, all in code): tangerine-striped undies flung up and right out of a
  washing-machine door cropped in the lower-left corner, ink speed lines behind, one dark sock tumbling after, a few
  water drops; the hot-pink Ben-Day field. No text.
- Nothing here needs painting. If the art pass wants a richer cover, the same composition painted in the same flat pop-art
  manner (no airbrush, no 3D) is the brief.
- Avoid: rainbow ovals, numbers on faces, anything that looks like the commercial deck; soap-bubble clichés with glossy
  highlights; filling every corner.

## Screens (D11 skeleton)

- **Phone**: the top strip (hand dots, "Hand n of N", the Rules pill) · the status line · the table (the others round the
  top on an arc with their counts, the door in the middle, the deck bottom-right) · my basket (one row, overlapping, swipe
  sideways; playable cards stand up, the rest dim) · the button row: my turn [💬][Draw / Take n / Keep ◔][Put down]; the
  Spin [💬][Pass ◔]; the board [Next hand ◔]; otherwise the wait slot. A wild lifted shows five load swatches round the door.
- **Board** (between hands): who went out, what everyone was left holding (their cards turned face up), +n, the totals.
- **End**: the winner, one story line ("Decided in hand 2: Lukas went out for +14"), a chart by hand, highlights (biggest
  pile taken, most Overflows, most Spins, best hand, most Out of Orders, most cards drawn).
- **Big screen**: the seats round an oval, the door and deck in the middle, the latest moves in a column on the right, the
  clock plate. No basket is ever shown.

## Clocks (D12: the label says what happens at zero)

| Stage | Clock | At zero |
|---|---|---|
| Turn | 15 / 20 / 30 s / Off | draws (and keeps) |
| Pile on me | the turn clock | takes the pile |
| Drew a card that fits | 8 s | keeps it |
| Spin | 15 s (none when Off) | passes the least useful card |
| Board | 25 s | next hand |

## Strings (D13)

Every player-visible string is in `games/spin/strings.js` (130 keys). The engine writes `{ k: 'spin.log.<key>', p }`; card ids
become names through the `I18N.vars('spin', …)` hook. The sim checks every log key exists, no em dashes, nothing
Vietnamese, no trade name.

## Bots

`botMove`: in the Spin, pass the least useful card (`worth`: cards that share its load or garment keep it, wilds never go);
under a pile, pile on if you can; otherwise prefer a card of the load you hold most, keep wilds for last, attack the next
player when they are on few cards; a wild names the load you hold most.

## Sim results (`node test/spin-sim.js`, all green, ~2.6 s)

1,540 bot games across 2–8 players, every clock, Pile on and off, with leavers: every card accounted for at every step;
privacy holds at every stage of 40 games. At the bot pace (turn 3.2 s, draw 2.2 s, pass 6 s, board 10 s), 3 hands:

| Players | Turns a hand | Spins a hand | Piles taken a hand (avg size) | Draws | Minutes |
|---|---|---|---|---|---|
| 2 | 37 | 1.6 | 2.0 (4.1) | 33% | ~6.3 |
| 4 | 46 | 2.0 | 2.8 (4.2) | 29% | ~8.2 |
| 5 | 54 | 2.5 | 3.3 (4.3) | 29% | ~9.8 |
| 8 | 76 | 3.6 | 5.3 (4.3) | 29% | ~12.7 |

Hand wins by seat stay within a few points of even at every size. Biggest pile taken in the sim: 25.

## Engine interface

`window.SpinCycle = make(Engine)`: `start, again, act, tick, due, needed, botMove, kick, view`, plus `DEFAULTS`,
`OPTS_OK`, `newDeck`, `loadOf`, `kindOf`, `isWild`, `sortHand`, `fits`, `worth`. Moves: `{type:'play', card, color?}`,
`{type:'draw'}`, `{type:'keep'}`, `{type:'pass', card}`, `{type:'ready'}`. Stages: `turn`, `spin`, `tumble`, `out`, `board`,
`end`. `view()` never shows another basket; it carries `playable`, `drew`, `myPass`, `suggest`, `swap` (my own pass),
`result` on the board, `hist`, `stats` at the end, and per seat `count`, `turn`, `next`, `passed`, `ready`.

## Nam Int pass 1 (admin/qa/spin-pass1.md): what changed

Verdict: no P0. There were 25 tickets: 12 P1 and 13 P2. Distance and English were ⚠️ and Culture was ✅. Fixed:

- **Fit at 650 px, phone:**
  - with 7 other seats on a short table, the seats and the door shrink;
  - "Last card!" takes the place of the card count, so seats never jump or collide;
  - the selected card lifts 14 px instead of 20, so the Spin no longer clips;
  - on the board, my basket steps aside, the leftovers grow and sit on one row (6, then +n), and the rows spread down the panel;
  - the end chart grows to fill the panel and gets a hand legend ("Hand 1 · Hand 2 …").
- **Fit, big screen:** the load tag sits above the door, clear of the bottom seat; the leftovers on the board are bigger; the end screen tightens for 6+ players.
- **Nothing twice:**
  - on others' turns the status line says who plays next ("Then Erik" / "You're next"), and the wait slot says who is up;
  - the pile's +n shows only on the door;
  - status lines: "Piled on you!" and "It fits!";
  - when a hand ends, the status reads "Lukas empties the basket!" and the wait slot "Counting the baskets". "is out" is gone everywhere, including the end story.
- **Status pills** are flat plates; only buttons have an ink ring.
- **The next seat** wears a dashed ring, as in the shell's player list.
- **My passed card** stays lifted and ghosted, with a dashed outline, until the tumble.
- **A long basket:** wilds show first, the right edge fades, and on my turn the first card that fits scrolls into view.
- **Copy:**
  - Pass is now **Pass it on**, and it moved into the Draw slot, so the clock never jumps sides;
  - the highlights read "Most Overflows: Erik (2)", with no "2 times".
- **Distance:**
  - the Spin card is a porthole with a sock tumbling in the suds, with no double arrow;
  - the Heap and Overflow index is in ink, not red;
  - the scenes deal 6 cards, not 7.
- **Whites** have a fine blue-grey dot pattern, so every load is colour plus pattern.
- **The undies** have a small waistband notch instead of the odd gusset.
- **The cover** shows a corner of the machine body, with a slot and a dial, so the door reads as a washer.
- **Flow:**
  - with the turn clock Off, the Spin still has a 25 s clock;
  - the soft hand cap went from 600 to 240 turns, ending on the fewest cards.

Not done:

- **#19, the board ranking animation:** a hand is winner-takes-all, so the only move is the winner's total.
- **#25, the length cap (decided after pass 1):** 6–8 players (6 at 3 hands would promise 16 minutes) play at most 2 hands (engine `CAP7`; the lobby's minutes follow), so every lobby promise stays under 15 minutes. **#19:** skipped by decision.
- **The faded TV board avatars (P2):** not found quickly; still open.
- **Motion and sound:** still unchecked from stills; they need the recording (spinrec).

## Nam Int pass 2 (admin/qa/spin-pass2.md)

**Verdict:** no P0. Of the 25 pass-1 tickets, 18 are fixed, 4 partly fixed, 1 open and 1 skipped. Culture ✅, Distance ✅, English ⚠️ (one nit). There were three new findings.

**Fixed after pass 2:**
- The lobby at 6 or more players offers only 1 or 2 hands, snaps a 3 down to 2 and adds a hint line ("Up to 2 hands with 6 or more players").
- The big screen's headline names the player who is up ("Sofia's turn", "Lukas: take 8 or pile on"). The phone keeps "Then …", and the dark plate is used only for "Piled on you!".
- The highlights all use one format, "Label: name (n)".
- On the board, the ready ✓ moved after the name, off the avatar.
- A lifted card rises 12 px, so the long locale no longer clips at 650.
- The end screen spreads its highlights.
- The big screen's seat counts are bigger.

**Still open, all P2:**
- The picker tiles still cover the top card's edges.
- The phone end leaves a smaller empty band at the bottom.
- The faded TV board avatars.
- The icon beside the TV seat counts still looks small.
- With 8 players at 650, Erik's "Last card!" plate sits 7 px from Lukas's next-ring, one pixel under the 8 px rule.

## Nam Int pass 3 (admin/qa/spin-pass3.md): SHIP

**Verdict: SHIP.** There is no P0 and no P1. Culture, Distance and English are all ✅. Before the pass, the lead fixed three class collisions with the shell's style.css:
- `.board span { opacity: .75 }` faded the avatars and cards on the TV board; the wrapper is now `.sc-tboard`.
- `.spin`, a shaking 4em rule, hit the Spin hand, the status line and the sticker; these are now `.sc-spinning` and `.sc-spin`, and the Spin status keeps a still −2° tilt.
- `.mini svg` set at 12 px shrank the seat-count icon; the class is now `.sc-mini`.

Pass 3 then scripted an audit of every other bare class and found no further collisions.

**Fixed after pass 3:**
- On the TV, the oval's y radius went from 40 to 43, so the top seat's count clears the load tag.
- The load picker's tiles moved out onto the rim at 54/52 % and got smaller, so the top card stays visible.
- At small tables, the board's rows are taller.

**Left open, both P2:**
- The phone's end screen still has an empty band under the highlights, largest at 2 players. A flex change that tried to spread it squeezed the chart, so it was reverted.
- At 390×650 with 8 players, the end screen shows 2 of its 3 highlights. This is deliberate, because the third doesn't fit.
