# Converting a game to the international edition

The recipe from the pilot (Pháo Nổ → **Crackers!**). Every game follows it. The rule above all others: **the VN site must not change by one pixel** (step 7).

## 0. Where the edition comes from

- `editions.js` sets `window.EDITION` (`ED`): `id` (`vn` / `intl`), `brand`, `lang`, `people` (club photos), `skip` (games left out), `ED.has(g)`, `ED.t(table, key)`.
- The page's `<meta name="edition">` decides it: `intl.html` carries `intl` (written by `node tools/build-intl.mjs`, never by hand). `?ed=intl` overrides it on any page for testing.
- Rooms carry their edition (`S.ed`, set by the server on the first connection to a fresh room). A phone that opens a room of the other edition is moved to that edition's page.

## 1. Names live in one table per edition

In the engine, next to the VN `LABEL`, add an English table with the **same keys**, and pick by room:

```js
const LABEL = { bomb: 'Pháo', bombs: 'Pháo', … };          // VN, unchanged
const LABEL_INTL = { bomb: 'Firecracker', bombs: 'Firecrackers', … };
const LABELS = { vn: LABEL, intl: LABEL_INTL };
const lab = k => (LABELS[(ROOM && ROOM.ed) || PAGE_ED] || LABEL)[k];
```

- **Plurals get their own key** (`bombs`): Vietnamese has no plural, English does. In VN both keys hold the same word, so VN output stays byte-identical.
- Game name, pack names, stamps and ghost powers are keys too (`game`, `packMega`, `nopeStamp`…).
- Seat and bot names: `NAMES_BY = { vn: [...], intl: [...] }` (intl: mostly European, with an Asian mix).

## 2. Swap hard-coded names for lookups

Card names sit inside string literals all over `engine.js`, `ui`, `app.js`, `cards.js` and `tutorial.js`. Replace them mechanically, then read every changed line:

- engine log lines: `'… plays ' + lab('skip')`
- UI: `L.skip` (with `L = window.Engine.LABEL`)
- The pilot used a small rewriter (Vietnamese name → `lab('key')`); it also skips names that are part of longer names ("Pháo Nổ" is not "Pháo" + "Nổ").

## 3. Text that is Vietnamese on purpose

Subtitles, stamps and flavour lines that are deliberately Vietnamese stay in VN and get an English line in intl:

```js
const V = (vi, en) => (!window.EDITION || window.EDITION.id === 'vn') ? vi : en;
sub: V('Đừng để mình nổ!', 'Don’t blow up!')
```

Also check the glosses: a VN line like "Pháo — firecrackers" becomes "Firecrackers — firecrackers" in English. Drop the gloss in intl.

## 4. The game picker entry

In `app.js` `GAMES`, add an `intl` override: `intl: { name, short, desc }`. Write the description natively in English, not translated, and don't mention Vietnam.

## 5. Art

- Only redraw what is Vietnamese-coded or carries Vietnamese text: people, food, objects with words on them, the card back.
- Draw in sheets of 6 on magenta in the one ChatGPT chat (recipe: `docs/ART-RECIPE.md`, local only), then cut with `art/<game>/intl/cut_intl.py` (each blob goes to the cell holding its centre).
- Wire it in with a per-edition art folder: `INTL_ART` (the names that have intl art) and `artDir(t)`. Everything else keeps the shared art.

## 6. Persona pass (Nam Ngu)

Play the intl build as a newcomer who has never seen the VN game:

- Names: English, short, funny, and **not** the famous game's names (Exploding Kittens has "Nope" and "Attack"; we use Hell No! and Double Trouble).
- No Vietnamese text left on any screen. Shoot every scene with `SHOTS_EXTRA='&ed=intl' ONLY='<prefix>' node test/shots.mjs <dir>` and look at them all. Warnings from steps that look up VN card names are expected.
- Test-fixture lines in `test/shots.html` (players Nam, Mít; old log lines) are not the game's text.

## 7. Prove VN is unchanged

1. **Engine:** run a seeded game script against the old engine and the new one; the outputs must match line for line (the pilot: 19,635 lines, 0 differences).
2. **Screens:** shoot every scene from master (a worktree on master's commit) and from the branch, **one run after the other** (parallel runs drop images under load), then compare pixels. Look at every differing screen side by side: timing (clocks, animations) is fine, a changed word or picture is not.

## 8. Ship

- Bump `?v=` in `index.html`, then `node tools/build-intl.mjs` (also `--check` before a ship).
- Phase 2 (own domain): `node tools/build-intl.mjs --out <dir>` writes the standalone site without the VN-only games' screens, art, friends' photos and art sources. Engines of left-out games stay (the registry and server read them).
