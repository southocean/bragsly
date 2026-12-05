# Palette art wishlist

A painters' studio in Montmartre: easels, berets, paint-stained smocks, warm afternoon light, zinc rooftops through the window. No text or letters in any picture. Same cartoon style as the kept pieces (thick brown outline, soft shading). Until a picture lands, the game draws a placeholder (switches in `games/palette/ui.js`: `ART_READY`, `PAWN_ART`).

Nothing open. Done 5 Dec: `cover.webp` (1280×720) and `bg.webp` (1920×1080, TV wall; the phone panel stays a CSS plaster gradient), all ten pawns (`beret`, `bowler`, `crown`, `feather`, `viking`, `cap`, `boater`, new 5 Dec; `tophat`, `wizard`, `bobble` kept) plus the spare `party`. Kept: `mascot-think.webp`, `mascot-clue.webp`, `mascot-cheer.webp` (the palette with a red beret).

A new pawn: add its id to `PAWN_ART` in `games/palette/ui.js` and bump `AV`. The hat colour must match `HAT` in ui.js (it rings the player's badges and pawns).
