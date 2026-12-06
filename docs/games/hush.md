# Hush (`hush`)

Game #12 on the roster (docs/ROSTER.md): **silent co-op sync**. Everyone holds secret numbers from 1 to 100, and the whole
table has to lay them on one shared line in rising order, with no talking and no turns. Co-op: the table wins or loses
together. Built from the mechanics of The Mind (Wolfgang Warsch, NSV, 2018); every name, word, theme and picture is ours.
2–8 players, about 8–12 minutes for the short journey (12–15 for the long one), and it starts in under a minute.

Phase 1 (6 Dec 2026): research, this doc, `games/hush/engine.js`, `games/hush/strings.js`, `test/hush-sim.js` (all green,
stable over repeated runs, about 3 s). No UI, no registry entry, no meta.js and no art yet.

**Pitch:** a flock of cranes flies south for the winter, in silence. Every leg of the journey, each crane holds a few
secret numbers. Lay them all in rising order without a word and the flock reaches the next stop. Lay one too soon and
someone squawks: you lose a feather. How far does the flock get before winter?

**Brag hook:** "We reached the Winter Lake with one feather left. Linh waited 14 seconds for her 92 and nailed it."

## Name

| Option | For | Against |
|---|---|---|
| **Hush** (pick) | It is the rule (no talking) and the mood in one soft syllable. No consonant clusters, easy in any accent, says itself on a TV menu. It pairs with the mistake, **Squawk!**: the hush breaks. Short like Mine!, Zingers, Palette. | Common English word, so not searchable on its own (it never needs to be: it lives inside Bragsly). |
| Lull | Soft, calm, one syllable, no clusters. | Means "a quiet pause", not the whole idea; reads as a sleep app. |
| Sumi | The ink of the art style; two easy syllables. | Says nothing about the game; a Japanese word people may say wrongly. |

Id `hush` (state `s.hu`, options `s.huOpts`, room record `s.huRec`, prefix `hu`, global `Hush`) works for all three.

## Research: why The Mind is fun, and what players complain about

Sources: The Mind's rules (NSV 2018; 100 cards; level n deals n cards each; shared lives and throwing stars; a reward on
some levels; a "concentration" ritual), The Mind Extreme (2021, a second pile running downwards), its cousin The Game
(Steffen Benndorf, 2015), reviews (Shut Up & Sit Down, Meeple Like Us, Tabletop Gaming, The A.V. Club, Meeple Mountain;
three Golden Geek awards including Best Party Game and Best Co-op), and our own Bubble Arena take, Đồng Tâm
(`docs/DONGTAM.md` there, read only).

**Why it works**
- **The shared silence.** The whole table holds its breath while nobody plays, then someone lays a 41 over a 38 and the
  room erupts. Tension and release with no rules to learn.
- **Rules in one sentence.** "Lay your numbers in rising order, no talking." Anyone joins at once.
- **Co-op without a quarterback.** Nobody can boss the table, because nobody can talk. A real party co-op.
- **It feels like telepathy.** When a leg goes perfectly the table feels like one mind; that's the brag.
- **The groan is as good as the cheer.** "You had 12 the whole time?!" It ends on a shared story, never on a ranking.

**What players complain about** (and our answer)
- **"It's random / is it even a game?"** (it divides reviewers; some call it just counting). *Answer:* the fun is in
  reading people, and online that's exactly what gets lost (next point). The **Lift** gives the tell back. And we score
  **how far you got**, so a loss still says something ("leg 7 of 8, 81% of the way, room record").
- **Online it loses its soul.** At the table you see a hand hovering over the pile; on a phone you see nothing. *Answer:*
  the **Lift** (our twist, below).
- **Network lag ruins the timing.** Two people tap together and the slower phone gets blamed. *Answer:* the server's
  receive order decides, plus **Crossed wings**: a lower card tapped within 200 ms of the card above it slips under (by the
  phone's own clock, with up to 600 ms of lag credit). The credit only ever **forgives**; it never turns a clean arrival
  into a mistake.
- **Too hard at high levels; one bad leg undoes 20 minutes.** *Answer:* lite journeys: **8 legs** by default (12 for the
  real challenge), card counts tuned per table size so bots reach the end about 40% of the time, rewards along the way,
  and a score that keeps the progress you made.
- **Scales badly past 4 players** (The Mind is 2–4). More hands mean more neighbours on the number line held by different
  people, so mistakes multiply. *Answer:* bigger tables hold fewer cards each (the sim tuned the curve flat from 2 to 8),
  and start with an extra feather.
- **Long silent waits; someone zones out.** *Answer:* the **drift net**: after 50 s with no card, the lowest card on the
  table lays itself (always safe). It never fires at a normal table.
- **The star needs a show of hands everyone notices.** *Answer:* a toggle, not a vote dialog: raise for the Tailwind,
  play goes on, and it blows the moment everyone still holding has raised.

**What Đồng Tâm taught us** (Bubble Arena, 2–4 players): only your lowest card is playable (one big target, no fat-finger
mistakes); the ritual before each round (touch to be ready, then 3·2·1) works; a no-clock game needs an AFK net that never
costs a life; the culprit and the fallen cards must be named and loud; short runs by default. Ours is new where it
matters: up to 8 players with a tuned curve, the Lift, latency-fair Crossed wings, a toggle Tailwind with no pause, a
progress score with a room record, and a different world and art.

## Rules as built
- **Players:** 2–8. **Lobby options:** *Journey* short (8 legs, default) or long (12 legs); *Show lifts* on (default) or
  off (for purists).
- **Start:** feathers (lives) 3 at 2–4 players, 4 at 5–8 (one more on the long journey), and 1 tailwind.
- **Each leg** (a stop on the route, named: Birch Lake, Pine Ridge, … the Winter Lake):
  - **Deal:** about `DENSITY × leg` cards in all (at least one each), all different, from 1–100. Hands differ by at most
    one; the odd cards go round the table leg by leg. Short journey: 2p 2→19 cards, 4p 4→14, 8p 8→11 (legs 1→8).
  - **Ready:** everyone looks at their numbers and taps Ready (the ritual), or 10 s runs out. Then 3·2·1, and the leg flies.
  - **Play:** no turns, no clock. Anyone may lay their **lowest** card at any moment. Hold the card to **lift** (every
    screen sees your crane lift, never your number); slide off to settle, release to lay it.
  - **Squawk:** a card laid while anyone still holds a lower one costs one feather, and every lower card still held falls
    out face up, named. A 2.8 s beat, then play goes on. At 0 feathers the flight is over.
  - **Crossed wings:** two cards tapped together (within 200 ms) land in order, whatever order the packets arrive in.
  - **Tailwind:** anyone holding cards can raise for it (and lower again). When every player still holding has raised,
    one tailwind is spent and everyone drops their lowest card face up. The sky's top stays.
  - **Clear:** when every card is down, the leg is flown. A leg without a squawk is "not a sound".
- **Rewards** (on clearing, not the last leg; caps 5 feathers, 3 tailwinds): short journey: leg 2 tailwind, 3 feather,
  5 tailwind, 6 feather. Long: 2 t, 3 f, 5 t, 6 f, 8 t, 9 f, 11 f.
- **Win:** reach the Winter Lake. **Lose:** the last feather goes. Either way the score is **how far**: legs cleared plus
  the share of this leg's cards that landed ("leg 7, 81% of the way"). The room keeps its best per journey (`s.huRec`).
- **Ends early** when fewer than 2 players are left, or when the host ends it.

**Lite cuts from The Mind:** 8 legs instead of 12/10/8; no unanimous vote dialog for the star (a toggle, play continues);
no pause-and-concentrate ritual mid-level (the Lift and the start ritual cover it); fewer cards each at big tables.

## The twist: the Lift 🪽
At a real table, The Mind lives on the hand hovering over the pile. Online, that tell is gone, and the game feels random.
**Holding your finger on your card lifts your crane's wings on every screen** (the TV and every phone), without your
number. Two cranes lifting at once see each other: one settles ("after you"), or both go and hope for Crossed wings.
- Engine: `{ type: 'lift', on: true|false }`; the view shows `players[].lift`; a lift older than 8 s reads as settled (a
  phone that dropped mid-hold); laying the card or any beat settles it. Option off: lifts are ignored.
- **Honest sim result:** a pure timing bot gains nothing from a lift. With naive "after you" yielding, 4-player bot tables
  win less (about 20% against 40%): when a bot's timing is the only information, deferring to the lifter flips the order in
  exactly the cases where the bot was right. The lift's value is for **people reading people** (who is hesitating, who is
  sure, who has been hovering a long time), which no timing sim can measure. So bots lift before ~98% of their cards (the
  show stays alive at a table with bots) but don't yield by default (`BOT.yield`). **It needs a real playtest:** A/B with
  the option on and off.

## Fairness: the server decides, and lag only ever forgives
- The order is **the server's receive order** (the room's Durable Object is the one clock). A card that lands with nobody
  holding a lower one is clean **at once**: no settle delay, so the sky never feels laggy.
- A card that lands **over** a lower held card opens an unseen **wobble** of `LAG_MS + TIE_MS` (600 + 200 ms). The view
  shows nothing during it (it would tell the table someone holds a lower card).
- Each play carries `v` (the state version the phone was looking at) and `ms` (its own `performance.now()` time since it
  saw that version). The engine estimates the tap at `vAt[v] + ms`, clamped to **[receive time − 600 ms, receive time]**:
  a laggy phone wins back up to 600 ms; a lying phone can't claim more, and can't push its time later.
- If the lower card arrives in the wobble and its estimated tap is **no later than 200 ms after** the card above it, it
  slips under: **Crossed wings**, no Squawk. 200 ms is below human visual reaction time, so the second person could not
  have been reacting to the first card: both hands hit the pile together, as at a real table.
- Otherwise the wobble ends in a Squawk (at once, if the late card itself arrives). If the lower card arrived **first**, it
  is simply in order: the credit never turns a clean arrival into a mistake.
- Sim: 600 random near-misses with random lags up to 600 ms; Squawk exactly when the higher card arrived first and the
  lower was really tapped more than 200 ms later. Three cards tapped together arriving in reverse order all slip into place.
- The UI shows my own card leaving at once (local), so the up-to-0.8 s wobble is hidden in the flight of the card; a
  Squawk then lands as the beat.

## Theme
**A crane migration, in silence.** Each player is a crane; each leg is a stop on the long flight south from Birch Lake to
the Winter Lake, through Pine Ridge, the Old Ferry, the Rice Terraces, the Stone Bridge, the Misty Gorge and the Delta (the
long journey adds the Reed Beds, Salt Pans, Bamboo Vale and Tea Hills). Your numbers are your moments to take the lead in
the line. The shared pile is **the sky**. Lives are **feathers**; the star is a **tailwind**; a mistake is a **Squawk!**
(the hush breaks); two at once is **Crossed wings**; the AFK net is a card that **drifts in**.

Why it fits: the silence is the game, and a flock that flies as one is the feeling of a perfect leg; a journey gives the
"how far did we get" score a map; one squawk in a silent flock is funny, not cruel. Considered and dropped: lanterns,
lotuses and a lake (Đồng Tâm's world), a sleeping tiger to tiptoe past (fun, but loud art, not calm), a tea ceremony (too
still, no journey).

## Art direction
- **Mood:** hushed, airy, focused.
- **Style reference:** **suiboku-ga ink wash**, in the spirit of **Hasegawa Tōhaku's *Pine Trees* screens** (c. 1595):
  forms made of a few wet brush strokes that dissolve into mist, the mist being bare paper. Wet-in-wet bleeds and dry-brush
  edges, real paper texture, one red the way a seal stamp is the only colour on a scroll.
- **Palette** (5, flat washes, no pinks or purples):
  sumi ink `#1F1F1C` (the cranes, the numbers), wash grey `#8E9290` (diluted ink: far ridges, the sky line),
  rice paper `#F2EEE3` (the ground of everything), celadon `#A9C2B0` (a pale grey-green wash: the band of sky or water the
  cards land on; the game's signature tint), seal vermilion `#C23B22` (only three things: the crane's crown, a Squawk, the
  current leg on the route).
- **Light:** none modelled. Tone comes from how wet the ink is. No glow, no haze effects, no rim light (the mist is paper,
  not a filter).
- **Empty space:** the most of any game: at least 70% of the cover and the TV is bare paper. One subject.
- **Cover's single subject:** **one red-crowned crane in flight**, a few strokes, small, crossing the upper right third of a
  wide blank paper field, wings at the top of a beat; low at the left a single grey wash of a far ridge fading into nothing.
  No sun, no moon, no seal text, no border.
- **Distance from the set:** Mutiny is fine engraved lines, black-dominant, night; Pencil is dry graphite line on cream;
  Picnic, Big Fib, Sure Thing, Called It and Mine! are flat, bright screen-print graphics. Hush is the only **wet brush,
  tonal** game and the emptiest frame on the front page, with celadon and one vermilion accent. Judge it on the front page
  next to Mutiny and Pencil (the two other quiet ones).
- **Pieces:** painted (ChatGPT sheets, MAGENTA keying is safe: no violet in the palette): the cover (16:9); a crane style
  sheet in four poses the UI needs (gliding, wings lifted, squawking with ruffled feathers, landed); a feather; a tailwind
  (three brush strokes of wind); the TV background (paper, a far ridge, the celadon sky band; 1920×1080 and 1080×1920).
  **Drawn in code:** the numbers (in type, never in images), the cards (paper slips in CSS), the route map (a brushed line
  in SVG with dots for stops), the counters.
- **STYLE block (for the sheets):** "Japanese suiboku-ga ink wash painting in the spirit of Hasegawa Tōhaku's Pine Trees
  screens: a few confident wet brush strokes in sumi ink on warm rice paper, wet-in-wet bleeds and dry-brush edges,
  forms dissolving into bare paper, pale grey washes, one small accent of seal vermilion, a pale celadon wash only where
  asked. Most of the frame is empty paper." Plus RESTRAINT (docs/ART-RECIPE.md); no WACKY (a quiet game), except a little
  comedy in the squawk pose (ruffled feathers, beak open).
- **AI tells to watch:** a too-perfect, symmetric crane (ask for asymmetry and broken strokes); fake "brush" texture laid
  evenly over everything; a red sun disc added by habit; mist done as a glow filter; feathers drawn in even detail (one
  focal stroke, the rest loose).

## Screens (D11 skeleton)

**Phone, play (390 × 650 worst case)**
1. **Header** (shell).
2. **Status line:** "Leg 4 · 9 cards in the air" with the place; feathers 🪶 and tailwinds 🌬 as small counters on the
   right.
3. **The table:** the **sky**: a celadon band with the cards laid this leg as paper slips, the top one big and in ink;
   older ones step back and fade. Above it, the **seats** as small cranes in a row (2–8 fit one row at 390 px): name, a
   cards-left count, the crane **lifts its wings** when that player lifts, a raised-wing badge for the Tailwind.
4. **My zone:** **my lowest card** as one big paper slip (the only playable card); the rest of my hand small beside it in
   order. Hold to lift (my crane lifts too), drag up or release to lay, slide off to settle.
5. **Button row:** [💬 reactions] [**Tailwind** toggle, with the count; "Raised" when on] [wait slot: "No words. Feel the
   moment."]. No clock during play (D12, below).

**Phone, ready:** my hand face up, "Leg 4 of 8 · Rice Terraces", [💬][**Ready** with the ring and chip "Leg starts"].
**Count:** 3·2·1 over the sky, everything else still. **Squawk beat:** the culprit's card stays on top, cracked in
vermilion, with their crane squawking; the fallen cards fly out of their owners' seats (or my hand) into a plate beside the
sky, each named; a feather drops off the counter. **Tailwind beat:** three brush strokes sweep the screen and everyone's
lowest blows off into the plate. **Clear:** the route map slides in, the flock hops to the next stop, the reward (a feather
or a tailwind) lands on its counter; "not a sound" if perfect.

**Phone, end:** the route map with how far the flock got ("Leg 7 of 8, 81% of the way"), the room record ("New room
record" or "Room record: 92%"), **Still holding** (everyone's leftover cards: the groan), and highlights: closest call
("Linh laid 41 with 42 still out"), loudest squawk (biggest gap over a fallen card), coolest nerve (longest wait before a
big leap), crossed wings, silent legs.

**TV:** the sky huge across the middle on paper, the far ridge low, the route map along the bottom with the flock's
position; players' cranes along the top, lifting live; the clock plate (D12) only for the ritual and the drift net; the
log at one side. Never a number that is still in someone's hand.

**Juice ladder** (§0b, frequency first: a card lands every 1–3 s)
- a card lands: a soft paper "tap" and a small ripple in the celadon band (every move, quiet);
- a lift: the crane's wings rise on every screen, no sound (the silence matters);
- Crossed wings: a soft double flap and the pop "Crossed wings!" (rare, a smile);
- Squawk: a real crane squawk, a shake 1 on everyone, a stronger buzz and red edge on the culprit, a lighter one on those
  who lost cards; the feather drops (level 2);
- the last feather: "Last feather" sticker (level 2); the Tailwind: a whoosh (level 1);
- a perfect leg: a soft chime and "Not a sound"; reaching the Winter Lake: the flock lands, gentle confetti of feathers
  (level 3).
New sounds for the kit: `paperTap`, `squawk`, `flap`, `whoosh`, `chime`. Check every name exists in `LIB`.

## Clocks (D12)

| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| ready | `READY_MS` 10 s, or everyone taps Ready | the **Ready** button | "Leg starts" (`clock.ready`) | "Leg {leg} starts" |
| count | `COUNT_MS` 2.4 s (3·2·1) | none (a beat to watch) | | |
| play | **no clock**: the silence is the game | only after 30 s of silence: the wait slot | "Lowest card drifts in" (`clock.drift`) | "The lowest card drifts in at zero" |
| break | `BREAK_MS` 2.8 s | none | | |
| wind | `WIND_MS` 2.2 s | none | | |
| clear | `CLEAR_MS` 3.2 s | none | | |

Why no clock in play: a visible countdown would turn the silent count into a race against the timer and kill the one
feeling the game has. The drift net is a safety for a sleeping table; its chip appears only after 30 s of silence
(`view.drift`), and at 50 s the lowest card on the table lays itself (safe, never a Squawk). In the sims it never fires.

## Strings (D13)
- `games/hush/strings.js` holds every string so far: name and blurb, the 12 places (`place.<key>`), lobby options, status
  lines, counters, my zone and wait slot, buttons, clock labels, pops, the end and highlights, the engine's log keys, the
  rules sheet. 87 keys.
- **The engine writes no text.** Log lines are `{ k: 'hush.log.<key>', p }` (start, leg, squawk, crossed, drift, raise,
  wind, clear, perfect, gotFeather, gotWind, left, win, lose). Places travel as keys. Log lines carry the leg number, not the
  place, so the shell's log needs no nested lookup. Error strings returned by `act` stay English (developer-facing). The
  sim checks every log key exists and every log line of a real game resolves, and no em dashes.

## Bots
- **Count from the top at a steady pace:** wait `900 ms + 230 ms × gap`, × a per-bot tempo (±8%), × lognormal noise
  (σ 0.2), drawn fresh each time the sky changes (they count again from the new top). Medians: gap 3 → 1.6 s, 30 → 7.8 s,
  80 → 19.6 s. A bot whose hand is already moving (within 250 ms of laying) doesn't stop, which is how bots produce real
  Crossed wings and real near-miss Squawks.
- They **lift** 0.45–1.1 s before laying, and settle again if the sky changes and they now have longer to wait.
- **Tailwind:** a bot may raise for it once a leg, at the start of a big leg (4+ cards each) or when one feather is left
  and the table holds a lot; others agree after 0.7–1.9 s (92%; a leaver's stand-in always agrees).
- Bot seats, away players and leavers are played by `tick()` at their planned moments; `due()` lists them; `needed()` leaves
  them out. `botMove()` returns the same plan (ready / lift / play / wind) for sims and the harness, only when its moment
  has come.

## Sim results (`node test/hush-sim.js`, all green, stable over 20 repeated runs, about 3 s)
- **Seats and deal:** 2–8 (1 and 9 refused); every leg of both journeys at every size deals `cardsFor(leg, n)` different
  cards, sorted, hands within one, at least one each; the odd cards spread evenly over a journey; bad options fall back.
- **Ritual:** Ready from everyone (or 10 s), 3·2·1, play; bot seats ready themselves; a leaver isn't waited for.
- **Laying:** lowest only; stale cards dropped quietly; clean cards land at once; the last card clears the leg.
- **Squawk:** unseen 800 ms wobble, then −1 feather, every lower card falls (named, culprit and gap recorded); a late lower
  card makes it certain at once; plays during the beat dropped; play resumes.
- **Crossed wings:** together within 200 ms slips under; a laggy phone that tapped first slips under; 260 ms late
  squawks; credit capped at 600 ms; junk `ms` uses server time; three at once in reverse arrival all land in order; 600
  random near-misses all decided correctly.
- **Tailwind:** raise / lower, fires when every holder has raised, a player laying their last card stops counting, empty
  hands clear the leg, refused with no cards or none left.
- **Lift:** shows on every view without the number, settles on release, lay or beat, expires after 8 s, option off ignores it.
- **Drift net:** chip after 30 s, lowest table card at 50 s, never a Squawk, restarts from there.
- **Legs:** rewards on the right legs, caps hold, clearing the last leg wins, the last feather loses after its beat,
  progress counts the landed share, the room record survives `again()`.
- **Leavers / host:** a bot flies a leaver's seat with gap-shaped timing; under 2 players ends it; the Tailwind call doesn't
  wait for a leaver; host ends early; reserved message types are not moves.
- **Privacy:** at ready, play, wobble and break, for 2–8 players, replacing everyone else's hidden numbers leaves my view and
  the TV view byte-identical; no plans, wobble, tempo or deal in any view; leftover hands only at the end.
- **700 bot games** (2–8, both journeys, lifts on/off, "people" via botMove, leavers) all end; the sky always rises; every
  card of every leg landed, fell or blew away; ~4.7 squawks, ~1.2 crossed wings, ~0.7 tailwinds a game; 0 drifts.
- **Seat fairness:** cards laid 33/34/33% at 3 players, 15–17% each at 6; squawks caused even within noise.

**The difficulty curve** (bot tables, 300 games per size short, 150 long; one run, others within ±5 points):

| Players | Short: win | avg reach (of 8) | cleared leg 4 / 7 | min | Long: win | avg reach (of 12) | cleared leg 6 / 11 |
|---|---|---|---|---|---|---|---|
| 2 | 49–51% | 7.0 | 97% / 70% | 4.4 | 11% | 9.0 | 89% / 15% |
| 3 | 37–43% | 6.6 | 95% / 56% | 4.0 | 3–5% | 8.1 | 83% / 5% |
| 4 | 37–44% | 6.7 | 94% / 60% | 4.0 | 7–12% | 8.5 | 89% / 13% |
| 5 | 37–39% | 6.8 | 97% / 60% | 4.2 | 5–7% | 8.1 | 82% / 11% |
| 6 | 41–44% | 6.8 | 95% / 60% | 4.1 | 4–8% | 8.3 | 84% / 9% |
| 7 | 38–45% | 6.5 | 90% / 59% | 3.9 | 8–9% | 8.3 | 84% / 14% |
| 8 | 33–35% | 6.3 | 86% / 52% | 3.8 | 9–10% | 8.1 | 73% / 17% |

Read it as: almost every table reaches the middle of the journey, about 6 in 10 get to the last leg or two, and about 4 in
10 reach the Winter Lake on the short journey; the long journey is the real challenge (5–12%). Flat from 2 to 8 players by
design (`DENSITY` per table size: 2.4, 2.1, 1.8, 2.0, 1.75, 1.6, 1.4 cards per leg number; 2 cards × leg at 2p is close to
the box game). **Game length:** bots ~4 min short / ~5.5 long; people count slower (~0.4–0.5 s a number) and take the
ritual, so real tables should land at about 8–12 / 12–15 minutes.

## Engine interface (for the UI phase)
- `require('games/hush/engine.js')(E)` / `window.Hush = make(window.Engine)`. Standard: `start, again, act, tick, due,
  needed, botMove, kick, view`, plus `DEFAULTS`, `OPTS_OK`, `ROUTES`, `LIVES`, `REWARDS`, `DENSITY`, `cardsFor`, `BOT` and
  the timing constants.
- **Moves:** `{ type: 'ready' }`; `{ type: 'play', c, v, ms }` (c = my lowest; v = `view.v` when the phone last saw the
  sky change; ms = its own ms since then); `{ type: 'lift', on }`; `{ type: 'wind', on }`; `{ type: 'endgame' }` (host).
  Stale plays return null quietly; a card that isn't my lowest returns an error (the UI never offers it).
- **Events:** `deal` (leg, legs, place, cards), `ready`, `count`, `fly`, `resume`, `land` (who, c, drift), `crossed` (who,
  c, under, by), `squawk` (by, c, fell[{c, by, late}], lives), `lift` (who, on), `raise` (who, on), `wind` (out[], winds),
  `clear` (leg, perfect, reward 't' | 'f' | null, last), `gameover` (won, why, progress).
- **View:** `stage` (ready / count / play / break / wind / clear / end), `leg`, `legs`, `route`, `place`, `cards`, `lives`,
  `winds`, `maxLives`, `maxWinds`, `lift` (option), `pile[{c, by, crossed, drift}]`, `top`, `v`, `holding` (cards still in
  the air), `my { hand, lift, raise, ready }`, `players[]` (`left`, `lift`, `raise`, `ready`, `gone`, and `held` at the end
  only), `res` (beat: squawk / wind / clear details), `ms` / `msTotal`, `drift { ms, total }` (only after 30 s of silence),
  `progress`, `won`, `why`, `record { best, was, beat }`, `best`, `legHist[]`, `squawks`, `crossed`, and at the end
  `closest[]`, `biggest`, `stats` (landed, crossed, squawks, fell, longest wait).
- **meta.js** (with the UI): id `hush`, global `Hush`, ui `HushUI`, prefix `hu`, state `hu`, opts `huOpts`, players
  [2, 8], cap 8, `noSeats` not needed, scripts `engine.js`, `strings.js`, `ui.js`. Co-op: `s.winner` is the first live
  player on a win, null on a loss, and `winners` lists the whole flock; the shell's end screen needs a co-op mode (below).

## Open questions for the UI phase (and Nam)
1. **Name:** Hush (recommended), Lull or Sumi. And the theme (crane migration) and twist (the Lift).
2. **The lay gesture:** hold to lift, release to lay (the Lift is the hold), or hold to lift and **flick up** to lay (a
   release without the flick settles)? Flick-up is closer to "laying it on the pile" and safer against a nervous release;
   it is also the §5a "two steps when a tap can miss" rule in one motion. Recommend flick-up, test both.
3. **Is the Lift too much information?** Purists may see it as signalling. Option exists (on by default). Needs a real
   playtest A/B; the sim can't answer it.
4. **Co-op end screen:** the shell assumes a winner and a ranking. Hush needs "we" (the route map, how far, the room
   record, still holding). A small co-op mode in the shared end screen, or the game draws its own end body?
5. **The 0.8 s wobble:** show my own card flying at once and the Squawk up to 0.8 s later (recommended), or freeze the
   sky briefly? Never show the wobble itself (it would leak that someone holds a lower card).
6. **Closest-call pops during play:** recommended **no** (a "close!" pop would reveal that someone holds the next number);
   closest calls go to the end screen.
7. **Room record:** kept on the room per journey (`s.huRec`); reset when the room closes. Keep it per room, or per group of
   names?
8. **Numbers' type:** a brush-like display face for the numbers (a web font, licensed) or the shell's Baloo 2? Brush fits
   the art; legibility at 28 px on the small slips must win.
9. **Big tables on the phone:** 8 cranes in one row at 390 px is tight with names; drop names to initials with a long-press,
   or two rows?
10. **Registration** touches shared files (not done here, per the brief): `games/hush/meta.js`, the id in
    `games/registry.js`, `node tools/build.mjs --gen`. The sim seats tables directly because the lobby's cap comes from meta.
11. **Sounds:** `paperTap`, `squawk`, `flap`, `whoosh`, `chime` for the kit.
