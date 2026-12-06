# Pass the Pencil (`pencil`)

Game #5 on the roster (docs/ROSTER.md): the drawing telephone chain. 3–10 players, about 10–15 minutes. Everyone writes
something to draw; the sketchbooks go round, alternating draw → guess → draw; then each book comes home and its owner shows
it to the room, page by page. **Our twist: dares.** Some drawings come with a handicap (one line only, five strokes, upside
down, blind…), shown only to the drawer and revealed to the room with the drawing.

Phase 1 (6 Dec 2026): research, this doc, engine, sim. No UI yet (the shared skeleton is being rebuilt).
Files: engine `games/pencil/engine.js` (state `s.pn`, options `s.pnOpts`, global `window.Pencil`), content
`games/pencil/prompts.en.js` (`window.PencilPrompts`), bot doodles `games/pencil/doodles.js` (`window.PencilDoodles`),
strings `games/pencil/strings.js`, sim `test/pencil-sim.js`.

## Name
| Option | Why | Against |
|---|---|---|
| **Pass the Pencil** (pick) | Says the whole game in three words: a pencil, passed round. Party-plain, easy to say across a room, works as a verb ("let's play Pass the Pencil"). The cover is its name: one pencil. | Common phrase; a trademark search before launch. |
| Scribble Chain | Says drawing + chain. | "Chain" sounds like chain letters; less warm. |
| Doodle Relay | Light and sporty. | "Relay" suggests a race, which this isn't. |

id `pencil`; internal prefix `pn` (state `s.pn`, options `s.pnOpts`, CSS and scene ids `pn…` in the UI phase).

## Research

### The originals and what makes them fun
- **Telephone Pictionary** (parlour game, also "Eat Poop You Cat"): a stack of paper per player; write a sentence, pass, draw
  it, fold the sentence away, pass, describe the drawing, fold… then unfold and read every stack aloud. All the mechanics
  are here; the rest is packaging.
- **Telestrations** (2009, a boxed edition): spiral dry-erase sketchbooks, one per player, a sand timer (60 s), everyone
  works at once and passes to the same neighbour. The owner draws their own word first; the book ends on a guess. The
  reveal is the owner flipping their own book and reading it aloud: the owner is the narrator. An optional scoring variant
  hands out points for favourite sketches and guesses.
- **Gartic Phone** (2020, browser): the online version that blew up during lockdown. Host controls, many modes (speed,
  animation, secret/blind, knock-off…), a full drawing kit (pens, sizes, fill, shapes, undo). Its reveal is the high point:
  each book replays page by page, **drawings redraw stroke by stroke**, the host clicks through.
- **Drawful** (Jackbox, 2014): drawing on phones with a finger, deliberately limited tools (two colours, one brush), so
  everyone draws equally badly. The TV is the stage.

What the fun is made of:
1. **Drift.** The joy is the distance between page 1 and the last page, and finding the exact page where it went wrong.
2. **Bad drawing is the point.** Nobody can draw a "tax return" in a minute; the laugh is in the attempt. Limits (time,
   tools) make everyone equal; Drawful proves it on phones.
3. **The reveal is a story told to the room.** Telestrations makes the owner read their book aloud; Gartic replays it
   stroke by stroke. Everybody watches the same page at the same moment and reacts together.
4. **No losers, all at once.** Everybody works every step, nobody waits for a turn, nobody is eliminated.
5. **Your own idea comes home ruined.** Ownership of the book makes the reveal personal.

### What players complain about
- **"I can't draw."** Skilled drawers dominate scoring variants; shy players freeze. (Our answer: no score for skill; dares
  handicap everyone; stars go to funny pages, not good art.)
- **Waiting on the slowest player.** Online lobbies stall on one person. (Our answer: clocks on every step; at zero your
  page goes in as it is, from the phone's draft.)
- **Losing a drawing at the timer.** Gartic auto-sends; ad-hoc clones lose the work. (Our answer: drafts.)
- **Blank page paralysis on the first prompt.** (Our answer: three ideas to tap, or write your own.)
- **The reveal drags at big tables** (Gartic with 10+ players). (Our answer: chain length capped, a short option, the owner
  presses Next, the clock turns pages by itself, wildest books last so the energy builds.)
- **Writing words in the drawing.** A social rule, not an engine one; the rules sheet says it; the room polices it.
- **Trolls and NSFW drawings** in public lobbies. Our rooms are private parties; the host can end the game.
- **Small tables are thin** (3–4 players give short chains in every version). We accept 3-page books there (see open questions).

### Drawing on a phone (390 px wide, a finger)
- **Canvas:** square, full width less 16 px margins: about 358 × 358 CSS px. Square reads well on the TV too and keeps the
  ink format simple. Draw at `devicePixelRatio`, `touch-action: none` on the canvas (no page scroll or zoom while
  drawing), Pointer Events with `getCoalescedEvents()` for smooth lines; one pointer at a time (a second finger is ignored,
  so a resting palm doesn't scribble).
- **Budget at 390 × 650:** header 48 + status 32 + the prompt slip 44 + canvas 358 + tool strip 44 + button row 76 =
  602, plus gaps: it fits. The canvas is the zone that gives way (`min(width − 32, what's left)`), never the buttons.
- **Brushes:** 4 sizes (fine, medium, bold, fat = 4 / 9 / 18 / 40 grid units ≈ 3 / 6 / 13 / 28 CSS px). Fingers are
  wide: the fine one is for faces, the fat one replaces a fill bucket.
- **Colours:** 7 + eraser. More swatches would be too small to hit (each ≥ 36 px), and Drawful shows fewer is fine.
- **Undo** is essential (a slipped finger), as a button in the row (the thumb zone), many levels. No redo, no "clear all"
  button to hit by accident (undo repeatedly, or a long-press on Undo clears).
- **No** fill bucket, shapes, text tool, layers or colour picker: each costs screen and time, and they reward skill.
- **Time:** 60 s to draw by default (45 / 60 / 90), 30 s to guess (20 / 30 / 45), the first prompt 45 s. A minute is
  Telestrations' sand timer, and enough for a finger sketch.
- **Simplify before sending:** drop points closer than ~2 grid units, then Douglas–Peucker (tolerance ~1 unit). A busy
  minute of finger drawing is typically 1–3 KB in our format.

### How the big screen presents the reveal
- **One book at a time, one page at a time,** the whole room on the same page. A two-page spread: the left page is the
  step before, the right page the step that answered it, so every pair (prompt → drawing, drawing → guess) is a joke
  with its set-up next to it.
- **Drawings replay stroke by stroke** (our stroke data makes this free): ~2.5 s per drawing, then hold. This is what
  makes Gartic's reveal: you watch the drawer's thinking.
- **The owner presents:** their phone has Next (Telestrations' "read your book aloud"); the clock turns pages for a
  bot's or an absent owner's book.
- **Dare stamps slam on** the drawing as it lands ("ONE LINE"), the room's excuse for the drawer.
- **The summary:** page 1 and the last page side by side ("From … to …"); **Full circle!** when they match.
- **Stars fly** to the pages when the book closes.
- **Build up:** books go from the closest chain to the wildest, so the night ends on the biggest laugh (NAM-NGU §5c).

## Rules as built
- **3–10 players**, seated in seat order (the seats matter: you always receive from the seat before you). n sketchbooks,
  one per player. Every step everyone works on one book at once; then all books move one seat on.
- **Step 0, write:** each owner writes a prompt in their own book (max 60 characters), or taps one of **3 ideas** (all
  different across the table, flagged 🎲).
- **Odd steps, draw** what you were handed. **Even steps, guess** what the drawing shows. You see only the page before
  yours: never the prompt, the author or the dare.
- **Chain length L** is odd, so every book ends on a guess: L = n for odd n, n − 1 for even n, at least 3 (3–4 players: 3
  pages; 5–6: 5; 7–8: 7; 9–10: 9). **Short** caps it at 5. L ≤ n: nobody ever touches the same book twice.
- **Clocks:** write 45 s (40 / 45 / 60, tied to the guess setting), draw 60 s, guess 30 s; the books' pass (1.2 s) is added to
  each later step's clock. Everyone done → a 0.9 s beat (the last ✓ shows) → the pass.
- **At zero:** your draft goes in as it is (marked "pencils down"); with no draft, the **pencil fairy** fills the page (a
  bot doodle, a bot guess, or a stock prompt; marked, and it can't win stars). Chains never break.
- **Dares (the twist, below)** on some drawing steps.
- **The reveal:** books go from the closest chain (the last guess nearest the first prompt) to the wildest; books the fairy
  filled a lot go early. Each book: a title card (2.6 s), every page (text 4.5 s, drawing 7 s), the summary (6.5 s). The
  owner's phone has **Next** (at most one page per 1.2 s); for a bot's or a leaver's book, the host's. Nobody is needed: the
  clock turns the pages.
- **Stars:** while a book is open, everyone may give **one ⭐** to one revealed page that isn't their own and isn't the
  fairy's (change it or take it back until the book closes). Bots give theirs when the book closes. **Each star is a
  point.** Counts show on the summary page; stars land when the book closes.
- **The end:** most stars wins; ties share. The album: every book in reveal order with its stars; **best drawing**, **best
  guess**, **full circles**.
- **Leaving:** the seat stays; the fairy does the leaver's pages at once (nobody waits). Fewer than two left ends the game.
  The host can end early (the album shows what was made).

### Lite cuts (what we leave out)
- No owner-draws-first step (Telestrations), no scoring for correct guesses, no modes menu (Gartic's dozen modes become one
  twist with three settings).
- No fill bucket, shapes, text, layers, colour picker, redo. No "undo Done": a sent page is final.
- No audience, no custom prompt packs, no album download or GIF (later), no moderation beyond the host's end button.

## The twist: Dares
Some drawing steps come with a **dare**, a handicap printed on the drawer's slip like a red stamp. The guesser doesn't see
it; the room sees it at the reveal, stamped on the drawing.

| Dare | On the slip | Enforced by |
|---|---|---|
| `oneline` | One line: your finger never lifts | phone (one stroke) + engine (keeps the first ink stroke) |
| `five` | Five strokes, no more | phone (counter) + engine (first five) |
| `mono` | Graphite only | phone (no swatches) + engine (recolours) |
| `fat` | Fattest brush only | phone + engine (rebrushes) |
| `tiny` | Tiny: stay inside the box | phone (a dashed box) + engine (clamps to the middle third) |
| `upside` | Draw it upside down | the engine turns the drawing the right way up for the guesser |
| `blind` | Blind: the ink fades as you draw | phone (ink fades ~0.6 s after each stroke; the drawing is kept) |
| `lefty` | Use your other hand | the honour system (the room watches) |

The engine never refuses a dared drawing: it coerces it, so a timeout or a cheeky client still lands something sensible.

Settings: **Off**, **Some** (default: about a third of the books in each drawing round, never the first drawing of a book
when more follow, spread so nobody gets many more than anyone else, never the same dare twice running for a player),
**Every drawing**.

Why it works at a party:
- **It answers "I can't draw".** The good drawer gets "one line" and is as bad as everyone; the bad drawer has an excuse.
- **It doubles the reveal's punchline.** A drawing gets a laugh, then the stamp lands ("BLIND") and gets a second one.
- **It's one line of text,** no new phase, no new screen, no rules to learn beyond "do what the slip says".
- **It's honest drift.** The guesser doesn't know, so the chain wanders further for a reason the room only learns at the end.

## Theme
A **sketchbook passed round a café table**. Each player owns a small spiral-bound sketchbook (cover in their seat colour,
drawn in CSS). Pages are cream cartridge paper; the prompt you were handed is a torn slip taped above your page; a sent page
slides away to the next seat. The **pencil fairy** is the game's one character: a stubby pencil with paper wings who fills the
pages nobody finished (in the reveal: "the pencil fairy did this one"). The reveal is the owner opening their book for the
room.

## Art direction
- **Mood (three words):** scrappy, warm, mischievous.
- **Style reference:** a working artist's sketchbook in the reportage / urban-sketching tradition: graphite pencil and blue
  ballpoint on cream cartridge paper, loose confident lines, hatching for shade, a red coloured pencil for the one accent.
  Visible pencil grain and the odd smudge; lines that overshoot their corners.
- **Palette:** cream paper `#F3ECDA`, graphite `#45464A`, ballpoint blue `#2C4FA0`, red pencil `#C2412F`; the faint ruling
  blue `#BFD2E8` only for paper lines in CSS.
- **Light:** none. Flat paper; shade only as pencil hatching. No glow, no shadows beyond a flat paper edge.
- **Empty space:** a lot: at least 60 % of every frame is bare paper. The players' drawings are the real art; the frame
  stays quiet so a finger doodle never competes with a painted background.
- **Cover's single subject:** one red pencil, stubby and chewed, lying on a diagonal across a cream page, off-centre to the
  left; from its tip a looping blue ballpoint line runs to the right and turns into a small wobbly doodle of a cat. Nothing
  else on the page.
- **Pieces (one sheet, 4 × 2, after a style sheet):** the pencil fairy ×3 (sending a page, shrugging, crowned for the
  winner), a hand-drawn star, a dare stamp frame (an empty red rubber-stamp rectangle; the words are drawn in code), and
  dare icons drawn as pencil marks (a single looping line, a hand, a crossed eye, a tiny box, a flip arrow).
- **Drawn in code:** paper, ruling, spiral binding, tape, the book covers, stamps' text, the page turn. The TV background is
  a plain paper desk with two books' edges; the phone background is one sheet of paper.
- **STYLE block (for the sheets):** "Graphite pencil and blue ballpoint drawing on cream cartridge paper, like a page from a
  working artist's sketchbook: loose, confident lines that overshoot at the corners, light cross-hatching for shade, one red
  coloured-pencil accent, visible pencil grain. Matte, no colour fills except a little red pencil. Plain paper background."
  Plus RESTRAINT (docs/ART-RECIPE.md). No text in images.
- **AI-tells to watch:** too-clean vector lines (ask for overshoot and grain), even detail (one subject, loose edges), a
  glossy "pencil" that is really a 3D render (ask for a drawn pencil, flat), hands on the cover (the cover has none).

## Screens (against the D11 skeleton)
Phone zones: 1 header (shell) · 2 status line · 3 the table · 4 my private zone · 5 the button row
**[💬 reactions] [primary] [secondary]**.

**Write (page 1)**
- Status: "Page 1 of 7 · Write something to draw".
- Table: your own book open at page 1, its cover colour at the edge; a big text field on the paper (handwritten-style
  font), hint "A thing, or someone doing something".
- Private zone: "Or pick one:" and 3 idea chips (a tap fills the field; you can still edit).
- Row: [💬] [Send ◔ "Prompts go in"]. After sending: [💬] [wait slot "Waiting for 3 players" ◔].

**Draw**
- Status: "Page 2 of 7 · Draw it".
- Table: the slip you were handed taped above the canvas ("Draw this: A cat stuck in a tree"); a dare, if any, is a red stamp
  on the slip's corner with its line ("Dare! Five strokes, no more" and a stroke counter on the stamp). The square canvas.
- Private zone: one tool strip: 7 colour dots + eraser, and the brush size as one button that cycles (shows the dot size).
  Dares grey out what they forbid (mono: the colours; fat: the brush).
- Row: [💬] [Done ◔ "Pencils down"] [↶ Undo]. At zero Done plays its pressed animation and the draft goes in.

**Guess**
- Status: "Page 3 of 7 · What is this?".
- Table: the drawing you were handed on the page (square, as big as the canvas was), the text field under it.
- Row: [💬] [Send ◔ "Guesses go in"].

**Waiting** (after sending, any step): the table shows your sent page sliding away (and back as a small card); the wait slot
carries the chip and names who's left ("Waiting for Linh" / "Waiting for 3 players").

**Reveal (phone)**
- Status: "Linh’s sketchbook · Book 2 of 6" (yours: "Your sketchbook").
- Table: the current page (same as the TV, smaller), with "Erik drew" under it and the dare stamp; a strip of the book's
  revealed pages as small thumbs above it (tap one to star an earlier page).
- Presenter's row: [💬] [Next ◔ "Next page"] [⭐ Star]. Others: [💬] [⭐ Star] [wait slot "Linh presents" ◔].
- Summary page: page 1 and the last page side by side; "Full circle!" if they match; star counts.

**End (phone):** the winner line, then highlight cards (best drawing, best guess, full circles), then the album (swipe
through books, pages in a column with their stars). The shell's Back to room / Play again.

**TV**
- **Writing / drawing / guessing:** a table seen from above with the n sketchbooks round it, each at its player's seat with
  their avatar; a book closes with a ✓ when its page is in; on the pass, every book slides one seat on. Nothing private (no
  prompts, no drawings) during play. Clock plate: "Pencils down · 5/8 in".
- **Reveal:** the open book large in the middle as a two-page spread: left the page before, right the new page (drawings
  replay stroke by stroke, then the dare stamp slams on); the presenter's name and avatar at the top ("Linh presents");
  page dots for the book. The summary shows first and last pages together, "Full circle!" as a splash when it matches;
  stars fly in to the pages when the book closes. Clock plate: "Linh · Next page".
- **End:** the winner, the best drawing and best guess big, then a wall of every book's first and last page.

## Clocks (D12)
| Moment | Phone (the chip sits on…) | Label at zero | TV plate |
|---|---|---|---|
| Write | Send (ring), then the wait slot | Prompts go in | "Prompts go in · 4/8 in" |
| Draw | Done (ring), then the wait slot | Pencils down | "Pencils down · 4/8 in" |
| Guess | Send (ring), then the wait slot | Guesses go in | "Guesses go in · 4/8 in" |
| Reveal page (presenter) | Next (ring) | Next page / Next book (summary) / The results (last summary) | "Linh · Next page" |
| Reveal page (others) | the wait slot ("Linh presents") | same | same |
| Beats (0.9 s), title cards | none (no clock on a short beat) | — | — |

The engine's view gives `ms`, `msTotal` (the beat's 0.9 s during a beat), `stageAgo` and `passMs` (the first 1.2 s of a step
is the pass animation: the chip can start draining after it, the clock already includes it).

## Strings (D13)
All in `games/pencil/strings.js` (written in phase 1): name and blurb; the status line (`page`, `do.*` with a plural
`do.wait`); table hints; buttons (`btn.send`, `btn.done`, `btn.undo`, `btn.next`, `btn.nextBook`, `btn.results`,
`btn.star`); tools and colour names (for screen readers); clock labels (`clock.*`, `tv.clock.*`); dares (`dare.*` for the
slip, `stamp.*` for the reveal); fairy and clock marks; reveal lines (`rv.*`, plural `rv.stars`); end lines (`end.*`,
plurals); lobby options (`opt.*`); the rules sheet (`rules.1–6`); mirrors of the engine's English errors (`err.*`) and log
lines (`log.*`). No text is glued; every sentence has its placeholders.

## Prompt content
`games/pencil/prompts.en.js`: **155 original English prompts**, each concrete and drawable in a minute (a thing, or someone
doing something, with one twist): animals up to something, home and everyday life, people and jobs, parties, holidays and
weather, food, phones, work and school, sport, the weird. ≤ 60 characters, no brands, no famous people, no nationalities,
nothing sexual or cruel; UK spelling. The same file holds what the bots need to "read" English (a `drift` table of
neighbour words, 20 random `nouns`) and the little `stop` words the "Full circle" check ignores. Another language adds
`prompts.<lang>.js` with the same shape.

## Bots (the pencil fairy)
Bots can't draw, and the engine keeps them light:
- **Write:** one of their three ideas.
- **Draw:** match words in the text they were handed against a library of 37 simple stroke doodles (`doodles.js`: sun,
  cat, house, rocket, person, ghost, pizza…; each with a name and trigger words); one match fills the page, two go side by
  side at half size ("A cat stuck in a tree" → a cat and a tree); no match → a random doodle (it misunderstood). Points get
  a ±4-unit wobble, so it looks hand-drawn and a little bad. Under the upside dare the bot draws it upside down, honestly.
- **Guess:** a bot doodle is named ("A cat and a tree") 80 % of the time; a human drawing gets a "misheard" version of the
  text two pages back (one word swapped for a neighbour from the drift table, or for a random noun: "A wizard losing his
  umbrella"). It peeks, but only to drift.
- **Stars:** at the book's close, a bot stars a page by a human, preferring drawings.
- **Away players:** a phone that went quiet keeps its work: the bot sends the player's draft before inventing anything.
The same code is the fairy that fills unfinished pages at zero (marked auto, never starrable).

## Engine
`make(E, prompts, doodles)` returns the standard interface: `DEFAULTS`, `OPTS_OK`, `start`, `again`, `act`, `tick`,
`needed`, `botMove`, `kick`, `due`, `view` (pure state on `s.pn`, no DOM), plus `ink` (the codec, shared with the UI),
`chainLen`, `kindOf`, `closeness`, `fullCircle`, `clean`, `botDrawing`, `drift`, `doodleKeys` and the timing constants.

Moves: `{type:'write', text, dice}` · `{type:'draw', d}` · `{type:'guess', text}` · `{type:'draft', d | text}` (any time
before sending; the latest one is kept) · `{type:'next'}` (reveal) · `{type:'star', k}` (k = page index; `k: -1` clears) ·
`{type:'endgame'}` (host). `needed()` lists the players still working on the current step and is empty in the reveal (the
clock drives it). `due()` is the stage or beat deadline.

View: `task` (mine only: `kind`, `prev` = the page I respond to, `dare`, `done`, `sent`, `draft` for a reload, `ideas`),
`progress` (`done`/`of`), `reveal` (the open book: `owner`, `presenter`, `page`, `pages` revealed so far with authors and
dares, `full` and `counts` on the summary, `myStar`, `canStar`, `canNext`), `album` + `awards` at the end, `ink` limits,
`players` with `done` and `score` (stars).

### The ink format
- A **drawing** is an array of stroke strings: at most **200 strokes** and **6,000 characters** (≈ 6 KB as JSON).
- A **stroke** is one string: colour digit `0`–`7`, brush digit `0`–`3`, then **3 base64url characters per point**.
- A **point** is 18 bits on a square **512 × 512** grid (0,0 top left): `v = x · 512 + y`, written as `v >> 12`,
  `v >> 6 & 63`, `v & 63`. One point is a dot.
- **Colours:** 0 eraser (paper), 1 graphite, 2 blue, 3 red, 4 green, 5 yellow, 6 orange, 7 brown (hex lives in the UI).
  **Brushes** (`BRUSH`, grid units of line width): 4, 9, 18, 40.
- The engine keeps well-formed strokes and cuts from the end at the caps; it never refuses a drawing for its size. A drawing
  of only eraser strokes counts as empty.
- **Sizes measured in the sim** (10 players, every drawing at the cap): a draw message < 8 KB; a player's view during play
  8.5 KB; during the reveal 29 KB; the end view with the album 243 KB; the whole room state 244 KB. The same game drawn
  by bots: an 18 KB end view. All well inside a WebSocket frame (1 MiB) and a Durable Object value (2 MiB).

## QA
`node test/pencil-sim.js` (all pass): seats 3–10; chain lengths; the pass (one book each per step, nobody twice in a book,
always from the seat before); writing and ideas; the ink codec and its caps; drawing and guessing views (the guesser sees
only the drawing; the TV sees nothing private); dares dealt per mode and fairly, coerced on the ink; beats; clocks (drafts,
the fairy); leavers; the reveal (order closest → wildest, pages, the clock, Next rights and its minimum beat); stars (rules,
bots, points); the end and the album; host end; reserved message types; bots; wire sizes; 300 bot games over every option
with timeouts and leavers; game length.

Game length at 8 players (sim): quick players 2.3 min of play, every clock run out 5.5 min; the reveal 6.4 min if nobody
presses Next (presenters usually go faster).

## Phase 2: the server path and the screens (Dec 2026)
- **Server** (docs/games/SHELL.md, "quiet moves and blobs"): `draft` is a quiet move (stored, resets the away clock, never
  broadcast); drawings travel as `view.blobs` and each socket gets a drawing once, then `blobsKept`. This settles open
  questions 1 and 3 (the album's drawings go out once per socket; only its small page list repeats).
- **Screens:** games/pencil/ui.js + pencil.css (every class `pn-`), art in games/pencil/art.js (sprite, the pencil fairy,
  dare marks, all hand-drawn SVG with a seeded wobble) and the cover from art/pencil/make_cover.py (`cover.webp`).
  Phone: the pad is a square canvas (pointer events, one finger, coalesced points, simplified before sending); a draft goes
  every 3 s after a stroke and once 1.8 s before zero; Undo, a long press clears. The reveal replays a drawing over 2.5 s
  on phone and TV (answering question 6), then the dare stamp slams on.
- **Prefix `pn`, not `pc`:** Picnic Pass already owns `pc` (its prefix, its state `s.pc`, `pcOpts`, every `.pc-` class), and
  the shell routes `data-act` by the first prefix it finds, so Pencil's taps went to Picnic. Everything here is `pn`.
- **Shots:** test/scenes/pencil.js (and `pencilrec`), test/rows/pencil.mjs.

## Open questions for the UI phase
1. **Drafts and the server.** The server broadcasts every player's view after every move, drafts included. Send a draft
   after each stroke ends, throttled to one per ~3 s (and one at 2 s left). Drafts also reset the server's 45 s idle timer,
   which otherwise lets a bot take over the last slow drawer mid-drawing. A quiet path for drafts (store, don't broadcast)
   would be a small server change worth making.
2. **Registration** (not done in phase 1, by the brief): `games/registry.js`; `meta.js` (state `pn`, opts `pnOpts`, prefix
   `pn`, players [3, 10], cap 10, scripts `prompts.en.js`, `doodles.js`, `engine.js`, `strings.js`, `ui.js`; **not**
   `noSeats`, because the seat order is the passing order). The lobby's seat cap comes from `meta.cap` (the router hands it
   to brew's `claim()` through `E.setCaps`, being added on 6 Dec); the sim sets it the same way, and falls back to seating as
   a 10-seat game on the older brew that hard-coded its caps.
3. **The album at the end** goes out in every view (worst case ~240 KB, typically 20–60 KB). Fine for now; sending it once
   when the game ends would be lighter.
4. **Reveal length at 9–10 players** is ~8 min if nobody presses Next. Watch it in Nam Int; shorter text pages, or Short
   books as the default at 9+, are the levers.
5. **3–4 players** get 3-page books (prompt, drawing, guess). Telestrations lengthens them by having the owner draw their
   own prompt first; we could add that for small tables if it plays thin.
6. **Stroke replay:** speed on the TV (~2.5 s a drawing), and whether phones replay too or show the drawing at once.
7. **Should the guesser see the dare?** Decided no (the drift is the point, the stamp lands at the reveal). Revisit if Nam
   Int finds guessers confused by upside-down or tiny drawings.
8. **Engine text** (errors, log lines) is English like the other engines; `err.*` / `log.*` in strings.js mirror it for when
   the shell maps them.
9. **Content per language:** prompts, drift words, stop words and the doodle names are English data; a second language
   adds its own files.
10. **Name:** trademark check on "Pass the Pencil" before launch.
