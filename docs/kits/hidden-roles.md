# Motif kit: hidden roles (`games/_kits/hidden/`)

Designed 7 Dec 2026 from the four live hidden-role games: **Mutiny** (team missions and a vote), **Fleeced** (night and day, a narrator), **Thumbs Down** (heroes, turns, a crowd vote) and **Who Goes Boo?** (explore, then one player turns). Why kits exist: docs/COST.md §6. This doc is the design; no kit code exists yet.

The finding in one line: the four games are already one game wearing four coats. Their engines share the same skeleton line for line (`start / again / act / tick / due / needed / botMove / kick / view`, `beat`, `finish`, `log`, `ev`, `stat`), and their UIs share the same held card, the same seat maths (Thumbs' `seatXY` and `rectXY` are Mutiny's, copied), the same `since` / `dl` beat delays, the same end layout and the same sim tests. Each was rebuilt from a copy, and each copy had to learn the same lessons again in QA. The kit is that shared part, written once, with the lessons built in.

---

## 1. The shared skeleton

### Every hidden-role game has these phases

| # | Phase | What happens | Clock (D12) | Who acts |
|---|---|---|---|---|
| 0 | **Lobby** | Seats, the game's options (one talk or turn clock, one or two rule switches) | none | the host |
| 1 | **Deal** | Everyone holds their card to look; **Got it** | 20–25 s, always on | everyone, at once |
| 2 | **Public play** | The game's own loop: talk, pick, turn or explore | the lobby's clock (or off) | one player, or everyone |
| 3 | **Vote** | Everyone at once, hidden until all are in, final once cast | 10–25 s, always on; a missing vote is the game's default | the living |
| 4 | **Beat** | The last ✓ shows for 0.9 s (`DONE_MS`) before the show | 0.9 s | nobody |
| 5 | **Reveal** | Staged: the tokens turn one by one → the tally → the stamp → the card (if any) | 3.2–8.5 s, a show | nobody |
| 6 | **End check** | A side has won → 7; otherwise back to 2 | | |
| 7 | **End** | Who was who (turned over, the losing side's hidden role last with a stamp), the story, highlights, Play again | the shell's | |

Cross-cutting, in every game: a **spectator view** (the TV) that sees nothing private; **leavers** who keep their seat, are played by a bot at once and can't win (their side can); the **host's End game**; logs as `{ k, p }`; one seat order that is also the turn order.

### The optional phases (a game picks zero or more)

| Phase | Used by | Shape | Kit support |
|---|---|---|---|
| **Night** | Fleeced | Everyone, every role and the dead, makes one choice on the *same* screen; what it means is on the card | `H.secret()` stage with `minMs` and `graceMs`; the UI's identical-screen rule |
| **Missions** | Mutiny | A leader picks a team (live marks), the table votes yes/no, the team plays secret cards, the cards flip (bad ones last) | `H.rotate()` for the leader, `H.yesNo()`, `H.flipOrder()` |
| **Turns** | Thumbs Down | One player at a time, the turn clock, the fallen skipped; a fall triggers an interrupt vote | `H.nextTurn()`, `H.interrupt()` (the vote waits the turn clock) |
| **Explore** | Who Goes Boo? | Simultaneous hidden moves on a board, a round "show" of beats; the hidden role is dealt **mid-game** | `H.drawWeighted()` for a late deal; the deal phase can run at any stage |
| **Narrator** | Fleeced | The reveal told in lines that fade in turn | the reveal beat's `lines` mode |
| **Interrupt vote** | Thumbs Down (the crowd) | A vote about one player, mid-turn | `H.interrupt()` + the same vote panel |

### Where the four differ (and the kit must not flatten)

| | Mutiny | Fleeced | Thumbs Down | Who Goes Boo? |
|---|---|---|---|---|
| Players | 5–10 | 5–12 | 4–8 | 3–8 |
| Roles dealt | at start, by count | at start, a shuffled deck | at start, a fixed list + one open role (the Emperor) | at midnight, weighted tickets |
| Who knows whom | mutineers know each other; some crew get a whisper | wolves know each other | nobody (the Emperor is public) | nobody; after BOO all |
| Vote | yes/no on a team, strict majority | pick a face, plurality, ≥2, ties chase nobody | thumbs up/down on the fallen, tie spares | none (the Camera is a single test) |
| Elimination | none | yes (the dead become clouds and still act) | yes (life, then the crowd) | none (scares) |
| The table | seat ring | face grid (the meadow) | seat ring + hands | a house board + pockets strip |
| Reveal | votes turn, then cards flip | narrator: dawn, verdict | thumbs turn, stamp | the round's beats |
| End story | the crossing (each leg, who said Aye) | nights and days | the falls, with tallies | the night's timeline + tonight's tally |

So the table component has two layouts (ring and grid) and accepts "no table" (Who Goes Boo? keeps its house); the vote has two kinds (yes/no, pick a face); the deal can happen at any stage.

---

## 2. The kit API

### Files

```
games/_kits/hidden/hidden.js       engine helpers (UMD: module.exports = make; window.HiddenKit = make)
games/_kits/hidden/hidden-ui.js    UI components (browser only: window.HiddenUI)
games/_kits/hidden/hidden.css      the components' layout (.hk-*), themed by CSS variables
games/_kits/hidden/strings.js      the kit's own strings, I18N.add('hk', {...}); a game can override any key
test/kits/hidden-sim.js            sim templates (privacy, fairness, bot loop, strings, seats)
test/kits/hidden-scenes.js         scene helpers (loaded by the shot harness before the game's scenes)
test/kits/hidden-rows.mjs          the standard row list, generated per game
```

**Naming rules that come from the build (see "Is `_kits` safe" below):** no kit file may start with `_` (the build drops those), and no kit file may end in `engine.js` (the build takes the first `scripts` entry matching `/engine\.js$/` as the game's engine).

### Is a folder starting with `_` safe? Mostly, with three small changes

Checked against `tools/build.mjs`, `games/registry.js`, `games/index.js`, `server/src/index.js` and `test/shots.mjs`:

- **`games/index.js`: safe, no change.** It knows only the games handed to it (from the registry); `_kits` is never in `LIST`, so it can never be a room's game.
- **`tools/build.mjs`, the copy: NOT safe as is.** `DIRS` is built from the registry only (`META.map(m => 'games/' + m.id)`), so `games/_kits/` would **not be copied to `dist/`** and the kit would 404 on the live site while working locally. Change: add the kits a game names, e.g. `DIRS = [...new Set(META.map(m => 'games/' + m.id).concat(...META.map(m => (m.kits || []).map(k => 'games/_kits/' + k))))]`. The `keep()` filter is fine with a `_` *folder* (it only skips folders named `src`, `.*`, `__pycache__`), but it skips *files* starting with `_`, hence the naming rule.
- **`tools/build.mjs`, the server list: safe, no change.** `games.gen.js` imports each game's own engine; the game's engine pulls the kit in with a literal `require('../_kits/hidden/hidden.js')`, which the Worker's bundler resolves statically. The server calls `g.engine(E)` (server/src/index.js line 11), so the engine's signature stays `make(E)`.
- **`games/registry.js` `GameLoad`: works, but should change.** Listing `'../_kits/hidden/hidden.js'` in a game's `scripts` works today (`games/mutiny/../_kits/…` resolves in the browser), but two kit games in the registry would each `document.write` the kit again (the scripts run twice, the CSS loads twice). Change: a `kits: ['hidden']` field in `meta.js`, and `GameLoad` writes `games/_kits/<k>/strings.js`, `hidden.js`, `hidden-ui.js` and `hidden.css` once per page (a `root.KITS_LOADED` set), before the game's own files.
- **`test/shots.mjs`, the recordings: safe.** They walk the registry.
- **To check once, at the first deploy (not verifiable here):** that Workers static assets serve a path with a `_` folder (only special *files* like `_headers` are known to be reserved). Run `node tools/build.mjs`, `npx wrangler dev`, and fetch `/games/_kits/hidden/hidden.js`. If it is refused, rename the folder to `games/kits/`: nothing else in this doc depends on the underscore. The underscore is only there so the folder sorts first and reads as "not a game".

The engine's loading line, the same in Node, the Worker and the browser:

```js
const HK = (typeof require === 'function' && typeof module !== 'undefined') ? require('../_kits/hidden/hidden.js') : root.HiddenKit;
function make(E) { const H = HK(E); … }
```

### 2a. Engine helpers (`games/_kits/hidden/hidden.js`)

`make(E)` returns `H`. Every helper works on the game's own state object `g` (`s.mu`, `s.fc`…); the kit never owns the state, so a game can always step outside it. Times are ms; `now` is passed in, never read, so sims can drive the clock.

**Start, again, the preamble**
```js
H.begin(s, { id, key, min, max, msgMin, msgMax }) -> string | string[]   // error, or the seat order; sets s.game, phase, players, log, events
H.again(s, key) -> string|null                                          // 'Game still running', else s[key] = null; E.again(s)
H.guard(s, g, name, msg, moves) -> string|null|'done'                   // 'No game running', 'You are not in this game', 'Not a move',
                                                                       // 'One moment' (in a beat); handles { type: 'endgame' } (host only) itself
H.hostOf(s) -> name
H.log(s, id, k, p)      H.ev(s, e)      H.stat(g, name, k, v = 1)      H.tell(g, entry)   // story rows for the end
```

**The deal**
```js
H.deal(names, counts, fill, rnd) -> { [name]: roleId }
   // counts: { mut: 3 } or { wolf: 2, dog: 1, black: 1 }; the rest get `fill`. One shuffle, no bias by seat.
H.dealList(names, list, rnd) -> { [name]: roleId }        // a fixed list per size (Thumbs: ROLES[n]), shuffled
H.drawWeighted(names, weightOf, k, rnd) -> name[]          // a late deal by tickets (Who Goes Boo?: 1 + omens held)
H.mates(roles, name, sees) -> name[]                       // sees: { mut: ['mut'] } = mutineers see mutineers
H.countsPublic(roles, sidesOf, out) -> { all, left }       // the public "2 wolves left" numbers
```
The counts tables stay in the game (they are the "distance includes the numbers" knobs); the kit only deals them.

**Stages, clocks, beats**
```js
H.stage(g, st, now, ms)                     // g.stage, g.stageAt = now, g.deadline = ms ? now + ms : null
H.beat(g, now, then, ms = H.DONE_MS)        // the last ✓ shows; g.beat = { at, until, then }
H.tickBeat(g, now) -> then | null           // if a beat ran out: clears it and returns `then` for the game's switch
H.secret(g, now, { ms, minMs, graceMs })    // a hidden-choice stage: never ends before minMs, so speed is no tell;
                                            // once the living are in, the rest (the dead) get graceMs at most
H.secretDone(g, now, allLiving, allIn) -> bool
H.due(s, g) -> [deadline]                   // the router's due()
H.DONE_MS = 900
```

**Votes and secret actions**
```js
H.collect(g, field, name, value) -> 'Already' | null                // g[field][name] = value, final once cast
H.missing(names, g, field) -> name[]                                 // for needed()
H.fill(g, field, names, dflt) -> n                                   // the clock's default for each missing one; n for log 'timeup'
H.yesNo(votes, voters, { rule: 'strict' | 'half', tie: 'no' | 'yes' }) -> { ok, ayes[], nays[] }
H.plurality(votes, voters, { min = 1, extra = {}, tie: 'none' | 'random' | 'spare' }, rnd)
   -> { top: name|null, counts: {name:n}, tie: bool, by: {name: voters[]} }
   // extra: the shadow's +1 (Fleeced), the Darling's bonus thumb (Thumbs) — counted and returned separately so the UI can show it
H.rotate(s, current, ok = p => !p.gone) -> name                     // the hat / the turn, skipping leavers and the fallen
H.interrupt(g, now, kind, payload)  H.resume(g, now)                // a vote inside a turn; the turn clock pauses and resumes
H.flipOrder(cards, isBad, { trailing: 0.3 }, rnd) -> card[]          // good first, bad last, sometimes one good after the first bad
```

**Leavers, the end**
```js
H.leave(s, g, name, now, onLeave) -> string|null      // p.gone; ends the game if < 2 left; else onLeave(stage) lets the bot act for them
H.finish(s, g, { side, why, wins: name => bool, id }) // winners = wins && !gone; place, score, chips; phase 'over'; log 'win.<side>'; gameover event
H.revealOrder(players, roleOf, { last: ['mut'], first: ['emp'] }) -> player[]   // the end's turn-over order: by side, then seat
H.highlights(stats, defs, max) -> [{ key, name, n }]
   // defs: [{ key: 'sharp', stat: 'sharp', min: 2 }, …]: the best holder of each stat, ties broken by seat, one per player
```

**The view: private filtering is the kit's job**
```js
H.view(s, name, now, spec) -> view
spec = {
  id, key,                                   // 'mutiny', 'mu'
  total: st => ms,                           // the clock's full length per stage (for the ring)
  secret: ['sail', 'night'],                 // stages where nobody's progress shows: p.done is false for all, no "x/y in"
  revealed: (g, name) => bool,               // a role is public: fallen, voted off, BOO'd (the end reveals all)
  player: (g, p, viewer) => ({ … }),         // public per-seat fields; the kit adds name, seat, gone, done, role
  mine: (g, me) => ({ … }),                  // the viewer's own private fields; never called for spectators
  table: (g, viewer) => ({ … }),             // public fields
  end: g => ({ … })                          // fields that turn over at the end only
}
```
What `H.view` guarantees, so a game can't get it wrong: `players[i].role` is set only by `revealed()` or at the end; `done` is forced false in `secret` stages; `mine()` is never called for the spectator (`name == null`) or a leaver; everything from `mine()` is deep-copied; the timing fields (`ms`, `msTotal`, `stageAgo`, `beatAgo`) and the shell fields (`gameId, phase, me, host, claims, seats, opts, log, events, winner, awards, inGame, canEnd`) are filled the same way for every game.

**The bot loop for `needed()` / `botMove()`:** each game's `needed` and `botMove` stay its own (they are the rules), but follow the shape `H.needed(s, g, { deal: 'seen', vote: 'votes', … })` for the stages that are plain "everyone who hasn't yet".

### 2b. UI components (`games/_kits/hidden/hidden-ui.js`)

`const U = HiddenUI.make({ prefix: 'mu', t, icon, av, K: () => window.Arena })`. Every component returns an HTML string (the house pattern), takes the view, and draws with classes `hk-*` plus the game's own prefix class, so a game styles them with its CSS variables and never re-lays them out.

Shared helpers on `U` (today copied in all four ui.js files): `since(v, ago)`, `dl(ms)`, `who(v, n, tv)`, `whoLc`, `andList`, `faceRow(list, f, max)`, `esc`, `optsRow`, `lobbyOpts(v, attr, rows)`, `rules(v, sections)`, `endAsk` (the two-tap End game), `shake(el)`.

Theme hooks (per game, in its CSS): `--hk-paper`, `--hk-ink`, `--hk-spot`, `--hk-muted`, `--hk-card-back` (an SVG or image), `--hk-face-ring`, `--hk-font-title`.

The phone zones (D11), top to bottom, the same in every kit game: **top strip** (public counts, round, Rules) · **status line** (one height) · **narrator line** (optional) · **the table** (ring or grid, with the plate in the middle) · **the record** (height reserved from the deal) · **my bar** (the held card + game extras) · **the game's extras** (a hand) · **the action slot** (the shell's `.pk-act`).

#### Role card: `U.heldCard(v, spec)` and `U.cardFace(spec)`
```js
U.heldCard(v, { face: v => U.cardFace(...), label: 'hk.hold', big: v.stage === 'deal' })   // the bar + the open overlay
U.cardFace({ art, title, goal: [l1, l2], night: line, rows: [r1, r2, r3], foot })        // the ONLY way to draw a face
U.bindPeek(render)        // once: touchstart opens, touchend/cancel closes; a click opens for 4 s on a laptop
U.peekKey(v, key)         // any stage change closes the card
```
Rules the component enforces:
- **One size for every role:** the open card has a fixed height (not content height); `cardFace` always draws a two-line goal, one night line and exactly three ruled rows. Fewer rows are padded with the game's flavour lines; more is an error in test mode.
- **One ink for every role:** the title is `--hk-ink`, the art is grey line art, faces on the card are grey; no side colour, no side-specific frame. The closed card is the plain `--hk-card-back` for everyone.
- **Everyone has a reason to look:** the night row ("Tonight you chose Lukas") and a fresh row after each reveal, so holding the card is never a tell.
- Out players see "Out · Guard" in the bar instead of a card.

| | 760 phone | 650 phone | TV |
|---|---|---|---|
| Closed bar | 44 px, full width, under the record | 40 px | never shown |
| Open card | overlays the table, 86% width, fixed 330 px | fixed 300 px; goal 2 lines max at 13 px | never shown (private) |
| Deal plate | the card open over the table, Got it in the action slot | same | "Look at your card" plate + ✓ per seat (the deal is the only stage where ✓ shows on the TV) |

#### Seat ring and grid: `U.table(v, spec)`
```js
U.table(v, { layout: 'ring' | 'grid', tv, plate: html, seat: (p, k, n) => innerHTML, tap: p => bool, cls })
U.seatXY(k, n, { tv, short }) -> { x, y }     // ellipse (ex 0.6 phone, 0.62 TV) to 7; rectangle edge 8+ on a phone
U.gridCols(n) -> 3 | 4                         // 3 across up to 9, 4 from 10 (Fleeced's meadow)
U.seatMarks(v, p) -> html                      // ✓ only in deal/vote (never in `secret` stages), tokens at the reveal
```
Me at the bottom centre, seats clockwise from me, the TV in seat order. The plate in the middle always holds "what this moment is about". Layout rules (from Mutiny's and Thumbs' passes):

| | 760 phone | 650 phone | TV |
|---|---|---|---|
| ≤ 7 seats | ellipse, faces 46 px, names 12 px under | faces 40 px; the ring top at 22% so it clears the status line | ellipse 44% × 41%, faces `lg`; names on pills |
| 8–10 seats | rectangle edge (272 × 214 units, 10–90% × 8–92%), faces 38 px | faces 30 px at 9–10, names ellipsised at 7 ch | ellipse still; faces `md` |
| 11–12 (grid) | 4 across, tiles 76 px | 4 across, tiles 64 px, role tag under the name | 6 across |
| The plate | ≤ 46% of the table width, centred on the ring's centre (not the box's) | ≤ 44% | inside the oval, clear of every seat; flip cards ~30 vh |
| Pops (−1, tokens, stamps) | on the face, never over the status line | same | same |

#### Vote panel: `U.votePanel(v, spec)`
```js
U.votePanel(v, { kind: 'yesno', yes: 'btn.aye', no: 'btn.nay', dflt: true, mine: v.myVote, send })
U.votePanel(v, { kind: 'face', pick: sel, label: 'btn.vote', mine: v.myVote, send })   // seats become tappable
U.waitSlot(v, { line, clock: true, secret })   // after voting: "You said Nay · 4 to go"; in a secret stage: no count, no names
```
Rules: two buttons, the default wears the clock ring (at zero the default is cast, or for a face vote the picked face is pressed); a face vote's button reads "Tap a face" disabled until a face is picked; votes are final, so the panel turns into the wait slot at once; a refused tap (a wolf tapping a packmate, crew tapping Cut) is **the same shake as tapping yourself, for every role**, with no words and no role-only buzz.

| | 760 | 650 | TV |
|---|---|---|---|
| Panel | the shell's action slot, two buttons 50/50 (yes/no) or one button (face) | same; labels one word | none: the clock plate "Votes lock · 4/7 in" (never a count in `secret` stages) |

#### Reveal beat: `U.reveal(v, spec)` and `U.held(v, field, atMs)`
```js
U.reveal(v, { items: [{ name, token }], step: 70, tally: html, stamp: html, card: html, lines: [text…] })
U.held(v, value, before, atMs) -> value | before     // the spoiler guard: until atMs into the stage, show `before`
U.arm(v, atMs, render)                                // book one redraw at the stamp moment (also after a reload)
```
Rules (the reveal is where three of the four games leaked):
- Every delay is `dl(at - since(v, v.stageAgo))`, from the stage clock frozen at the first draw, so a re-render (a peek, another phone's Play again) never pulls a beat forward.
- **The name lands last.** Until the stamp, the fallen seat keeps its old look, the counts keep their old numbers, the status names nobody, and the log and the TV record hold their newest line back (`U.held`). `U.arm` books the redraw at the stamp, so the table changes exactly when the stamp lands.
- The order is fixed: tokens turn one by one (in seat order) → the tally (with any bonus as its own tile) → the stamp → the card.
- With `lines` (the narrator), lines fade in turn in one box; the TV adds a second line.

| | 760 | 650 | TV |
|---|---|---|---|
| Stage | in the plate; stamp 28 px | stamp 24 px | the whole oval: faces 11 vh, stamp 4.6 vh across the plate |

#### End grid: `U.endScreen(v, spec)`
```js
U.endScreen(v, { tv, title, art, won,
  order: H.revealOrder(...),                    // who was who, turning over in this order
  tag: p => html, sub: p => html,               // the role tag (the losing hidden side gets the stamp) and one line under the name
  story: { title, rows: [html], max650: 5 },    // the game's record (legs, nights and days, falls, the night)
  highlights: [html], decided: html })
```
The end screen is the most-ticketed screen in the motif (9 P1s across all four games), so its layout is fixed:
- Head: art (64 px) + title (`data-fit`) + "You won / You lost".
- **Who was who:** one column up to 5 players, two from 6 (`--rows`), rows `minmax(44px, 1fr)` from 701 px tall so the grid takes the slack; turned over one by one (`R0 500 ms`, `RS 260 ms`).
- **The story:** the game's rows, icons + full names, never truncated names; at 650 the oldest rows go first (`max650`).
- **Highlights:** 3 at 760, 2 at 650, 1 at 650 with 9+ players.
- Back to room and Play again pinned by the shell. **No empty band:** the body is a flex column; a test row measures it (section 2c).

| | 760 | 650 | TV |
|---|---|---|---|
| Layout | head · who was who · story · highlights | same, smaller head (46 px art, 22 px title) | two columns: who was who + highlights left, the story right; compact rows at 5+ falls |

#### The record strip: `U.record(v, { rows, reserve, dense: 4 })`
The record (who voted for what) is the most important information in the game. Rules: always on screen (never only behind a tap); its height reserved from the deal for the game's maximum rows; dense rows at 4+; face rows capped by `faceRow(…, 5)` so a row can't outgrow its width; a tap opens every row over the table. TV: a 24–38 vw column, 5 vh faces, the newest rows that fit.

### 2c. Test templates

**Sim (`test/kits/hidden-sim.js`)**, used by `test/<id>-sim.js`:
```js
const K = require('./kits/hidden-sim.js');
K.seats(G, E, { id, key, min, max })                               // min..max start; min-1 and max+1 refused
K.still(view) -> string                                            // the view without ms, stageAgo, beatAgo, events
K.privacy(G, s, { key, viewers, swap, stage })                     // for each viewer: swap(g, a, b) two others' roles
     // (and anything that follows the role: covers, cards, hands), compare still(view) before/after, restore
K.blind(G, s, viewer, mutate)                                      // another player's secret choice or vote never changes the view
K.spectator(G, s)                                                  // view(s, null): no role, no mates, no private field
K.botLoop(G, E, s, { key, leaver, lazy, maxSteps }) -> s           // needed → botMove → act, else due → tick; asserts it ends
K.seeded(seed, fn)                                                 // mulberry32 over Math.random for fn, then restored
K.fairness(G, { sizes, games, play, sideOf, band, label }) -> rows // asserts the band at every size, prints the table
K.length(G, { n, think: stage => ms, games: 40 }) -> { median, lo, hi }
K.strings(G, TABLE, id, logKeys)                                   // every log key exists; plain or { one, other }; logs are { k, p }
```
The swap is the game's (Mutiny swaps two roles and drops the covers; Thumbs swaps roles and hands; Who Goes Boo? moves the possession), so one template covers all four. **Privacy runs at every stage the scene list reaches**, not once.

**Fairness per role per player count.** Seeded, 1,500–2,000 games per size; the band is 40–62% for two-sided games; a third party (the Usurper, the Black Sheep) gets its own band (5–28%); per-hero or per-role-power win rates 30–60% where a game has them. The table goes into the game doc as printed.

**UI self-check (in the shot harness, `test/kits/hidden-scenes.js`):**
```js
HK.cardCheck(ui, views)     // opens the held card for every role's view; asserts the same box (±1 px), the same line count,
                            // the same title colour; a failing check fails the row
HK.endCheck()               // the end screen's body has no gap > 48 px between its last block and the button row
HK.overlap(sel, against)    // seat boxes vs the status line, the plate, each other: no overlap at 650 and 760
```

**Scenes (`test/kits/hidden-scenes.js`)**: `HK.rig(rig, { id, key, names, roles, opts, seed })` starts a game with fixed roles; `HK.hold(ms)`, `HK.tk()`, `HK.A(name, move)`, `HK.seeAll()`, `HK.stretch(beat)` (Who Goes Boo?'s trick: stretch the beat a shot shows so it lands on it), `HK.early(ms)` (put the stage `ms` in, for the frame-1 spoiler shots). Fixed cast: Sofia is the phone (c0); the same seven names at 7, ten at 10, as today.

**Rows (`test/kits/hidden-rows.mjs`)**: `rows(pre, { name, sizes: [min, mid, max], roles, phases, ends })` generates the standard list, and the game adds its own:

| Rows | Content |
|---|---|
| `01–03` | lobby, lobby at max, rules |
| `04–09` | deal closed; deal open **one per role**; deal at max |
| `10–19` | each phase: someone else acting, me acting, at max seats; the secret stage from two roles (must look the same); the vote, voted |
| `20–29` | each reveal three times: **early** (frame 1, nothing spoiled), mid, landed |
| `30–39` | mid-game record at max seats; the record full (last round, max seats); a leaver; me out |
| `40–49` | the end per side; at max; at min; a mixed story; every special win (the coup, the Black Sheep) |
| `50–69` | the TV: deal, each phase, each reveal (early and landed), mid at max, each end |
| `70–79` | the long locale on the five longest screens |

---

## 3. The lessons: what kept going wrong, and the kit rule that prevents it

From the P0/P1 tickets in `admin/qa/{mutiny,fleeced,thumbs,whoboo}-pass*.md` (52 in all; about 33 are of a kind the kit prevents).

| Failure (games, tickets) | Kit rule |
|---|---|
| **The held card shows the side** by colour, size or line count (Mutiny p1 #2; Fleeced p1 #1, left as P2 in p3; Who Goes Boo? p1 #1) | `U.cardFace` is the only face: fixed height, one ink, exactly 2 + 1 + 3 lines; `HK.cardCheck` on every deal row |
| **Progress in a secret stage is a tell:** ✓ per seat, "waiting for Erik", x/y on the TV (Mutiny p1 #1) | `spec.secret` stages: `H.view` forces `done` false; `U.waitSlot({ secret })` draws no names or counts |
| **A role-only reaction:** only wolves get the refused-tap shake (Fleeced p1 #2) | `U.shake` is one function for every refused tap; the vote panel never branches on role |
| **Speed is a tell:** the night ends the moment the last wolf picks; the dead miss the night (Fleeced p1 #4) | `H.secret({ minMs, graceMs })` |
| **The reveal spoils itself:** the name, the faded face or the role shows before the narrator or the stamp; the TV record gives it away (Fleeced p1 #6, p2 #1, p3 #2, #3; Thumbs p1 #1) | `U.held` + `U.arm`: the table, counts, status and log change only at the stamp; the three-frame reveal rows (early, mid, landed) |
| **A re-render pulls every beat forward** (Fleeced p2 #2) | delays only from `since(v, v.stageAgo)`, frozen at first draw, inside `U.reveal` |
| **The verdict never lands:** nothing redraws at the stamp (Thumbs p2 #1) | `U.arm` books the redraw |
| **The vote record falls off or hides behind a tap** (Mutiny p1 #3, p2 N2; Fleeced p1 #7) | `U.record`: always on screen, height reserved for the maximum from the deal; rows for the last round at max seats |
| **A record row runs off the screen** (Mutiny p1 #5, p2 N1) | `U.faceRow(…, 5)` caps; icons for results; labels never truncate; the long-locale rows |
| **Seats collide at 8–10, or sit on the ring, or pops cover the status** (Mutiny p1 #4; Thumbs p1 #5, #6) | `U.seatXY` (rectangle from 8 on a phone, plate centred on the ring), the size table above; `HK.overlap` |
| **The end screen has an empty band, overlaps at 650, or clips on the TV** (Mutiny p1 #8; Fleeced p1 #11, p2 #3; Thumbs p1 #7, p2 #2, #3; Who Goes Boo? p1 #7, p2 #1, p3 #2) | `U.endScreen`'s fixed layout: grid rows take the slack, caps at 650, TV two columns; `HK.endCheck` |
| **The end story leaves out the vote** (Thumbs p1 #3; Mutiny p2 N3) | `endScreen.story` is required; the kit's highlight defs include a vote highlight ("gave the Usurper a thumbs up") |
| **The TV's big moments are phone-sized** (Mutiny p1 #9; Thumbs p1 #4) | the TV column of every component table: the reveal takes the oval, 30 vh cards, 4.6 vh stamps |
| **A rule's effect is invisible** (the coup, the Darling's thumb: Thumbs p3 #1, #2) | `H.plurality` returns `extra` separately and `H.finish` takes `why`; the reveal draws a bonus as its own tile and the end draws `why` under the title |
| **The rules' Close button is invisible** (Mutiny p1 #6) | `U.rules` is one sheet, ink on paper, styled once |
| **A render crash** (Fleeced p3 P0: a stray variable in the record overlay) | less bespoke code, and every kit component is drawn by some row of every kit game, so a crash shows in the first shoot |
| **Not prevented: the numbers** (Mutiny p1 #7 distance; Thumbs p1 #2 spares; Who Goes Boo? p2 #4 a rules hole; the night length) | `K.fairness` makes them cheap to tune, but the numbers stay the game's |
| **Not prevented: the art and the words** (covers, the end vignettes, Betrayal's vocabulary, captions on the house) | per game |

---

## 4. What stays per game

- **The rules:** the phases the game picks, its own loop (`act`, the stage switch in `tick`, `needed`, `botMove`), the win conditions, its special powers.
- **The numbers:** role counts per size, team sizes, clocks, life, the huddle, the coup thresholds; the distance table against the original.
- **The bots:** their reasoning is the game.
- **The words:** `games/<id>/strings.js` (the kit's strings are defaults the game can override: `hk.hold`, `hk.letGo`, `hk.whoWasWho`, `hk.won`, `hk.lost`, `hk.waitSecret`…).
- **The art and the theme:** `art.js`, the cover, the end art, the card back, the seat dressing (sheep, stones, a ship's oval), the palette as `--hk-*` variables, the sounds chosen from the shell's kit.
- **The table's dressing and anything that isn't seats:** Who Goes Boo?'s house, Thumbs' hand and life tiles.
- **The game's `CHOICE` flags.**

---

## 5. Migration plan

### First port: Mutiny

Mutiny is the cheapest and safest proof:
- It is the purest form: a deal, a ring, a yes/no vote, a secret action, a staged reveal, the end grid. No elimination, no hand, no board.
- The kit is mostly extracted *from* it (and Thumbs' table is a copy of it), so the port is moving code, not rewriting it.
- It has the strongest harness: a sim with privacy at six stages, seeded fairness, 1,200 bot games; 54 shot rows at two sizes and the TV.
- It shipped clean (pass 3: SHIP, no P0 or P1 left), so any change in a shot is the port's fault, not an open bug.

Do it in two builder sessions, each short:
1. **Engine + sim** (Sonnet builder): write `hidden.js` and `test/kits/hidden-sim.js`; rewrite Mutiny's engine on them (rules untouched); rewrite `test/mutiny-sim.js` on the templates. Plus the build changes (DIRS, `kits` in meta, `GameLoad` once per page).
2. **UI** (Sonnet builder): write `hidden-ui.js`, `hidden.css`, the kit strings, the scene and row helpers; move Mutiny's held card, seats, vote panel, reveal, record and end onto them.

**What must stay identical:**
- `node test/mutiny-sim.js`: green, and the **same printed numbers**. The fairness games are seeded, so the win rates must match to the percent; a changed number means the deal or a helper consumes `Math.random` in a different order. Same for the bot-game averages (4.0 legs, 6.9 proposals…).
- `view()`: for a fixed seeded game, `still(view)` for every player and the spectator at every stage, before and after, written to a scratch file and diffed: byte-identical, except fields the kit adds on purpose (listed in the port's commit).
- The shots: every `mu` row at 760, 650 and the TV, compared with the pre-port set (a pixel diff, or shot-sheet pairs side by side). A difference is either a bug or a listed, deliberate kit rule, and Nam sees the list.
- `node tools/build.mjs` copies `games/_kits/hidden/`, and the Worker bundle builds (`node test/server-smoke.mjs`).

### The order for the rest

1. **Thumbs Down**, only when it next needs a fix batch on the table, the reveal or the end: its seats and verdict are Mutiny's pattern already, so the port is small.
2. **Fleeced**: the grid layout and the narrator lines, both in the kit by then; port its end and reveal, keep the meadow dressing.
3. **Who Goes Boo?**: the held card, the end and the sim templates only. Its house, show beats and captions stay its own; there is no seat ring and no vote to port.

### Is porting the live games worth it?

**Port Mutiny, and only Mutiny, now.** Its port is how the kit is proven: extracting a kit without porting a real game produces an API nobody has run. For the other three, a port costs a builder session plus a QA re-check for games that already shipped clean, and saves nothing until they change. So: **new hidden-role games use the kit; the other live ones move only when a fix batch touches a kit-covered part anyway**, and the port is then part of that batch.

---

## 6. Cost estimate

**Today.** On 6 Dec a build agent ran 300–1,250 steps; a hidden-role game took two build phases, then three QA passes with a fix batch after each (all four games show 2–3 passes and 12–14 P0/P1 tickets). Roughly, per game: engine + sim 300–450 steps, UI + art + scenes 800–1,250, three fix batches of 150–300: **about 1,700–2,600 builder steps**, plus three QA passes.

**On the kit (estimate).**
- **Engine + sim, 150–250 steps.** About a quarter of each engine is skeleton (start, beats, act guard, leave, finish, view chrome), and about half of each sim is template (seats, privacy, bot loop, fairness, strings, length).
- **UI + art + scenes, 350–550 steps.** About 40% of each ui.js and css is the held card, seats, vote panel, reveal, end, rules and lobby, and that is where most of the screen iteration went. The scenes and rows are generated.
- **One fix batch of 100–200 steps.** About 60% of the past P1s are of kinds the kit prevents, so we expect two QA passes (pass 1, the ship check), not three.
- **Total: about 600–1,000 builder steps, 35–40% of today's.**

**Tokens fall more than steps.** Every step re-reads the context, so a session's cost grows faster than its length (COST.md). Builders that end at 120k context instead of 225k cost far less per step. Our estimate is **55–65% fewer tokens per new hidden-role game**, and one fewer Opus ship check in most cases.

**The one-time cost.** The kit and the Mutiny port take about 700–1,000 steps over two sessions, plus a shot comparison. That is about one game's worth. **It pays back on the first new hidden-role game, and every later one is profit.** Treat these as planning numbers: measure the first kit game's steps against this table (scratchpad `cost/analyse.py`) and correct them here.
