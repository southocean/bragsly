# Mine! (`mine`)

Game #11 on the roster (docs/ROSTER.md): **spot it first**. Any two discs share exactly one thing; everyone races to find
the one their own disc shares with the disc on the counter, and the fastest tap claims it. Built from the mechanics of
Dobble / Spot It! (2009); every name, symbol, word and picture is ours. 2–10 players, about 10 minutes at the default
settings, explained in one sentence.

Phase 1 (6 Dec 2026): research, this doc, `games/mine/engine.js`, `games/mine/strings.js`, `test/mine-sim.js` (all green,
stable over repeated runs).
Phase 2 (7 Dec 2026): the UI (`games/mine/ui.js`, `mine.css`, `meta.js`), the 57 symbols and the crown in code
(`games/mine/symbols.js`), a placeholder cover (`art/mine/make_cover.py`), harness scenes (`test/scenes/mine.js`, recording
scene `minerec`) and shot rows (`test/rows/mine.mjs`, prefix `mn`). See "Phase 2: the UI as built" below.

**Pitch:** the Lost & Found office of a grand old railway station. Round claim discs are full of lost things, and any two
discs share exactly one. Spot the thing your disc shares with the one on the counter, tap it, and shout **Mine!**

**Brag hook:** "Photo finish, 40 ms, and I took the crown off her in the Showdown."

## Name

| Option | For | Against |
|---|---|---|
| **Mine!** (pick) | It is the shout: the word you say when you spot your thing, so the game teaches its own call. One syllable, no clusters, easy in any accent. It fits the Lost & Found world ("that umbrella's mine!"). Short like Boom Brew, Zingers, Palette. | "Mine" also means a mine; the cover and blurb settle it. Not searchable alone (it never needs to be: it lives inside Bragsly). |
| Same Same | Says the mechanic (find the same) in two easy words; a phrase Southeast Asian tables already laugh at. | Touristy cliché ("same same but different" T-shirts); sounds like a kids' app. |
| Eagle Eye | Clear meaning everywhere: sharp eyes. | Generic, lots of apps use it; says nothing about our world or twist. |

Id `mine` (state `s.mn`, options `s.mnOpts`, prefix `mn`, global `Mine`) works for any of the three. The view avoids a
field called `mine`; "my" things are under `my`.

## Research: why spot-it races are fun, and what players complain about

Sources: Dobble / Spot It! (Play Factory, then Asmodee, 2009; from Jacques Cottereau's 1976 insect-card idea on the Fano
plane), its rulebook mini-games (the Tower, the Well, Hot Potato, Catch Them All, the Poisoned Gift), the kids' edition
(6 symbols a card), its relatives (Snap, Jungle Speed, Ghost Blitz), digital versions, BoardGameGeek and store reviews, and
our own Bubble Arena take, Nhanh Mắt (docs/NHANHMAT.md there, read-only).

**Why it works**
- **Everyone plays every second.** No turns, no waiting: a race for the whole table at once. A phone in every hand is
  exactly that.
- **The maths is invisible and perfect.** Any two cards share exactly one symbol, always (a finite projective plane), so
  there is always an answer and never a dispute about whether one exists. Players feel it as magic.
- **Size and angle are the whole difficulty.** "The duck is tiny and upside down here, huge on mine." The same symbol
  drawn at different sizes and angles is what makes your eye slip past it.
- **Rules in one sentence, a round in seconds.** Kids, grandparents and a drunk friend can all play at once. It is a
  famous family and pub filler for that reason.
- **The shout.** Naming the thing out loud is half the fun ("ANCHOR!"), and the whole table reacts.

**What players complain about** (and our answer)
- **The fastest player always wins.** Perception speed varies a lot and repeats: the same person takes most cards every
  game, and the slow ones stop trying. *Answer:* the **head start** (catch-up, below) and the **Showdown** (the twist),
  plus Showdown steals that give trailing players a 2-point swing.
- **Kids vs adults.** It cuts both ways: young kids are often as quick as adults (and adults hate losing to them), and
  very young or distracted players get nothing. *Answer:* the head start evens out any gap without a special mode, and the
  **easy deck** (6 things a disc, the kids' edition size) for younger tables or smaller screens.
- **"Who was first?" disputes.** Two people shout at once. *Answer:* the server decides with lag credit and a photo
  finish ("40 ms ahead of Linh") shown on screen, so it is never argued.
- **Hard to see on small screens** (and phone versions shrink 8 symbols to dots). *Answer:* bold flat silhouettes drawn
  to read at 28 px, a packing whose smallest symbol is half the biggest (not a third), round styles that start calm, and
  the easy deck. Phone layout puts both discs as big as the screen allows (seats in the corners round the circles).
- **Similar-looking symbols and colour-only cues** (colour-blind players). *Answer:* every symbol is identified by its
  silhouette alone; colour is a second cue, never the only one; we check confusable pairs at phone size (list below).
- **Random spamming** in digital versions. *Answer:* a wrong tap freezes you for 1.2 s; it costs time, never points
  (losing cards would punish the slow players most, Nhanh Mắt's lesson).
- **Samey after a few rounds.** *Answer:* rounds escalate in look (calm → mixed → wild angles and sizes), Showdowns break
  the rhythm, and the crown keeps a story going across rounds.

**What worked in Nhanh Mắt (Bubble Arena) and what we keep**
- Tap the match on **either** disc (your eye found it on one of them: tap there).
- **Both discs on the phone**, always. Looking up at the TV and down for every disc is too slow and unfair to whoever
  sits far from the TV; the TV is the room's show.
- Layouts by a hash of the disc, so every screen draws the same disc the same way; 4 packings, turned and mirrored.
- A 1 s freeze for a wrong tap; stale taps dropped quietly (no error toast for losing a race).
- Bot seats played by the engine's `tick()` at their planned moment (`due()` reports it), not by the Worker's 1.5 s loop.
- The next disc is in the view during the win beat, so it is drawn face down and flips the instant the race resumes.
- **What we changed:** order 7 (8 things a disc) as the default instead of order 5 (phones handle it with bold icons),
  with order 5 as the easy option; latency-fair timing instead of pure arrival order; one mode (the Tower) instead of two;
  rounds with a board between; a card clock; the Showdown and the head start; leavers keep their seat.

## The deck

- **A projective plane of prime order q.** Points: (x, y) in Z_q² (q² of them), q slope points and one point at infinity.
  Discs are the lines: y = mx + b (q² lines, each with its slope point), x = c (q lines, with infinity), and the line at
  infinity. Any two lines meet in exactly one point, so **any two discs share exactly one symbol**; every symbol is on
  q + 1 discs.
- **Full deck, q = 7:** 57 symbols, **57 discs**, 8 symbols a disc (Dobble prints 55 of its 57).
- **Easy deck, q = 5:** 31 symbols (the first 31 of our list, the boldest silhouettes), 31 discs, 6 a disc.
- **Every game shuffles which symbol sits on which point**, so the same two discs never pair the same way twice.
- The sim checks all 1596 pairs (and all 465 of the easy deck), also after 20 random shuffles.
- **Why 57 and 8 (pass 1, #22):** "any two discs share exactly one thing" only works with q² + q + 1 things and q + 1 a
  disc, so the sizes near a phone-sized disc are 31 / 6, 57 / 8 and 133 / 12. 57 / 8 is forced by the maths, not copied;
  it is Dobble's size because Dobble faces the same maths. Dropping a symbol (Dobble's 55 discs) would only shorten the
  pile. What we could change is what is on the discs, so the Dobble-coded symbols went (below).

### Three decks: 8, 6 and 5 a disc (quick deck added after pass 3)
- **Which sizes can exist.** A deck where any two discs share exactly one thing is a projective plane of order q:
  **q + 1 things a disc, q² + q + 1 things (and discs) in all**. Planes are known for every **prime power** q
  (2, 3, 4, 5, 7, 8, 9, ...), so 3, 4, **5**, **6**, **8**, 9 and 10 a disc all work (7, 13, 21, **31**, **57**, 73, 91).
  **7 a disc cannot**: it would need a plane of order 6, and none exists (Tarry's 36 officers, Bruck–Ryser). 11 a disc
  (order 10) is ruled out too (Lam's computer search). So "6 or 8" is not a gap we chose; there is no 7.
- **The lobby offers three:** 8 a disc (default, 57 discs), 6 a disc (easy, 31 discs) and **5 a disc (quick, 21
  discs)**. Fewer things a disc means a faster spot, so shorter, calmer games: good for kids, first games, a quick one.
- **Order 4 is not prime**, so mod-4 arithmetic breaks (2·2 = 0). The quick deck uses the field **GF(4)** = {0, 1, a,
  a+1} coded 0–3: addition is XOR, multiplication by the table [[0,0,0,0],[0,1,2,3],[0,2,3,1],[0,3,1,2]]. The lines
  are the same y = m·x + b construction with the field's + and ·; orders 5 and 7 keep plain mod-q.
- **Symbols:** the quick deck uses the **first 21** of the list (the clearest silhouettes), the easy deck the first 31.
- **The short pile, and the fix.** 21 discs minus one per player leaves 11 to spare at 10 players, and 3 rounds of 11
  would be a blink. Options: cap the quick deck at fewer players (unfair to big tables), or deal fewer discs (shorter
  still). Chosen: **every round deals QUICK_PILE = 20 counter discs at every table size**, by recycling. When someone
  wins the counter disc, the disc they gave up (and a skipped disc) goes back **into the pile at a random place, never
  as the very next disc**. A recycled disc is in nobody's hand, so it still shares exactly one thing with every hand:
  the puzzle stays exact, and the round has the same length at 2 or 10 players. The 8 and 6 decks keep their old
  pile (min(45, discs − players)) and set nothing aside.
- **Showdowns on the quick deck** come every **QUICK_SHOW = 7** discs plus the last (7, 14, 20): three a round, close to
  the long decks' 4–5 on 45 discs. The rules sheet says so.
- **Packing:** 4 five-circle packings (biggest/smallest about 1.8 calm); five things on a phone-sized disc read large,
  and calm rounds look a little airy, which is the point of the quick deck.
- **Bots** react around a 1.9 s median on 5 a disc (3.0 s on 8, 2.3 s on 6): an estimate scaled by symbols to scan.

### The 57 lost things (keys in the engine, names in strings.js)
The first 31 are the easy deck. Colour is a second cue only; each is told apart by silhouette.

| # | Key | Ink | # | Key | Ink | # | Key | Ink |
|---|---|---|---|---|---|---|---|---|
| 1 | umbrella | vermilion | 20 | sandal (flip-flop) | vermilion | 39 | drum | ultramarine |
| 2 | key | ink | 21 | backpack | ultramarine | 40 | clock | ultramarine |
| 3 | duck | ultramarine | 22 | phone | ink | 41 | mug | ink |
| 4 | passport | ultramarine | 23 | car | ink | 42 | bottle | jade |
| 5 | apple | vermilion | 24 | sailboat | ultramarine | 43 | pear | jade |
| 6 | bowtie | ultramarine | 25 | bell | ink | 44 | banana | jade |
| 7 | cat | ink | 26 | scissors | ink | 45 | ticket | vermilion |
| 8 | dog | vermilion | 27 | trumpet | ultramarine | 46 | cap | vermilion |
| 9 | hat | ink | 28 | wallet | jade | 47 | dummy | vermilion |
| 10 | boot | jade | 29 | watch | jade | 48 | ring | ultramarine |
| 11 | glasses | ink | 30 | lipstick | vermilion | 49 | wig (ginger) | vermilion |
| 12 | teapot | jade | 31 | scarf | ultramarine | 50 | rocket | vermilion |
| 13 | bicycle | ultramarine | 32 | glove | vermilion | 51 | plane | ink |
| 14 | guitar | vermilion | 33 | sock | vermilion | 52 | hammer | ink |
| 15 | handbag | vermilion | 34 | suitcase | ink | 53 | pencil | ultramarine |
| 16 | balloon | ultramarine | 35 | book | ultramarine | 54 | toothbrush | jade |
| 17 | ball | jade | 36 | camera | ink | 55 | cherries | vermilion |
| 18 | teeth | vermilion | 37 | teddy | vermilion | 56 | padlock | ultramarine |
| 19 | headphones | ink | 38 | kite | jade | 57 | comb | ultramarine |

Inks: vermilion 17, ultramarine 16, ink 14, jade 10.

**Pass 1 swap (#21, #22):** 17 symbols that nobody hands in at a Lost & Found, or that read as Dobble (anchor, cactus,
star, heart, moon, sun, tree, house, snail, bulb, candle, ghost, carrot, flower, snowman, bone, frog) went for things
people really lose: passport, handbag, ball, false teeth, headphones, sandal, backpack, phone, wallet, watch, lipstick,
scarf, ticket, ring, wig, toothbrush, comb. Car, sailboat, rocket and plane stay as toys (named "Toy car" and so on).
Each new silhouette was checked on a contact sheet at 96, 40 and 28 px, in colour and greyscale; trumpet got a flared
bell and the teddy a proper bear shape so neither leans on its neighbours. The joke of the theme is now the false teeth
and the wig: who loses those?

**Pass 2 swap (N6, N7):** the leaf (Dobble's red maple look), the fish and the mushroom went for a bow tie, a baby's
dummy and a cap. Redrawn to read at 30 px: the sandal is now a flip-flop from above (named "Flip-flop"), the scarf one
wrapped loop with two fringed tails, the ball a tennis ball (two curved seams), the wig a bob with a straight fringe;
the backpack shows its shoulder straps and the padlock a taller shackle (checked in greyscale). **The disc back** is no
longer a saffron bullseye (Dobble's target): it is a saffron luggage label with an eyelet and a string, no text.

**Confusable pairs checked at 28 px:** apple / cherries / pear (one fruit with a leaf; two balls on stems; a
narrow-topped pear in a different ink), boot / sock / flip-flop (heel and sole step; ribbed cuff; a sole seen from above with a chalk V strap), hat / cap
(bowler brim both sides; a peak to one side), ring / dummy (a stone on top; a shield and teat), mug / teapot
(no spout vs spout and lid), watch / clock (strap vs bells), handbag / suitcase / backpack / wallet (handle arch; wide
case; straps and pocket; flat with a clasp), comb / toothbrush, ball / balloon (seams vs string), ring / padlock, cat / dog (pointed ears and upright tail vs floppy ear and short tail), hat / bell. Avoided on purpose: anything that is
only a colour swap, letters or numbers, and Dobble's own signature symbols (yin-yang, treble clef, question mark, clown,
spider web, splash, ice cube, lips, target).

### How a disc is drawn (layout)
`Mine.layout(id, seed, style, k)` (pure, deterministic; exported for the UI and TV) returns, for each symbol of a disc in
order, `{ x, y, r, rot }` in the unit disc:
- **Packing:** one of 4 circle packings per deck size (8 or 6 circles of mixed sizes, margin 0.04 to the rim, gaps
  ≥ 0.035), picked by a hash of the disc and the game's seed, turned by a random angle and mirrored half the time; symbols
  are shuffled over the slots. The sim checks 10,296 layouts: inside the rim, gaps ≥ 0.03, the same every call.
- **Size:** biggest to smallest is ~2 : 1 in a packing (Dobble runs closer to 3 : 1; phones need the floor higher).
- **The round's style** escalates (engine `view.style`): **calm** in round 1 (angles within ±20°, the biggest symbols
  shrunk towards the median: ratio ≤ 1.6), **mixed** in the middle (any angle, ratio ~2.3), **wild** in the last (any angle,
  small symbols 20% smaller: ratio ~2.9). 2 rounds: calm, wild. 4 rounds: calm, mixed, mixed, wild.
- Each symbol is drawn centred on its slot, filling a circle of radius r (its 84×84 artboard inscribed), rotated by `rot`.

## Rules as built

1. **2–10 players.** Lobby options: **Rounds** 2 / **3** / 4; **Discs** 8 things / 6 things (easy); **Disc clock**
   20 s / **30 s** / Off; **Head start** **On** / Off.
2. **Each round** the deck is shuffled. Everyone gets **one disc of their own**, face up; the rest (up to 45) is the
   **counter pile**. A 3·2·1 (own discs face down), then the top disc flips.
3. **The race:** find the one thing your disc shares with the counter disc and tap it, **on either disc**.
   - **Fastest right tap wins** the counter disc: it becomes **your** disc (the Tower), **+1 point**, and the next disc
     flips after a short beat.
   - **Wrong tap:** frozen for **1.2 s** (taps ignored). Never a point lost.
   - **Disc clock:** if nobody finds it before zero, everyone's match shows and the disc is set aside.
4. **Showdown (the twist):** every 10th disc of a round, and the last disc of every round, is matched against **the crown
   holder's disc** by everyone (the crown holder included). A challenger who wins takes the disc **and one point from
   the crown holder**. The holder who wins it just scores the disc.
5. **The crown** belongs to the player with the most points. A tie at the top keeps the holder; if the holder is not in
   the tie, nobody holds it until someone leads alone. No crown, no Showdown (that slot plays as a normal disc).
6. **Head start (catch-up):** a player more than 2 points ahead of the last-placed player sees each new disc 150 ms later
   per extra point, at most 0.9 s.
7. **Between rounds:** the board (round standings); everyone taps Next, or the clock moves on.
8. **Most points after the last round wins.** Ties share the win. A player who left keeps their seat and score but can't
   win.

**Lite cuts** (on purpose)
- One mode (the Tower), not five mini-games: Hot Potato and the Poisoned Gift add a target choice (a second tap and a
  second screen in a race); Catch Them All needs nine discs on screen; the Well is a different scoring of the same screen
  and can come later as an option.
- No shouting, no slapping, no disputes: the tap is the slap, and the server rules.
- No points lost for mistakes; a freeze only.
- No choice of whom to target, no power-ups, no hands of cards.

## The twist: the Showdown 👑
**Every 10th disc and the last disc of each round, the whole room races on the same puzzle: the counter disc against the
crown holder's disc.**
- **Why it's a party moment:** in normal play everyone has a different puzzle (their own disc), so nobody can follow
  anyone else's race. In a Showdown the TV shows exactly the two discs everybody is staring at, big. The room yells, the
  crown holder defends their own disc, and a steal swings two points.
- **Home advantage:** the holder has been staring at that disc since they won it; they know it best. That is a real,
  felt defence, so the Showdown is a duel, not a tax on the leader.
- **Why the last disc of a round:** every round ends with a finale the TV can stage.
- **Why not a steal every disc:** Picnic Pass already has a sneaky automatic steal (the gull). Ours is public, rare, and
  aimed only at the leader: a different feeling (everyone against the king).
- **Frequency** (sim, 600 bot games): about 11% of discs are Showdowns (4–5 a round), a challenger wins about 80% of them
  (at 4–10 players the holder is one against many), and the crown changes hands about 13 times a game.

## The catch-up: the head start ⏱
A player who is well ahead sees each new counter disc a moment later than the others: **150 ms per point ahead of the
last-placed player, beyond the first 2, at most 0.9 s.** Their time is still measured from the flip, like everyone's.
- It's **visible and fair**: the leader's disc arrives last (the UI shows a short "head start for the others" veil on their
  counter disc), like a staggered start in a race or a golf handicap. Nothing is taken away: no points are removed,
  nobody's disc is made harder.
- It **self-tunes**: the bigger the lead, the bigger the delay, until the lead stops growing. A close game has no head
  start at all.
- It works across ages without a "kids mode": a fast adult among kids carries a delay that keeps the kids in it.
- **Measured** (sim, 4 players, one sharp bot against 3 average ones, 200 games each):

  | Sharp player | Without head start: wins / share of discs / final lead | With head start |
  |---|---|---|
  | 15% faster | 97% / 33% / +10 | 70% / 26% / +0.6 |
  | 30% faster | 100% / 52% / +44 | 94% / 28% / +2.9 |
  | 50% faster (adult among kids) | 100% / 79% / +94 | 100% / 42% / +29 |

  The better player still usually wins, but the score stays close and everyone gets discs. It is a lobby option (on by
  default) for tables that want the pure race.

## Fairness: who was first
- A right tap is timed **from the flip, by the server's receive time** (the room's Durable Object is the one clock).
- The phone also sends its own elapsed time since **it** showed the counter disc (`msg.ms`, `performance.now()` deltas).
  The engine takes **head start + ms**, clamped to **[server time − 600 ms, server time]**: a laggy phone wins back up to
  600 ms; a lying phone can never be more than 600 ms faster than the server saw, and can't push its time later than it.
- **Settle window:** because a later packet may carry an earlier time, the race stays open until **best time + 600 ms**
  (at the latest), or closes at once when every player has a right tap in. Exact ties go to the earlier packet. The sim
  plays 400 random photo finishes with random lags and checks that nothing that arrives after the settle could have won.
- **Head start:** a tap that arrives earlier than the player's head start minus 600 ms is dropped (that phone couldn't
  have seen the disc yet); a tap is never timed before the head start.
- The UI shows your own right tap at once (✓, a pop, the sound): the up-to-600 ms settle is hidden inside that feedback,
  then the win beat. The client can compute the match itself (it has both discs), so local feedback is instant.
- **Known limit:** the next disc is in every view during the win beat (to draw it face down), and the head start is
  enforced by timing, not secrecy. A modded client could peek; it still can't be timed more than 600 ms faster than the
  server saw. Fine for a party with friends; noted for later.
- Bots send their planned reaction as `ms`, so the Worker alarm's ±20 ms never changes who wins.

## Theme
**The Lost & Found office of a grand old railway station.** Things pile up on the counter: umbrellas, keys, a rubber duck,
somebody's false teeth. Everyone holds a round claim disc; the clerk slides another across the counter, and the first to spot
their thing on it shouts *Mine!* and takes it. The crown holder is the office's best customer, and a Showdown is the clerk
holding up their disc to the room: "Anyone else claim something here?"

Why it fits: everyday objects read instantly in any country and are funny when absurd (who loses their false teeth?); "Mine!" is
the shout; round claim discs give us the Dobble circle without copying its look. Vocabulary on screen: **disc**, **the
counter** (the TV labels the counter disc "Counter"; the counter disc wears a luggage tag "No. 6", its number in the
pile: the in-world Lost & Found cue of #21, costing no space), **Mine!**, **the crown**, **Showdown**, **head start**. Considered and dropped: a magpie's nest (a second
thieving bird after Picnic's gull), a flea market (busy and brown), outer space (generic).

## Art direction
- **Mood:** crisp, quick, cheerful.
- **Style reference:** **Isotype** picture statistics (Otto Neurath and Gerd Arntz, Vienna, 1925–1934), with the geometric
  discipline of Otl Aicher's 1972 Munich pictograms: solid flat silhouettes built from circles, rectangles and 45° angles,
  no outlines, no perspective (side or front view only), details cut out as negative space. One hand for all 57.
- **Palette** (5 flat inks on chalk, no gradients, no pinks or purples):
  saffron `#F0A830` (the field: TV, cover, phone background band, the crown),
  vermilion `#D9472B`, ultramarine `#2648A0`, jade `#1E8466`, ink `#1B1B1B` (the symbols, 10–16 each),
  on chalk `#F8F4EA` (the discs). The saffron field and the white discs are this game's signature on the front page
  (Picnic is cream and sky blue, Sure Thing teal and tangerine).
- **Light:** none modelled. Flat print colour; at most one hard-edged offset shadow under a disc (paper on a counter). No
  glow, gloss, haze or sparkles.
- **Empty space:** each symbol sits in its own packing circle with a clear gap; the field around the discs is one plain
  saffron surface. On the TV at least half the frame is that field.
- **Cover's single subject:** the moment of spotting. **One flat Isotype pointing hand** (ink, a simple mitten-hand with an
  extended finger) entering from the lower left, its fingertip on the **rubber duck** of a **big chalk claim disc** that
  is cropped by the right edge, tilted, showing only four big pictograms (duck, umbrella, key, passport) at different sizes
  and angles. Saffron field, nothing else, no text.
- **Made in code, not ChatGPT:** this is a graphic style (ROSTER step 5: "Graphic styles are drawn by hand in SVG/CSS").
  The 57 symbols, the disc, the crown, the hand and the cover are SVG. No magenta sheets, no AI-tells risk.
- **Symbol rules ("one hand")**
  - Artboard 100 × 100, every silhouette fills an 84 × 84 box at the same optical weight, centred on its visual centre
    (it rotates round that point).
  - Filled shapes only. Where a line is the shape (a balloon string, a kite tail, glasses' bridge) it is an 8-unit rounded
    bar. Corner radius 4 on rectangles, round caps.
  - Details are chalk cut-outs at least 7 units wide (the cat's eye, the house's window), so they survive 28 px.
  - One ink per symbol (table above); no symbol uses saffron (too pale on chalk).
  - Each symbol a `<symbol id="mn-…">` in one SVG sprite (`games/mine/symbols.js` or an inline sprite), drawn with
    `<use>` and a transform from `layout()`.
- **The disc:** a chalk circle with an ink rim at 3% of its radius; the counter disc wears a thin saffron ring when it is
  a Showdown. Own discs are identical (no player colour on the disc: colour stays a symbol cue).
- **Wacky but professional:** the fun is in the absurd objects and the exaggerated proportions (a huge duck next to a tiny
  passport), never in clutter. Strict rules: one shape language, five inks.

## Screens (D11 skeleton)

**Phone, race (390 × 650 worst case)**
1. **Header** (shell).
2. **Status line:** "Find the match · 12 discs left", or "Showdown: match Linh's disc" (saffron), round dots.
3. **The table:** the **counter disc** on top, as wide as fits. The other players sit **in the corners round the two
   circles** (the square corners a circle leaves free): avatar, score, 👑 on the holder, ✗ flash when frozen, ✓ when
   they're in. 2–5 players in the corners; 6–10 as a compact row over the counter disc.
4. **My zone:** **my disc** under it, the same size (in a Showdown it is the crown holder's disc, with their avatar and
   👑 on its rim; my own disc shrinks to a chip beside it).
5. **Button row:** [💬 reactions] [wait slot: "Tap the match on either disc"]. The disc clock chip sits on the wait slot
   (D12, label "Disc set aside"). No other buttons during the race: you touch the pictures.

Sizes: with the button row and header, two discs fit at about 240 px each on 390 × 650. The smallest symbol is then
~32 px (wild round, full deck) and ~39 px (easy deck). The head start shows as a chalk veil over my counter disc that
lifts after `my.head` ms; a freeze greys my two discs with a draining bar in the free corner (`my.frozen`).

**Phone, the beat (`won`):** the match glows on both of the winner's discs (and on everyone's view of the counter disc);
the counter disc flies to the winner's seat (to my disc slot if it's me: the old one sinks away); "+1" and "Mine!" pop on
the winner; your own time ("1.4 s") on your own win; a "Photo finish! 40 ms ahead of Linh" sticker when the runner-up
was within 150 ms. Your phone also glows where **your** match was (you learn). The next disc lies face down under the
leaving one and flips at the beat's end.

**Phone, skip:** the match glows on each player's own disc ("Nobody found it"), then the disc slides off the counter.

**Phone, board:** round standings, rows slide, the crown sits on the holder, [💬][**Next round**] with the clock ring.

**Phone, end:** the shell's end screen: ranking, the strip "Who claimed each disc" (a face per disc, in order: comebacks
and streaks are visible), highlights from `stats` (sharpest eyes = fastest win, on a roll = longest streak, crown raider,
kept the crown, trigger-happy).

**TV** (no taps, no private info: every disc here is public anyway): the counter disc huge at centre on the saffron field;
players round the edges with their own discs as minis (big at 2–4, smaller at 5–10), score, 👑; the winner's mini glows
on the match as the counter disc flies to it. **Showdown:** the crown holder's disc slides in beside the counter disc at
the same size, both under a spotlight (a darker saffron band), the room's moment. The clock plate at the bottom centre:
"Disc set aside at zero", "Round 2 starts". The log at one side.

**Rules sheet:** the five lines in strings.js, with a real pair of discs and the match ringed (§6: examples as the real
thing), then a Showdown pair with the crown.

**Juice ladder** (NAM-NGU §0b, frequency first: a disc is won every ~3 s)
- my right tap: `snap` + the symbol pops under my finger (every move);
- a disc won: card flight + `stamp` and "Mine!" on the winner (every move, moderate; the winner's own phone a short buzz);
- wrong tap: `nope`, shake 1 on me, the freeze bar (nudge);
- photo finish under 150 ms: sticker with the gap (nudge, a laugh);
- a Showdown starts: drum roll, the spotlight swings in on the TV (level 2, ~4 a round);
- a challenger wins a Showdown: level 2, "−1" slams on the old holder (red edge, buzz on the victim), the crown slides;
- the crown changes hands otherwise: level 1, the crown slides;
- last disc of a round: "Last disc!" slam (level 2); the game's winner: confetti (level 3).
New sounds for the kit: `stamp`, `drumroll`, `clink` (crown). Check every name exists in `LIB`. (Phase 2: none of the three
exist yet; the UI uses kit sounds instead, see below.)

## Clocks (D12)

| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| intro | `INTRO_MS` 3 s (3·2·1) | none (a beat to watch) | | "Round 2" |
| race | `cardSec` 20 / **30** / off; `view.ms` counts the visible clock, the 600 ms grace is silent | the wait slot | "Disc set aside" (`clock.card`) | "Disc set aside at zero" |
| won | `WIN_MS` 1 s (`LAST_MS` 1.9 s on a round's last disc) | none | | |
| skip | `SKIP_MS` 2 s | none | | |
| board | `BOARD_MS` 8 s, or everyone taps Next | the **Next round** button | "Round {r} starts" | "Round {r} starts" |

With the disc clock off the table waits for people (bots still play on). The race is its own clock most of the time; the
disc clock is a safety net for a stuck table (sim: a sleepy table of very slow bots trips it, a normal one never does).

## Strings (D13)
- `games/mine/strings.js` holds every string so far: name and blurb, the 57 symbol names (`sym.<key>`, ≤ 12 letters),
  lobby options, status lines, my-zone and wait-slot lines, buttons, clock labels, pops and stickers, the end and
  highlights, the engine's log keys, the rules sheet.
- **The engine writes no text.** Log lines are `{ k: 'mine.log.<key>', p }` (keys: start, round, show, stole, defend,
  crown, skip, left, roundEnd, win). Symbols travel as keys. Error strings returned by `act` stay English like the other
  engines (developer-facing). The sim checks that every log key the engine writes exists, and that every log line of a
  real game resolves.
- Plurals through `{ one, other }` (`st.left`, `log.start`, `log.round`, `log.roundEnd`, `hl.*`, `end.win`).

## Bots
- At each flip every seat gets a plan: a log-normal reaction around the deck's median (**3.0 s** for 8 things, **2.3 s**
  for 6; σ 0.32; never under 1.1 s), scaled by a per-game skill of ±15%, plus their head start.
- **8%** of the time the planned tap is a wrong symbol (earlier, at 40–80% of the reaction): they freeze like a person,
  then look again (a quicker second look, 60% of a normal reaction).
- **A leaver's stand-in** plays at 1.6× the reaction time: it keeps the seat alive without stealing the game from the
  people still there.
- Bot seats (claims `bot:…`), away players (`s.away`) and leavers are played by `tick()` at the exact planned moment;
  `due()` reports those moments and `needed()` leaves them out, so the Worker's bot loop never drives the race.
  `botMove()` returns the same planned tap (with `ms`) for sims and the harness; on the board it returns Next.
- Measured: the winning tap at 4 players has a median of **2.4 s** (8 things) / **1.8 s** (6 things); 0.28 wrong taps per
  disc at 4 players.

## Sim results (`node test/mine-sim.js`, all green, stable over repeated runs, ~5 s)
- **Deck:** order 7: 57 discs × 8, every symbol on 8 discs, all **1596 pairs share exactly one symbol**; order 5: 31 × 6,
  all **465 pairs**; both hold after 20 random symbol shuffles; the easy deck uses only the first 31 symbols.
- **Quick deck:** order 4 over GF(4): 21 discs × 5, all **210 pairs share exactly one**; only the first 21 symbols. With
  2, 4, 6, 8 and 10 players × 30 games: every round deals exactly 20 counter discs; the counter disc is never in a hand,
  shares exactly one thing with every hand, never comes back twice in a row; Showdowns only on multiples of 7 or the
  last. Layouts: 12,753 checked with all three decks. Seat fairness at 2, 4 and 10 holds on the quick deck too.
  Length (3 rounds, bots): 2p 3.7 min, 4p 3.6, 10p 3.3; the lobby says "about 4 minutes".
- **Layouts:** 10,296 checked (both decks, 3 styles, 39 seeds, every disc): inside the rim, gaps ≥ 0.03, deterministic;
  biggest/smallest calm 1.6, mixed 2.3, wild 2.9.
- **Seats:** 2–10 with both decks (1 and 11 refused); every disc dealt once; pile = min(45, deck − players); bad options
  fall back to defaults.
- **Race:** server time; lag credit capped at 600 ms; claims later than the server saw are clamped; settles at best +
  600 ms or when all are in; a packet 15 ms later with a 90 ms earlier phone time wins; exact ties go to the earlier
  packet; **400 random photo finishes** with random lags: no packet arriving after the settle could have won.
- **Wrong taps:** 1.2 s freeze, taps dropped meanwhile, no points lost, symbols not on your discs refused, you can still
  win after the freeze.
- **Card clock:** set aside at zero + 600 ms grace with everyone's match in the view; a tap in the grace still counts;
  clock off waits for people.
- **Showdown and crown:** on the 10th and the last disc; everyone matches the crown's disc; a challenger's win steals one;
  a defence scores 1; never two in a row; a tie keeps the crown; no crown, no Showdown.
- **Head start:** values, the cap, timing as head + phone ms, early taps dropped, option off.
- **Rounds:** board with ready-or-clock, styles calm → wild, the last round ends the game.
- **Leavers:** keep seat and score, a slow bot plays them, can't win or hold the crown, not waited for; under 2 players
  ends the game; the host ends early; reserved message types are not moves.
- **View:** no bot plans, leader or settle time during a race; the next disc only during the beat; the TV view works.
- **Strings:** 119 keys, every symbol named, every engine log key present, no em dashes.
- **600 bot games** (2–10 players, 2–4 rounds, both decks, every clock, head start on and off, dozers, sleepy tables,
  leavers) all end; every point is a won disc; every disc of every round is played; ~11% Showdowns, ~80% won by a
  challenger; ~13 crown changes a game; skips only at sleepy tables.
- **Seat fairness** (equal bots): 2 players 600 games: discs 50/50, wins 50/50; 4 players 800 games: discs 25% each,
  wins 23–26%; 10 players 400 games: discs 10% each, wins 8–12% (within noise).
- **Catch-up:** the table above.
- **Game length** (default: 3 rounds of up to 45 discs, bot reaction times, boards read for 4 s): 2p 10.1 min, 4p 9.4,
  6p 9.0, 10p 8.6; easy deck at 4p 5.0 min (31 discs a deck: pick 4 rounds for ~7). People are a little slower than
  the bots and talk, so real tables should land at 10–12 minutes.

## Engine interface (for the UI phase)
- `require('games/mine/engine.js')(E)` / `window.Mine = make(window.Engine)`. Standard: `start, again, act, tick, due,
  needed, botMove, kick, view`, plus `DEFAULTS`, `OPTS_OK`, `SYMS`, `PLANES`, `PACKS`, `STYLES`, `layout`, `matchOf`,
  `deckFor`, and the timing constants.
- **Moves:** `{ type: 'tap', sym: '<key>', c: <counter disc id>, ms: <ms since this phone showed that disc> }`,
  `{ type: 'ready' }` (board), `{ type: 'endgame' }` (host). Stale taps (an old disc, during a beat, while frozen) return
  null quietly; a symbol on neither disc returns an error.
- **Events:** `round`, `flip` (`i`, `n`, `centre`, `show`), `miss` (`who`, `sym`, `until`), `got` (`who`), `won` (`who`,
  `sym`, `t`, `card`, `show`, `stole`, `runner {who, gap}`, `last`), `skip`, `crown` (`who`, `from`), `board`, `ready`,
  `gameover`.
- **View:** `stage` (intro / race / won / skip / board / end), `round`, `rounds`, `style`, `seed`, `k`, `i`, `n`,
  `left`, `centre`, `next` (beat only), `show { crown, card }`, `crown`, `cards { id: [keys] }` (every disc on screen),
  `my { card, target, head, frozen, got }`, `players[]` (`card`, `crown`, `head`, `got`, `frozen`, `misses`, `streak`,
  `score`, `gain`, `before`, `done`, `gone`), `res` (beat: `who`, `sym`, `t`, `card`, `show`, `stole`, `runner`, `skip`,
  `last`, `from` = the winner's disc before the win, and `matches` on a skip), `ms` / `msTotal` / `flipAgo`, `hist` and `stats` at the end.
- **meta.js** (with the UI): id `mine`, global `Mine`, ui `MineUI`, prefix `mn`, state `mn`, opts `mnOpts`,
  players [2, 10], cap 10, scripts `engine.js`, `strings.js`, (`symbols.js`), `ui.js`.

## Phase 2: the UI as built

**Choices for the open questions** (the most player-friendly option each time). Questions 2, 3, 5 and 6 are switches in
`CHOICE` at the top of `games/mine/ui.js`, so each is a one-line change:

| # | Question | Choice | Where |
|---|---|---|---|
| 2 | Button row in the race | Keep the D11/D14 row: [💬][wait slot], clock chip on the slot | `actions()` |
| 3 | Head start look | Chalk veil over my counter disc for `my.head` ms ("Head start for the others"), and "+0.2s" (one decimal, rounded) after the score on every seat that has one | `CHOICE.veil`, `CHOICE.headTag` |
| 4 | Head start strength | Kept as tuned (150 ms a point beyond 2, max 0.9 s); the lobby can turn it off | engine `HEAD` |
| 5 | Tick seats on `got` | Yes: a ✓ on the seat the moment someone taps right, before the settle | `CHOICE.tickGot` |
| 6 | Photo finish sticker | Under 150 ms | `CHOICE.photoMs` |

7 (Showdown cadence), 8 (easy deck length) and 9 (symbols) as in Phase 1: every 10th disc plus the last, the easy deck
stays short, the 57 symbols are drawn (checked on a contact sheet at phone size: each a distinct silhouette).

**Phone, as built:** the counter disc top left and my disc bottom right on a diagonal, each as large as the table allows
(~226 px at 390 × 650, ~235 px at 760); the other players sit in the two free corners (top right: half of them; bottom
left: me first, then the rest), as compact pills (avatar, name, score, 👑, ✓ / ✗, head tag), 5 a corner at 10 players
(not a row over the counter disc). A Showdown puts the crown holder's disc in my slot with a name plate on its rim (avatar,
name, 👑, top right, on the free side); my own disc is hidden until the next flip (no mini chip), and both discs shrink
enough to keep 8 px between the Showdown rings and the panel edge. The tap path: one capture `pointerdown` listener on the phone panel, a
lookup of `data-mn` on the symbol, the send, then local feedback (pop + `snap` + buzz, or the freeze), with no layout
reads. On my own win my slot keeps my old disc (`res.from`) through the beat until the counter disc lands on it.

**Big screen, as built:** the counter disc huge at centre, players' tiles down both sides (mini disc + seat), the
Showdown pair side by side and big (min(50 vh, 27 vw) each, the side tiles narrowed and their minis hidden for the
duel) with plates "Counter" and "Lukas 👑", the clock plate at the bottom. At 2–4 players the tiles are wide enough for
full names. No log column (the beat stickers and
the tile highlight carry it; a log would crowd the 10-player sides).

**The beat (pass 1):** a win pops "Mine! +1" in ink with a jade chip just above the winner's seat (below it for seats
at the top of the phone, so it never covers Rules); a Showdown win holds the beat 1.9 s (`SHOW_MS`) so the room can read
it. A steal: "−1" above the victim's seat, a centre splash "Sofia took one from Lukas!", `CT.shake(2)` on the TV, the red
edge and buzz for the victim. A defence: "Lukas defends the crown". A crown change without a steal: "Erik takes the
crown", and the crown flies seat to seat. Under 10 ms the photo sticker says "A whisker ahead of Erik". On a skip the
counter disc stays (my match dashed) until 1.45 s, then slides off.

**Board:** a ✓ on each ready row, no "+13" beside "13", and one line of the round under the rows ("Round 1: 5
Showdowns, 2 steals").

**End:** the winner's face (avatars big under the crown) and title ("You found the most!" / "Lukas found the most"),
one story line (the decisive Showdown, else the best run, else the margin), the ranking (two columns from 6 players)
with seat swatches, the highlights (a tie naming the whole table is skipped), then "Who claimed each disc" filling the
rest: one cell per disc in the claimer's seat colour from a 10-ink palette (avatar colours repeat across a table), with
their initial when the cells are 15 px or more, round numbers as dark dots, a small crown on Showdown discs and a red
corner on steals. `post()` sizes the cells to the free space (and again once the fitted title settles).

**Lost & Found cue (#21):** the counter disc wears a luggage tag "No. 6" (its number in the pile), on the phone and
the TV; it sits in the disc's free corner, so it costs no space.

**Sounds used** (the doc's `stamp`, `drumroll`, `clink` are not in the kit; app.js is shared, so nothing was added):
my right tap `snap`; a disc won `snap` (mine: `chipsWin`) + `thump` on the slam; a Showdown starts `rattle` + `thump`;
a steal: `steal` for the room, `miss` + red edge + buzz on the victim; crown changes `coin`; last disc `thump`, then
`chips`; skip `fizz`; round `gong`; board `chips`; wrong tap `nope`; the game's winner `win` + confetti.

**Known gaps:** no TV log; the three new sounds above; the cover is a code-drawn placeholder.

**Nam Int pass 1 (6 Dec 2026, admin/qa/mine-pass1.md):** fixed #1–#13 and #15–#24. #1 "Tap the match on either disc",
"Got it!" only in the wait slot; #2 Showdown inset and gap in `post()`; #3 the long locale's wait slot and pill (the pill
takes the whole status line in a Showdown); #4 "You found the most!"; #5 TV tiles 26 vw at 2–4 players; #6–#8 as above;
#9 wins in ink; #10 pops beside the seat; #11 the skip beat; #12 "+0.15s" inline after the score; #13 the whisker;
#15–#17 board and end as above; #18 checked: the TV end's button and plate sit at the centre; #19 the rules say "the
counter disc", the scroller is padded and wraps; #20 the lobby's minutes follow the options, "8 a disc" / "6 a disc
(easy)"; #21 the claim tag plus the swap; #22 the deck note and the swap; #23 the name is kept, "found the most", unused
keys wired or deleted; #24 trumpet, teddy, bone (gone), the cover's fingertip on the duck. Partly: #14, the discs at 760
grew only a little (seat column 100 px, discs about 240 px); a 2-wide seat grid was not tried.

**Nam Int pass 2 (SHIP, admin/qa/mine-pass2.md):** N1 with one seat a corner the disc grows past the seat column as long
as its curve clears the short seat block by 6 px (`post()`, `.mn-table.few`): about 265 px at 2–3 players at 760; N2
with a two-digit score the head tag drops its "s" and tightens; N3 a tie gets "Dead heat: 3 tied at 19", up to three
winner faces, two letters where an initial repeats (Mx / Mt), the strip in the shell's seat colours (`Arena.colorOf`,
the avatars' colours) with ink initials on pale colours and a thin outline on every cell; N4 the claim tag sits inside
the disc; N5 TV pops settle on the tile's inner side, and the claim tag fades as the disc leaves; N6 and N7 above; N8
"You took a point off Lukas!".

**Nam Int pass 3 (SHIP, admin/qa/mine-pass3.md):** Q1 the TV photo sticker is at most 24 vw wide, clear of a seat pop
on either side; Q2 the wig is ginger (vermilion) with a side parting, so it no longer pairs with the headphones; Q3
centred pops are clamped 8 px inside the panel and the sticker's wrap is balanced; Q4 the steal corner is ink on a chalk
edge; Q5 tied winners read "You, Lukas & Maximilian" (`end.listSep`, `end.listLast`), the tie title wraps to two lines
at 19 px instead of shrinking, and two-way ties say "Dead heat at 37"; Q6 one head-tag format, "+0.9s" at 9.5 px
(rounded to 0.1 s; the 150 ms steps stay distinct); Q7 row notes, and 3- and 4-player race scenes (mn06b, mn06c).

## Open questions for the UI phase (and Nam)
1. **Name:** Mine! (recommended), Same Same or Eagle Eye. And the theme (Lost & Found) and the twist (Showdown).
2. **Phone layout at 390 × 650:** two discs stacked at ~240 px with the seats in the circles' free corners (recommended),
   or the counter disc a little smaller than mine? Nhanh Mắt dropped the button row in play; D11/D14 want
   [💬][wait slot] there, which costs 64 px of disc. Keep the row (rule) or let the reactions button park in a corner
   during the race (`fab-spot`)?
3. **The head start's look:** a chalk veil on the leader's counter disc for `my.head` ms (recommended), or no visual at
   all (the disc just arrives later)? And show everyone's head start on their seat ("+0.4 s")?
4. **Head start strength:** 150 ms a point beyond 2, max 0.9 s keeps a 30%-faster player winning 94% but at a close score.
   Nam may want it gentler (pure-race tables can turn it off).
5. **Show who's in during the settle?** `got` events let the UI tick seats the moment someone taps right, before the
   winner is known (≤ 600 ms). Tick them (more tension) or stay quiet until the beat?
6. **Photo finish threshold** for the sticker: 150 ms proposed.
7. **Showdown cadence:** every 10th disc plus each round's last (~4–5 a round). More often feels gimmicky; less often the
   crown matters less.
8. **The easy deck** plays ~5 minutes at 3 rounds (only 31 discs). Default it to 4 rounds when picked, or let it be
   short?
9. **Symbols:** 57 SVG pictograms to draw in one hand (a day's work with care); confusable pairs above checked at 28 px
   on a real phone, both in colour and greyscale.
10. **Registration** touches shared files (not done here, per the brief): `games/mine/meta.js`, the id in
    `games/registry.js`, `node tools/build.mjs --gen`. The sim seats tables directly because the lobby's cap comes from
    meta.
11. **Sounds:** `stamp`, `drumroll`, `clink` for the kit.
