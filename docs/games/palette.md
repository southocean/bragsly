# Palette (`palette`)

Ported 5 Dec 2026 from the friends' site colour game (engine and mechanics unchanged). A colour-guessing party game for 3–10 players, about 10–15 minutes. Theme: a painters' studio in Montmartre. One player, **the Painter**, sees a secret colour and gives a one-word **hint**; everyone places a pawn on the colour board; a second hint of up to two words, a second pawn; a gold frame drops on the real colour.

Brag hook: "Bullseye from a one-word hint".

## Distance from Hues and Cues
- Our grid is **30 × 16 = 480 squares** drawn in code (OKLCH, every square pushed to the edge of the sRGB gamut), not the printed board.
- **Everyone places at once and pawns stay hidden** until all are in, so pawns may share a square (the table game blocks taken squares and goes in turn order).
- Our own words: **the Painter** and **hints** (never "cue" or "cue giver" on screen; internal ids such as `cue1`, `cues`, `cueSec` stay).
- Painter scoring follows the genre's numbers (1 per pawn in the frame, 2 at 3 players, max 9); guesser scoring 3 / 2 / 1 by Chebyshev distance 0 / 1 / 2.
- Our own name, look, word list and rules text.

## Rules as built
1. A Painter is chosen (seat order from a random first seat). Only they see 4 colour cards (spread over the board), each also a numbered dot on their board. They pick one and type a hint of **one word**.
2. Everyone else picks a square in the zoom lens (or taps the big board) and confirms with **Place on H14**. When the last ✓ is in, a short beat.
3. The first pawns drop onto the board. The Painter, who sees where everyone went, adds a second hint of **up to two words**.
4. Everyone places a second pawn, on a different square from their own first one. Beat.
5. Reveal: the second pawns drop, the 3 × 3 frame slams down on the target, the true colour pops on its square, points pop far → near and fly to the seats. A **bullseye** pawn stands on top of the answer square, full colour, and its gold ring lights at its own pop (never before the frame), with confetti and "Bullseye!". Two bullseyes spread across the square, the owner's in front. The TV zooms into the frame for the points.
6. The next player is the Painter. Everyone paints **twice at 3–6 players, once at 7–10** (lobby option). Highest total wins; ties share the place.

## Hint rules (strict; checked on the phone and again in the engine)
A false reject annoys a table more than a leak, so the lists never catch an ordinary English word.
- **Word count, honestly:** hint 1 is one word or one compound; hint 2 is up to two (a describing word + a word or compound: "pale ice cream"). A leading a/an/the is dropped ("the sea", "a lemon"); capitals never change the count ("Dark Sea" and "Wet Sand" are two). Compounds: two plain words ("fire engine", "swimming pool"), a describing word or top/bottom in second place ("traffic light", "night light", "tank top", "spinning top"), "X and Y" ("salt & pepper", & reads as and), and a short list of common ones that start with a describing word or hold a colour name ("ice cream", "sour cream", "hot chocolate", "hot water", "hot tub", "light bulb", "top hat", "old man", "New York", "Little Mermaid", "Middle East", "Far East", "Left Bank"…). The error says "Hint 1 is one thing: “sea”, not “dark sea”".. "dark sea" and "sea at night" are not compounds. Hyphenated words count once. At most 24 characters.
- **No colour names:** basic English ones (red, orange, yellow, green, blue, purple, violet, pink, brown, black, white, grey/gray, cyan, teal, magenta, indigo, beige, turquoise, maroon, colour/color) and anything built on them of 4+ letters (blueberry, Greenland: "Built on a colour name (“Green…”)"); red only as red/reds/reddish/redder and red+ things (redhead, redwood, redcurrant, redneck…), so "reduce" passes; bluish, whitish. The common English colour names (crimson, scarlet, navy, azure, cobalt, gold, silver, bronze, cream, ivory, khaki, amber, mauve, ochre, sepia, taupe, tan, burgundy, rose…) and their -s/-y/-ish/-ed/-en forms ("goldfish" passes; "ice cream" passes as a compound). The basic colour words of French, German, Spanish, Italian, Dutch, Swedish, Danish, Norwegian, Polish and Portuguese, as whole words, matched without accents (grün = grun = gruen, blå = bla = blaa, rød = roed, żółty = zolty). Left out because they are English words: rot, wit, sort, viola, nero, lila.
- **No emoji, no letters or numbers** (digits, a bare letter including "A", one…twenty, thirty, first…thirtieth, Roman numerals like XIV).
- **No places or directions:** top, bottom, left, right, corner, middle, centre, edge, row, column, side, upper, lower, above, below, up, down, north/south/east/west, under, beneath, near(by), close(r), far, next, neighbour, opposite, beside, around, here, there, high(er/est), low(est), nearer/nearest/closest, furthest, inside, outside, between, behind, beyond, toward(s), across, diagonal, mid, halfway, upward(s), topmost/rightmost/….
- **No comparisons or superlatives:** lighter/darker/…/colder/hotter, than, more, less; lightest/darkest/…, most, least.
- **Hint 2 is a new hint, not feedback:** no yes/no/nope/not/same/again/wrong/correct/exactly/almost/nearly/miss (nor ja/nein/oui/non/nej/si), no pointing at anyone's pawn (a seated player's name, "pawn"; hat words like crown or wizard stay legal), and not just describing words ("dark" alone: "Add a thing: dark what?").
- No hint already used this game, plurals included (tomatoes after tomato, cherries after cherry). The phone checks against the hints so far before sending.
- Rejected words are quoted as typed.

## Options (lobby)
- **Painter turns:** Auto (twice at 3–6, once at 7–10) / Once / Twice.
- **Hint time:** Off (no clock) / 45 / 60 / 90 s. At zero an auto hint from the word list, marked ⏰.
- **Guess time:** Off / 30 / 45 / 60 s. At zero the Place button places your picked square; no pick = no pawn ("Time's up! No pawn this round").

## Bots
- The word list is 111 English things with a colour (blood, chilli, tomato, fire engine, wine, coral, carrot, saffron, honey, mustard, latte, pistachio, moss, matcha, jade, lagoon, Riviera, Smurf, denim, ink, abyss, lavender, aubergine, flamingo, Barbie, peach, glacier, cornflower…). Each word's home is its nearest square in OKLab. No word breaks the hint rules (the sim checks).
- Hint 2 is either a second noun ("frost › cloud", "honey › mustard") or a describing word in front of a word it suits, the way people talk (`MODOK`): soft / pale / faded with light, natural things ("pale lime", "soft peach", "faded denim"); deep / dark with liquids, woods, jewels and leaves ("deep sea", "dark chocolate", "dark oak"). No "faded chocolate" or "deep straw". The bots' guessing also reads light, baby, bright, ripe, rich.
- Sim: 400 bot games at 3–10 players, 3320 rounds, about 83% of pawns score, 10% exact, about 3.3 points per round for every seat.

## Screens
- Phone seats: names shrink at 8+ players (the Rules button turns into a round "?" to give them room); the +N gain sits on the hat's left shoulder, the Painter's 🖌️ on the right.
- A pawn on the row under the answer draws above the answer plate, so its hat shows.
- Two pawns on a square stand side by side; three or more shrink and stand in two rows inside the square. The TV's +N gain sits between the name and the score. The lens labels stay above tall hats. The ghost doll stands on the picked square.
- The Painter's wait slot says "Everyone is placing" (the ✓ on the seats are the count).
- Rules sheet: a small studio scene (`scene.webp`), a 5 × 5 scoring diagram (the answer, the solid frame, the dashed ring, 3/2/1), then short rules.
- End: a mini board narrower than 60% of its plate is dropped, not squeezed; the mini board comes back if there's room after it was dropped (no empty band); unfolding all rounds keeps the mascot and the top 3 when the list still fits, else hides them; the TV names each round's closest guess.

## Art direction
*(6 Dec 2026, replaces the chibi Montmartre studio set.)*
- **Mood:** calm, clever, artistic.
- **Style reference:** Swiss / International Typographic Style posters and the quiet of a writing app (Mộng Nam): a grid, ink lines and flat colour on paper. Made in code (SVG rendered to the same .webp names) by `art/palette/make_palette.py`, not by an image model.
- **Palette:** off-white paper (#f3efe6), ink (#1d1d1b), and the game's own colours: the hat colours in `HAT` (ui.js) and colour swatches from the board. The colours are the art; nothing else is coloured.
- **Light:** none. Flat colour, no shading, no shadows (at most a 1-px ink line).
- **Empty space:** most of every picture is paper. The TV background is plain paper with a faint pencil grid and a few colour chips near one edge.
- **Line:** one ink line weight per piece, slightly hand-wobbled (drawn with a small jitter), round caps.
- **Pawns:** a simple peg figure (round head, tapered body) drawn as an ink outline on paper-white, with a flat-colour hat in its `HAT` colour. No faces except two dots on the mascot.
- **Mascot:** a painter's palette (kidney shape with a thumb hole) as an ink outline, with flat colour dabs, two dot eyes and a tiny line mouth; think / clue / cheer told by one brush and the tilt.
- **Cover's single subject:** a field of colour swatches set on a strict grid fading into paper on the right, with one swatch picked out by a hand-drawn ink circle and a single pawn standing beside it.

## Theme and art
- Kept (checked, neutral): the palette mascot with a red beret (think / clue / cheer), pawns `tophat`, `wizard`, `bobble`.
- Removed (Vietnamese or East-Asian coded): the conical-hat pawn, tiger-hood pawn, hair-bun-with-chopsticks pawn, and the old sprout, beret, crown and boater pawns (their sashes carried lotus, blossom, bamboo or cloud motifs); the old cover (conical hat, Vietnamese dress); both old backgrounds (lotus vases, bamboo, rice-field painting).
- The pawn set is ten studio hats (cream peg dolls, sashes with paint dabs): beret (red), bowler (navy), crown (gold), feather cap (green), Viking helmet (orange), wizard (purple), top hat (black), painter's cap (teal), bobble hat (sky), boater (brown). A yellow party-hat pawn is a spare (too close to the gold crown).
- `cover.webp` is the front-page poster (the calm brushstroke); `scene.webp` (the busy studio painting with Sacré-Cœur) opens the rules sheet; `bg.webp` is the TV wall. The phone panel is a CSS plaster gradient. Switches: `ART_READY` and `PAWN_ART` in `games/palette/ui.js`; bump `AV` (now `?v=5`) with every art swap.

## Harness
- Sim: `node test/palette-sim.js`.
- Shots: `SHOTS_PORT=9304 ONLY='^pal' node test/shots.mjs <outdir> http://localhost:5195` (rows `test/rows/palette.mjs`, scenes `test/scenes/palette.js`, all `pal…`). Demo names: Sofia (the phone), Lukas, Erik, Chiara, Mateo, Ingrid, Jonas, Amara, Kofi, Nadia.

## Open
- Nam to approve the name "Palette", "the Painter" / "hint", and the hat set.
- The end buttons ("Back to room" with the 30 s ring, "Play again") are the shell's `backBtn`.
- Hear every sound on a real phone (existing library sounds only).
- Internal ids still say `bm` and `cue` (CSS `bm-…`, data-act `bm-…`, state `s.bm`, `bmOpts`, `cue1`): not visible to players.
