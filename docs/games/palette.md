# Palette (`palette`)

Ported 5 Dec 2026 from the friends' site game Bảng Màu (engine and mechanics unchanged). A Hues-and-Cues-genre game for 3–10 players, about 10–15 minutes. Theme: a painters' studio in Montmartre. One player sees a secret colour and gives a one-word cue; everyone places a pawn on the colour board; a second cue of up to two words, a second pawn; a gold frame drops on the real colour.

Brag hook: "Bullseye from a one-word cue".

## Distance from Hues and Cues
- Our grid is **30 × 16 = 480 squares** drawn in code (OKLCH, every square pushed to the edge of the sRGB gamut), not the printed board.
- **Everyone places at once and pawns stay hidden** until all are in, so pawns may share a square (the table game blocks taken squares and goes in turn order).
- Cue-giver scoring follows the official numbers (1 per pawn in the frame, 2 at 3 players, max 9); guesser scoring 3 / 2 / 1 by Chebyshev distance 0 / 1 / 2.
- Our own name, look, words and rules text.

## Rules as built
1. A cue giver is chosen (seat order from a random first seat). Only they see 4 colour cards (spread over the board), each also a numbered dot on their board. They pick one and type a cue of **one word**.
2. Everyone else picks a square in the zoom lens (or taps the big board) and confirms with **Place on H14**. When the last ✓ is in, a short beat.
3. The first pawns drop onto the board. The cue giver, who sees where everyone went, adds a second cue of **up to two words**.
4. Everyone places a second pawn, on a different square from their own first one. Beat.
5. Reveal: the second pawns drop, the 3 × 3 frame slams down on the target, the true colour pops on its square, points pop far → near and fly to the seats. A bullseye gets confetti and "Bullseye!". The TV zooms into the frame for the points.
6. The next player gives cues. Each player gives cues **twice at 3–6 players, once at 7–10** (lobby option). Highest total wins; ties share the place.

## Cue rules (checked on the phone and again in the engine; anything cleverer is left to the table)
- Cue 1: at most 2 tokens (one word, but a compound like "ice cream" or "fire engine" fits). Cue 2: at most 4 tokens. At most 24 characters, no digits.
- **No colour names:** red, orange, yellow, green, blue, purple, violet, pink, brown, black, white, grey/gray, cyan, teal, magenta, indigo, beige, turquoise, maroon, colour/color. Words of 4+ letters also catch anything built on them (bluish, blueberry, greyish, tealight). "Red" is caught only as red/reds/reddish/redder/reddest, so "reduce" is fine.
- **No comparisons:** lighter, darker, brighter, paler, deeper, duller, softer, richer, stronger, weaker, warmer, cooler, than, more, less.
- No cue already used this game (case-insensitive).
- Was: Vietnamese syllable counts and Vietnamese colour words; replaced with the English list above, same limits.

## Options (lobby)
- **Cues each:** Auto (twice at 3–6, once at 7–10) / Once / Twice.
- **Cue time:** Off / 45 / 60 / 90 s. At zero the table gives a cue from the word list, marked ⏰ (auto).
- **Guess time:** Off / 30 / 45 / 60 s. At zero the Place button places your picked square; no pick = no pawn, scores nothing.

## Bots
- The table's word list is 111 English things with a colour (blood, chilli, tomato, fire engine, wine, coral, carrot, saffron, honey, mustard, latte, pistachio, moss, matcha, jade, lagoon, Riviera, Smurf, denim, ink, abyss, lavender, aubergine, flamingo, Barbie, peach, glacier, cornflower…). Each word's home is its nearest square in OKLab. No word breaks the cue rules (the sim checks).
- Cue 2 can put a describing word in front to move light/dark: soft, pale, faded (lighter) · ripe, rich, deep, dark (darker), e.g. "pale lime", "deep sea".
- Sim: 400 bot games at 3–10 players, 3320 rounds, 85% of pawns score, 11.2% exact, about 3.5 points per round for every seat.

## Theme and art
- Kept (checked, neutral): the palette mascot with a red beret (think / clue / cheer), pawns `tophat`, `wizard`, `bobble`.
- Removed (Vietnamese or East-Asian coded): the conical-hat pawn, tiger-hood pawn, hair-bun-with-chopsticks pawn, and the old sprout, beret, crown and boater pawns (their sashes carried lotus, blossom, bamboo or cloud motifs); the cover (conical hat, Vietnamese dress, Vietnamese faces); both backgrounds (lotus vases, bamboo, rice-field painting).
- The pawn set is ten studio hats, all with real art (cream peg dolls, sashes with paint dabs): beret (red), bowler (navy), crown (gold), feather cap (green), Viking helmet (orange), wizard (purple), top hat (black), painter's cap (teal), bobble hat (sky), boater (brown). A yellow party-hat pawn exists as a spare (not in rotation: too close to the gold crown).
- **Art switches and fallbacks:** any pawn id without art falls back to an SVG hat pawn (`pawnSvg`). Cover (`cover.webp`: painters in berets at a rainbow-grid canvas, Sacré-Cœur in the window) and TV wall (`bg.webp`: studio wall, zinc rooftops, easel) are real art; the phone panel is a CSS plaster gradient; a CSS wall remains as the fallback if `ART_READY.bg` is off. Switches: `ART_READY` and `PAWN_ART` in `games/palette/ui.js`. What is still to draw: `art/palette/WISHLIST.md`.

## Harness
- Sim: `node test/palette-sim.js`.
- Shots: `SHOTS_PORT=9304 ONLY='^pal' node test/shots.mjs <outdir> http://localhost:5195` (rows `test/rows/palette.mjs`, scenes `test/scenes/palette.js`, all `pal…`). Demo names: Sofia (the phone), Lukas, Erik, Chiara, Mateo, Ingrid, Jonas, Amara, Kofi, Nadia.

## Open
- Nam to approve the name "Palette" and the hat set.
- Hear every sound on a real phone (existing library sounds only).
- The internal ids still say `bm` (CSS classes `bm-…`, data-act `bm-…`, state `s.bm`, `bmOpts`): not visible to players, kept so the shell routing (`PREFIX bm: 'palette'`) and saved rooms keep working.
