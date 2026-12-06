# Hush (`hush`)

Game #12 on the roster (docs/ROSTER.md): **silent co-op sync**. Everyone holds secret numbers from 1 to 90, and the whole
table has to lay them on one shared line in rising order, with no talking and no turns. Co-op: the table wins or loses
together. Built from the mechanics of The Mind (Wolfgang Warsch, NSV, 2018); every name, word, theme and picture is ours.
2–8 players, about 7–11 minutes for the short journey (11–14 for the long one), and it starts in under a minute.

Phase 1 (6 Dec 2026): research, this doc, `games/hush/engine.js`, `games/hush/strings.js`, `test/hush-sim.js` (all green,
stable over repeated runs, about 3 s).

Phase 2 (7 Dec 2026): the UI. `games/hush/ui.js` (phone and TV), `hush.css`, `meta.js`, the art drawn in code (SVG/CSS),
a placeholder cover drawn in code (`art/hush/make_cover.py`), the numbers re-tuned away from The Mind's (below), the art
reference moved to a European ink-wash tradition, scenes (`test/scenes/hush.js`) and shot rows (`test/rows/hush.mjs`).
The registry entry is local only (not committed): add `'hush'` to `games/registry.js` and run `node tools/build.mjs --gen`
when it ships.

**Pitch:** a skein of geese flies south for the winter, in silence. Every leg of the journey, each goose holds a few
secret numbers. Lay them all in rising order without a word and the flock reaches the next stop. Lay one too soon and
someone squawks: you lose a feather. How far does the flock get before winter?

**Brag hook:** "We reached the Winter Lake with one feather left. Linh waited 14 seconds for her 84 and nailed it."

## Name

| Option | For | Against |
|---|---|---|
| **Hush** (pick) | It is the rule (no talking) and the mood in one soft syllable. No consonant clusters, easy in any accent, says itself on a TV menu. It pairs with the mistake, **Squawk!**: the hush breaks. Short like Mine!, Zingers, Palette. | Common English word, so not searchable on its own (it never needs to be: it lives inside Bragsly). |
| Lull | Soft, calm, one syllable, no clusters. | Means "a quiet pause", not the whole idea; reads as a sleep app. |
| Sumi | Two easy syllables. | Says nothing about the game; a Japanese ink word, and the art is no longer East Asian (Phase 2). |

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
  **how far you got**, so a loss still says something ("leg 6 of 7, 81% of the way, room record").
- **Online it loses its soul.** At the table you see a hand hovering over the pile; on a phone you see nothing. *Answer:*
  the **Lift** (our twist, below).
- **Network lag ruins the timing.** Two people tap together and the slower phone gets blamed. *Answer:* the server's
  receive order decides, plus **Crossed wings**: a lower card tapped within 200 ms of the card above it slips under (by the
  phone's own clock, with up to 600 ms of lag credit). The credit only ever **forgives**; it never turns a clean arrival
  into a mistake.
- **Too hard at high levels; one bad leg undoes 20 minutes.** *Answer:* lite journeys: **7 legs** by default (11 for the
  real challenge), card counts tuned per table size so bots reach the end about 35–40% of the time, rewards along the way,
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
- **Players:** 2–8. **Lobby options:** *Journey* short (7 legs, default) or long (11 legs, labelled
  "· hard" in the lobby: the hard mode); *Show lifts* on (default) or
  off (for purists).
- **Start:** feathers (lives) 3 at 2–4 players, 4 at 5–8 (three more on the long journey, two at 8 players), and **no tailwind**: the first
  is earned on the way.
- **Each leg** (a stop on the route, named: Birch Lake, Heather Moor, … the Winter Lake):
  - **Deal:** about `DENSITY × leg` cards in all (at least one each), all different, from **1–90**. Hands differ by at
    most one; the odd cards go round the table leg by leg. 2p 3/11/19 cards, 4p 4/8/14, 8p 8/8/11 (legs 1/4/7).
    The long journey grows more slowly from leg 8 on (`LONG_SOFT`: about half a leg's worth more each leg, never fewer
    than the leg before) and deals 5 players at 2.0 a leg number: 2p legs 8–11 21/23/24/26, 4p 16/17/19/20, 5p
    15/16/17/18, 8p 11/12/13/14.
  - **Ready:** everyone looks at their numbers and taps Ready (the ritual), or 10 s runs out. Then 3·2·1, and the leg flies.
  - **Play:** no turns, no clock. Anyone may lay their **lowest** card at any moment. Hold the card to **lift** (every
    screen sees your goose lift, never your number); **swipe it up to lay it**; let go without the swipe and it settles.
  - **Squawk:** a card laid while anyone still holds a lower one costs one feather, and every lower card still held falls
    out face up, named. A 2.8 s beat, then play goes on. At 0 feathers the flight is over.
  - **Crossed wings:** two cards tapped together (within 200 ms) land in order, whatever order the packets arrive in.
  - **Tailwind:** anyone holding cards can raise for it (and lower again). When every player still holding has raised,
    one tailwind is spent and everyone drops their lowest card face up. The sky's top stays.
  - **Clear:** when every card is down, the leg is flown. A leg without a squawk is "not a sound".
- **Rewards** (on clearing, not the last leg; caps **7 feathers, 2 tailwinds**): short journey: leg 1 feather, leg 4
  tailwind. Long: leg 1 feather, 4 tailwind, 7 feather, 10 tailwind. No reward sits on any of The Mind's reward levels
  (2, 3, 5, 6, 8, 9).
- **Win:** reach the Winter Lake. **Lose:** the last feather goes. Either way the score is **how far**: legs cleared plus
  the share of this leg's cards that landed ("leg 6, 81% of the way"). The room keeps its best per journey (`s.huRec`).
- **Ends early** when fewer than 2 players are left, or when the host ends it.

**Lite cuts from The Mind:** 7 legs instead of 12/10/8; no unanimous vote dialog for the star (a toggle, play continues);
no pause-and-concentrate ritual mid-level (the Lift and the start ritual cover it); fewer cards each at big tables.

## Numbers: away from The Mind (Phase 2, fixed after Nam Int passes 1 and 2)
ROSTER's rule is "distance includes the numbers". Phase 2 moved most of The Mind's numbers but wrongly called the starting
tailwind "ours" (it is The Mind's one throwing star) and kept long-journey rewards at legs 8 and 9 (The Mind's star at 8,
life at 9; legs 2 and 5 were also Mind reward levels). Pass 1 fixed every one, then re-tuned with the sim. Pass 2 eased the
long journey (2–14% wins was too harsh even for a hard mode) without touching the reward legs: more starting feathers and
a slower-growing deal on its last four legs.

| Number | The Mind | Phase 1 | Phase 2 | Pass 1 | Now (pass 2) |
|---|---|---|---|---|---|
| Card range | 1–100 | 1–100 | 1–90 | 1–90 | **1–90** (`TOP`) |
| Journey | 12 / 10 / 8 levels | 8 / 12 legs | 7 / 11 | 7 / 11 | **7 / 11** (11 labelled "hard") |
| Starting star / tailwind | 1 | 1 | 1 | 0 | **0** (`WINDS0`): the first is earned |
| Caps (lives / stars) | 5 / 3 | 5 / 3 | 6 / 2 | 7 / 2 | **7 / 2** |
| Long-journey extra lives | none | +1 | +1 | +2 | **+3, +2 at 8p** (`LONG_LIVES`) |
| Reward levels | star 2, 5, 8; life 3, 6, 9 | same | short 2 f, 4 t; long 2 f, 4 t, 5 f, 7 f, 8 t, 9 f | short 1 f, 4 t; long 1 f, 4 t, 7 f, 10 t | **same as pass 1** |
| Density (cards per leg number, 2→8p) | n per player | 2.4 … 1.4 | 2.75 / 2.3 / 2.0 / 2.25 / 2.0 / 1.85 / 1.5 | same | **same**; long journey 5p 2.0 |
| Long journey's last legs | (none) | full growth | full growth | full growth | **from leg 8, k a leg** (`LONG_SOFT.k`: 2p .6, 3p .5, 4p .75, 5p .5, 6p .3 since pass 3, 7–8p .5) |

Starting feathers stay 3 at 2–4 players and 4 at 5–8: at 3 players that equals The Mind's 3 lives, but by a different
formula (ours is per table size, not per player count), so it stays.

## The twist: the Lift 🪽
At a real table, The Mind lives on the hand hovering over the pile. Online, that tell is gone, and the game feels random.
**Holding your finger on your card lifts your goose's wings on every screen** (the TV and every phone), without your
number. Two geese lifting at once see each other: one settles ("after you"), or both go and hope for Crossed wings.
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
**A goose migration, in silence (Pass 1: geese, not cranes).** Each player is a greylag goose; the table is the skein,
flying in a V. Each leg is a stop on the long autumn flight south over Europe, from Birch Lake to the Winter Lake: Heather
Moor, the Old Ferry, the Windmills, the Misty Gorge and the Delta (the long journey adds the Reed Beds, the Salt Marsh, the
Stone Bridge and the Vineyards). Geese in a V over a marsh are what Europeans see every autumn (and Nils Holgersson's
flight). Your numbers are your moments to take the lead in the line. The shared pile is **the sky**. Lives are
**feathers**; the star is a **tailwind**; a mistake is a **Squawk!** (the hush breaks); two at once is **Crossed wings**;
the AFK net is a card that **drifts in**.

Why it fits: the silence is the game, and a skein that flies as one is the feeling of a perfect leg; a journey gives the
"how far did we get" score a map; one squawk in a silent skein is funny, not cruel. Considered and dropped: lanterns,
lotuses and a lake (Đồng Tâm's world), a sleeping tiger to tiptoe past (loud art), a tea ceremony (no journey). Phase 2
moved the route off East-Asian places; Nam Int pass 1 then found the picture still read East Asian (a lone red-crowned
crane over misty mountains), so the bird became the goose, the mountains a flat marsh, and the red moved to a windmill.

## Art direction (after Nam Int pass 1)
- **Mood:** hushed, airy, focused.
- **Style reference:** **Turner's sepia *Liber Studiorum*** (c. 1807–19: a few flat tones of sepia wash, a flat horizon,
  air) and **Alexander Cozens's blots** (1785: a landscape found in a loose wash). Flat, hard-edged washes with a dried
  tide-line at the edge and the paper showing through; brushed strokes; **no Gaussian blur anywhere** (the pass-1 sky was
  a blurred mint blob: the "mist as a glow filter" tell).
- **Never:** a lone crane, a red crown or any red on a bird, mountains in mist, pines, seals, calligraphy, any East-Asian
  motif.
- **Palette** (flat washes, no pinks or purples): sepia ink `#3A2A1E` (the geese's heads and wing tips, the numbers,
  reeds), sepia-grey wash `#8A7B69` and pale wash `#BFB3A2` (the geese, the far shore), laid paper `#F2EBDD` (slips
  `#F8F3E8`), grey-green wash `#A9B59A` / `#7D8C6E` (the sky band, the marsh), red `#B4432B`: **the windmill's sails
  only** in the picture (the UI also uses it for a Squawk, which is feedback, not the picture). The TV table `#2A221B`.
- **Light:** none modelled. Tone comes from the washes. No glow, no haze, no rim light.
- **Empty space:** the most of any game: most of the cover and the TV is bare paper. One subject: the skein.
- **The goose:** a greylag in flight, side on, flying right: sepia-grey body, a grey-brown head and neck (`#706253`, no
  dark chinstrap: pass 2 found the dark head read as a Canada goose), an orange bill (`#D07A3A`), pale rump, feet tucked,
  fingered primaries. No two geese one copy: a skein (the cover, `vee()`) mixes up- and down-strokes (`'d'`: the wings folded under
  the shoulder line); each seat's goose gets its own resting wing angle (never folded under: it would cover the name), a size within ±8% and a
  tilt within ±3° from its name, and every goose in a V its own. Drawn once in SVG (`GOOSE` / `bird(pose)` in ui.js) in four poses: flying, wings up
  (the Lift), squawking (bill open, wings flapping), out of cards (faded). `vee(n)` draws a skein of n in a V (the route
  marker, the end header).
- **The ground:** under every sky a flat northern marsh: the far shore as one flat sepia strip, the marsh grey-green, a
  clump of reeds at the left, and a windmill on the horizon with red sails (`MARSH` in ui.js).
- **Cover (placeholder, drawn in code):** nine greylags in a V, each its own wing phase, size and tilt, crossing the upper right of laid paper; below, a flat marsh with
  paper-white channels, reeds in the near left, a windmill with red sails on the far shore. No sun, no mountains, no
  border, no text. `python art/hush/make_cover.py` writes `art/hush/src/cover.svg` and `art/hush/cover.webp`.
- **AI-tells check (docs/ART-RECIPE.md), cover and screens:** horror vacui: no (two thirds bare paper); even detail: no
  (the skein is the focus, the marsh flat); plastic polish, glow and haze: none (flat washes, no blur, no gradients);
  over-saturated: no (five muted colours, the small orange bills, one red); dead-centre: no (skein upper right, mill left of centre); generic
  look: a named tradition (Liber Studiorum); even repeats: none since pass 2 (no two geese the same pose, size and tilt); mush: none (one clean
  drawing of the goose, no text); epic: no.
- **Distance from the set:** Mutiny is fine engraved lines, black-dominant; Pencil is dry graphite on cream; Picnic, Big
  Fib, Sure Thing, Called It and Mine! are flat bright screen prints. Hush is the only flat-wash sepia landscape, the
  quietest tile, with one red.

## Screens (D11 skeleton, as built)

**Phone, play (fits 390 × 650 and 390 × 760 with no scrolling at 2–8 players)**
1. **Header** (shell).
2. **Status line:** "Leg 4 · 9 cards to go" (or the beat: "Squawk!", "Tailwind!", "Heather Moor reached, not a
   sound"), a Rules button; under it the **route ribbon** (the next stop a sage dot) and the counters (feather, tailwind).
3. **The flock:** one row of geese (up to 80 × 42 px), 2–8 at 390 px; the cards-left count sits on the goose, the name under it
   (clipped with an ellipsis at 8). The goose rises 6 px and lifts its wings when that player lifts, and the name turns
   bold and underlined, a ✓ in the ritual, a wind mark when
   raised, faded when out of cards or gone.
4. **The sky:** the sage band with the cards laid this leg as paper slips (the top one 106 × 138 px with a 68 px number and
   its owner's name, up to 4 behind it stepping back); during a beat the top card steps back to 82 × 106 and a plate names
   the fallen or blown cards. Pops ("Squawk!", "Tailwind!") sit high in the sky's empty top with their top edge inside the sky, never over the flock
   or the cards. The windmill stands at the sky's right edge, clear of the pile; under 700 px of height the marsh is lower.
5. **My zone:** **my lowest card** big (the only playable card, a ↑ on its top edge, bigger and pulsing once on the first leg), the rest small in order, my
   goose, and the hint ("Hold to lift, swipe up to lay" / "Wings up · swipe up to lay"; nothing during a beat). A tap that
   doesn't swipe makes the card bob up once and the hint say "Swipe up to lay"; an upward swipe short of the line says
   "Swipe a little further".
6. **Button row:** [💬 reactions, first] [**Tailwind** toggle, "Raised" when on; no count badge (the status row shows
   the tailwinds), and a fixed 64 px height so a long language shrinks the label, never the row] [wait slot: "Not a
   word…"; "Catch your breath" during a beat; after 30 s of silence it carries the drift chip and says "Lowest card drifts in"].

**Phone, ready:** my hand face up, "Leg 3 of 7 · Old Ferry", the sky says how many cards fly; [💬][**Ready** with the
ring and chip "Leg starts"], or once ready the wait slot names who is still looking. **Count:** 3·2·1 over the sky (the 1
holds until the leg flies). **Squawk beat:** the culprit's card stays on top, cracked in red, their goose squawks; the
"Fell" plate names each fallen card; a red edge on the culprit's phone, a jolt on all. **Tailwind beat:** three strokes
of wind sweep the sky and the "Blew away" plate names everyone's lowest. **Clear:** the route map fills the sky, the flock
hops to the next stop, "Next: …".

**Phone, end (the game's own co-op end body, no ranking; reworked after Nam Int pass 1):**
- the skein in a V and the title, which names where we were flying to, never a stop we didn't reach: "We landed short
  of the Misty Gorge" / "We reached the Winter Lake"; under it "Leg 5 of 7, 63% of the way";
- **The journey** takes the free room (on a win the route is drawn larger and the flock bigger, wings up): the route from "The north" to the Winter Lake with the V where we stopped, and on
  each leg flown a red mark per Squawk or a ✓ for a silent leg, the feather or tailwind won just under its stop (clear of "The north"); under the line
  **the whole flock** (every player's goose and name); then the decisive moment ("The last feather: Lukas laid 70 while
  Amara still held 39"). The room record: a "New room record" stamp only when an earlier record was beaten; the first
  flight of a room shows nothing, a flight below the record shows "Room record: 71%";
- **Still holding** (two columns past three players; three columns on the TV);
- **Highlights** sized to what they say, at most 2–4 by how much Still holding needs and by a text budget (a long
  language gets fewer, never a clipped one): closest call ("Mateo laid 66 while Lukas held 70"), loudest squawk, coolest
  nerve, crossed wings, silent legs.
Then the shell's end row (Back to room with its clock, Play again). On the TV the sheet runs down to the shell's bar, which
Hush centres on the sheet, inside it, 3 vh clear of its bottom edge (`body:has(.hu-tv.over) .tv-end-bar`, scoped to
Hush); the flock row keeps full names.

Places carry their article inside sentences (`in.<key>`: "the Windmills", "the Old Ferry") and stay bare as labels
(`place.<key>`).

**TV:** a paper sheet on the dark table: the flock along the top (lifting live), the status, the sky huge, the route along
the bottom; a side panel with the counters, the leg and place, **this leg** as a running line (every card laid with its
name, then "Not a sound so far" or "2 squawks this leg"), and a short play-by-play (🪶 marks a leg). The TV shows no "Squawk!" or "Tailwind!" pop (the status line says it);
other pops sit in the open sky right of the pile. The wind sweep is drawn inside the sky, under its plate, clipped just inside the torn paper's edge. The clock plate (D12) only for the
ritual ("Leg 3 starts · 2/5 in") and the drift net. The end uses the same co-op body, wide. Never a number that is still
in someone's hand.

**Juice ladder** (§0b, frequency first: a card lands every 1–3 s), as built with the shared kit's sounds:
- a card lands: `flick` (quiet) and the slip drops in;
- a lift: the goose's wings rise on every screen, no sound (the silence matters);
- Crossed wings: `flip` and the pop "Crossed wings!";
- Squawk: `croak` + `nope`, a jolt on everyone, a red edge on the culprit; a feather leaves the counter and drifts down,
  fading (0.9 s); a feather won drifts up into it;
- the last feather: "Last feather" sticker; the Tailwind: `shuffle` and the wind sweep;
- a perfect leg: `saved` and "Not a sound"; the Winter Lake: `win` and a gentle confetti.
Better later: dedicated `paperTap`, `squawk`, `flap`, `whoosh`, `chime` in the kit (not added: shared file).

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
- `games/hush/strings.js` holds every player-visible string: name and blurb, the 11 places (`place.<key>`), lobby options,
  status lines, counters, the sky, my zone and wait slot, buttons, clock labels, pops, the end and highlights, the engine's
  log keys, the rules sheet. 108 keys; the UI writes nothing that isn't `t()`.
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

## Sim results (`node test/hush-sim.js`, all green, about 3 s)
- **Seats and deal:** 2–8 (1 and 9 refused); every leg of both journeys at every size deals `cardsFor(leg, n)` different
  cards from 1–90, sorted, hands within one, at least one each; the odd cards spread evenly over a journey; bad options
  fall back. No tailwind at the start.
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
- **Legs:** rewards on the right legs (read from `REWARDS`), caps hold, clearing the last leg wins, the last feather loses
  after its beat, progress counts the landed share; the first flight of a room sets the record (`record.first`) and does
  not "beat" it; the room record survives `again()`.
- **Leavers / host:** a bot flies a leaver's seat with gap-shaped timing; under 2 players ends it; the Tailwind call doesn't
  wait for a leaver; host ends early; reserved message types are not moves.
- **Privacy:** at ready, play, wobble and break, for 2–8 players, replacing everyone else's hidden numbers leaves my view and
  the TV view byte-identical; no plans, wobble, tempo or deal in any view; leftover hands only at the end.
- **700 bot games** (2–8, both journeys, lifts on/off, "people" via botMove, leavers) all end; the sky always rises; every
  card of every leg landed, fell or blew away; 0 drifts.
- **Seat fairness:** cards laid and squawks caused even within noise at 3 and 6 players.

**The difficulty curve after pass 2** (bot tables, 300 short / 400 long games a size; one run, others within about ±4
points; a 5,000-game check of the long journey gave 19 / 17 / 18 / 18 / 17 / 16 / 17% after pass 3 lightened 6p's last legs; the 400-game sim puts 6p at 12–17%):

| Players | Short (7): win | avg reach | cleared leg 2 / 4 / 6 | Long (11): win | avg reach | cleared leg 2 / 6 / 10 |
|---|---|---|---|---|---|---|
| 2 | 37% | 6.0 | 100% / 94% / 60% | 19% | 9.3 | 100% / 98% / 39% |
| 3 | 28% | 5.9 | 100% / 94% / 57% | 16% | 9.2 | 100% / 98% / 35% |
| 4 | 28% | 5.9 | 100% / 95% / 57% | 17% | 9.1 | 100% / 98% / 30% |
| 5 | 31% | 6.0 | 100% / 97% / 60% | 17% | 9.1 | 100% / 98% / 37% |
| 6 | 41% | 6.1 | 100% / 95% / 65% | 14% | 8.8 | 100% / 95% / 32% |
| 7 | 28% | 5.9 | 100% / 93% / 59% | 12% | 8.8 | 100% / 95% / 30% |
| 8 | 33% | 5.7 | 99% / 87% / 51% | 20% | 8.7 | 100% / 90% / 37% |

Across runs the short journey lands at about 28–40% at every size, the long one (the labelled hard mode) at about
12–20%; the sim fails if a long-journey size leaves 7–30%. Almost every table gets past leg 4 and about 6 in 10 reach the last leg of the short journey. Tried and
dropped: a long journey of 1 f, 4 t, 7 t, 10 f (harder); a 6-feather cap with +2 long lives (2–10%); a lighter deal for
5 players on both journeys (the short one jumped to 53%); cutting legs 10–11 below leg 9 (a visible step down); moving the
leg-10 tailwind to leg 9 (a Mind level). **Game length:**
bots ~3.5 min short / ~5.5 long; real tables about 7–11 / 11–14 minutes.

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
- `botMove(s, name, now)` defaults `now` to `Date.now()` (games/index.js calls it without one). The view also carries
  `quiet` (ms since the last card landed, in play), `driftWarn` and `driftMs`, so the phone can bring the drift chip in on
  its own timer.
- **meta.js:** id `hush`, global `Hush`, ui `HushUI`, prefix `hu`, state `hu`, opts `huOpts`, players [2, 8], cap 8,
  scripts `engine.js`, `strings.js`, `ui.js`, css `hush.css`, art `hush`, cover. Co-op: `s.winner` is the first live
  player on a win, null on a loss, and `winners` lists the whole flock. The game draws its own end body (below).

## UI module (Phase 2)
- `window.HushUI = { phone, tvHTML, onAct, phoneModal, lobbyOptsHTML, rulesHTML, onEvents, tvEvents, recGap, recGapFor,
  recTap }`. Every string through `t()`; the reactions button is first in the row (`rxIntoRow`); the clocks use
  `A.clockIn` (Ready, the drift chip) and `A.tvClock`.
- **The gesture:** document-level pointer events on `[data-hu-card]`: down sends `lift on` and the card rises with the
  finger; past 46 px up it lays (no flick shortcut since pass 1: every lay passes the visible line); anything else
  settles (`lift off`), and a quick tap that didn't move sets off the nudge. The play carries
  `v` and `ms` for the fairness clock.
- **Optimistic card:** my card shows on the sky at once (marked `sending`) until the server's answer; a squawk then lands
  as the beat.
- **Shots:** `test/scenes/hush.js` (every state reached with real engine moves; `window.__huGo()` plays the next moment
  live so effects fire) and `test/rows/hush.mjs` (phone hu01–hu35, TV hu50–hu63; groups "Hush — phone", "Hush — phone, 2 to
  8 players", "Hush — big screen").
- **Recording:** scene `hushrec`: Sofia (c0) plus four bots, the short journey. GEN_AUTO in `record.mjs` only ticks when
  `needed()` is empty, and the Hush bots must keep moving while a person is needed, so the scene runs its own 150 ms tick.
  `recTap` plays c0's moves (Ready, Tailwind, lift, and an animated swipe for a lay). Not recorded yet.

## UI choices settled (Phase 2), all easy to change
Each is one switch in `OPT` at the top of `games/hush/ui.js` or one place in the code:
1. **Name, theme, twist:** Hush, a European goose migration, the Lift (as Phase 1 recommended).
2. **The lay gesture: swipe up** (`OPT.lay`, `OPT.swipePx` 46; `OPT.flick` 0 = off since pass 1). Hold lifts, swipe up past
   the line lays, letting go anywhere else settles; a tap teaches the swipe (the card bobs, "Swipe up to lay"), and so does a short swipe ("Swipe a little further"). Safer than release-to-lay against a nervous finger, and it reads as "laying it on the
   pile". Test release-to-lay against it in the playtest.
3. **The Lift:** on by default; the lobby option *Show lifts* turns it off. Needs the real A/B playtest.
4. **Co-op end:** the game draws its own end body ("we", the journey map, how far, the room record stamp, still holding,
   highlights); the shell's end row (Back to room, Play again) stays as is. No ranking anywhere.
5. **The wobble:** my card flies at once (`OPT.optimistic`), the Squawk follows up to 0.8 s later as the beat; the sky
   never shows the wobble.
6. **Closest-call pops during play:** none (they would leak the next number). Closest calls go to the end highlights.
7. **Room record:** per room and journey (`s.huRec`), gone when the room closes.
8. **Numbers' type:** the shell's Baloo 2 (legible on the small slips; no font to license).
9. **Big tables on the phone:** one row of geese, the count on the goose, names clipped with an ellipsis at 8
   (`OPT.seatNames: 'clip'`). Fits 390 px with no scrolling.
10. **The pile:** the top card plus 4 behind it on the phone, 7 on the TV (`OPT.pile`). The top card is the biggest thing
   on the screen (106 × 138) except during a beat.
12. **No count badge** on the Tailwind button (the status row has the count); pops placed high in the sky; the rules
   sheet's icons sit on paper chips so they read on the shell's dark modal.
11. **Sounds:** mapped to the shared kit's existing names (above).

**What the shell could offer (not edited here):** a co-op end mode (a "we" title, one shared score line and a place for a
game's own body, no podium or ranking); GEN_AUTO ticking bots while a person is needed (for games where bots act in real
time); dedicated kit sounds `paperTap`, `squawk`, `flap`, `whoosh`, `chime`.
