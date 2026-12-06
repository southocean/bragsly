# Palette art (6 Dec 2026 restyle: minimal studio, made in code)

No image model. Every picture is drawn as SVG by `make_palette.py` (sources written to `src/*.svg`) and rendered with
headless Edge at 2x, then downscaled to the old file names and pixel sizes. Art direction: docs/games/palette.md "## Art direction".

- Paper #f3efe6, ink #1d1d1b, pawn body #fbf9f4; hats use `HAT` from games/palette/ui.js exactly.
- Ink lines get a small smooth wobble (`wobble()`), fills are nudged a pixel or two out of register, like a print.
- Swatches in the cover, scene and TV background are the game's real board colours (a port of `cell()` in engine.js).
- Re-run: `python art/palette/make_palette.py` (or name pieces: `python art/palette/make_palette.py pawn-beret cover`).
- To add a pawn: add it to `HAT` here and a branch in `hat_shapes()`, then copy an existing `pawn-*.webp` name first (the script only overwrites pawns that exist).
