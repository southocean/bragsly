# Zingers

A party writing game for 3–10 players in the prompt-and-vote genre, ported from bubble-arena's Chém Gió (engine and
mechanics unchanged, every word, name and picture redone). Theme: a European late-night **cabaret**: red velvet curtain,
spotlight, a moustachioed host with a top hat and cane; the room throws **roses** at the answer it loves and **tomatoes**
at the other.

Files: engine `games/zingers/engine.js` (state `s.cg`, options `s.cgOpts`, global `window.Zingers`), UI `games/zingers/ui.js`
(`window.ZingersUI`, no legacy alias), CSS `games/zingers/zingers.css`,
sim `test/zingers-sim.js`, scenes `test/scenes/zingers.js` (recording scene `cgrec`), rows `test/rows/zingers.mjs`
(`cg01…`, big screen `cg50…`). The `cg` prefix (state, CSS classes, scene and row ids) is kept as an internal id.

## Rules as built
- 3–10 players. Rounds 1 and 2: n prompts per round, each to two players (prompt j to seats j and j+1 of a shuffled circle),
  so everyone writes 2 answers (60 characters max). Round 2 avoids round 1's pairs when it can. A prompt may name a player
  at the table (`{ai}`), never one of its two authors.
- Writing clock 60 / 90 / 120 s (default 90); the finale gets two thirds of it. At zero every empty answer gets a stock line
  marked ⏰ (never identical to the other answer of the prompt). 🎲 **Stuck?** drops the prompt's own bot line for your slot
  into the box (a stock line on a second tap); sent unedited it is tagged 🎲 and never counts as the zinger of the night.
- Duels one at a time, order shuffled so nobody plays twice in a row when the table allows; sides random. Voters: everyone
  still in except the two authors; a vote can be changed until the clock (15 / 20 / 30 s, default 20) or the last vote.
- Points per duel (round 1 / round 2): +100 / +200 per vote, +100 / +200 for the winner, **Bravo!** (every vote, at least two
  voters) +250 / +500. Tie: no win bonus. **Jinx** (the same answer, case, accents and punctuation aside): no vote, 0 to both.
- Grand Finale: one prompt for all; each player throws R roses (3; 2 at 4 answers; 1 at 3) at answers not their own, then
  presses **Throw roses**. Each rose +200, the most roses +300. Clock max(30, 2 × vote clock) s. Revealed from the fewest
  roses up (in a tie: ⏰ lines, then 🎲/stock lines, written lines last; a stock line tying a written one is not crowned).
- Most points wins; ties share the spotlight. The host can end early. A player who leaves gets stock lines for unwritten
  answers and is not waited for; the game ends when fewer than two remain.
- Timings (intro 3.4 s, beats 0.9 s, show, board 7.2 s, finale reveal) are exactly as in Chém Gió; see the engine header.

## Decisions in the port
- **Names:** the game is **Zingers**; a clean sweep is **Bravo!** (the house shouts it when every vote lands on one side, 💐);
  the same answer twice is **Jinx!**; an even split **Tie!**; each head-to-head **Duel k/n**; the last round **Grand Finale**
  (tab: Finale); its button **Throw roses**; the winner line "X steals the show!" (you: "You steal the show!"; several:
  "X and Y share the spotlight!"); the brag card **Zinger of the night**. Clock labels say what happens at zero
  ("At zero: votes lock"). House words shared by all four games: the end buttons **Back to room** (30 s ring) and
  **Play again** (the shell draws both); Zingers has no "Off" clock option.
- **Jinx compare:** letters of any script now count (Greek, Cyrillic), and an answer with no letters (emoji only) is
  compared as typed. The old fold kept only a–z, which would have jinxed any two different Greek or emoji answers.
  Covered in the sim.
- **Numbers:** thousands with a comma (1,250).
- **Content:** 325 original English round prompts (30 name a player via `{ai}`), each with two bot answers; 18 finale prompts
  with 10 bot lines each; 20 stock lines. Everyday European/international life: flatmates, flat-pack furniture, office
  life, dating, weddings and parties, holidays and airports, Eurovision and TV, saunas and winter, grandparents, pets, gyms,
  food, phones, public transport, kids and school, sport, fairy tales and the weird. Nothing about nationalities, nothing
  sexual or cruel; `{ai}` teasing stays affectionate. Not translated from the old set, and written to avoid known
  Quiplash prompts. Typographic quotes and apostrophes (’ “ ”).
- **Prompt mix (Nam Int pass 1):** no more than 8% "The worst…" / "What the…" frames (26 of 326); the rest are fake
  headlines, fake products and slogans, finish-the-sentence, translate-into-honest-English, scene setups and lists.
  Running gags (snacks, socks, cheese, tax, group chat, geese, naps) are capped at a few mentions across bot and stock
  lines, since 🎲 hands those lines to players. UK-only references kept to a couple (Westlife). Pass 2 cut the remaining repeats (no answer appears twice, soup/landlord/ex/ironing/bingo down to two or three mentions each) and varied the openers: headlines come from the front page, the science pages, the local paper, a push alert, the village newsletter, the news ticker; only two prompts still open with "Finish this:".
- **Demo seats:** Sofia (the phone), Lukas, Erik, Amara, Mateo, Chloé; at 10 also Jonas, Priya, Luca, Ingrid.

## Art direction
*(6 Dec 2026, replaces the glossy chibi set.)*
- **Mood:** cheeky, showy, a night out.
- **Style reference:** 1890s Paris cabaret lithograph posters (the Belle Époque poster tradition): big flat ink areas, bold black silhouettes, a few overprinted inks, a little spatter (crachis) texture, diagonal poster compositions.
- **Palette (4 inks on paper):** ink black, warm cream paper, vermilion red, mustard yellow. A dull olive green only for leaves and stems.
- **Light:** no modelling. A footlight is told by flat shapes: a yellow spotlight disc, a black shadow shape. No glow, no gradients.
- **Empty space:** at least half of every frame is one flat colour field; the stage backgrounds keep a calm empty centre for the UI.
- **The host:** one recognisable character: tall and lanky (not chubby), a tall black top hat, a huge curled black moustache, long black tailcoat, a vermilion cravat, a thin cane. Read as a silhouette first; the face is a few ink strokes.
- **Cover's single subject:** the host mid-bow, a black silhouette with his top hat raised, inside a big mustard spotlight disc on a vermilion field, off-centre to the left; a single rose arcing in from the right.
- **Pieces:** transparent stickers (host x4, rose, tomato, trophy, fx-vs) have no cream sticker outline and no gold trim; they are flat lithograph shapes with an ink line.

## Art
- New (5 Dec 2026): `cover.webp` (the host alone in a spotlight: the front page), `scene.webp` (the busy crowd cabaret:
  the rules sheet picture), `bg.webp` (TV stage), `bg-ph.webp` (phone stage), `host-talk/laugh/shock/crown.webp`
  (the moustachioed host in top hat, red waistcoat, tails and cane; sources in `art/zingers/src/`).
- Kept from the old set (neutral): `vote-rose.webp`, `vote-tomato.webp`, `trophy.webp` (gold microphone), `fx-vs.webp`.
- The old East-Asian-coded pictures (áo dài and nón lá on the cover, cloud motifs on the curtains, the old host) were removed.
- `ARTON = { bg, host, cover }` at the top of `ui.js` (all on) switches each back to its fallback: a CSS velvet stage, the
  host as 🎩 over 🥸, no cover in the rules sheet. Art cache stamp `?v=5` (ui.js `AV`, and the phone background in the CSS).

## QA
- `node test/zingers-sim.js` (all pass: deal, `{ai}`, answers, beats, points, Bravo, Jinx incl. other scripts and emoji,
  clocks, finale roses, leaving, host end, 400 bot games, bot lines, 🎲, finale tie-breaks).
- Shots: `SHOTS_PORT=9377 ONLY='^cg' node test/shots.mjs <dir> http://localhost:5195` (pass the base URL), and
  `PHW=390 PHH=650` for the short phone. `cg56b` catches the Bravo splash on the big screen before it settles.

## Known gaps / next
- No audience mode; no custom prompt packs; prompts are fixed in the engine.
- Sounds still come from the shared kit (gong, chip, splat, crackers, laugh); a cabaret drum roll / rimshot would fit.

## Layout rules from Nam Int pass 1
- The losing bubble greys through a backdrop filter on its veil: its paper and text go grey, the tomatoes and roses on
  top keep their colour.
- The phone end lists the highlights open. `fitEnd` measures after the fonts load: if they would push past the bar it
  first tightens the rows (`.cg-end.tight`), and only if that is not enough folds them into the one-row button.
- The finale cards are one neutral cream; gold lights only the crowned card when the crown lands; your own card is grey.
- No rank arrows on the first board (everyone started level); later arrows use tied ranks.
- At 390×650 the 10-answer finale vote and reveal fit one screen; the reveal's author pills sit on each card's bottom
  edge, each row stacked above the next so the crowned card's glow never covers a pill or a rose count.
- On the big screen a Bravo lands as a splash over the duel, holds through the loser's unmasking, then settles on the meter.
- ✓ ticks sit on their own avatar, 8 px clear of the next face; the end title keeps 8 px from the host's crown hand.

## Layout rules from Nam Int pass 2
- The crowned finale card wears a big crown at its top centre (38 px on the phone, 28 px at 9–10 answers, 6.4vh on the TV);
  if it is your own card it drops the grey for full ink once the gold lands.
- When two players share an initial, their avatars show two letters, the first where the names differ (Lukas "Lk", Luca "Lc").
- The ✓ sits on the avatar's lower-right edge, past the letter.
- The "Finale roses" highlight is dropped when it only repeats the Zinger of the night card.
- The phone end grows (`.cg-end.roomy`: taller rows, a bigger zinger) when there is room, and the block centres.
- The TV clock sits on a dark plate; the TV finale grid centres its last row (2/3/4/5 to a row); the TV Bravo is rose red
  with cream letters over a burst of rays and petals.
