# Lids Up (`bigfib`)

> Renamed from Big Fib to **Lids Up** on 6 Dec 2026 (Nam approved): "Big Fib" echoed Jackbox's *Fibbage* and a Disney+ show. The id `bigfib`, its folders and the `bf` prefixes stay.

Game #10 on the roster (docs/ROSTER.md): **bluff and call**. 2–8 players, about 10–15 minutes, starts in under a minute. Phase 1 (6 Dec 2026): research, this doc, `games/bigfib/engine.js`, `games/bigfib/strings.js` and `test/bigfib-sim.js` (all green). Phase 2 (7 Dec 2026): the UI (`ui.js`, `bigfib.css`), the art in code (`art.js`), `meta.js`, a placeholder cover (`art/bigfib/make_cover.py`), the shot scenes and rows, and the recording scene `bigfibrec`. See "UI choices" for how the open questions were settled.

**Pitch:** raccoons in a back alley at night, each guarding a few dice under a bin lid. Take turns claiming what's under *all* the lids ("at least five 4s"), raise the claim, or call **Liar!** And the whole alley gets a say: when someone calls, everyone else picks a side before the lids come off.

**Brag hook:** "Seven 5s with one 5 under my lid, and nobody called it."

## Name

Easy to say, no consonant clusters, no clash with the other 19.

| Option | For | Against |
|---|---|---|
| Big Fib (first pick, dropped) | Two short words anyone can say; says exactly what you do | Echoes Jackbox's *Fibbage* and a Disney+ show |
| **Lids Up** (pick, 6 Dec 2026) | Says the reveal ("lids up!" is the shout when someone calls); playful; no clash | Ends in a cluster ("ds"); hides the bluffing |
| Liar Lid | Says the call and the object | Sounds like a typo; tongue-twistery |

Id `bigfib` (state `s.bf`, options `s.bfOpts`, prefix `bf`, global `BigFib`) works for any of the three.

**Why raccoons, not frogs:** a pond of frogs puffing their throats as they bid was the first idea, but Boom Brew already turns its eliminated players into frogs ("Ribbit!"). Raccoons wear a mask, so they come with a poker face; they hoard shiny things; and a bin lid is a cup you can rattle.

## Research notes

**The genre.** Liar's dice is centuries old (folk dice games across Europe and Latin America; *Dudo* is the Andean form, sold widely as *Perudo*; Richard Borg's *Liar's Dice* won the Spiel des Jahres in 1993 as *Bluff*). It's a free motif (docs/GAME-MOTIFS.md): only names, art and text belong to anyone. Close relatives in the bluff-and-call family: Cheat / I Doubt It (cards), Skull (2011), Coup (2012), and video-game versions (the Pirates of the Caribbean film made it famous; Red Dead Redemption and Sea of Thieves added it as a minigame).

**What makes it fun**
- **One decision, a lot of nerve.** Raise or call: it needs no rules knowledge to feel tense. The claim climbs and the table squirms.
- **You know a fifth of the truth.** Your own dice are real information; everything else is reading people. A small hidden hand plus a public claim is the purest bluff engine there is.
- **The reveal is a show.** Every cup lifts and the room counts together. "Five… six… SEVEN!" is the shared moment.
- **Shrinking dice change the game.** Fewer dice, less information, a different kind of bluff. It's the comeback and the danger in one.

**What players complain about**
- **Elimination leaves people waiting.** The first out watches for ten minutes, the classic complaint about Perudo night. Worse at big tables.
- **Long games at high counts.** Six players × five dice is 30 dice, round after round until one player has all the dice left. 30–45 minutes is normal.
- **Maths for casual players.** "Is eight 4s out of 25 dice likely?" Newcomers either never call or call wildly. The wild aces and the "halve the count when you bid aces" rule are where new players get lost.
- **Most of the table is idle.** In any round only two people are in the showdown; the rest just wait their turn to raise.
- **Fiddly extras:** palifico rounds (special rules when you're down to one die), "calza" / spot-on calls, bidding on the wild face.

**Phone UX lessons from the apps** (Perudo apps, the minigame versions): the claim is a count stepper plus a face picker; the current claim sits big in the middle; your dice sit at the bottom under a cup you can peek at; the reveal lifts the cups one at a time and counts up the matching dice with a highlight. The good ones show the total dice in play at all times (the number you'd otherwise have to count).

## Rules as built (and the lite cuts)
1. **Dice per player by table size:** 6 at 2 players, 5 at 3–4, 4 at 5–6, 3 at 7–8 (12–24 dice in the alley, so counts stay small and a round is quick at every size).
2. **Roll:** everyone shakes their lid. Only you see your own dice. Face 1 is the **moon**: it counts as any face and can't be claimed.
3. **Claim:** the opener (round 1: a random seat; later: the last round's loser) claims "at least N dice in the whole alley show face F". In seat order, each player either **raises** (more dice of any face, or the same count of a higher face) or calls **Liar!** on the claim before theirs. The top claim (every die, sixes) can only be called.
4. **Pick a side** (the twist, below): everyone but the claimer and the caller secretly backs the claim or doubts it.
5. **Reveal:** every lid comes off and the matching dice (face F plus moons) are counted. Claim true → the **caller** loses a die. Claim false → the **claimer** loses a die. The showdown's winner and everyone on the right side each grab a **shiny** (+1).
6. **The sudden end:** the game ends the moment anyone loses their last die. Most dice left wins; shinies break ties; a full tie shares the win. A player who left can't win.

**Lite cuts and changes**
- **No full elimination.** Nobody sits out: the game ends the instant someone is out of dice, and the ranking is everyone else's dice left. (Sim: 8–11 rounds a game at every table size.)
- **Fewer dice at bigger tables** (3–6 each, never 30+ in play): short rounds, small numbers.
- **The moon is wild but never claimed.** No "halve the count when bidding aces", no switching rules.
- **No palifico, no spot-on / calza** (one less button and rule). Spot-on is the one we'd add back first if testers miss it (see Open).
- **A probability hint** (lobby option `hints`, on by default): the chance the standing claim is true from *my* lid, as a word (Sure thing / Likely / Coin flip / Risky / Long shot). The TV shows the public odds (no lid known). Casual players get the read without the maths; the bluffing is untouched, because it can't see anyone's dice.
- **The total dice in the alley is always on screen** (the one number everybody counts by hand at a real table).
- **The turn clock never calls Liar for you.** At zero you make your marked claim, or the smallest raise on the face you hold most. Only when no raise fits at all does it call.

## The twist: Pick a Side
**When someone calls Liar!, everyone else at the table secretly backs the claim or doubts it, all at once, before the lids come off.** The right side grabs a shiny each; the wrong side gets nothing (no penalty: a side is a free bet).
- **It fixes the idle table.** At 8 players only 2 are in a showdown; now all 8 have a stake in every call. Everyone is leaning in for the count.
- **It's a real decision with real information.** You have your own lid: "she says nine 3s, I've got three 3s… I'm backing her." Sides were right 62% of the time in the sim: better than a coin, far from certain.
- **It scales the right way.** Shinies only break ties on dice, and ties are common at big tables (many players still on all their dice when one runs out), exactly where most people are picking sides. At 2 players nobody picks a side, and the game is pure Liar's dice.
- **It's a show.** The TV splits the alley into two crowds behind the claimer and the caller, the sides lock, then the lids lift. Being on the winning side feels like winning the call.
- **Rules cost:** two buttons that appear only in the side window (Back it / Doubt it), 7 seconds, changeable until it shuts.

## Theme
A **back alley at night**: a row of bins under a moon, a streetlamp, a fire escape, raccoons in their masks. Each player is a raccoon guarding a stash under a bin lid; claims are big talk, Liar! is the alley's cry, and the shinies are bottle caps every raccoon wants. Universal, cheeky, a little sneaky but never dark. Our own vocabulary on screen: **lid** (cup), **alley** (all the dice in play), **claim**, **raise**, **Liar!**, **Back it / Doubt it**, **shiny** (point), **the moon** (wild).

## Art direction
- **Mood:** sly, cheeky, nocturnal.
- **Style reference:** **risograph zine printing**: two or three spot inks with visible grain, halftone dots, slight misregistration, and overprints where two inks cross (blue over yellow gives a green). Chunky hand-drawn line, flat shapes, small-press comics energy. It's the opposite of game #9's dark engraving: no hatching, no black-dominant page, no carved line; colour does the work and the paper breathes.
- **Palette** (riso inks, flat, plus the overprint): Riso Blue `#0078BF` (the night, the raccoons' fur as halftone), Sunflower Yellow `#FFB511` (the moon, the streetlamp's light patch, shinies), Riso Orange `#FF6C2F` (accents only: the Liar! call, a caught raccoon's ears, the lost die), Riso Black `#2B2B2B` (line, the masks), on newsprint cream `#F2EBDC`. The blue-over-yellow overprint gives a moss green for free. No pinks or purples (magenta keying; also riso's famous fluorescent pink would read as every other riso zine).
- **Light:** one flat light: the moon (a plain yellow disc) and the streetlamp's yellow patch on the ground, as flat shapes. Shadows are flat blue overprint. No glow, no rim light, no haze, no gloss.
- **Empty space:** a lot. The night sky is a flat blue field; at least half of the cover and the TV alley is plain ink or plain paper. One raccoon per piece. The phone's play table is mostly flat blue with the claim big in the middle.
- **Cover subject:** **one raccoon peeking out from under a lifted bin lid**, one eye and a sly half-grin, a single die held up in its paw, cropped off-centre at the bottom left; above, a flat blue sky with the moon as a plain yellow disc near the top right edge. One subject, one gag (the "trust me" look).
- **Shapes:** round, soft-cornered, slightly wonky; one line weight; the raccoon exaggerated (big mask, small body, expressive tail). Fun from the expression, never from clutter.
- **Pieces to make:** a raccoon style sheet (sly, smug, caught: the three moods the reveal needs), the bin lid closed and lifted (the stash on each seat), the cover (16:9), the TV alley background (1920×1080 and 1080×1920), a bottle-cap shiny icon. **Dice and the moon face are drawn in code** (never trust painted pips: ART-RECIPE "mush"); a riso-grain texture on them in CSS keeps them in the style.
- **Distance from the set:** Picnic is a sunny mid-century screen-print poster on cream with four inks; Lids Up is blue-dominant, grainy two-to-three-ink riso, a night scene. Judge the covers together once both exist.
- Generation follows docs/ART-RECIPE.md (STYLE block from this section + RESTRAINT + WACKY for the raccoon + MAGENTA). Blue and orange are far from magenta and key cleanly.

## Screens (D11 skeleton, for the UI phase)

**Phone, claim (390 × 650 worst case)**
1. **Header** (shell).
2. **Status line:** whose turn ("Linh to raise or call" / "Raise the claim, or call Liar!") and the round.
3. **The table:** the seats in a ring or two rows (avatar, name, a stack of N small dice backs, shinies), the current claimer highlighted; in the middle, the **standing claim big** (count and a die face) with the alley total under it ("18 dice in the alley") and the hint word ("Risky"). The claim history as a thin strip of small chips (who, N × face), newest first.
4. **My zone:** my lid with my dice face up (tap to cover/uncover for privacy at a crowded table), the moons marked.
5. **Button row:** [💬] [**Raise**] [**Liar!**]. Raise opens the picker inline above the row: a count stepper (− N +) and five face chips (2–6), preset to the smallest raise; the picker's selection is the engine's `mark` (what the clock honours). Raise wears the D12 ring and chip. Not my turn: [💬] [wait slot: "Linh is thinking"] with the chip.

**Phone, pick a side:** the claim stays big; the status line says who called whom; the row becomes [💬] [**Back it**] [**Doubt it**] with the chip on the row ("Sides close"). After I pick, my choice stays lit and the other is still tappable until the window shuts. The claimer and caller see [💬] [wait slot: "The alley is picking sides"] and the ✓s fill on the seats.

**Phone, reveal:** the lids lift one by one in `reveal.order` (from the caller's left round the table, the claimer's lid last: §5c bad news last); each matching die (face or moon) pops and the big counter ticks up; when the count passes the claim, the claim chip turns ✅, otherwise at the end ❌ "Fib!". Then the loser's die rolls off their stack (level-2 juice: shake, red edge on the loser's phone, a buzz), shinies fly to the winner and the right side (level 1). No Next button (§0: a short reveal plays then moves on).

**Phone, end:** the shell's end screen: ranking by dice left then shinies, the story of the game from `hist` (every call: who claimed what, who called, the count, who lost a die), and highlights from `stats` (smoothest liar = most fibs that got past, sharpest ears = most good calls, crowd favourite = most right sides, boldest claim).

**TV:** a night alley with the bins in a row (one per seat, 2–8), each lid showing a stack of N dice backs and the raccoon's shinies; the standing claim big in the middle with the public odds; the claim history along the bottom; the side window splits the crowd (✓s gather behind the claimer or the caller as they lock, but which side stays hidden until the reveal); the reveal lifts the lids one by one with the counter; the clock plate bottom centre; the play-by-play log at the side. Never a die before the reveal.

**Rules sheet:** the four rule lines (`rules.1`–`rules.4`), a row of real dice showing what counts for a claim of 4s (the 4s and the moons highlighted, §6: examples as the same pieces as on the table), and the side picker.

## Clocks (D12)
| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| roll | `ROLL_MS` 1.8 s | none (a beat to watch) | | "Round 3" |
| bid | `turnSec` 20 / 30 / 45 / off (lobby; default 30) | **Raise** (ring) on my turn; the wait slot otherwise | "Auto-raise" (`clock.turn`) | "Linh · auto-raise at zero" |
| side | `SIDE_MS` 7 s, always (no pick = sit it out) | the **Back it / Doubt it** pair before I pick; the wait slot after | "Sides close" | "Sides close · 3/6 in" |
| beat | `DONE_MS` 0.7 s after the last side; `CALL_MS` 1.2 s when nobody can pick (2 players) | none | | |
| reveal | `REVEAL_MS` 2.4 s + 0.45 s per lid + `LOSE_MS` 1.6 s | none (a moment to watch) | | |

At zero in a claim: the marked claim goes in if it is still a raise; otherwise the smallest raise on the face you hold most (moons count), flagged `auto` ("Played for you"). With the clock off the table waits, except for players who left (the bots play their turns at once). The side window stays timed even with the clock off: it's a 7-second moment with a safe default, and one slow phone must not hold the reveal.

## Strings (D13)
- `games/bigfib/strings.js` holds every string so far: name and blurb, the claim (`claim`, `claim.long`, `alley`, `stash`), the odds words, status lines, buttons, clock labels, reveal lines, highlights, the rules sheet, and the engine's log keys.
- **The engine writes no text.** Log lines are `{ k: 'bigfib.log.call', p: { name, by, n, f } }`; faces are numbers (the UI may draw a die chip into `{=die}`). Error strings returned by `act` stay English like the other engines (developer-facing).
- Plurals go through `p.n` (the shell's i18n picks the form from `n`): claims by the claimed count, `log.held` / `log.caught` by the real count (`claim` carries the claimed one), `log.lose` by dice left (`=0` form for the last die).
- Labels are short for the 40% growth rule (Raise, Liar!, Back it, Doubt it); claims are digits and a die chip, so they barely grow in any language.

## Bots
- **Beliefs from their own lid:** the chance a claim is true given their dice (the same binomial as the hint), nudged up because a claimer usually holds one or two of the face.
- **Opening:** the face they hold most, at about the expected count minus a little; 15% of the time a face they don't hold (a fib).
- **On their turn:** find the best raise by its own chance of being true; 12% of the time take another plausible raise (a bluff); call Liar! when the claim looks less likely than their best raise looks good (with a margin, since a false raise may still slip past). No legal raise: call.
- **Sides:** back when they believe the claim (with a little noise), doubt otherwise; never sit out.
- A player who leaves keeps the seat and the dice; the bots play their turns at once and they sit out the side window.
- **Sim (1400 bot games + extras):** every game ends; 8–11 rounds a game at every table size, 4.5–6 claims a round; called claims are true 50% of the time (the calls are real contests); sides are right 62% of the time; 11% of games end in a shared win. A bot among three careless players (random raises, random calls) wins 95% of games. Seat wins are even: 3,000 games each at 3 players 34/36/36%, 4 players 28/28/26/26%, 8 players 16–18% per seat (ties count for every winner). Engine time with quick players (4 s a claim, 3 s a side, all beats): 4 min at 2 players, 6–6.5 min at 4–6, 5.5 min at 8; with real thinking and table talk that's the 10–15 minutes we want.

## Distance from Liar's Dice / Perudo
- Our name, theme (raccoons, bin lids, the alley, shinies), vocabulary, rules text and art.
- **Pick a Side** is new: every bystander bets on every call, and those bets decide ties.
- The **sudden end** replaces elimination; dice per player scale with the table; the moon is wild but can't be claimed (no halving rule); no palifico or calza; the odds hint and the auto-raise clock are digital-first.

## Engine interface (for the UI phase)
- `require('games/bigfib/engine.js')(E)` / `window.BigFib = make(window.Engine)`; the standard set: `start, again, act, tick, due, needed, botMove, kick, view`, plus `DEFAULTS`, `OPTS_OK` (`turnSec`, `hints`), `DICE`, the timings, and helpers `atLeast(need, unknown)`, `oddsFor(s, name|null, bid)`, `legal(s, bid, n, f)`, `minRaise(s, f)` (the picker's preset), `matches`, `total`.
- Moves: `{ type: 'bid', n, f }`, `{ type: 'call' }`, `{ type: 'mark', n, f }` (or no `n` to clear; my turn only), `{ type: 'side', pick: 'back' | 'doubt' }` (changeable until the window shuts), `{ type: 'endgame' }` (host).
- Events: `roll`, `turn`, `bid`, `call`, `side`, `sided`, `reveal` (with `truth`, `count`, `loser`, `winner`, `right`, `out`), `gameover`.
- View: `hand` (my dice only, sorted; face 1 = moon), `players[]` (`dice` count, `turn`, `inSide`, `done`, `score` = shinies), `bid`, `bids` (this round's claims), `caller`, `total`, `unknown`, `odds` (null when hints are off or no claim), `mark`, `mySide`, `canSide`, `sideDone` / `sideOf`, `reveal` (only in the reveal and at the end: every lid, `order`, `count`, `truth`, `loser`, `winner`, `sides`, `right`, `wrong`, `out`, timings), `hist` and `stats` at the end, and the timing fields every engine has. Before the reveal no view (players or TV) carries another player's dice or side; the sim checks this in every state of 1400 games.
- Ranking: `place` is by dice left, then shinies; `score` / `chips` are the shinies. The shell's end screen needs to show dice left as the main number (`hist[].left` has every player's dice after each round, for the chart).

## UI choices (phase 2)
Each is one switch in the `OPT` block at the top of `games/bigfib/ui.js` unless noted.
- **The claim picker:** a count stepper (− N +), a ×, and the five face chips (2–6), so it reads like the claim above it; always shown above the button row on my turn (no extra tap to open it). It fits 390 × 650 with eight tiles. The stepper never goes below a legal raise for the chosen face and a face chip that has no legal raise left is disabled. The preset (`OPT.preset: 'most'`) is the smallest raise on the face I hold most (moons count); the opening preset is as many as I hold of that face. The preset is sent as the engine's `mark`, so what the picker shows is exactly what the clock plays at zero.
- **The hint:** a word, never a percentage (Sure thing / Likely / Coin flip / Risky / Long shot), on the standing claim only. Words in the picker are off (`OPT.pickOdds: false`: more help, more noise). The TV shows no word (`OPT.tvOdds: false`): the word is personal (it counts my own dice), and a different word on the TV for the same claim confused people (pass 1 #23). The lobby's Odds hint option turns it off.
- **The showdown winner's shiny:** kept (engine). Fewer shared wins, and the caller or claimer who was right gets a visible reward.
- **Spot on:** not added. Two buttons are enough on a phone; it can come back as a lobby option later.
- **Calling out of turn:** classic (only the player whose turn it is can call). No races between phones.
- **Peek at my lid:** my dice are always face up (`OPT.lidTap: false`; `true` adds tap-to-cover for crowded tables). The dice that count for the standing claim (its face and the moons) turn Sunflower on my lid, so I can count at a glance; on my turn the picker's face is Sunflower and the standing claim's dice get a cream ring. While I hold a moon (rounds 1–2) the lid label says "☾ = any face". My own tile shows my dice small and face up.
- **The side window with the clock off:** timed at 7 s regardless (engine). The chip sits centred on the Back it / Doubt it pair (no pick sits you out, so neither button is the default). Back it wears the claimer's blue and face, Doubt it the caller's orange and face.
- **The payoff:** at the lost die, a moss line in the claim panel ("Erik and you picked the right side: +1 shiny each"), a Right side! sticker on my tile (Wrong side: no shiny, grey, when I missed), Showdown won on the winner's tile. On the TV the side-pickers hop into a crowd between the claimer's and the caller's poles while the window is open (sides hidden), then split behind them at the verdict, caps on the right side. The TV log holds the verdict, the lost die and the right side until their moment.
- **Shinies:** a Sunflower bottle cap with the count printed on it, the size of a die (they decide about half the games at 5–8 players). The end says "Won on shinies" when they broke a dice tie.
- **Seat tiles:** in turn order starting from the player after me, me last, so the next tile is always who plays after me; 2 columns up to 4 players, 3 up to 6, 4 at 7–8. The dice shrink to fit the tile.
- **Vocabulary:** claim, raise, Liar!, the alley (all dice on the table), lid (your dice), moon (wild), shiny (the bottle cap point), Back it / Doubt it. The rules sheet defines each once.
- **End screen:** the winner's face beside the raccoon (the caught raccoon on a loser's phone), who ran out of dice and whether shinies decided it under the title; dice left is the main number (ghost slots for lost dice), shinies second; every call as a story (phone: the last 5/4/3 at 2/3–4/5+ players, tap for more; TV: the last six), the deciding call marked "out!"; highlights (smoothest liar, sharpest ears, read the room, boldest claim; one that names the whole table or repeats names is skipped; on small phones at 7–8 players only the first shows).
- **TV bins:** the dice sit in a row on the lid's rim (face down in play, face up where they sat when the lid lifts); the raccoon peeks out of the bin on turn with its ringed tail out the back.

## Open (for Nam)
- Name settled: Lids Up (6 Dec 2026). Nam still to approve the raccoons and Pick a Side.
- The cover is a code-drawn placeholder (a zine page: cream margin, night alley, the moon off the top edge, the raccoon bottom left holding up a die); the real one is a later art pass.
- Sounds use the shell's set (rattle, knock, shout, tick, snap, blip, gong, boing, coin); a lid clatter and a bottle-cap clink of our own would be nicer.
- Harness: `node test/bigfib-sim.js`; shots `ONLY='^bf' node test/shots.mjs <dir> <url>` (rows in `test/rows/bigfib.mjs`, scenes in `test/scenes/bigfib.js`).
