# Picnic Pass (`picnic`)

Game #7 on the roster (docs/ROSTER.md): **pick one, pass the rest**. 2–8 players, about 15 minutes, 3 rounds. Phase 1 (6 Dec 2026): research, this doc, `games/picnic/engine.js`, `games/picnic/strings.js` and `test/picnic-sim.js` (all green). No UI yet: it goes on the shared skeleton once that is rebuilt.

**Pitch:** a sunny harbour market. Everyone grabs one treat from their hand at the same moment and passes the rest along, filling a picnic basket over three quick rounds. And the gulls are watching: play a Gull and it snatches whatever the next player just took.

**Brag hook:** "My gull stole a lemon lobster for 9."

## Name

| Option | For | Against |
|---|---|---|
| **Picnic Pass** (pick) | Says the mechanic (pass) and the world (picnic) in two words; easy in any language; alliterates | Doesn't say "gull" |
| Market Gulls | Puts the twist up front; funny | Sounds like a bird game; hides the drafting |
| Grab & Go | Fast, party-ish | Generic; close to "Sushi Go" in rhythm, which is the wrong kind of near |

Id `picnic` (state `s.pc`, options `s.pcOpts`, prefix `pc`) works for any of the three.

## Research notes

**The genre.** 7 Wonders (2010) made "pick one, pass the rest" famous as a strategy engine; Sushi Go! (2013) stripped it to a 15-minute filler with a dozen card types, and Sushi Go Party! (2016) added a menu of swappable cards and 8 players. Other relatives: Point Salad (open drafting), Draftosaurus (pass the bag of dinos), Sushi Roll (dice). The motif itself is free (docs/GAME-MOTIFS.md); only names, text, card art and the specific card set are anyone's.

**What makes Sushi Go! fun**
- **Everyone plays at once.** No waiting for turns: the table picks together and the reveal is a shared "ooh". This is why it plays 5 people in the time of a 2-player game.
- **Hate and hope in every hand.** You see what's coming round and what you're passing on. "Do I take the dumpling I want, or the sashimi she needs?" is the whole game in one decision, and it needs no rules knowledge.
- **Simple set scoring with different shapes**: a pair, a triple, a growing pile, a majority, a multiplier, a long-term race (pudding). Each card is one sentence; the decision comes from how they compete.
- **The last card is a gift or a curse** ("you'll get the egg, sorry").
- **Short and repeatable**: three rounds, the pudding race carries over and gives the game an arc.

**Scoring-clarity problems (what players and reviewers stumble on)**
- **Round-end counting is slow and error-prone**: maki majority with ties, wasabi on which nigiri, the "split and round down" rules. Board Game Arena gets bug reports from players who misread maki ties. On a phone, the engine counts; the job is to *show* it.
- **"What is this card worth to me right now?"** New players can't see that a second tempura is worth 5 and a third is worth 0. Fix: a hint badge on each card in hand with what it adds to your basket now (`hint` in the view; null for majorities and the gull, which depend on the table).
- **Majorities are invisible until the end.** Show each basket's olive count and chocolate count on every seat, so "who's ahead on olives" is a glance.
- **Wasabi/nigiri pairing and chopsticks are the fiddliest rules.** Chopsticks need a second play and the "Sushi Go!" call; on a phone that's an extra mode and an extra button. We keep a fish bonus (the lemon: +1 for every fish in the basket at the tally, in any order, no choice to get wrong) and cut chopsticks.
- **Pudding at 2 players**: the penalty is pointless head to head (it's just a 12-point swing); the original drops it, we do too.

**Phone UX: picking from a hand while others wait**
- Hands are 7–10 cards. At 390 px, two rows of 5 cards (~70 × 100 px) fit with big art and a readable name; one long fan would shrink the cards or scroll. Card faces fill the card (§8).
- **Tap to lift, Pick to confirm** (§5a): ten close cards are easy to mis-tap, and you often hover between two. The lift is a *mark* the engine stores, so at zero the clock takes what you were leaning towards, not a random card.
- **You may change your pick until the last pick is in.** Nobody is locked out (§0), and the last ✓ ends it for everyone at once (§5b beat).
- **While others pick**, my screen still has things to read: the baskets of the table (what are they collecting?), the hand I passed on (for the gull), and the wait slot naming who we're waiting for. No dead screen.
- **The last card of a hand drops in by itself** (it isn't a choice): one less tap per round, and the round ends without a stall.
- **No round-end maths on the player**: the tally is a show of points popping per family, not a sheet to read.

**TV: showing everyone's tableau growing**
- Each seat is a **picnic blanket** with its cards stacked by family, not laid out in a row: a pile grows taller, a finished set locks (two baguettes tie with string, three cheeses become a wheel, the strawberry punnet fills). Growth reads from across the room without reading text.
- The **pick moment** is one beat for the whole room: a face-down card appears on each blanket as that player picks (the ✓), then all flip at once.
- **Pass direction** is a slow ring of arrows round the table centre, flipping with a whoosh at round 2.
- The **gull** flies across the TV from the thief's blanket to the victim's and back with the card: the big laugh of the game, staged on both screens (§4c).
- Majorities as living props: an olive jar and a chocolate box by each blanket that fill up; a small crown on the current leader of each.

## The cards (one crate, 109 cards; two crates at 5–8 players)

Re-tuned 6 Dec 2026 (Nam Int pass 1, Batch A): the first draft copied Sushi Go!'s numbers, counts and hand sizes 1:1. The
family *shapes* (a growing pile, pairs, triples, a majority, a counter, a long race) are the genre's mechanics and stay; every
value, every count and the hand sizes are now our own, and the lemon is a different family (see Distance).

| Card | Count | Scores | Family shape |
|---|---|---|---|
| Strawberries | 16 | 1 / 3 / 5 / 8 / 12 for 1 / 2 / 3 / 4 / 5+ | a growing pile |
| Baguette | 13 | every 2 = 4 | pairs |
| Cheese | 15 | every 3 = 9 | triples |
| Olives (1 / 2 / 3 olives) | 7 / 10 / 7 | most olives in the round 5, second 2 | majority |
| Sardine | 8 | 1 | fish counter |
| Mackerel | 7 | 2 | fish counter |
| Lobster | 4 | 4 | fish counter |
| Lemon | 5 | +1 for every fish in your basket at the tally | a cross-family bonus |
| Chocolate | 9 | kept to the end: most +5, least −5 | long race |
| **Gull** | 8 | snatches the card picked by the player you pass to | the twist |

**Hand size:** 12 at 2 players, 10 at 3, 9 at 4, 8 at 5–6, 7 at 7, 6 at 8. A game is 3 rounds of that many picks (18–36
picks); 8 players get a shorter hand so the big table stays quick.

**Ties:** olives: a tie for the most splits 5 (rounded down) and nobody gets second; a tie for second splits 2. No olives, no
prize. Chocolate: ties split +5 / −5 (rounded down); everyone level, nothing; at 2 players no −5.

**Lemons:** each lemon in your basket at the tally adds 1 for every fish there (2 lemons and 3 fish = +6), whichever came
first. A lemon without fish scores 0. The bonus is part of the fish line in the tally.

**Balance (sim, 6 Dec 2026, bots):** seat wins even (1,500 games each: 2p 53/51 %, 4p 26–27 %, 6p 16–21 %); share of all points:
strawberries 16–19 %, baguette 13–14 %, cheese 12–17 %, olives 12–20 %, fish incl. lemons 36–41 %, chocolate ±0; typical
winning margin 3–9 points; a bot beats three random pickers ~89 % of the time.

## Rules as built (and the lite cuts)
1. Deal each player a hand from the crate (sizes above).
2. **Pick:** everyone taps a card (it lifts), then **Pick**. You may change it until the last player has picked. When the last ✓ lands, a short beat, then:
3. **Reveal:** all picks flip at once and drop into their owners' baskets. **Gulls** fly (below).
4. **Pass:** hands move one seat: **left in rounds 1 and 3, right in round 2**. Repeat until the hands are empty (the last card of each hand drops in by itself).
5. **Tally:** every basket scores its families; the olive majority is scored; all cards except chocolate go back. Everyone taps Next (or the clock moves on).
6. After round 3, the **chocolate count**, then the end. Most points wins; ties share the place. A player who left can't win.

**Lite cuts and changes from the genre:** no chopsticks (the two-card play and its call); no menu of swappable cards; the lemon is a basket-wide bonus (no ordering); the last card is automatic; card hints show what a card adds now; up to 8 players with a second crate. Picks are hidden but **changeable** until everyone is in.

## The twist: the Gull
**Play a Gull and, at the reveal, it snatches the card picked by the player you pass your hand to.** The stolen card goes into your basket (a stolen fish counts for your lemons), the victim gets nothing that turn, and the gull flies off (it scores nothing itself).
- **Why it's a party moment:** the room watches the gull swoop, the victim shrieks, and everyone else laughs. A gull stealing your lunch is a universal seaside story, so it needs no explanation.
- **Why it's a decision, not a dice roll:** from the second pick of a round, *you know the hand your target is picking from: it's the one you just passed them*. "I passed Erik the lobster and a lemon... he'll take the lobster... GULL." The phone shows that passed hand when you hold a gull (`passed` in the view).
- **Defence and counterplay:** if you suspect the player behind you holds a gull, take something modest and let them gull a sardine. **A gull never steals a gull:** when your target also played one, the two squawk and you get nothing (their gull still flies at *their* target). Everyone gulls: four squawks, nothing moves.
- **Direction matters:** the target flips with the pass direction (rounds 1 and 3: the next seat; round 2: the seat before you). At 2 players, it's always the other player.
- **Frequency** (sim, 1400 bot games): about 1 pick in 17 is a gull steal, so 4–8 steals in a game, about one squawk for every five gulls. Rare enough to stay a moment, common enough that everyone sees one.

## Theme
A **Saturday harbour market on the European coast**: striped awnings, crates of fruit, a fishmonger's ice, bread under the arm, a checked cloth on the sea wall, and gulls on every bollard. Families and food read instantly in any country (strawberries, baguette, cheese, olives, fish, lemon, chocolate), nothing needs translating except the names, and it's sunny and light: the right mood for a fast party game. Our own vocabulary on screen: **basket** (tableau), **crate** (deck), **Pick**, **the Gull**, **snatch**, **squawk**.

## Art direction
- **Mood:** sunny, cheeky, appetising.
- **Style reference:** mid-century European food and travel posters (the 1950s–60s French and Italian *affiche* tradition: flat gouache shapes, one visual gag, big simple silhouettes, a hand-printed screen-print texture). Graphic, not painterly; wacky only in the gull's expressions, never in clutter.
- **Palette** (4 colours + ink, flat, no gradients): tomato red `#D9452B`, harbour blue `#2F5D8C`, lemon yellow `#F2C230`, olive green `#6B7A2E`, on cream paper `#F4EAD5`, with warm black ink `#2A2420` for outlines. No pinks or purples (magenta keying, and they'd muddy the poster look). Each family keeps one main colour so the baskets read at a glance: strawberries red, baguette ochre on yellow, cheese yellow, olives green, fish blue, lemon yellow-green, chocolate brown ink, gull white and blue.
- **Light:** flat, as printed; at most one hard-edged offset shadow under each object (the misregistered-print look). No glow, rim light, gloss or haze.
- **Empty space:** each card is one food on cream with at least half the card empty; the name and scoring line are drawn in code in the empty band (no text in art). The TV table is a plain painted surface (a checked cloth in two tones, large checks so it never tiles visibly) with lots of room around the blankets.
- **Cover subject:** the **gull mid-snatch with a lobster in its beak**, cropped off-centre against a plain blue sky band with a sliver of striped awning at one edge. One subject, one gag.
- **Pieces to make:** 12 card faces (2 sheets of 3 × 2: foods, then olive 1/2/3, lemon, chocolate, gull), a gull character style sheet (swoop, grab, squawk: the three poses the animations need), the cover (16:9), the TV cloth background, a basket icon. The olive count is also drawn in code as pips on the card (never trust a painted count: §AI tells "mush").
- **Shapes:** rounded, chunky, slightly tilted objects; one line weight; the gull exaggerated (big beak, tiny body, wild eye).
- Generation follows docs/ART-RECIPE.md (STYLE block from this section + RESTRAINT + WACKY for the gull only + MAGENTA), then the AI-tells check at phone size.

## Screens (D11 skeleton)

**Phone, play (390 × 650 worst case)**
1. **Header** (shell).
2. **Status line:** "Pick one, pass left → Erik" (the arrow and the target's name: the pass direction *is* the gull target) and the round as three dots.
3. **The table:** the other baskets, one compact row each (avatar, name, score, family chips with counts: 🍓3 🥖1 🧀2 🫒5 🐟+🍋 🍫2, and the ✓ once they've picked). At 6+ players two columns of chips. The current olive and chocolate leaders get a small crown on that chip.
4. **My zone:** my basket as a strip of family stacks with progress badges (🥖 1/2, 🧀 2/3, a glowing lemon when one is waiting, olives total, chocolate total), then **my hand** in two rows of up to 5 cards, each with its art, name, scoring line and a **+N hint** corner (what it adds now). When I hold a gull, a thin row above the hand shows **what my target picks from** (the hand I passed, as small icons).
5. **Button row:** [💬] [**Pick**] ; before I pick, Pick wears the D12 ring and chip. After I pick: [💬] [wait slot: "Waiting for Erik, Sofia"] and the picked card stays lifted with a ✓ (tap another card, then Pick again, to change).

**Phone, reveal:** my pick flies from the hand to my basket and lands on its stack; others' picks drop onto their rows at the same moment. A **steal**: the gull swoops from the thief's row to the victim's, grabs, flies back (sound: a gull cry; level 2 juice, `onMe` red edge and buzz on the victim, sticker "🐦 Snatched!" on the victim's row). A **squawk**: two gulls bump, a puff of feathers (level 1). Every reveal finishes before the hands slide one seat in the pass direction.

**Phone, tally:** each family's points pop on each basket in the FAMS order (strawberries, baguettes, cheese, olives, fish), totals tick, the ranking rows slide (§7). Button row: [💬] [**Next**] with the clock ring. The final chocolate count is its own short show (the most chocolate gets a gold ribbon, the fewest a grey rain cloud).

**Phone, end:** the shell's end screen: ranking, a chart of the three rounds plus chocolate per player, and highlights from `stats` (gull boss, most robbed, best lemon squeeze, best round).

**TV:** seats around a long checked cloth (2–4 per side), each a blanket with its family stacks growing; the crate and the direction ring in the middle; picked cards as face-down tiles until the flip; the gull's flight across the room; tally points popping on each blanket; the clock plate at the bottom centre; the play-by-play log at the side. Never a hand.

**Rules sheet:** one card row per family, each with its scoring line beside the real card (§6), then the four rule lines in strings.js (`rules.1`–`rules.4`), then the Gull with a three-frame strip (swoop, grab, fly).

## Clocks (D12)
| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| intro | `INTRO_MS` 2.6 s | none (a beat to watch) | | "Round 2" |
| pick | `pickSec` 20 / 30 / 45 / off (lobby; default 30) | the **Pick** button (ring) before I pick; the wait slot after | "Auto-pick" (`clock.pick`) | "Picks lock · 4/7 in" |
| beat | `DONE_MS` 0.7 s | none | | |
| reveal | `REVEAL_MS` 1.5 s (+`GULL_MS` 1.7 s with a gull) | none (a moment to watch) | | |
| tally | `TALLY_MS` 7.5 s, or everyone taps Next | the **Next** button | "Next round starts" | "Next round starts" |
| final | `FINAL_MS` 6.5 s, or everyone taps Next | the **Next** button | "Final scores" | "Final scores" |

At zero in the pick: a marked card goes in; no mark = the bots' choice for you, flagged `auto` ("Picked for you"). With the clock off, the table waits (players who left are picked for at once).

## Strings (D13)
- `games/picnic/strings.js` holds every string so far: name and blurb, card names and their one-line scoring (`card.<kind>`, `how.<kind>`), score lines (`fam.*`), status lines, buttons, clock labels, the reveal stickers, highlights, the rules sheet, and the engine's log keys.
- **The engine writes no text.** Its log lines are `{ k: 'picnic.log.steal', p: { by, from, card } }`; card kinds in params are keys the UI turns into `card.<kind>`. Error strings returned by `act` stay English like the other engines (they're developer-facing; the shell may map them later).
- Plurals (`log.start`, `log.timeup`, `hl.*`, `end.win`) use `{ one, other }`.
- Card names are short (≤ 12 letters in English) for the 40% growth rule; the scoring lines are symbols and digits ("2 = 4", "Most 5 · 2nd 2") so they barely grow in any language.

## Bots
- A value for each card in hand, plus a little noise (`value()` in the engine): strawberries by their next step on the 1/3/5/8/12 ladder; a baguette is 4 if it completes a pair, otherwise a share of 4 by picks left; cheese 9 to complete a triple, less the further away; fish by points plus the lemons already in the basket; a lemon by the fish already in the basket plus a little for picks left; olives by count with a bonus when they'd take the lead; chocolate higher late in the game when it would take the lead or escape the bottom.
- **The gull:** from the second pick of a round the bot knows the hand its target picks from (the one it passed), predicts the target's pick with the same values, and gulls when that card is worth more to it (plus half its worth to the victim) than its own best pick; never when the target would likely gull too. On the first pick it's a modest flat value.
- A player who times out gets the bots' pick; a player who leaves keeps the seat (the hands still go round) and the bots pick for them.
- Sim: a bot among three random pickers wins about 85–90% of games; seat wins are even within noise at 2–8 players; average points per player: about 48 at 2 players, 36 at 3, 32 at 4, 27 at 5–6, 22 at 7, 18 at 8.

## Scoring at a glance
```
Strawberries   1 · 3 · 5 · 8 · 12         Fish        sardine 1 · mackerel 2 · lobster 4
Baguette       every 2 = 4                Lemon       +1 for every fish in your basket
Cheese         every 3 = 9                Chocolate   game end: most +5 · least −5
Olives         round: most 5 · 2nd 2      Gull        snatch the pick of the player you pass to
```

## Distance from Sushi Go!
What is copied (the genre's mechanics, not protected): simultaneous pick-and-pass drafting, three rounds with alternating
direction, and family *shapes* (a growing pile, pairs, triples, a majority, point cards, an end-game majority race).

What is ours:
- Name, theme (a harbour-market picnic, not a sushi conveyor), vocabulary, card names (no "Salmon": the mid fish is a
  Mackerel), rules text and art.
- Every number: strawberries 1/3/5/8/12 (not 1/3/6/10/15), baguette pairs 4, cheese triples 9, olive majority 5/2, fish
  1/2/4, chocolate ±5.
- Every count and the crate: 109 cards (16/13/15, olives 7/10/7, fish 8/7/4, 5 lemons, 9 chocolate, 8 gulls), a second
  crate from 5 players. The 16th strawberry (pass 2) takes the crate off 108, the genre's classic total; nothing
  else needed it. Hand sizes still coincide with a published table at 3, 4 and 6 players (10/9/8), and no chocolate
  penalty at 2 players is the genre's habit too: neither is protected expression, and both are the natural answers
  to "how many cards for three rounds" and "at 2 players the −5 would only double the same 5-point swing".
- Hand sizes 12/10/9/8/8/7/6 (not 10/9/8/7).
- A different family: the lemon is a cross-family bonus (+1 per fish in the basket, in any order), not a "next card ×3"
  multiplier placed before a card.
- No chopsticks. **The Gull** is new to the genre as far as we found (a simultaneous, automatic steal aimed by the pass
  direction).
- Digital-first: card badges that show set progress, the automatic last card, picks changeable until everyone is in, up to
  8 players.

The first draft (until 6 Dec 2026) claimed "our own card set and counts" while using Sushi Go!'s exact numbers; that was
wrong and is fixed above.

## Engine interface (for the UI phase)
- `require('games/picnic/engine.js')(E)` / `window.Picnic = make(window.Engine)`; the standard set: `start, again, act, tick, due, needed, botMove, kick, view`, plus `DEFAULTS`, `OPTS_OK` (`pickSec`), `KINDS`, `ORDER`, `FAMS`, scoring helpers.
- Moves: `{ type: 'mark', id }` (or `id: null` to clear), `{ type: 'pick', id }`, `{ type: 'ready' }` (tally / final), `{ type: 'endgame' }` (host).
- Events: `round`, `pick`, `picked`, `reveal` (with `steals`, `squawks`), `tally`, `ready`, `final`, `gameover`.
- View: `hand` (mine, with `hint`), `mark`, `pick`, `down` / `up`, `passed` (the hand my target picks from, from pick 2), `players[]` (`basket`, `choc`, `olives`, `handN`, `done`, `down`, scores and gains), `reveal`, `tally`, `hist` and `stats` at the end, the timing fields every engine has.
- A meta.js for the registry (id `picnic`, global `Picnic`, prefix `pc`, state `pc`, opts `pcOpts`, players [2, 8], cap 8) comes with the UI.

## UI choices (phase 2, 6 Dec 2026; each one is a switch, easy to flip)
- Card badges are always on (`OPT.hints` at the top of `games/picnic/ui.js`): `+N` where a card adds points now, `1/2` / `2/3` where it starts or grows a baguette pair or cheese triple, the olive or chocolate count it brings me to (a crown when it takes the olive lead), and the fish count on a lemon with no fish yet. Set progress lives only there (no pips in the table).
- The hand I passed shows only while I hold a gull (it is what my gull's target picks from): `OPT.passed = 'gull'` (or `'always'`).
- The gull's target stays automatic (the player you pass to). No second step after the reveal.
- Tapping a card lifts it (a mark the clock honours); tapping the lifted card again, or Pick, picks it. Change after picking is the same two taps.
- The PTS column is blank during the scores screens (the tally panel shows the round's points instead).
- The TV log maps the engine's `{ k, p }` entries through `t()` in the UI (`logText()`), card kinds through `lc.<kind>`.
- Sounds reuse the shell kit (gong, deal, snap, flip, steal, thump, boing, chips, tick, win, nope); no new sounds yet.
- Art: all drawn in code in `games/picnic/art.js` (the 12 faces, the gull, basket, crate); the placeholder cover is `art/picnic/make_cover.py`.

## Open (for Nam)
- Nam to pick the name (Picnic Pass / Market Gulls / Grab & Go) and approve the theme and the gull.
- A real gull cry / squawk sound for the kit.
- Harness: `node test/picnic-sim.js`; shots `ONLY='^pc' node test/shots.mjs <dir> http://localhost:<port>` (ONLY matches the row file names, `pc..`).
