# Sure Thing

Game #8 on the roster (docs/ROSTER.md): the **quiz race**. A question goes up on the TV, everyone answers on their phone
at once, fast right answers score more, and the standings swing after every question. Built from the mechanics of
Trivial Pursuit, You Don't Know Jack and Kahoot!; every name, question, word and picture is ours. 2–12 players, about
8 minutes at the default settings (20 questions).

Phase 1 (this doc, the engine, the sim and the English question bank) is done. Phase 2 (the UI on the D11 skeleton, the
TV studio monitor, strings, a placeholder cover drawn in code, scenes and shot rows) is done; see "UI as built" below.

Files: engine `games/surething/engine.js` (state `s.qz`, options `s.qzOpts`, room memory `s.qzSeen`, global
`window.SureThing`), questions `games/surething/questions.en.js` (`window.SureThingQ.en`), sim `test/surething-sim.js`,
meta `games/surething/meta.js`, strings `games/surething/strings.js`, screens `games/surething/ui.js` +
`surething.css`, cover `art/surething/make_surething.py` (SVG → `cover.webp` via headless Edge), scenes
`test/scenes/surething.js` (recording scene `surethingrec`), shot rows `test/rows/surething.mjs` (files `qz…`; run with
`ONLY='^qz'`, since ONLY filters file names).
The `qz` prefix is the internal id (state, and later CSS classes, scene and row ids), like Zingers' `cg`.

## Name

| Option | Why | Against |
|---|---|---|
| **Sure Thing** (pick) | The title *is* the twist: the token you bet when you're sure. It is also a line a 1960s quiz host would say ("Is that a sure thing?"). Two short words, like Boom Brew and Odd One Out. | Says "bet" more than "quiz"; the cover and the blurb carry the quiz. |
| Quizzarama | Pure retro TV, says quiz at once. | Says nothing about our twist; "-arama" names are common on small quiz apps. |
| Prime Time | The TV slot everyone knows; a show, not a test. | Generic; nothing about the quiz or the twist. |

## Research: what makes a quiz a party and not an exam

Sources: the originals and their best descendants (Trivial Pursuit 1981, You Don't Know Jack 1995, Kahoot! 2013, the
Jackbox trivia games, pub quizzes, TV quiz shows from the 1960s to Millionaire), their rules pages and player reviews.

**Why it's fun, not a test**
- **Everyone answers every question.** Trivial Pursuit's turn-taking leaves five people watching one. Kahoot! and the
  Jackbox games made the quiz simultaneous: nobody waits, and a phone in every hand is exactly that. We copy it.
- **Speed is a second skill.** Knowing isn't enough; knowing *fast* is. It lets a quick guesser beat a slow expert on
  one question and keeps every question tense. Kahoot!'s documented formula is a straight line from full points at
  once down to half at the buzzer; we use the same shape (1000 → 500), so a right answer always beats a wrong one.
- **Bets turn knowledge into nerve.** You Don't Know Jack charges you for wrong answers; TV shows double up at the end
  (the last-round wager). Risk makes people talk: "you doubled on *opera*?". Our twist sits here.
- **Mixed categories, rising difficulty.** Everybody has a category they own; a run of easy ones up front gets everyone
  on the board before it gets hard. A good quiz is mostly "I know this!" and only sometimes "nobody knows this".
- **The reveal is the show.** The answer lands, then who picked what (the room laughs at the one person on D), then the
  points, then the leaderboard swings. Kahoot! shows the standings after every question; the swing is the drama.
- **Streaks feel great.** Kahoot!'s answer streak (a bonus for consecutive right answers, capped) is cheap and readable.
- **What players complain about:** obscure or dated questions, US-only trivia at a European table, wrong "facts",
  reading long questions against the clock, one runaway expert, and dead time while one slow person answers.
  Answers: a vetted international bank with stable facts; a read beat before the options; capped bonuses and scarce
  bets; the question closes the moment the last phone locks in.

**Pacing** (per question, measured in the sim)
- **Read** 3–6 s by question length (the Final 1.5 s more): the question alone, no options, so everybody reads it before
  the race starts and nobody wins by skimming. Phones are never dead here: this is when you bet (rule 0: agency).
- **Ask** 15 s (10 / 15 / 20): the four options; ends early when the last phone locks in (+0.9 s beat so the last tick
  shows, NAM-NGU §5b).
- **Reveal** 7 s: the right answer at 0.9 s, the points at 2.3 s, the standings swing at 3.9 s.
- **Board** 6.5 s after every 5th question: the round's standings, then the next round.
- Default 20 questions in 4 rounds: the sim (people-like answer times, the slowest phone closing each question) says
  7.8–8.6 minutes at 4–12 players. Real tables run a little longer. 10 questions is a 4-minute warm-up; 25 is ~10 and
  30 is ~12 (the long games).

**Fairness with phone latency**
- Answers are timed on the **server**, from the moment the options opened to the moment the answer arrived (the room's
  Durable Object is the one clock; phones' clocks are never trusted as absolute times).
- A phone on a slow link sees the options late and its answer arrives late. To be fair to it, the phone sends its own
  elapsed time (from the moment it drew the options) as `ms`; the engine takes **max(ms, server time − 600 ms)**. So a
  laggy phone wins back up to 600 ms, and a cheating phone can never be more than 600 ms faster than the server saw.
  Claiming to be slower only costs points. Bots use the same field to answer at their planned time.
- A **grace window** of 600 ms after the visible clock hits zero still accepts answers already in flight; they score
  as answered at the buzzer (500).
- Points are rounded to 10 and the slope is gentle (500 points over 15 s, 33 points a second), so a few dozen ms of
  jitter is worth a point or two, never a place.

**How the TV makes it a show**
- One big question card, then four big lettered answers: the TV is the studio screen everyone looks at, the phones are
  the contestants' desks (the phone shows the options too: no looking up and down).
- The players sit in a row like contestants at their desks: a face lights up when it locks in, a star shows over the
  ones who bet. During the reveal each face drops onto the answer it picked: the room sees who fell for D.
- The standings swing on screen (rows slide, never jump; NAM-NGU §7), the leader wears the crown, a burnt Sure Thing
  gets the sad trombone.
- The clock plate at the bottom centre says what happens at zero and who is in ("Answers lock · 5/8 in").

## Rules as built
- 2–12 players. N questions (10 / 15 / **20** / 25 / 30; 25–30 is the long game), in rounds of 5; answer clock 10 / **15** / 20 s.
- **Every question:** the category and the question appear (read, 3–6 s). Then the four options (A–D); everyone taps
  one, once, no changing. A right answer scores **1000 at once down to 500 at the buzzer** by answer time, rounded to 10.
  Wrong or no answer: 0.
- **Streak:** the 2nd right answer in a row +100, the 3rd +200, the 4th and later +300 (a flat bonus, never doubled).
  A miss resets it.
- **The Final** (the last question) doubles everything, Sure Thing included. It is always a level-2 question, so it is
  decided on nerve, not on obscurity.
- **The plan:** categories go round all ten before any comes twice, never the same twice in a row; difficulty climbs from
  level 1 to 3 across the game with a little mix. A room never sees a question twice until it has used the whole bank
  (474 questions: 23 games of 20), then the room's memory starts over.
- Options are shuffled, except when all four start with a number (years, counts): then low to high, like every quiz show.
- Most points wins; ties share first place. Scores can go negative (only a burnt Sure Thing costs points).
- A player who leaves keeps their score on the board and is not waited for; an answer they gave before leaving counts; an
  armed token is not spent. Under 2 players left ends the game. The host can end early.

**Lite cuts** (what we leave out of the hits, on purpose)
- No board, wedges or dice (Trivial Pursuit): the race replaces the board.
- No buzz-in where only the fastest may answer: everyone answers every question.
- No typed answers (fuzzy matching, arguments): four options, one tap.
- No lifelines (50/50, ask the audience), no per-question "double points" picker, no team mode.
- No picture or sound questions in v1 (the data format can grow a field later).

## The twist: Sure Thing ⭐
Each player has **one Sure Thing token for every 5 questions, for the whole show** (N/5: 4 in the default game of 20),
spendable whenever they like, even all in round 1. While the question is up and the options are still hidden, you may
arm one: **"⭐ Sure Thing"**. If you then answer right, your points are **doubled**; if you
answer wrong (or not at all), you **lose 1000** (2000 on the Final).

- **You bet on the question alone, before you see the options.** That is the nerve: "Capital of Slovenia… I *think* I
  know that." The options may then make you doubt.
- **The bet is public.** A star lights over your face on the TV the moment you arm it. The room sees who is confident
  and heckles; the reveal pays off the heckling.
- **Scarce, so it's a decision.** Four tokens in 20 questions: save one for your category, spend one to catch up, keep one
  for the Final (where a right Sure Thing is worth up to 4000: the last-place player can still steal the night).
- **Why this twist and not the others:** stealing points creates a victim but needs a target pick and a new phase;
  "last place picks the category" is fair but quiet. The bet uses time that already exists (the read beat), adds one
  toggle, and makes every reveal a little story. Maths: right with a Sure Thing gains your answer's points again
  (~750), wrong costs 1000, so it pays only above ~57% confidence: exactly "when you're sure".
- In the sim, bots spend almost all their tokens, 85–90% of their bets land, and someone gets burnt in 9 of 10 games;
  the lead changes about 5 times a game, about 1 game in 4 on the Final.

## Theme
**"Sure Thing!": a Saturday-night TV quiz show, live from Studio 4, around 1968.** The TV is the studio monitor, the
phones are the contestants' desks, the room is the studio audience. The host is a voice, not a picture: short quips in
the string table on the banners ("Is that a sure thing?", "Ooh, bold.", "Nobody? Nobody."), so the show has a personality
without another character on the covers next to Zingers' cabaret host. The Sure Thing token is a cream star chip; the
show's furniture is the wood-cabinet TV set, the rounded screen, the studio clock, the applause sign.

Retro TV fits the genre (quiz shows *are* television) and gives us a look no other game on the roster has: Zingers is
Paris 1890s, Odd One Out Venice, Palette a white studio. Considered and dropped: a pub quiz (warm, but brown and quiet,
and it is a test with beer), a game-show neon look (glow is the first AI tell we ban).

## Art direction
- **Mood:** bright, cheeky, a live broadcast.
- **Style reference:** 1960s–70s television title cards and mid-century cut-paper illustration (the UPA-era limited-
  animation backgrounds): flat cut shapes with slightly uneven edges, screen-print colour, a halftone dot texture in a few
  places, rounded-rectangle CRT screens as the framing device. Type is drawn in code (a chunky rounded slab for the show
  name and the answer letters), never in the art.
- **Palette (4 inks):** studio teal `#1F6E6E`, tangerine `#EE8A2A`, warm cream `#F3E9D2`, chocolate ink `#2A1C14`.
  The four answer tiles are UI, drawn in CSS from tints of these plus one avocado `#8C9A3E` (A tangerine, B teal,
  C avocado, D cream with an ink border) and always carry their letter, so colour is never the only cue. Right = teal
  check, wrong = the shell's `--red`. Avoid violet and hot pink (magenta keying, ART-RECIPE).
- **Light:** none modelled. Flat colour; at most one hard-edged offset shadow (the cut-paper look). No glow, no scanline
  haze, no CRT bloom, no lens flare.
- **Empty space:** half of every frame or more is one flat field. The TV background is a teal studio wall with one
  tangerine curve and a calm empty centre for the question card; the phone background is plain cream with a faint dot
  texture at one edge.
- **Cover's single subject:** a 1960s wood-cabinet TV set on thin splayed legs, turned three-quarters, off-centre to the
  right, rabbit-ear antenna; its rounded screen is a flat tangerine field holding one big cream star (the Sure Thing). The
  rest is a teal field. No people, no text.
- **Pieces** (one sheet, transparent): the star token (armed / spent), the TV set, a studio clock, an applause sign
  (blank: the word is drawn in code), a crown, a small trophy. The answer tiles are CSS. Category
  icons stay standard emoji (shell rule: emoji read fastest), with the possible later upgrade to 10 cut-paper icons.
- **Prompt blocks:** STYLE = "1960s television title-card illustration, flat cut-paper shapes with slightly uneven edges,
  screen-print colour, a little halftone dot texture, chunky simple forms, palette only studio teal, tangerine, warm cream
  and chocolate-brown ink" + RESTRAINT + WACKY (for the TV set's slight exaggeration: big rounded screen, thin legs) +
  MAGENTA for piece sheets. Style sheet first (the TV set in 3 angles plus swatches), per ART-RECIPE.

## Screens (on the D11 skeleton)
Phone zones top to bottom: header (shell) · status line · table · my zone · button row [💬 reactions][primary][secondary].

| Stage | Status line | Table | My zone | Button row (clock per D12) |
|---|---|---|---|---|
| intro | "Round 1 of 5" | the show card (cover art) | my tokens ★★★★★ | [💬][wait slot "The show starts"] (no chip: a 3 s moment) |
| read | "Q 7/25 · 🎨 Art & Books" (+ "FINAL · double points") | the question card; below it the four answer tiles as empty frames (static geometry: they fill in place) | tokens, streak 🔥, score + place | [💬][**⭐ Sure thing** toggle][—]. Chip "Answers open · 3s" on the toggle when I hold a token (it is the thing zero acts on: arming locks), else on the wait slot "Read the question" |
| ask | same | question card + four big A–D tiles (one tap: big separate targets, NAM-NGU §5a). My pick stays lit, the rest dim | ⭐ armed shows on my score | [💬][wait slot "Pick an answer" → "Locked in · 5/8"], chip "Answers lock · 12s" on the wait slot (same key before and after, so nothing restarts) |
| reveal | "Q 7/25 · the answer" | the right tile lights teal ✓, mine red if wrong; face dots on each tile (who picked it); "fastest 1.4 s" on the fastest face | "+1,240" flies from my tile to my score; streak; ⭐ won/burnt | [💬][wait slot with my line "+1,240 · 3rd ↑2"]. No chip: a short reveal plays and moves on (§0) |
| board | "Round 2 done" | standings, rows slide into place, ↑↓ per player, crown on first | — | [💬][wait slot "Round 3 starts"] chip on it |
| end | shell end screen | final standings, highlights (most right, fastest, best streak, best Sure Thing, burnt), the question-by-question score chart | | shell end buttons |

TV (no taps, no private info): status line; the question card top centre; the 2×2 answer grid under it (options appear in
place after the read); the contestants' row along the bottom (2 rows of 6 at 12): face, name, score, a ✓ when locked in,
⭐ when armed (during read and ask), 🔥 on a streak of 3+; the standings swing in the same row order at the reveal's
`boardAt`; the clock plate at the bottom centre: "Answers open", "Answers lock · 5/8 in", "Next round starts". At the
reveal each face drops onto the tile it picked, then points pop over the faces.

**Juice ladder** (NAM-NGU §0b): lock in = `knock` (every move) · right = ding + float · wrong = soft `nope` ·
arming a Sure Thing = token clink and the star pops over the face (everyone sees it) · Sure Thing lands = level 2
("SURE THING!" splash, coins to the score) · Sure Thing burnt = level 2 on the victim (red edge, buzz, sad trombone,
"−1,000" slams), everyone else a nudge · a lead change = level 1 and the crown slides · the Final won with a Sure Thing
that flips first place = level 3. The new sounds (ding, buzzer, trombone, clink, applause) go into the shell sound kit.

## Clocks (D12)
The engine gives the UI: `ms` / `msTotal` (the stage clock, for read / board / beats), and while answering `msAnswer` /
`askMs` (the **visible** window: the 600 ms grace is never shown, so the chip hits "0s" while late packets still count).
Labels at zero: read "Answers open", ask "Answers lock", board "Round n starts". Reveal and intro carry no chip.

## Strings plan (D13)
- `games/surething/strings.js` (made in the UI phase, on the shell's `I18N.add('surething', {...})`): name, blurb,
  rules sheet, status lines ("Q {i}/{n} · {cat}", "Final · double points"), buttons (Sure thing, Locked in), wait-slot
  lines, clock labels ("Answers open", "Answers lock", "Round {n} starts"), result lines ("+{pts}", "{place} ↑{n}"),
  highlights, host quips (several per moment, picked at random), plurals via `one` / `other` ("{n} Sure Thing left").
- **Content per language** lives in `questions.<lang>.js`. The English file is the master: id, category, difficulty,
  question, right answer, three wrong. A translation (`questions.sv.js` …) has the **same ids** as `[id, question, right,
  wrong, wrong, wrong]` with the options in the same order, plus its own category names; category, difficulty and the
  right answer's position live only in the master. The engine works on ids and the option order (`view.q.id`,
  `view.q.order`); the UI draws the text from `SureThingQ[lang][id]`, falling back to English. `view.q.text` / `q.opts`
  carry the English for now.
- The engine's own `log` lines and error strings are English like the other engines; the UI draws from `events` and the
  view, never from `log`.

## Bots
Bots plan each question when it opens, from the question's difficulty and a per-bot skill (±12%, drawn per game):
- **Do they know it?** 86% / 64% / 42% at levels 1 / 2 / 3 (± skill); if not, they guess one of the four. Measured over
  120 games: right 89% / 74% / 58%.
- **How fast?** Reading the options plus thinking: about 3–5 s when they know, 3.5 s to 60% of the clock when they guess,
  never under 1.6 s or within 0.4 s of the buzzer. Measured: 5.0 / 6.4 / 7.7 s on average.
- **Sure Thing:** mostly when they know (more often on harder questions), now and then out of overconfidence (12% of
  the questions they don't know), and they spend leftover tokens before the end. 85–90% of bot bets land.
- They send the planned time as `msg.ms`, so the server's bot loop (which acts 1.5 s after a question opens) does not
  make them unrealistically fast. During read, `needed()` lists token holders who haven't decided, only so the server
  gives bots and away players their turn; the read clock always runs out on its own and the UI must not show "waiting
  for" there.

## QA
- `node test/surething-sim.js`: all green, stable over repeated runs. Covers the bank (474 rows: ids, four distinct
  options, lengths, wording, per-category and per-level counts), seats 2–12, options, the plan, no repeats across 18
  games in one room and a clean reset after, read / ask / reveal, arming and disarming, answer timing (server time,
  the 600 ms credit cap, slower claims, the grace window, bad input), every scoring rule (speed, streaks, Sure Thing,
  the Final, negatives, timeouts), rounds and boards, numeric option order, leavers, the host, reserved message types,
  the beat, no leaks in the view, bot accuracy and speed, 440 bot games at 2–12 players with dozers and leavers (all
  end, every point accounted for), and the game length.

## Question bank
474 questions, English, UK spelling, typographic quotes. Per category (levels 1 / 2 / 3):

| Category | Count | 1 / 2 / 3 |
|---|---|---|
| 🌍 Geography | 47 | 18 / 19 / 10 |
| 🏛️ History | 46 | 15 / 19 / 12 |
| 🔬 Science | 46 | 14 / 22 / 10 |
| 🦔 Nature | 46 | 18 / 17 / 11 |
| 🍝 Food & Drink | 46 | 18 / 18 / 10 |
| ⚽ Sport & Games | 46 | 17 / 21 / 8 |
| 🎨 Art & Books | 48 | 14 / 26 / 8 |
| 🎷 Music | 48 | 13 / 23 / 12 |
| 🎬 Film & TV | 53 | 22 / 23 / 8 |
| 🔤 Words | 48 | 16 / 22 / 10 |

Written for a European party: European capitals, rivers and islands; European history from Rome to the euro; European
art, books, composers and pop; football, tennis, cycling, snooker and darts rather than American sports; films known
everywhere. No US-only and no Vietnam-specific trivia. Every fact is a stable one (no "current", "latest", tallest,
most-medals or most-populous questions; disputed facts like the longest river are left out). Each was checked while
writing, and doubtful ones were dropped or reworded (e.g. "only marsupial in Europe", a chestnut-flour polenta
distractor, a double bass that can also be plucked). Level 3 is thinner in Film & TV, Sport and Art: the next content
pass should add 5 hard questions to each.

QA pass 1 fixes (admin/qa/surething-pass1.md, batch E): sci22 (a second right answer), mus36 (gave the answer away,
now level 2), art17 / mus18 / mus41 (the nationality ruled out the distractors), sci20 ("3,000,000" so the numeric sort
works), wor10 "Stingy", wor26 "comes from", nat35 "Moose (elk)", levels for scr46 / food35 / mus47, mus48 singers only,
hist23 "Caesar's Wall", spo46 "St Moritz". Five European film and TV rows were added (scr49–scr53: Money Heist,
Amélie, Life Is Beautiful, Good Bye Lenin!, Dogme 95).

## UI as built (phase 2)
The open questions were settled with the most player-friendly choice:
1. **Registration:** `meta.js` is in place (cap 12; the shell's seat caps come from meta). `'surething'` was added to
   `games/registry.js` LIST locally only; the lead commits shared files (registry, `server/src/games.gen.js`).
2. **`ms` is sent** with every answer: `performance.now()` since the phone first drew the options for that question.
3. **Bets are public when armed:** the star sits on the player's face (phone strip) and desk (TV) from the moment they
   arm it, during read and ask; it turns teal when it lands and red when burnt. Copying a confident player is part of
   the drama.
4. **Default 20 questions** (~8 min measured at 4–12 players); 25 and 30 are the long games. The lobby line says
   "{n} questions · about {m} min · {k} Sure Things each" (tokens scale with length: 4 at 20).
5. **Host is a text voice**, no character: a banner on the TV, the phone's reveal wait slot, the intro card and the
   board title. Several quips per moment in strings.js (`host.*`, `|`-separated), picked per question with a
   deterministic seed so phone and TV agree.
6. **Category names live in strings.js** (`cat.<id>`); `questions.en.js` CATS keeps only id and icon. The view gives
   `q.cat` (id) and `q.icon`.
7. **Translations:** not started; the UI reads `SureThingQ[lang][id]` with an English fallback, so a language can be
   added without UI work.
8. **Answer time on the fastest only:** ⚡ on their face on the phone, ⚡ + the time on the TV.

Other choices:
- Tiles keep their colours through the reveal; the right one gets a ✓ ring, my wrong pick a red ✗, the rest dim. Tiles
  are always buttons (disabled when not tappable) so the geometry never shifts between read, ask and reveal.
- No "waiting for" during read: holders of a token see the Sure thing toggle wearing the "Answers open" chip; others
  the wait slot "Read the question" with the chip.
- "Pick an answer" wears the chip red and widened in the last 5 s ("Answers lock · 3s"); after the tap it becomes
  "Locked in · n/m" with the same chip, so nothing restarts.
- Round-1 gains are hidden on the board (they equal the totals), and place arrows are hidden when everyone started
  level. Zero point pills are not shown on the TV desks.
- The engine snapshots scores at the start of each round (`g.rb`, given per player as `rb`) so the board can show the
  round's gains.
- Negative numbers use a real minus (−1,000).
- QA pass 1 (batches A–D, F #28): the bet is said on the intro card, on question 1's empty frames and in the armed
  pill ("×2 or −1,000", "×2 or −2,000" on the Final); the rules sheet says the tokens are for the whole show. Tiles have
  three states on every tile (live; dimmed or off = one grey-tan; mine = lifted with a cream-and-ink double ring). At
  the reveal the faces strip keeps only the stars. The TV bet star is a big chip; a landed or burnt Sure Thing names
  the player in the host's line and hits their desk (flash, slammed points, shake for a burn). One Final tag ("Final
  ×2"). The board after round 1 opens on the standings; the end fills the phone and says the moment that decided it.
  The question card is a rounded CRT screen in a cream bezel, tiles carry a halftone corner, "Everyone's in!" is the
  applause sign.
- **The read clock** (3–6 s) would be red from its first frame under the shell's last-5-s rule; surething.css keeps it
  gold while reading. The shell would need a short-stage option (e.g. `A.clock({ urgentAt: 1500 })` and the ticker
  reading it from a data attribute) for the chip to turn red only in the read's last 1.5 s.
- **Sounds:** the shell kit has no ding, buzzer, trombone, clink or applause yet; the UI uses the existing sounds
  (knock, nope, coin, gong and the like). Add the new ones to the kit later and swap them in `events()`.
- **Art:** the cover is a code-drawn placeholder (the cabinet TV with a cream star on a tangerine screen, teal field,
  halftone patch, cut-paper edge filter). The phone and TV backgrounds are CSS (cream with halftone; teal studio wall
  with one tangerine arc and halftone). No piece sheet yet: the star, crown and TV set are inline SVG in ui.js.

## Open questions (phase 1, now settled above)
1. **Registration touches shared files** (not done here, by the brief): `games/surething/meta.js` (id `surething`,
   global `SureThing`, ui `SureThingUI`, prefix `qz`, state `qz`, opts `qzOpts`, players [2, 12], cap 12, scripts
   `questions.en.js`, `engine.js`, `strings.js`, `ui.js`), its id in `games/registry.js` and `tools/build.mjs`, and
   **`games/brew/engine.js` `claim()`'s seat table needs `surething: 12`** (today it caps unknown games at 8; the sim
   seats the table directly for that reason).
2. **The phone must send `ms`** with each answer: `performance.now()` since it drew the options. Without it the engine
   falls back to server time (fair, just no lag credit).
3. **Public bets:** the star shows on the TV the moment someone arms it (and disarming shows too). That is the drama we
   want, but it lets people copy a confident player. Keep public (recommended), or reveal the stars only when the
   options open?
4. **Default length:** settled: 20 questions (~8 min), 25 and 30 as the long games.
5. **Host:** a text-only host voice (recommended) or a host character? A character would be the second host face on the
   front page after Zingers.
6. **Category names** live in the question files (content); the shell may want them in strings.js instead.
7. **Translations:** which language first? The format is ready; 474 questions is a real translation job, and some
   Words questions (anagrams, English plurals) need a local replacement rather than a translation.
8. Show the answer time on the reveal ("1.4 s" on the fastest face only, recommended) or for everyone?
