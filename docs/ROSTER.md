# Roster: the road to 20 games (Nam, 6 Dec 2026)

## Decisions
- **Mobile first.** Every player plays on a phone layout, also on a laptop: there the phone layout sits centred in a column. We don't build desktop play. Players who want a desktop board game already have BGA; a phone in every hand is what sets us apart.
- **Screens.** A room has players (phones) and optional *screens*: any device that opens the room as "the big screen" gets the TV layout, a spectator show of the shared table. Layout follows the role (player or screen), not the device. Hidden rooms, streamer view and audience mode come later.
- **Lite versions are welcome.** A party game must start in under a minute and play in about 15. Where a hit is too heavy for a party (Three Kingdoms, Betrayal, trick-taking with bidding), we ship a lite version: fewer rules, fewer phases, the same fun. "Like the hit, but easy to play tonight" is part of what we offer.
- **Distance includes the numbers** (Nam Int, Picnic pass 1): a card set whose values, counts and hand sizes match the original 1:1 is a reskin, not "mechanics only". Keep the shape of a rule, but choose our own numbers and tune them with the sim. Check this in the design doc before the UI is built.
- **Only mechanics are copied.** Names, text, theme and art are always ours. Each game gets its own theme and art style, chosen to put that game in its best light (docs/ART-RECIPE.md), and ideally one twist that makes it ours.

## The workflow for every new game
Who does what, with which model, and the briefs to copy: **docs/BUILD-BRIEF.md**. What it may cost: **docs/COST.md**.

1. **Research:** the original and its best descendants. What makes it fun? What do players complain about? (NAM-NGU §1)
2. **Design doc** `docs/games/<id>.md`:
   - the rules as we build them, and the lite cuts;
   - our twist;
   - the theme;
   - **the art direction** (mood, a named style reference, palette, light, empty space, the cover subject).
3. **Engine and sim:** `games/<id>/engine.js` and `test/<id>-sim.js`, all green.
4. **UI on the shared game skeleton** (NAM-NGU D11): the standard timer (D12), every string in the game's string table (D13), and the reactions slot in the button row (D14). **Prefix every CSS class with the game's prefix** (`.sc-…`, never bare `.board`, `.spin`, `.mini`): the shell's style.css styles many short class names, and Spin Cycle's TV board went faded and its status shook because of them (6 Dec 2026).
5. **Art** per its art direction. Graphic styles are drawn by hand in SVG/CSS. Painted pieces come from ChatGPT sheets, then the AI-tells check.
6. **Shots and scenes** `test/scenes/<id>.js` and `test/rows/<id>.mjs`, at 390×760 and 390×650, plus the TV.
7. **Nam Int pass 1 (Sonnet), fix the whole backlog, then the ship check (pass 2, Opus).** Pass 3 only if the ship check finds a P0 or P1, and it checks only those tickets. Reshoot only the rows a fix touched. Reports go to `admin/qa/<id>-pass<n>.md`. Ship on a SHIP verdict: no P0, no P1. (docs/COST.md, 6 Dec 2026: three full Opus passes per game used up the weekly limit.)
8. **Register, build, smoke test, deploy, push:** `tools/ship.sh <id>` (the lead only).
9. **The admin page:** when a game is done (and again after a restyle or a big fix), capture every screenshot and a recording of a whole game:
   - recordings: big screen and phone, `REC=<id>tv` and `REC=<id>phone`, into `admin/video/<id>-tv.mp4` and `<id>-phone.mp4`, compressed;
   - **only the lead records, one recording at a time** (6 Dec 2026: agents recording in parallel shared REC_PORT 9334 and the same Edge profile, and hung for over an hour under memory pressure);
   - then run `node tools/admin.mjs`. The game gets its own tab with its recordings and screenshots, and the published admin artifact is updated. (Nam, 6 Dec 2026)
   - All of step 9 is one script: `FFMPEG=<ffmpeg> tools/admin-add.sh <id> <row prefix>`. It records, shoots this game's rows, rebuilds the admin page and the per-tab pages, and updates the local admin. Then publish the pages and the two videos.

Restyling an existing game: steps 2 (art direction), 5, 6, then at least one Nam Int pass with its backlog fixed, then step 9.

## Adding a game (step 8, "Register")
Games register themselves; nothing shared is edited except one line. A new game touches only `games/<id>/`, `art/<id>/`, `test/<id>-sim.js`, `test/scenes/<id>.js`, `test/rows/<id>.mjs` and `docs/games/<id>.md`, plus:
1. **`games/<id>/meta.js`**: what the platform needs to know. Copy a registered game's (Zingers is the plainest):
   - `id`; `global` and `ui` (the window names of the engine and the screens); `prefix` (its `data-act="<prefix>-…"`); `state` and `opts` (where it keeps its state and lobby settings on the room);
   - `icon`, `players: [min, max]`, `cap` (seats; the lobby's claim check and the router both read it), `noSeats: true` if turn order ignores the seats;
   - `scripts` (in load order, `strings.js` before `ui.js`) and `css`, with `v` (bump it to bust caches); `art` (its art folders, copied by the build) and `cover` (the cover's version);
   - `scenes: true` if `test/scenes/<id>.js` exists; `rec` only if its recording scene is not called `<id>rec`.
2. **`games/<id>/strings.js`**: `I18N.add('<id>', { name, desc, … })`. Every player-visible string, drawn with the game's scoped `t()`. Log entries may be `{ k: '<id>.log.…', p }`: the shell's log runs them through `t()`.
3. **One line**: the id in `LIST` in `games/registry.js`.
4. **`node tools/build.mjs`** (or `--gen` for just the server list): writes `server/src/games.gen.js`, which the room server bundles. Commit it.

That is all: the landing, the game picker, the router, the server, the shot rows (`test/rows/<id>.mjs` is picked up when it exists), the recordings (`REC=<id>tv` / `REC=<id>phone` play scene `<id>rec`) and the admin tab (named from `<id>.name`; shot groups start with "<Game name> — ") all read the list.

## The 20

| # | Motif (docs/GAME-MOTIFS.md) | Built from (mechanics only) | Source | Art direction (to refine in its doc) |
|---|---|---|---|---|
| 1 | Push your luck, elimination | Exploding Kittens | Boom Brew (live) | Cartoony storybook, less clutter |
| 2 | Write something funny, vote | Quiplash | Zingers (live) | Belle Époque cabaret poster: flat lithograph colour |
| 3 | One has a different secret | Spyfall / Undercover | Odd One Out (live) | Venetian masquerade: black, teal, gold leaf, sparse |
| 4 | One clue, read my mind | Hues and Cues | Palette (live) | Minimal studio: paper, and the colours are the art |
| 5 | Draw it, telephone chain | Telestrations / Gartic Phone | new | Sketchbook: pencil and ballpoint on paper |
| 6 | Win the trick (lite, with bids) | Oh Hell! / Wizard | new | Mid-century playing-card design |
| 7 | Pick one, pass the rest | Sushi Go! | new | Flat food-poster graphics |
| 8 | Quiz race | Trivia / Kahoot! | new | Retro TV quiz show |
| 9 | Hidden traitors, team missions | The Resistance / Avalon | Nó Thần (Bubble Arena) | Dark engraving / woodcut |
| 10 | Bluff and call | Liar's Dice / Perudo | new | Ink and woodcut tavern |
| 11 | Spot it first | Dobble | Nhanh Mắt (Bubble Arena) | Bold flat icons |
| 12 | Silent co-op sync | The Mind | Đồng Tâm (Bubble Arena) | Calm ink wash, minimal |
| 13 | Bid on hidden value | No Thanks! | Thôi Khỏi (Bubble Arena) | Art deco auction house |
| 14 | Shed your hand first | Uno | Unô (Bubble Arena) | Bold pop |
| 15 | Bet on a race | Camel Up | Đua Trâu (Bubble Arena) | Vintage racing poster |
| 16 | Team word clue | Codenames | Mật Mã (Bubble Arena) | Spy dossier, typewriter |
| 17 | Hidden roles with hero skills (lite) | Bang! / Three Kingdoms | Tam Quốc (Bubble Arena) | To choose; a new world, not China |
| 18 | Explore, then a traitor (lite) | Betrayal at House on the Hill | Nhà Ma (Bubble Arena) | To choose; spooky but funny |
| 19 | Push your luck card race | Flip 7 | Bày Lá (Bubble Arena) | To choose |
| 20 | Narrated village of wolves | Werewolf | Ma Sói (Bubble Arena) | To choose |

Next, after the 20: picture storytelling (Dixit: needs a large painted deck), trading (Catan lite), route building (Ticket to Ride lite).
