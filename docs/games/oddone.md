# Odd One Out (`oddone`)

Word-impostor social deduction at a **Venetian masquerade ball**. Ported from the friends' site's "Ai Là Gián Điệp" (bubble-arena `docs/SPY.md`): the engine, rules, timers and balance are unchanged; every name, word, picture and line of text is new. Working title (Nam to approve). Kept clear of the names Spyfall, Undercover and Imposter.

## Rules as built
- 4–12 players. The phones keep the secret words and the votes; the talking happens out loud.
- Most players are **Guests** and get the same word (*Croissant*). The **Odd One Out** (1 for 4–6 players, 2 for 7+, or set by the host) gets a close but different word (*Pain au chocolat*). Either word of a pair can be the Guests'. Nobody is told which role they have.
- Optional **Blank Mask** (6+ players): gets no word at all and bluffs.
- **Describe:** in turn order (the starting speaker moves one along each round), each player says one short sentence about their word. The speaker taps Done. No clock by default; the host can set 30 s or 60 s.
- **Vote:** after everyone has spoken, everyone votes on their phone (one tap on a face votes; tap another to change). Whoever gets the most votes is **unmasked**: their role is shown, never their word. Tie: a revote between the tied; a second tie: nobody is unmasked. No clock by default (45 s / 90 s optional). The reveal shows who voted for whom on every phone (one row per pick, voters by name: initials repeat, Marco/Mateo); a revote keeps the first-round tally on show.
- **Last guess:** an unmasked Odd One Out may guess the Guests' word (option "If caught": Last guess / Out at once); right = their side wins at once. An unmasked Blank Mask may always guess; right = wins alone. The guess is always on a 30 s clock (`GUESS_MS`), so the room never waits on one typist. Matching ignores case, accents, punctuation and a leading "the/a/an".
- **Winning:** the Guests win when every Odd One Out and the Blank Mask are unmasked. The Odd One(s) Out (with the Blank Mask) win once only one Guest is left. At the end every word and role is shown, with a round-by-round timeline (who was unmasked, as what, by how many votes, their last guess), the decisive moment by name, and a crown on the winners. In a long game a run of rounds where Guests were unmasked folds into one line ("R1–8 · 8 Guests unmasked: …"); at 9+ players the phone's list goes to 3 columns.
- **The beat (`BEAT_MS` = 900 ms):** a phase's last move (the last Seen it, the last Done, the last vote) shows on screen before the next phase starts. The engine sets `t.hold` ('round' / 'vote' / 'tally') and a deadline; `tick` runs the held step. No moves are taken while it holds; phones say "Everyone has spoken" / "The votes are in…".
- **Topic:** the host picks a pack; everyone sees it, so the Odd One Out bluffs inside it. "Mixed (secret)" hides the topic until the end. Pairs never repeat in a session.

## Names
| Engine key | Player-facing |
|---|---|
| `civ` | Guest (side: the Guests) |
| `oddone` | Odd One Out (plural: Odd Ones Out) |
| `blank` | Blank Mask |
| unmask / out | "unmasked"; reveal stamps **Unmasked!** (Odd One Out, Blank Mask) and **Wrong mask!** (a Guest) |
Stages on the phone strip: Describe · Vote · Unmask. Buttons: Seen it, Done, Guess, Next round (voting is a tap on a face). End: Back to room (30 s ring) and Play again, pinned at the bottom (the shell's `backBtn`). Lobby options: If caught, Odd Ones Out (Auto/1/2), Blank Mask (No/Yes 6+), Describe time, Vote time (Off/…; "Off" is the house word for no clock).

Globals: `window.OddOne`, `OddOneWords`, `OddOneUI` (the old `SpyUI` alias is gone). Internal ids kept as they were so saved settings and the shell keep working: option keys `spies`, `spyGuess`; state `s.sp`/`spOpts`; CSS/act prefix `sp-`.

## Packs (12 packs, 188 pairs)
Food 16 · Drinks 14 · Places 16 · Animals 16 · Jobs 15 · Sport 15 · Films & TV 16 · Music 16 · Travel 15 · Around the house 18 · Nature 16 · Party night 15. All original English pairs, European and international (Croissant/Pain au chocolat, Sauna/Steam room, Tram/Bus, Fjord/Lake, Fondue/Raclette, Stag do/Hen do). No Vietnamese foods, places or festivals; the old Tết, school and brand packs are gone. `test/oddone-sim.js` checks ≥150 pairs and that no pair's two words normalise to the same guess.

## Art direction
*(6 Dec 2026, replaces the candlelit chibi ballroom set.)*
- **Mood:** sneaky, elegant, suspicious.
- **Style reference:** a 19th-century copperplate engraving (fine parallel hatching and cross-hatching in gold) printed on black, set like a 1920s Art Deco theatre poster: one small subject in a lot of dark space.
- **Palette:** near-black (#0e1114), deep teal (#14484a), matte gold leaf / ochre (#c9a24a), with ivory (#efe6d2) only for the Blank Mask and the odd highlight. No crimson, no plum, no candle orange.
- **Light:** no light source drawn. Form is told by the engraved hatching alone; no glow, no candles, no chandeliers, no bokeh.
- **Empty space:** about two thirds of every picture is plain black or flat deep teal. Cards hold one small subject in the upper-middle; the TV background is nearly empty (a thin gold engraved arch at the edges) so the UI sits on black.
- **People:** hardly any. Masks, hands, a gondola prow, eyes behind eye-holes. Faces, when shown, are a few engraved lines, slightly uneven.
- **Cover's single subject:** one gold eye mask held on a stick, small and off-centre on a black field, with one eye behind it glancing sideways at the viewer; a thin teal shape echoes it behind like a shadow (the odd one).
- **Pieces:** all opaque (no transparency): the cards are 2:3 pictures shown with object-fit, the card frame is CSS.

## Theme and art
- Look: candlelit ballroom, midnight plum, gold, crimson, ivory. Guests' tag violet, Odd One Out crimson, Blank Mask ivory.
- **Every old picture was Vietnamese-coded** (Saigon café, conical hats, scooters) and was deleted.
- **Real card art (5 Dec):** `back`, `civ`, `oddone`, `blank`, `caught`, `escape` (.webp, about 476x600, cropped to 2:3 with object-fit). Switched on in `REAL` at the top of `games/oddone/ui.js`. Sources in `art/oddone/src/`.
- **Painted bg and cover (5 Dec):** `bg.webp` (TV ballroom) and `cover.webp` (rules sheet and the shell game card) are on too; every picture is now real art. The SVG mask placeholders stay in ui.js as the fallback for any picture switched off.
- Mid-game your invitation is one slim line ("🔒 Hold to read · 🥐 Food"; held: "Your word: X") so the table fits at 650 px. The topic is in the strip in full while reading the word, and as its icon only for those who are out.
- The rules sheet shows `scene.webp` (the busy masquerade painting); the shell's front-page card uses the new mask-row `cover.webp`. Art stamp `AV = '?v=5'`.

## Tests
- `node test/oddone-sim.js`: deal, turns, votes and revotes, last guesses, win rules, 40 bot games, English guess matching, pack sanity.
- Shots: `ONLY='^oo' node test/shots.mjs <outdir> http://localhost:5195` (rows in `test/rows/oddone.mjs`, scenes in `test/scenes/oddone.js`; the table is Sofia (you), Marco, Erik, Amara, Lukas, Chloé, Mateo; `&n=12` adds Ingrid, Tomás, Yara, Oskar, Priya). The scenes skip the beat (`flush`); `spvotedall` keeps it (the 7/7 moment). `spend12` (with `&n=12`) is a long 12-player game ending in the masks' win.

## Open
- Sounds still use the shell's generic set.
- The engine still writes English log lines directly, not string keys (CLAUDE.md wants string tables); worth doing when the string-table layer exists.
- Word pairs (passes 1–2): no kind-of pairs and no near-identical ones (Kebab/Falafel, Fog/Frost), UK spelling (Draughts, Postal worker).
- TV vote arrows: each control point is pushed out until the curve's middle clears the centre plate (`bow()` in ui.js).
