# Sold! (`going`)

**Renamed 6 Dec 2026:** "Going Gone" became **Sold!** (Nam approved): Going, Going, GONE! (Stronghold Games, 2013) is a party auction game, too close. The id `going`, the folders, the `gg` prefix and the `GoingGone` globals stay.

Game #13 on the roster (docs/ROSTER.md): **bid on hidden value**. 3–7 players, about 10–15 minutes, starts in under a minute. Phase 1 (6 Dec 2026): research, this doc, `games/going/engine.js`, `games/going/strings.js` and `test/going-sim.js` (all green). Phase 2 (7 Dec 2026): our own numbers, the phone and TV UI (`ui.js`, `going.css`), `meta.js`, the placeholder cover (`art/going/`), scenes and shot rows (`test/scenes/going.js`, `test/rows/going.mjs`).

**Pitch:** a grand 1920s auction house is selling off lots nobody wants: a gilded garden gnome, a tuba with a dent, a portrait of somebody's aunt. The auctioneer won't take silence for an answer. On your turn, drop a coin on the lot and say **No bid**, or **Take it** with every coin piled on it. Lots in a row (one estate's set) cost only the cheapest. Your purse is private. And once a game you can send a lot to a rival **with your compliments**.

**Brag hook:** "I sent Greta lot 34 with my compliments, and she still had no coins left to pass."

## Name

Easy to say, no consonant clusters, no clash with the other 19.

| Option | For | Against |
|---|---|---|
| **Sold!** (pick, 6 Dec 2026) | The hammer's last word; one short word anyone says; the take is its moment | Common word, so it needs the cover to own it |
| Going Gone (was) | The auctioneer's call everybody knows; g-o-ing g-o-ne, no clusters; it *is* the game's rhythm: every No bid is "going…", the take is "Gone!" (the moment strings use it) | Says the drama, not the decision |
| No Bid | Says exactly what you do; two tiny words | Too close in spirit to the original's name; flat as a shout |
| Gavel | One word, easy anywhere, an iconic object for the cover | Says nothing about declining; sounds like a legal app |

| Hammer Price | An auction term that also says "what it costs you"; two easy words | Quieter; loses the "Going… going…" rhythm |

Id `going` (state `s.gg`, options `s.ggOpts`, prefix `gg`, global `GoingGone`) stays whatever the name.

**Status (6 Dec 2026):** renamed **Sold!** (see the top). History: "Going Gone" was the working name through QA pass 2. Caution: from memory there is a published auction game called **Going, Going, GONE!** (Stronghold Games, early 2010s): same genre, almost the same name. That is why the game is now Sold!; still check BGG that no published auction or party game is called "Sold!" before a store listing.

## Research notes

**The genre.** "Bid on hidden value" (docs/GAME-MOTIFS.md) runs from Reiner Knizia's Modern Art (1992) through For Sale (1997) to Thorsten Gimmler's No Thanks! (Amigo, 2004, Spiel des Jahres nominee), the one whose mechanics we use: cards 3–35, 9 removed unseen, take the card or pay a chip to pass, runs score only their lowest card, chips are −1, lowest wins. The motif is free; only names, text and art belong to anyone. Bubble Arena already has a Vietnamese take, **Thôi Khỏi** (docs/THOIKHOI.md there): what it learned is below, but ours is new (own theme, private purses, a twist).

**What makes it fun**
- **One decision, endless squirming.** Take it or pay. No rules to learn, and every pass makes the card a better deal for the next person: who blinks first?
- **The growing pot is the game.** A 31 is poison with 1 chip on it and a bargain with 12. The pot must be big, central, and every coin must be seen landing.
- **Runs make one card worth different things to different people.** A 31 is free for whoever holds 30. "Who wants this one?" is the table read.
- **Broke means forced.** Run out of chips and you must take whatever comes: the sharpest moment, and the reason chips matter beyond −1.
- **The taker goes again,** so a take is a small swing of tempo, and the game moves fast (10 minutes).
- **9 unseen cards** stop perfect counting: the 24 you need to finish your run may be in the box.

**What players complain about** (BGG threads, BGA reviews, app reviews)
- **One-note after a few plays.** Every turn is the same binary choice; experienced players settle into a groove and the game flattens. It's a filler and feels like one.
- **The run maths is invisible to casual players.** Newcomers don't see that 30 makes 31 free, or that 22 bridging 21 and 23 *saves* 23 points; they pass on gifts and take poison. Veterans see it, so newcomers lose without knowing why.
- **Scores are a mystery until the end.** Card points minus chips, with runs folded: nobody can tell who is ahead.
- **Quick players vs slow players.** The decision is tiny, so a slow thinker stalls a table built for snap rhythm; and the taker going again can leave the rest waiting through a chain.
- **Hidden or open chips?** The box says chips may be hidden; most tables leave them open; BGA tips tell you to track them. Hidden chips make tracking busywork; open chips remove a layer of bluff.
- **Kingmaking / "nothing I do affects you."** You can't touch another player except by refusing a card they want.

**What Thôi Khỏi learned (Bubble Arena, Nam-QA'd)**
- The **peek** under the card ("Take: +22", or "−3" in green for a bridge) is the single most helpful thing for a first-time player.
- A **neighbour ring** on any run the face-up card would extend is the "who wants this" read.
- Runs drawn as overlapped cards with the scoring card in front; every take shows its score change on the taker.
- A short engine **beat** after each take so the card visibly flies before the next one turns.
- A **start-player edge** is real (the opener meets the fattest first pot), so the last place opens the next game.
- It made chips **open**; we make them **private** (the brief: purses stay on your phone). See "Private purses" below for what that changes.

**Phone UX lessons:** one big lot card centre with its pot; the others' lots in turn order above; my lots and purse below; two big buttons under the thumb. Landscape apps (BGA) stack cleanly into portrait: others on top, the lot in the middle, me at the bottom.

## Our numbers (phase 2)
No Thanks! uses cards 3–35, 9 removed (24 played) and 11 chips each (9 at 6, 7 at 7). Those are the published game's numbers, so we chose our own and retuned with the sim:

| | Old (No Thanks!) | **Ours** | Why |
|---|---|---|---|
| Catalogue | lots 3–35 (33) | **lots 5–34 (30)** | Our own range; 30 numbers fit the phone's catalogue strip at a readable size, and a top lot of 34 still hurts. |
| Withdrawn | 9 | **8** | Keeps the "can my set still grow?" doubt (about a quarter withheld) with a slightly shorter sale. |
| Sold | 24 | **22** | Follows from the two above; game length holds (5.1–5.5 engine minutes, was 5.2–5.9). |
| Coins | 11 / 11 / 11 / 9 / 7 (3–7 players) | **`4 + ceil(24 / n)`: 12 / 10 / 9 / 8 / 8** | One smooth formula instead of steps; more coins at 3 (the pot goes round more often in a small room), and 8 at 7 so a full table isn't starved. |

Sim with the new numbers (1400 games): 3.6–4.0 No bids per lot (was 3.4–3.9: a little more milking, which is the fun); average bill 59 at 3 players down to 36 at 7 (was 65–40); best-to-worst spread 38–48; compliments 4.7 a game; seat wins fair; a bot among careless players wins 96% at 4 and 81% at 7, among auto-clock players 63%; a compliments-sender among non-senders 32%. Tried and dropped: lots 4–30 with 6 out and `3 + ceil(24/n)` coins (too short, 4.4–4.8 min, fewer passes) and lots 6–40 with 11 out and `4 + ceil(30/n)` (6.2–6.9 min, spread 51–64: too swingy). The constants are `LOW`, `HIGH`, `OUT`, `COINS(n)` at the top of `engine.js`; the sim asserts them.

## Rules as built
1. **The catalogue:** lots 5–34. Before the sale, 8 are **withdrawn unseen** (revealed on the end screen); 22 go under the hammer.
2. **Purses:** 12 coins each at 3 players, 10 at 4, 9 at 5, 8 at 6–7 (`4 + ceil(24 / n)`). **Only you see your purse.**
3. **The opener:** a random seat for a room's first game; afterwards the last place of the previous game (catch-up).
4. **A turn:** the lot on the block has a pot of coins on it. Either
   - **No bid:** drop one of your coins on the lot; the next seat decides. (Empty purse: you can't.)
   - **Take it:** the lot and every coin on it are yours. The next lot comes up and *you* decide again.
   - **Compliments** (the twist, once a game): send the lot, pot and all, to any other player at the table. The next lot comes up and *they* decide first.
5. **The end:** when the 22nd lot leaves the block. Your **bill** = the lowest lot of each **set** (numbers in a row) + your other lots, minus every coin in your purse. **Lowest bill wins**; a tie goes to more coins; still tied, the win is shared. A player who left can't win.

**Lite touches (the complaints, answered)**
- **The peek** (lobby option `hints`, on by default): on my phone, what taking the lot does to my bill *right now*, sets and pot included: "Take it: +27", "Take it: free", "Take it: −4" (green). This makes the run maths visible without a word of rules. The view's `cost`.
- **Who wants it:** every seat carries what the lot on the block would add to *their* lots (`players[].wants`: 0 = it extends their set, negative = it bridges or extends down). The UI rings their matching set. Public: lots are public.
- **Live public bills:** every seat shows its lot points (`players[].points`), with sets drawn folded. Coins are private, so the public number is the lots alone; my phone also shows my real bill (`myScore`).
- **The catalogue strip:** the 30 numbers 5–34 in one thin strip, each shown lot marked with its owner's colour, the rest blank ("10 numbers not shown yet": still to come *or* withdrawn, nobody knows which). That is the "can my set still grow?" read a veteran keeps in their head. The view's `seen` / `unseen`.
- **The turn clock** (D12; lobby 10 / 15 / 25 s / off, default 15): at zero the clock presses **No bid**, or **Take it** when your purse is empty *or* the lot is free for you (its pot covers what it adds). It never sends your compliments. The view's `auto` says which button wears the ring. Snap players keep their rhythm; a slow player costs at most 15 s.
- **The taker goes again** stays (tempo), but a take is a 1.3 s beat (the lot flies) and the next lot is up at once.
- **No full maths at the end:** the bill folds on screen set by set, then the coins come off.

## The twist: Compliments
**Once a game, instead of taking or passing, send the lot (with every coin on it) to any other player at the table, "with compliments". They face the next lot.**
- **It fixes the one-note complaint.** Every game now has 3–7 big moments where someone *does something to someone*: the room's loudest beat (NAM-NGU §0b: an impactful action gets impactful juice). And it adds a timing decision that lasts the whole game: use it early on a 35, or keep it for the lot that wrecks the leader?
- **It makes the table's sets matter to you.** A lot that extends Greta's set is a gift *to* her; one that lands in the gap of nobody's set is a bomb. The "who wants it" read the casual player ignored is now how you aim.
- **It's a lifeline.** An empty purse can still send it, once: the forced take is still the game's sharpest moment, but you get one escape.
- **It's balanced by its own pot.** The coins travel with the lot, so sending a lot that went twice round the room softens the blow. In the sim a bot that sends compliments wins 32% against three that never do (fair 25%): it matters, it doesn't decide.
- **The compliments card is public** (`players[].gift`): everybody can see who still holds theirs, which makes the leader nervous. Bots aim it at whoever leads on public lot points, with a lot that hurts them.
- **Rules cost:** one button that disappears after use, and a seat picker (each seat showing what the lot would add to them).

## Private purses
The brief: your coins are private on your phone; lots taken are public. What we keep and what we give up compared with Thôi Khỏi's open chips:
- **Kept:** the forced take. An empty purse still must take, but nobody sees it coming, which turns "she's broke" from a certainty into a read ("she took a 33 with one coin on it… is she out?"). Bluff is back: hoarding is invisible.
- **Kept:** the end-of-game reveal becomes a show (every purse opens at once; a big hoard can flip the ranking).
- **Given up:** a public running total. Seats show lot points only; my phone shows my own true bill.
- **Leak audit (sim-checked):** no view (other phones, TV) carries a coin count or the withdrawn lots before the end; pass events and logs carry the pot, never the purse; the take event has no "forced" flag. The only inference left is behavioural: a player whose clock runs out on a costly lot takes it only if broke (the clock's own rule), which the table could read. Accepted.

## Theme
A **grand 1920s auction house**: a salon with a stepped plinth, an auctioneer who never smiles, a room of bidders desperately not bidding. The lots are absurd unwanted objects; the number on the card is both its catalogue number and what it costs you. Lots with numbers in a row came from the same estate, so a set is "sold as a set" at the price of its first lot. Universal, dry, a little posh, never mean (the meanness is in the compliments, which is the joke).

Our vocabulary on screen: **lot** (card), **coins** and **purse** (chips), **No bid** (pass), **Take it** (take), **set** (run), **bill** (score; lowest wins), **withdrawn** (the 8 removed), **Compliments** (the twist), and the auctioneer's **"Going… going… Sold!"** for the pot going round and the take.

## Art direction
- **Mood:** suave, sly, deadpan.
- **Style reference:** **Art deco marquetry**: the inlaid-veneer furniture and panels of the 1925 Paris Exposition des Arts Décoratifs (Émile-Jacques Ruhlmann's cabinets, Jules Leleu's inlays): flat geometric shapes cut from wood veneers, each piece a flat tone with a faint grain, joined edge to edge with fine ivory stringing lines; stepped plinths, fan and sunburst inlays, chevrons. Graphic, flat, warm, crafted.
  - **Why marquetry and not a black-and-gold deco poster:** Odd One Out is already black, teal and gold leaf (Venetian masquerade), and a Cassandre-style airbrushed poster would bring gradients and glow (AI tells). Marquetry is the deco that no other game on the front page has: warm wood, not ink on paper; inlay, not print.
- **Palette** (4 veneers + one stringing line, flat, no gradients):
  - macassar brown `#4A2E1F` (the ground: the salon wall, the TV field, the phone background);
  - maple ivory `#EDE3CC` (lot cards, the inlay lines, empty space on the cover);
  - brass `#B8893A` (coins, the gavel band, the compliments card's edge; never a glow, always a flat inlay);
  - galuchat sage `#9DAA8C` (shagreen, Ruhlmann's favourite: the plinth top, my zone, the compliments card face);
  - ebony `#1C1714` (line, numbers on the lots, shadows as flat shapes).
  - Lot numbers are always ebony on ivory; the peek's cost uses the shell's green and `--red`, never the card. No pinks, purples or reds as a field (magenta keying; and the set already has tomato red in three games). The brown-dominant palette is this game's signature on the front page: every other cover is paper, ink or a bright field.
- **Light:** none modelled. Each veneer piece is flat; at most a faint, even grain texture inside a shape. Depth only as stepped flat shapes (a plinth in three tones). No glow, gloss, spotlights, rim light or varnish shine.
- **Empty space:** a lot. The salon wall is one plain macassar field with a single thin ivory stringing line framing it; at least half of the cover and of the TV is plain veneer. On the phone the table is the macassar field with the lot card big in the middle.
- **Cover subject:** **one absurd lot on a stepped plinth: a gilded garden gnome (no ivory or taxidermy: an ivory lot at auction reads as the ivory trade)**, front view, off-centre to the right, a size up so he outweighs the sunburst at thumbnail size; a single brass coin lying on the plinth's top step. Behind, one half-sunburst inlay rising from the lower-left corner, in two wood tones. Plain macassar above. No text, no people, no hands, no gavel (the gnome is the gag: grand presentation, terrible object).
- **Drawn in code (SVG/CSS), not painted:** this is a graphic style (ROSTER step 5). The lot cards (ivory card, ebony number in a deco face, a thin brass stringing frame), coins (a brass disc with a stepped rim), the plinth (three flat steps), the sunburst inlay, the catalogue strip, the compliments card (sage with a brass edge and a simple fan motif), the gavel icon. Optionally, small flat silhouettes of the absurd lots (gnome, tuba, aunt's portrait, urn, moose head, lamp…) as SVG decorations on the card corners, one per number band; never required to read the card.
- **Painted (ChatGPT, one sheet):** the cover, and a TV salon background if the flat field reads too plain. STYLE block: "Art deco marquetry panel, 1925 Paris: flat geometric shapes cut from wood veneers (macassar brown, maple ivory, sage shagreen, ebony, brass inlay), each shape one flat tone with a faint wood grain, fine ivory stringing lines between pieces, stepped plinth and half-sunburst inlay, crafted and dry. A gilded garden gnome in a tall ebony hat on a stepped plinth, three-quarters view, off-centre right and cropped by the edge; one brass coin on the top step." + RESTRAINT + WACKY-lite (the gnome's dignified, deadpan expression; no cartoon outlines) + MAGENTA for any piece sheet. No text in images.
- **AI-tells to watch:** shiny varnish on the "wood" (ask for matte veneer), symmetrical dead-centre sunbursts (crop it to a corner), ornament that means nothing (count the sunburst rays: even, clean), a melted hat tip or beard (zoom in), gold glow on the brass.
- **Distance from the set:** Picnic (cream, four inks, sunny poster), Pencil (paper and ballpoint), Sure Thing (teal and tangerine cut paper), Lids Up (riso blue night), Mutiny (bone paper wood engraving), Mine (saffron Isotype), Called It (navy mid-century cards), Odd One Out (black/teal/gold masks). Sold! is the only warm-wood, inlay-built, brown-field cover. Judge it with the others on the front page.

## Screens (D11 skeleton, for the UI phase)

**Phone, a turn (390 × 650 worst case)**
1. **Header** (shell).
2. **Status line:** "Lot 17 · 3 coins on it" (another seat bids) / "Your bid · lot 17" (mine); the empty-purse case says "you must take it" on the take button; a thin catalogue strip under it (30 tick marks, shown lots in owner colours).
3. **The table:** the others in turn order from the player after me (2 a row, like Thôi Khỏi), each with avatar, name, public lot points, their sets drawn folded (scoring lot in front), and a small compliments card if still held. A set the lot would extend wears a sage ring. In the middle, the **lot** big on its plinth with the **pot** of brass coins on it; "12 lots left · 8 withdrawn".
4. **My zone:** my sets big, my **purse** (a coin stack with the count; "Only you see your coins" on first view), my bill, my compliments card. The **peek** sits on the lot card's bottom edge on my turn: "Take it: +27" / "free" / "−4".
5. **Button row:** [💬] [**No bid**] [**Take it**] and, while I hold it, a third, smaller-text slot **Compliments** (D11 allows the secondary). The clock ring goes on whatever `auto` says (No bid, or Take it when I'm broke or it's free). Compliments opens an inline seat picker over the table (each seat shows "Adds 31"), with [Back] [Send to Greta] (§5a two steps: a mis-tap here hurts). Not my turn: [💬] [wait slot: "Greta is thinking"] with the chip.

**Moments:** a No bid drops a coin from the passer's seat onto the lot (small clink; level 0); the pot going round the room shows "Going… going…" once per lap; a take flies the lot and coins to the taker with "Sold!" and the bill change on their seat (green for a fit, red for a big buy); **Compliments** is level-2 juice: the lot slides across the table to the target with a brass ribbon, a thump, a red flash on the victim's phone, "With compliments!" on every screen (GIFT_MS 2 s beat).

**Phone, end:** "The final bill": rows from last place up; each row's lots fold into sets, then the **purse opens** (the first time anyone sees it) and the coins come off; the total pops; the winner's stamp. Then the catalogue (withdrawn lots struck out), then highlights from `stats` (fattest pot, worst buy, longest set, tightest purse, kindest compliments).

**TV:** the salon: a macassar wall, the plinth centre with the lot and its pot big, seats along the top and bottom in table order with their sets and public lot points and the compliments cards still held, the catalogue strip along the bottom, the clock plate bottom centre ("Greta · the clock decides at zero"), the play-by-play at the side. **Never a coin count** until the end. Compliments plays as the room's big moment.

**Rules sheet:** the four rule lines (`rules.1`–`rules.4`), with a worked example in real pieces: lots 20 21 22 folded into one set that costs 20, and a lot 21 that would bridge 20 and 22 ("saves 22").

## Clocks (D12)
| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| deal | `DEAL_MS` 1.2 s | none (the first lot comes up) | | "Lot 17 is up" |
| turn | `turnSec` 10 / 15 / 25 / off (lobby; default 15) | the button `auto` names (ring), my turn; the wait slot otherwise | "No bid" / "Takes it" (`clock.pass` / `clock.take`) | "Greta · the clock decides at zero" |
| took | `TAKE_MS` 1.3 s after a take; `GIFT_MS` 2 s after compliments | none (a moment to watch) | | |
| fin | `FIN_MS` 1.8 s after the last lot | none | | |

With the clock off the table waits, except for players who left (the bots play their turns at once).

## Strings (D13)
- `games/going/strings.js` holds every string so far: name and blurb, the pieces (`lot`, `lot.pot`, `purse`, `left`, `hidden`, `unseen`, `set`, `bill`, `compliments`), the peek, status lines, buttons and clock labels, moments, the end and highlights, the engine's log keys, and the rules sheet.
- **The engine writes no text.** Log lines are `{ k: 'going.log.take', p: { name, lot, n } }`. Error strings returned by `act` stay English like the other engines (developer-facing).
- Plurals go through `p.n` (`=0` forms for "takes lot 20" with no coins). Labels are short for the 40% growth rule (No bid, Take it, Compliments is the longest at 11 letters: watch it in German).

## Bots
- **Public information plus their own purse** (never another purse).
- **Take** a lot that's free (pot covers what it adds), a fat pot (about a third of the lot's cost), or a lot whose cost minus the pot (coins valued higher as the purse runs low) is within a small margin; broke: take (or send compliments if it's a bad one).
- **Milk:** a lot that extends only their own set goes round for coins while the pot is small; taken at once if a rival's set wants it too, or if it bridges two sets.
- **Compliments:** a lot that would cost them 12+, a rival it would hurt as much, late enough in the sale (or short of coins); aimed at whoever leads on public lot points. About 55% of the time when all that holds, always when broke.
- A player who leaves keeps their seat, lots and coins; the bots play their turns at once and never send their compliments; they can't be sent a lot and can't win.
- **Sim (1400 bot games + extras, `node test/going-sim.js`):** every game ends with all 22 lots sold, coins and lots conserved at every step; 3.6–4.0 No bids per lot; compliments 4.7 sent a game (almost every player uses theirs), so every game has its big moments; average bill 59 at 3 players down to 36 at 7, best-to-worst spread 38–48; shared wins under 1%. **A bot among three careless players wins 96% at 4 players and 81% at 7** (fair 25% / 14%); among three players who play the auto-clock rule, 63%. A bot that sends compliments among three that never do wins 32%. Seat wins are fair (3: 30–37%, 4: 22–28%, 5: 19–22%, 6: 14–19%, 7: 12–17%; games with a leaver excluded). By order from the opener the edge is small (the last seat before the opener is a little up at 7). Engine time with quick players (3 s a decision): 5.1–5.5 minutes at every size, about 110 decisions; with real thinking and table talk that's the 10–15 minutes we want.

## Distance from No Thanks! (and Thôi Khỏi)
- Our name, theme (deco auction house, absurd lots, purses, bills), vocabulary, rules text and art.
- **Compliments** is new: a once-a-game targeted send.
- **Private purses** (Thôi Khỏi has them open), with the end-screen purse reveal as the show.
- The peek, who-wants-it rings, the catalogue strip and the auto-clock are digital-first lite touches; the catch-up opener comes from Thôi Khỏi's QA.

## Engine interface (for the UI phase)
- `require('games/going/engine.js')(E)` / `window.GoingGone = make(window.Engine)`; the standard set: `start, again, act, tick, due, needed, botMove, kick, view`, plus `DEFAULTS`, `OPTS_OK` (`turnSec`, `hints`), the constants (`LOW`, `HIGH`, `OUT`, `SOLD`, `COINS(n)`, timings) and helpers `sets(lots)`, `points(lots)`, `delta(lots, lot)`, `wants(s)`, `autoMove(s, name)`.
- Moves: `{ type: 'pass' }`, `{ type: 'take' }`, `{ type: 'gift', to }`, `{ type: 'endgame' }` (host).
- Events: `flip` (`lot`, `who`, `first`), `pass` (`who`, `lot`, `pot`, `auto`, `around`), `take` (`who`, `lot`, `pot`, `delta`, `auto`, `last`), `gift` (`who`, `to`, `lot`, `pot`, `delta`, `last`), `gameover`. No event carries a purse.
- View: `players[]` (`lots`, `sets`, `points`, `gift`, `wants`, `turn`, `gone`, `place`; `coins` / `chips` / `score` are null until the end), `stage`, `lot`, `pot`, `passRun`, `around`, `left`, `sold`, `toSell`, `hidden`, `seen`, `unseen`, `turn`, `last` (the latest take or gift: `lot`, `pot`, `to`, `by`, `how`, `delta`), mine only: `coins`, `myGift`, `cost` (the peek; null with hints off), `myScore`, `canPass`, `canTake`, `canGift`, `auto` ('pass' | 'take' | null), and at the end `out` (the withdrawn lots), `hist`, `stats`, `winners`, `why`; plus the timing fields every engine has.
- Ranking: `place` (lowest bill first, then more coins); at the end `score` is the bill (**lower is better**: the shell's end screen must not sort by `score` descending) and `chips` / `coins` the purse.

## UI as built (phase 2)
Every choice below is a switch or a constant, easy to change. The switches are `OPT` at the top of `games/going/ui.js`.

**Open questions settled (player-friendly defaults):**
- **The catalogue strip on the phone:** yes (`OPT.strip`). 30 cells fit one 17px line at 390px; shown lots in their owner's colour, the lot on the block in brass, withdrawn lots struck through on the end screen.
- **The peek:** on my turn only, on the lot card's foot (`OPT.peekAlways` false): "Take it: +24" red, "Take it: −5 · Fits your set" / "Joins two of your sets" green. Lobby option Peek on/off.
- **The ghost card** (`OPT.ghost`): on my turn, a dashed card shows where the lot would land in my sets. **Rings** (`OPT.rings`): a seat's set the lot would extend wears a sage ring.
- **Compliments:** a third button while I hold it, on my turn only (`OPT.giftButton`), once used its slot stays, dimmed ("Sent"). Tapping it turns the table into a seat picker, each seat tagged with what the lot does to them, **pot counted** ("Adds 24" / "Free for them", `OPT.giftNet`); then [Back] [Send to Erik] (two steps). The clock keeps running and never sends.
- **The pot travels with the lot** and the receiver faces the next lot (as built in phase 1).
- **Public lot points on seats:** yes ("= 38"), knowing they're not the real bill; my zone shows lots − purse = **Bill**.
- **No "broke" marker.** For the same privacy reason the clock label for other players is neutral ("the clock decides at zero"): "takes it at zero" would tell the room their purse is empty.
- **Unused compliments are worth nothing.**
- **No lot silhouettes:** cards are number and frame only (cleaner at 9–18px; the gnome lives on the cover).
- **TV log:** the game draws its own play-by-play with `t()` from the `{ k, p }` log entries ("The sale so far"), so no shell change is needed.

**Layout.** Phone: status + Rules, the strip, the others (two per row; full width at 3 players), the block (the lot on a stepped plinth, the coin heap and its count, the peek), my zone (sets folded, purse coin "only you", Bill plate, my compliments fan), the button row [💬] [No bid] [Take it] [Compliments]. The lot and heap size to the space left (container query), so 7 players fit 390 × 650 with no scrolling. TV: the salon (macassar wall, sunburst inlay), seats top and bottom in table order, the lot big in the middle, the strip, the log at the side, the clock plate. End (phone and TV): the final bill rows from last place up (sets fold, then the purse opens "−n", then the bill), the withdrawn lots, highlights.

**Moments.** A No bid flies a coin from the passer's seat to the heap (a "Going… going…" sticker on a lap); a take flies the lot and coins to the taker with the "Sold!" stamp and a bill-change sticker; compliments: the sage "With compliments!" stamp, a thump and gong, the lot flies to the receiver, whose phone gets a red edge and a buzz; my turn chimes; confetti at the end.

**Art.** Art deco marquetry in SVG/CSS: walnut, ebony, sage, ivory and brass veneers with ivory stringing and a faint grain; no gradients or glow. Placeholder cover `art/going/cover.webp`, drawn in code by `art/going/make_cover.py` (a gilded garden gnome with the lot tag on his hat tip, on a stepped plinth, a half-sunburst inlay, one brass coin).

**Harness.** Scenes in `test/scenes/going.js` (recording scene `goingrec`); rows `gg01`–`gg20` (phone), `gg30`–`gg38` (3 to 7 players), `gg50`–`gg62` (TV) in `test/rows/going.mjs`.

## QA pass 1 fixes (7 Dec 2026, admin/qa/going-pass1.md)
- **Seat colours (#1):** each player's own shell colour (`Arena.colorOf`, distinct in a room since 404bf44, the same in the lobby, every game and the TV) on the strip cell (ringed in ivory to read on walnut), the seat's left edge, my zone's edge and the end rows, so a lot maps to a face. Edges and small cells only, never a large field. (A game-local set was tried first and dropped: a player's colour is their identity across the app.)
- **End rows (#2):** the sets column is measured with a container query (`--u` = the widest row in card widths); under the floor size the sets wrap to a second line instead of clipping. Tucked lots show a wider sliver with a number of at least 10px (#12).
- **Long locale (#3):** button labels shrink inside their buttons (`data-fit` on a block label); the status wraps to two lines; the end folds tighter on short phones (at 6–7 players the highlights give way to the rows).
- **Picker (#4, #5):** [Back] [Send to Erik]. The clock sits on Back with its label from the start ("No bid · 10s").
- **Table (#6–#11):** the lot is centred and grows into the block, the pot (count on top of a narrow heap) hangs beside it, and the meta line sits under the plinth. The ring is ebony inside sage. The status says what's at stake ("Lot 26 · 2 coins on it", "Your bid · lot 29"), and the wait slot says who. Compliments keeps its slot once sent (dimmed "Sent"). The picker tags sit in the seat header. A leaver's seat says "Left · house bids".
- **Moments (#13):** Compliments is the big moment: a banner across the block with the big stamp and "Lukas → [33] → Amara", the lot flying from the banner to the receiver, a level-2 shake on the TV, and the red edge and buzz on the receiver's phone. "Sold!" stays the nudge. The landing card's delay is fixed at its first render (a re-render no longer shows it early).
- **End (#14):** one story line under the title (compliments to the winner that didn't stop them, a loser's worst buy, a winning bridge, or the margin). The withdrawn lots are drawn as the whole catalogue, owners in seat colours and the withdrawn ones struck through.
- **Ghost and copy (#15, #16):** the ghost is half-transparent with a dashed brass edge. "the clock decides at zero" replaces "auto-plays at zero". The bill uses −. Deal: "Amara opens the bidding". rules.3 now says how to win and that "= 16" counts lots only. Unused string keys removed.
- **Privacy (#17):** the log lines carry no coin counts ("Lukas: No bid on lot 15", "Erik takes lot 15 and its coins"), so a counter has to watch the table live.
- **Cover (#19):** the bust is cut flat at the chest and stands on the top step on a socle, with a blank brass lot tag on a string and the coin beside it.

## QA passes 2 and 3 (6 Dec 2026)
- **Folded sets on the end rows:** a tucked card shows 72% of itself (`TUCK_END`), so its number is as big as the front one; cards clamp 18-26 px and wrap; a row is as tall as its sets (no cap), rows spread evenly in the box.
- **Seats step down** by set count (`seatHTML` sets `--cw` on `.gg-sets`; stepped seats show more of each tucked card), so the score never gets covered.
- **The story line** says "you" on my phone; the highlights skip the event it already told; `worst` counts takes only (a lot sent with compliments wasn't bought).
- **TV at 6-7 players:** the catalogue strip runs full width under tighter bill rows.
- **Cover:** the gilded gnome (no ivory), a size up, the lot tag on his hat tip.

## Open (for Nam)
- Name settled: **Sold!** (6 Dec 2026). Approve the deco auction house, the gnome, Compliments, our numbers and the UI choices above.
- A −3 bonus for unused compliments (hold-or-use tension) stays an idea; not built.
- Registry: `going` joins `games/registry.js` LIST when the lead registers it (it loads with zero console errors); the recording (`goingrec`) hasn't been made.
- Small type: the strip's numbers (9px) and tucked numbers on seats are small at 390px; readable, but worth a look on a real phone.
- Sounds use the shell's `sfx` set (flip, coin, thump, gong, buzz, chime); a dedicated gavel knock and purse jingle would be nicer.
- Harness: `node test/going-sim.js`; shots `ONLY='^gg' node test/shots.mjs`.
