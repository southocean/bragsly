# Palette art wishlist

Restyled 6 Dec 2026 as a minimal studio: ink and flat colour on off-white paper, drawn in code by `make_palette.py`
(art direction: docs/games/palette.md "## Art direction"; notes: PROMPTS.md). Every file kept its name and pixel size.

- `cover.webp`: a hand-cut grid of the board's colours on paper, one swatch circled in ink, a beret pawn alone on the left.
- `scene.webp`: the mascot pointing its brush at the grid, three pawns on their guesses, the 3x3 scoring frame.
- `bg.webp`: plain paper with a faint pencil grid and six colour chips in the bottom-left margin.
- `pawn-*.webp` (11): an ink peg figure on paper-white, the hat in its exact `HAT` colour from ui.js.
- `mascot-think/clue/cheer.webp`: an ink palette with colour dabs, dot eyes and stick limbs.

A new pawn: add its colour to `HAT` and a shape to `hat_shapes()` in make_palette.py, copy any pawn file to the new name,
re-run the script, then list it in `PAWN_ART` in games/palette/ui.js and bump `AV`.
