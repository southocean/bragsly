# Palette art wishlist

A painters' studio in Montmartre: easels, berets, paint-stained smocks, warm afternoon light, zinc rooftops through the window. No text or letters in any picture. Same cartoon style as the kept pieces (thick brown outline, soft shading). Until a picture lands, the game draws a placeholder (switches in `games/palette/ui.js`: `ART_READY`, `PAWN_ART`).

| File | What | Size |
|---|---|---|
| `cover.webp` | Game cover, 16:9: a few cheerful painters of mixed ages and backgrounds round a big colour-grid canvas on an easel, the palette mascot on top, Paris rooftops in the window. Then set `ART_READY.cover = true` (rules sheet) — the lobby card in app.js uses it automatically. | 1280×720 |
| `bg.webp` | Big-screen backdrop, 16:9: the studio wall, empty middle for the board; easel with a canvas, paint tins, brushes in a jar, a smock on a hook, a tall window with grey zinc roofs, warm light. No plants or vases that read as East Asian. Then `ART_READY.bg = true`. | 1920×1080 |

Done: all ten pawns (`beret`, `bowler`, `crown`, `feather`, `viking`, `cap`, `boater`, new 5 Dec; `tophat`, `wizard`, `bobble` kept) plus the spare `party`. Kept: `mascot-think.webp`, `mascot-clue.webp`, `mascot-cheer.webp` (the palette with a red beret).

A new pawn: add its id to `PAWN_ART` in `games/palette/ui.js` and bump `AV`. The hat colour must match `HAT` in ui.js (it rings the player's badges and pawns).
