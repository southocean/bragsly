# Zingers

A party writing game for 3–10 players in the prompt-and-vote genre, ported from bubble-arena's Chém Gió (engine and
mechanics unchanged, every word, name and picture redone). Theme: a European late-night **cabaret**: red velvet curtain,
spotlight, a moustachioed host with a top hat and cane; the room throws **roses** at the answer it loves and **tomatoes**
at the other.

Files: engine `games/zingers/engine.js` (state `s.cg`, options `s.cgOpts`, global `window.Zingers`), UI `games/zingers/ui.js`
(`window.ZingersUI`, plus a temporary alias `window.ChemGioUI` until the shell reads the new id), CSS `games/zingers/zingers.css`,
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
- **Names:** Chém Gió → Zingers; Bão Gió (sweep) → **Bravo!** (the house shouts it when every vote lands on one side, 💐);
  Trùng ý → **Jinx!**; Hoà → **Tie!**; Đối đầu → **Duel k/n**; Chung kết → **Grand Finale** (tab: Finale); Tặng hoa →
  **Throw roses**; Vua Chém Gió → "X steals the show!" (you: "You steal the show!"; several: "X and Y share the spotlight!");
  Câu đỉnh nhất → **Zinger of the night** (the brag card). Clock labels say what happens at zero ("At zero: votes lock").
- **Jinx compare:** letters of any script now count (Greek, Cyrillic), and an answer with no letters (emoji only) is
  compared as typed. The old fold kept only a–z, which would have jinxed any two different Greek or emoji answers.
  Covered in the sim.
- **Numbers:** thousands with a comma (1,250).
- **Content:** 326 original English round prompts (30 name a player via `{ai}`), each with two bot answers; 18 finale prompts
  with 10 bot lines each; 21 stock lines. Everyday European/international life: flatmates, flat-pack furniture, office
  life, dating, weddings and parties, holidays and airports, Eurovision and TV, saunas and winter, grandparents, pets, gyms,
  food, phones, public transport, kids and school, sport, fairy tales and the weird. Nothing about nationalities, nothing
  sexual or cruel; `{ai}` teasing stays affectionate. Not translated from the old set, and written to avoid known
  Quiplash prompts. Typographic quotes and apostrophes (’ “ ”).
- **Demo seats:** Sofia (the phone), Lukas, Erik, Amara, Mateo, Chloé; at 10 also Jonas, Priya, Luca, Ingrid.

## Art: what is placeholder
- Kept (neutral, fits the cabaret): `vote-rose.webp`, `vote-tomato.webp`, `trophy.webp` (gold microphone), `fx-vs.webp`.
- Removed (East-Asian-coded: áo dài and nón lá on the cover; cloud motifs on the curtains; the host belonged to the old
  cast and has no moustache, hat or cane): `cover.webp`, `bg.webp`, `bg-ph.webp`, `host-talk/laugh/shock/crown.webp`.
- In their place, behind `ARTON = { bg, host, cover }` at the top of `ui.js`: a CSS velvet stage (drapes, fringed valance,
  spotlight, boards) on the TV and a velvet-and-spotlight gradient on the phone; the host is 🎩 over 🥸 (😂 laughing,
  😱 shocked, 👑 crowned); the rules sheet has no cover. Dropping a picture in and flipping its switch restores the
  original layout (the phone's `artbg` class picks up `bg-ph.webp`). The list of pictures to draw: `art/zingers/WISHLIST.md`.

## QA
- `node test/zingers-sim.js` (all pass: deal, `{ai}`, answers, beats, points, Bravo, Jinx incl. other scripts and emoji,
  clocks, finale roses, leaving, host end, 400 bot games, bot lines, 🎲, finale tie-breaks).
- Shots: `SHOTS_PORT=9302 ONLY='^cg' node test/shots.mjs <dir> http://localhost:5195` (pass the base URL: the default is
  :5190), and `PHW=390 PHH=650` for the short phone.

## Known gaps / next
- No audience mode; no custom prompt packs; prompts are fixed in the engine.
- Sounds still come from the shared kit (gong, chip, splat, crackers, laugh); a cabaret drum roll / rimshot would fit.
