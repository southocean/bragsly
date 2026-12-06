# Called It! (`calledit`)

Game #6 on the roster (docs/ROSTER.md): **win the trick, lite, with exact calls.** Built from the mechanics of the exact-bid
trick-taking family (Oh Hell! and its many folk names: Oh Pshaw, Up and Down the River, Blackout, Nomination Whist,
Kachuful; Wizard (1984) is the best-known boxed descendant); the family goes back to Whist (17th c.). Only the mechanics
are copied: our name, deck, theme, text and art.

Status (6 Dec 2026): **phase 1 done**: research, this doc, `games/calledit/engine.js`, `test/calledit-sim.js` (all green).
**Phase 2 (UI) built**: `games/calledit/ui.js` + `calledit.css` on the D11 skeleton (phone 390×760 and 390×650, TV), every
string in `strings.js`, the D12 clock chip, the 💬 slot first in the row; scenes `test/scenes/calledit.js` (recording scene
`calleditrec`) and shot rows `test/rows/calledit.mjs`; a placeholder cover drawn in SVG (`art/calledit/src/cover.svg` →
`art/calledit/cover.webp`). Waiting for the Nam Int passes; the lead registers it (games/registry.js, games.gen.js).

## Name

| Option | Why | Against |
|---|---|---|
| **Called It!** (pick) | The exact moment the game is about: you said 2, you took 2, you get to say it out loud. A brag, so it sits right on Bragsly. Doubles as the stamp on a hit. | A common phrase (fine for a party game; check the store names before launch). |
| Bang On | British "exactly right"; short, punchy, a nice stamp. | Less clear to non-native speakers; "bang" reads violent in some markets. |
| Spot On | Same meaning, softer. | Very generic; a lot of apps already use it. |

## Research notes

### What makes the genre fun at a table
- **One number, a whole round of tension.** You commit to a number, then every trick either helps or hurts. Taking a
  trick can be bad news; that reversal (you *want* to lose this one) is the genre's hook and what makes it different from
  Whist or Spades.
- **Everyone is involved in every trick.** Unlike shedding games, each trick matters to several people at once: the
  player who needs one more, the player who must not take another, the player who is already bust and can spoil.
- **Readable stakes.** The calls are public, so the table knows who is in trouble. The best moments are social: "she needs
  exactly one more and it's the last trick", "he called zero with three trumps".
- **The 1-card round** is pure gambling and laughter; the big-hand round is the skill round. The rise and fall of hand
  sizes gives the evening a shape.
- **The "hook"** (in Oh Hell! the dealer may not call the number that makes the calls add up to the tricks) guarantees
  someone misses. Players love it and hate it; it's also the one rule newcomers most often get wrong.

### What confuses newcomers (and what we did about it)
| Confusion | Our answer |
|---|---|
| "Can I play this?" Must-follow-suit is the single most common beginner error at a real table. | The phone only lets you tap legal cards; illegal ones dim; a help line says why ("Follow suit: play a Moon" / "No Moons: play any card. A Leaf wins it"). The engine refuses illegal cards. |
| What's trumps again? (Oh Hell! turns a new trump every round.) | The trump card sits on the table all round, the trump suit's cards in your hand wear a mark and sit at the right end of the hand. |
| Suit confusion with two red and two black suits. | Our deck is **four-colour**: every suit has its own colour *and* a different silhouette. |
| Face cards and aces: is the ace high? Is a jack higher than a 10? | Numbers only, 1–13, 13 high. Nothing to learn. |
| Bidding order, the hook, who bids last. | Calls are **secret and simultaneous**, then flipped together. No order, no hook. |
| Scoring arithmetic (Wizard's 20 + 10 per trick − 10 per trick off). | Exact: 10 + your call (+ the streak). Miss: 0. Nothing negative. |
| Long games (1..10..1 is 19 rounds). | Classic is 1..5..1 (9 rounds), about 6 minutes at 4 players, 10 at 7 (sim with quick players). |
| Special cards (Wizard's Wizards and Jesters). | None. |

### Phone card-game UX patterns worth copying (and why)
- **Legal cards stay bright, the rest dim** (the standard in trick-taking apps: Trickster, cardgames.io, BGA's Oh Hell,
  the Spades and Hearts apps). Why: the rule is enforced by the screen, so nobody has to know it to play right. We add the
  one-line reason because a dimmed hand with no explanation feels like a bug.
- **Tap to lift, tap again (or Play) to play.** A card is a big target but a misplayed card is unrecoverable; one lift
  step is the cheap insurance (NAM-NGU §5a). Our engine stores the lifted card (`lean`) so the clock plays *that* card at
  zero, not a random one.
- **The trick in the middle, each card in front of the player who played it** (every app does this; NAM-NGU §4d). The
  winning card glows as the trick builds, so "who's winning this trick" is never a question.
- **A fanned single row hand, sorted by suit, trumps grouped.** Fixed height, never wraps (NAM-NGU §5, D3).
- **Calls and tricks on the seat:** "2 / 1" style counters (called / taken) on each seat are what every Oh Hell app
  converges on; it's the one number pair the whole table watches.
- **The bid picker is a row of number chips** 0..n (n ≤ 7, so it fits one row on 390 px) rather than a +/− stepper:
  one tap, readable, and the picked chip shows the lean.
- **The last trick can be peeked** (most apps keep the previous trick a tap away). We keep it in the view (`last`), shown
  as a small stack by the winner, never in a panel.

### Bot strategy (as built)
- **Calling:** sum, over each card, a chance it takes a trick: the chance no opponent holds a higher card of its suit
  (from how many unseen cards are higher and how many cards the opponents hold), times, for side suits, the chance nobody
  is void and trumps it, times, in 1–2 card rounds, the chance its suit is ever led to it. Trumps add a little ruffing
  value. Then ×1.2 and round: the per-card chances are cautious, and the sim tuned the factor so the table's calls land
  over the trick count about as often as under (934 / 1060 / 951 over / exact / under in 300 games), which keeps the meter
  tense.
- **Playing, call-aware:** needs tricks → cash sure winners when leading (cards nobody can beat in suit), win cheaply when
  last to play, else win with a card that holds; reached the call → duck: play the highest card that still loses, dump
  high cards when void, lead low; already over → play high and spoil. A card nobody can beat is tracked from the cards
  played this round.
- **Result:** bots hit **72%** of their calls in bot-only games vs 33% for random calls with the same play. (Humans will
  hit fewer; that's fine, bots are the stand-ins for away players and the host's bot seats.)

## Rules as built
- **Players:** 3–7. **Deck:** 52 cards, four suits (Sun, Moon, Wave, Leaf), numbered 1–13; 13 is high.
- **Length (lobby):** short 1-2-3-4-3-2-1 (7 rounds), **classic 1-2-3-4-5-4-3-2-1** (9, default), long 1..7..1 (13).
  The peak is capped so one card is always left to turn (7 players × 7 = 49 + 1).
- **Each round:**
  1. **Deal.** The dealer moves one seat each round (the first is random). Everyone gets n cards; the next card is turned
     face up: **its suit is trumps** for the round.
  2. **Call.** Everyone secretly calls how many tricks they'll take, 0..n, all at once. When the last call is in, a short
     beat shows every ✓ (§5b), then **the calls flip together**.
  3. **Play.** The player after the dealer leads. **Follow the led suit if you can**; if you can't, play anything. The
     highest trump wins the trick; with no trump in it, the highest card of the led suit. The winner leads the next.
  4. **Score.** Exactly your call: **10 + your call + the hot-streak bonus**. Anything else: 0.
- After the last round, the most points wins; ties share the place. The host can end early (two taps, like the others).

### Lite cuts (from Oh Hell! / Wizard)
- **Simultaneous secret calls, no hook.** Faster (7 players call at once instead of one by one, which alone saves about
  a minute a round at 7) and it turns the calls into a reveal moment. The hook's job (someone usually misses) is done by
  the meter and by the table's own greed: in the sim, the calls equal the tricks in only about a third of rounds.
- **No special cards** (Wizard's Wizards and Jesters), **no no-trump rounds**, no "screw the dealer", no blind calls.
- **Numbers, not court cards;** a four-colour deck.
- **No negative points.** Missing costs your round and your streak, not your total: friendlier for newcomers.
- **Short arc** (classic peaks at 5 cards instead of 10).

## The twist: the hot streak (and the meter that shows the fight)
**Hit your call in consecutive rounds and each hit is worth more:** +5 for every hit in a row before this one, up to
+15 (so 11, 16, 21, 26, 26… for a run of calls of 1). A miss scores 0 and **snaps the streak**.

Why this one:
- **It rewards hitting your call with drama,** automatically, with no extra decision (lite: no chips to manage, no new
  phase). The rule fits on one line of the rules sheet.
- **It points the table at a target.** A player on ×3 is worth stopping, and the whole table can see it: the party moment
  is the gang-up ("give Emma a trick she doesn't want!") and the snap. Players who are behind get a reason to spoil.
- **It gives the score screen a story every round:** who's heating up, whose streak just snapped (`res.rows[].snapped` is
  the length of the streak that broke; ≥ 2 counts as a snap worth a show).
- **The meter makes it readable.** After the reveal the table shows the calls against the tricks: "6 called · 5 to win" →
  "1 trick too many called: someone misses". During play it ticks live: tricks still *wanted* by players under their
  call vs tricks still *left* (`view.meter = { sum, n, over, want, left }`). On the TV it's a big gauge in the middle;
  on the phone, one chip in the status line.

Juice ladder (NAM-NGU §0b), for the UI phase:
| Moment | Level |
|---|---|
| A card down, a trick swept to its winner | every move: `snap`, cards fly |
| Trumping in (`play.trumped`) | nudge: `thump`, the card slaps |
| Taking the trick that puts you over your call (`trick.over`) | nudge on the victim: "Over!" sticker on their seat |
| A hit: the **CALLED IT!** stamp slams on the seat | hit: stamp + `chip` sound; ×3 and up adds a starburst |
| A snapped streak of 3+ | it hurts: a starburst cracks, shake 2 on the victim, a groan |
| A hit on a 0 call with 3+ cards, or calling all n and taking all n (`stats.zeros`, `stats.sweeps`) | big splash |
| The winner | confetti, crown on the end screen |

## Theme
**A mid-century card club.** Late-1950s / early-60s: a modern living room with a low card table, starburst clock,
holiday-print fabric. Friends playing cards after dinner, nothing epic. The deck is the star: four suit symbols drawn
like a mid-century textile print.
- **Suits** (each a different colour *and* silhouette, legible in greyscale and for colour-blind players):
  **Sun** (tomato red, a round sun with short rays), **Moon** (navy ink, a crescent), **Wave** (teal, three stacked
  waves), **Leaf** (mustard, a single pointed leaf with a stem).
- **The streak** is drawn as **starbursts** (the period's signature motif) stacking on the seat: one per hit in a row.
- **Vocabulary:** "call" (not "bid"), "tricks", "trumps", "Called it!", "Hot streak", "Snapped".

## Art direction
- **Mood:** crisp, playful, sociable.
- **Style reference:** mid-century modern playing-card and textile design (late-1950s card decks, Atomic Age
  print patterns, the flat graphic shapes of UPA-era backgrounds): flat colour, simple geometric pips, slightly
  off-register screen-print edges, no outlines on pips, a fine ink line only for court-free card frames.
- **Palette (4 inks + paper):** cream card stock `#F3EBD8`, tomato red `#D9502F`, navy ink `#1F3350`, teal `#2C8C83`,
  mustard `#E1A930`. Black only for text. No gradients.
- **Light:** none. Flat, no modelling, no shadows except the card's own hard-edged drop shadow drawn in CSS.
- **Empty space:** a lot. Card faces are cream with one big number and one big pip (fill the card, NAM-NGU D4b); the
  table is a plain solid felt (deep teal-green or navy) with one faint starburst pattern at low contrast, never tiled
  visibly.
- **Cover's single subject:** one hand of five fanned cards seen from above, off-centre to the left, the top card a
  big Sun 13 tipping out of the fan, on a flat navy field with one small mustard starburst at the upper right. No
  people, no text.
- **What is drawn in code (SVG/CSS), not painted:** the whole deck (the four pips as SVG paths, numbers in type, frames in
  CSS), the starbursts, the meter, the CALLED IT! stamp lettering (text is never in images). The one painted piece is
  the cover (and a TV background if the flat felt reads too plain), via the ChatGPT sheet with the RESTRAINT block.
- **STYLE block (for the cover sheet):** "Mid-century modern 1950s playing-card and textile print design: flat
  screen-printed shapes with slightly uneven, off-register edges, simple geometric forms, a limited palette of cream
  paper, tomato red, navy, teal and mustard only, no outlines, no gradients, no shading, visible print grain."
- **AI tells to watch:** card pips that melt or vary in count; letters or numbers on the cards (we ask for blank faces and
  draw the numbers ourselves); a busy patterned background; glossy card shine.

## Screens (for the UI phase, against D11 / D12 / D13 / D14)

### Phone (player), D11 zones top to bottom
1. **Header** (shell).
2. **Status line:** the stage in one line from `t()`: "Call your tricks · 3 cards", "Your turn", "Linh is playing";
   right of it, the **meter chip** after the reveal ("5 wanted · 4 left") and the round chip ("Round 4 of 9").
3. **The table:** seats round an oval (me at the bottom; the others in turn order). Each seat: avatar, name, the
   **call / taken** pill ("2 / 1", greyed "?" with a ✓ while calls are secret), the starbursts for the streak, a dealer
   chip. The trick in the middle, each card on the line between the player and the centre, the winning card glowing.
   The turned **trump card** sits beside the centre, small, with "Leaves are trumps" under it. The last trick: a small
   stack by its winner.
4. **My zone:** the hand, one fixed-height row, sorted by suit, trumps at the right with a mark. On my turn the legal cards
   are bright, the rest dim; the **help line** sits just above the hand (`view.help`: lead / follow / free + trump).
   During the call, the hand is shown (you call by looking at it) and the **call picker** replaces the help line: number
   chips 0..n; tapping a chip leans (`{ type: 'lean', n }`).
5. **Button row:** [💬 reactions] [primary] [secondary].
   - Call: primary **Call** (the picked chip shows the number; wears the clock ring when callSec > 0); no secondary.
   - Play: primary **Play** (enabled once a card is lifted; wears the ring); the lift sends `{ type: 'lean', id }`.
   - Not my turn: the wait slot "Linh is playing" with the clock chip.
   - Score: primary **Next** (timed, auto-tapped at zero), then the wait slot "Waiting for …".
   - End: the shell's back button + One more.

### Big screen (TV)
- The table as a show: the oval with all seats, the trick in the middle, cards flying from seats, the trump card large.
- **The meter is the centrepiece** after each reveal: a horizontal gauge of calls vs tricks that fills as the calls
  flip, then counts down live as tricks are taken ("5 wanted · 4 left").
- Starbursts and the CALLED IT! stamps land on the seats; a snapped streak cracks there.
- The clock plate in the bottom-centre slot: "Calls lock · 4/6 in", "Linh · auto-play at zero", "Next round starts".
- The score board between rounds slides rows into the new order (D4c); the end screen: final ranking, a per-round chart
  (`view.hist`), the story (longest streak, best snap, zero hits; `view.stats`).

### Clock (D12)
| Stage | Scope | Chip on | At zero | Label |
|---|---|---|---|---|
| call | all | the Call button (it has a default: the leaned number, else the bot's estimate) | the call is placed (marked auto) | Calls lock |
| play | turn | the Play button for me; the wait slot for others | the lifted card if legal, else the bot's card | Auto-play / "Linh · auto-play at zero" |
| score | round | the Next button | Next taps itself | Next round starts |
| deal, reveal, trick beats | none | (no clock: short moments that play by themselves, D4a) | | |

Options: `callSec` and `playSec` 0 (off) / 15 / 20 / 30 s, default 20; `length` short / classic / long.
With the clocks off, the server's away logic still steps in (10 s offline; 45 s idle on a turn).

### Strings (D13)
- `games/calledit/strings.js` (English first) already holds: name, blurb, suits (with plurals), stage lines, help
  lines, meter lines (plurals), the twist's words, the clock labels, every engine log key and every error.
- The engine's log entries are `{ k, ...vars }` (keys `log.<k>`); the help is `view.help.k`; suits come as keys
  (`sun`, …) to draw with `suit.<key>`. No text is glued in the engine.
- Errors: `act` returns English (the shell shows error text as-is today); the same messages live under `err.*`
  (the engine's `ERR` table has the same keys) so the shell can switch to keys later.

## Engine interface (`games/calledit/engine.js`)
`make(E)` like Zingers / Palette: `DEFAULTS, OPTS_OK, start, again, act, tick, due, needed, botMove, kick, view`;
state on `s.ci`, options on `s.ciOpts`; pure, no DOM; Node (`module.exports = make`) and browser (`window.CalledIt`).
- Moves: `{ type: 'call', n }`, `{ type: 'play', id }`, `{ type: 'ready' }`, `{ type: 'lean', n | id }` (private draft,
  never needed), `{ type: 'endgame' }` (host).
- Stages: `deal → call → (beat) → reveal → play (trick beats) → score → deal …`; the last round goes straight to `end`.
- Beats (§5b): the last call (900 ms), every finished trick (1400 ms) and the last Next (900 ms). During a beat
  `needed()` is empty, moves are refused, `due()` is the beat's end.
- `s.turn` mirrors the player on turn, and every hand is kept in the view's sorted order, so the shell's `hold` message
  (lifted card positions, shown on the TV) works as it does for Boom Brew.
- Leavers (`kick`): keep their seat for the round; the engine calls and plays for them at once (never `needed`); not
  dealt in again; fewer than two players left ends the game.
- Cards are `{ id, s, r }` (id = suit × 13 + rank − 1; suit index into `SUITS`).

## Harness
`node test/calledit-sim.js`: seats 3–7, the run of rounds, the deal and trump, trick winners, follow-suit legality and
the help, secret calls and the reveal, the meter, clocks (lean, bot default, off), scoring and the streak, the score
screen, the dealer passing, leavers in every stage, host end, view privacy, 300 full bot games with timeouts and leavers
(cards conserved, points add up, every bot card legal, the table over and under), bot hit rate vs random, game lengths.

## UI choices (phase 2, 6 Dec 2026: the most player-friendly pick; Nam decides, each is a small change)
The open questions from phase 1, settled:
1. **Seat cap 7:** already handled: the router hands every game's `meta.cap` to the lobby (`E.setCaps`), so nothing shared
   needs a `calledit: 7`.
2. **Errors as keys:** `act` still returns English (the shell shows it as-is); the keys wait under `err.*`. The phone only
   offers legal moves, so players should never see one.
3. **Turn direction:** clockwise: the next player sits on your left (the Western table habit). Seat order is turn order.
4. **A forced play is lifted for you:** with one legal card, it rises by itself and Play is ready (one tap). Tapping a
   lifted card again also plays it.
5. **Score board every round:** kept, short and self-moving: the round's stamps and points land in the old ranking order,
   then the rows slide into the new one and the totals tick; Next wears a 15 s clock (bots and away players tap at once).
6. **Sounds:** only names already in the kit (`deal`, `snap`, `thump`, `chip`, `draw`, `nope`, `win`, `miss`, `flip`,
   `poppers`, `tick`, `blip`); new ones (a stamp, a starburst crack) need app.js, which is shared.
7. **The 1-card forehead variant:** not built.

Other screen decisions (against the Screens section above):
- **The Call button says "Call"**, not "Call 2": the picked chip already shows the number (NAM-NGU P1, nothing twice).
  Before a pick it is dimmed but tappable (the picker shakes); at zero the engine calls the lean, else its estimate.
- **The seat pill shows the call first** (pass 1, #3): the number called, then one hollow dot per trick called that fills as
  tricks come in; a trick past the call is an extra red dot. Gold when on target, tomato when over. Language-free, and the
  rules sheet shows three sample pills. Until the flip every seat (mine too) shows a neutral ✓.
- **My own seat lives in my zone** (pass 1, #4), on the left of the help line, not at the bottom of the oval: the oval gets
  the room and the trick cards stay clear of the plates at 7 players on 390×650. While calling, that row is the picker.
- **Trick cards** sit on the line to their player (rings `--rx`/`--ry`, tighter at 6–7), smaller at 6–7, and stack so a card
  further right or lower lies on top: it only ever covers the pip corner of the one beneath, never the number.
- **The trump card sits in the status line** on the phone (the centre needs the room for the trick). The TV shows it
  large beside the table with "Leaves are trumps" under it (pass 1, #21). In the hand, trumps carry a small starburst in
  the card's own ink, the same mark as the turned card.
- **Re-renders never move a running animation** (pass 2, N1): every state message re-renders the screen, and rewriting an
  element's animation-delay shifts its timeline, so trick cards, pills and dealt cards carry `data-keep` keyed on their
  state (the board and the end already did). The trick holds its full 950 ms before the sweep however often the room talks.
- **The reveal plate** hangs just under the top row of seats on the phone, narrow enough to pass between the side seats;
  the phone also stretches the other seats up to the top of the oval (my seat is in my zone). **The TV meter** lives under
  the trump card, never between seats. The round board uses the same call pill as the seats; rows keep their old rank
  until they slide, and a row moving up rides on top.
- **The icon is 🎯** (pass 2, N17): 🃏 draws a jester on Windows, and Jesters are what we cut.
- **No dealer chip and no last-trick stack** (P1): the dealer never matters in play (the leader is ringed on turn), the
  pills count every trick, and a finished trick holds on the table for its beat before it sweeps to the winner.
- **The help line shows only on my turn**; the call picker stays on screen, locked, after I call (nothing jumps).
- **Streak badge** (pass 1, #6): one fat starburst with the count inside (×2) on the avatar's corner, mustard, tomato from
  ×3 so the table sees its target. A snap of 2 or more gets a SNAPPED stamp, a cracked badge with the lost count and a
  groan (`miss`, quieter for 2; the shake from 3). A plain miss shows a grey 0 and an Over / Short tag.
- **One meter vocabulary** (pass 1, #2): the reveal says "6 called · 4 tricks", the chip "6 needed · 4 left", the rules
  explain it. The round chip is a bare "5/9" so the meter never truncates.
- **The meter chip** (top strip, from the reveal on) is coloured by what it means: tomato when more tricks are wanted
  than are left (someone misses), mustard when it is even, teal when tricks are spare (someone goes over).
- **Seats are compact** (avatar left, name over the pill; the TV adds each total beside the pill) so 7 seats and the
  trick fit 390×650 and the TV keeps names at 3vh and pills at 3.4vh+ without plates touching the trick.
- **The end:** the winner line, the ranking with hits ("7/9 called"), a points chart round by round (one ink per player,
  matching swatches in the ranking), and up to three story tiles: longest streak, biggest snap, zero heroes, clean sweeps, sharpest caller; a tile naming
  the same people as one already shown is skipped.
- **Cover:** a placeholder drawn in SVG to the cover brief (five fanned cards, the Sun tipping out, a small mustard
  starburst on flat navy); the painted cover comes later.
