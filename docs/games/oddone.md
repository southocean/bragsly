# Odd One Out (`oddone`)

Word-impostor social deduction at a **Venetian masquerade ball**. Ported from the friends' site's "Ai Là Gián Điệp" (bubble-arena `docs/SPY.md`): the engine, rules, timers and balance are unchanged; every name, word, picture and line of text is new. Working title (Nam to approve). Kept clear of the names Spyfall, Undercover and Imposter.

## Rules as built
- 4–12 players. The phones keep the secret words and the votes; the talking happens out loud.
- Most players are **Guests** and get the same word (*Croissant*). The **Odd One Out** (1 for 4–6 players, 2 for 7+, or set by the host) gets a close but different word (*Pain au chocolat*). Either word of a pair can be the Guests'. Nobody is told which role they have.
- Optional **Blank Mask** (6+ players): gets no word at all and bluffs.
- **Describe:** in turn order (the starting speaker moves one along each round), each player says one short sentence about their word. The speaker taps Done. No clock by default; the host can set 30 s or 60 s.
- **Vote:** after everyone has spoken, everyone votes on their phone (tap a face; tap another to change). Most votes is **unmasked**: their role is shown, never their word. Tie: a revote between the tied; a second tie: nobody is unmasked. No clock by default (45 s / 90 s optional).
- **Last guess:** an unmasked Odd One Out may guess the Guests' word (option "If caught": Last guess / Out at once); right = their side wins at once. An unmasked Blank Mask may always guess; right = wins alone. Matching ignores case, accents, punctuation and a leading "the/a/an".
- **Winning:** the Guests win when every Odd One Out and the Blank Mask are unmasked. The Odd One(s) Out (with the Blank Mask) win once only one Guest is left. At the end every word and role is shown.
- **Topic:** the host picks a pack; everyone sees it, so the Odd One Out bluffs inside it. "Mixed (secret)" hides the topic until the end. Pairs never repeat in a session.

## Names
| Engine key | Player-facing |
|---|---|
| `civ` | Guest (side: the Guests) |
| `oddone` | Odd One Out (plural: Odd Ones Out) |
| `blank` | Blank Mask |
| unmask / out | "unmasked"; reveal stamps **Unmasked!** (Odd One Out, Blank Mask) and **Wrong mask!** (a Guest) |
Stages on the phone strip: Describe · Vote · Unmask. Buttons: Seen it, Done, Vote *name*, Guess, Next round. Lobby options: If caught, Odd Ones Out (Auto/1/2), Blank Mask (No/Yes 6+), Describe time, Vote time (Relaxed/…).

Internal ids kept as they were so saved settings and the shell keep working: option keys `spies`, `spyGuess`; state `s.sp`/`spOpts`; CSS/act prefix `sp-`.

## Packs (12 packs, 188 pairs)
Food 16 · Drinks 14 · Places 16 · Animals 16 · Jobs 15 · Sport 15 · Films & TV 16 · Music 16 · Travel 15 · Around the house 18 · Nature 16 · Party night 15. All original English pairs, European and international (Croissant/Pain au chocolat, Sauna/Steam room, Tram/Bus, Fjord/Lake, Fondue/Raclette, Stag do/Hen do). No Vietnamese foods, places or festivals; the old Tết, school and brand packs are gone. `test/oddone-sim.js` checks ≥150 pairs and that no pair's two words normalise to the same guess.

## Theme and art
- Look: candlelit ballroom, midnight plum, gold, crimson, ivory. Guests' tag violet, Odd One Out crimson, Blank Mask ivory.
- **Every old picture was Vietnamese-coded** (Saigon café, conical hats, scooters) and was deleted.
- **Real card art (5 Dec):** `back`, `civ`, `oddone`, `blank`, `caught`, `escape` (.webp, about 476x600, cropped to 2:3 with object-fit). Switched on in `REAL` at the top of `games/oddone/ui.js`. Sources in `art/oddone/src/`.
- **Still placeholders:** `bg` (CSS candlelit ballroom) and `cover` (CSS three-mask banner in the rules; `art/oddone/cover.webp` is a generated three-mask placeholder so the shell's game card has an image). The SVG mask placeholders stay in ui.js as the fallback for any picture switched off.
- Mid-game the topic is shown on your invitation ("Topic: Food"), not in the strip (the English step names fill it); it stays in the strip while reading the word and for those who are out.

## Tests
- `node test/oddone-sim.js`: deal, turns, votes and revotes, last guesses, win rules, 40 bot games, English guess matching, pack sanity.
- Shots: `ONLY='^oo' node test/shots.mjs <outdir> http://localhost:5195` (rows in `test/rows/oddone.mjs`, scenes in `test/scenes/oddone.js`; the table is Sofia (you), Marco, Erik, Amara, Lukas, Chloé, Mateo; `&n=12` adds Ingrid, Tomás, Yara, Oskar, Priya).

## Open
- Ballroom background and cover (WISHLIST). Sounds still use the shell's generic set.
- The engine still writes English log lines directly, not string keys (CLAUDE.md wants string tables); worth doing when the string-table layer exists.
- The old engine has a dead `t.outs.push` hidden in a comment (unused by the UI); left as built.
