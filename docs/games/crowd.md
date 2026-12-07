# Crowd Pleaser (`crowd`)

The **Roll & move mould** (docs/MOULDS.md, motif 14; working id `lap`). 2–8 players, about 15 minutes, under a minute to start. Built from the mechanics of the Landlord's Game family (a lap of spaces to buy, rent to pay, event cards, a pot, a payday for passing the start), cut down to a party lite. The names, numbers, theme, twist and art are ours. Nothing from Monopoly's trademarks or look.

**Pitch:** street buskers working the old-town square for one summer day. You walk the square's promenade, claim the best pitches, and every rival who stops on your pitch has to tip your hat. Land right on another busker and you drown them out. At sundown the fullest hat wins.

**Brag hook:** "I dashed past three of Sam's pitches, landed on Sam himself, and drowned him out right off the Café Terrace."

**As a mould** it carries the fingerprint *your turn: roll → move → the space you land on resolves ↻ round the table → a finish or a last player in*. Every rule below is data (the spaces, the dice, the pieces, the money, the bump, the end), so Ludo, Snakes and Ladders and Life come out of the same engine (see "Cast config").

## Name

| Option | For | Against |
|---|---|---|
| **Crowd Pleaser** (pick) | Says the theme (buskers) and the goal (please the crowd, fill the hat) at once. Two plain words, no clusters, an everyday English phrase that most non-native players know | Four syllables; longer than Shell Out |
| Pass the Hat | The busker's own idiom for collecting money | Too close to our own Pass the Pencil on the same picker |
| Encore! | Short, international | Taken: the English edition of the roll-and-write *Noch mal!* |

**Web check (7 Dec 2026):** no board, card or party game is called Crowd Pleaser (searches found only the phrase in product blurbs). Busker games exist (*Big Easy Busking*, 2020, area control in New Orleans), but none is roll and move, so the theme stays clear of the "same theme, same mechanic" bar Shell Out used. Rejected on the way:
- **ice-cream vans**: *Sundae Drive* is an ice-cream-truck video game, and *Ice Cream Empire* (2019) is already a roll-and-move ice-cream-truck business game;
- **seagulls stealing chips**: *Beaks: Squawk & Steal* owns it;
- **Gullible**: a known bluffing party game.

**Id:** `crowd` (the id follows the name, as Shell Out's did). This doc keeps the working file name `lap.md` as briefed; rename it to `docs/games/crowd.md` when the id is locked. Global `CrowdPleaser`, ui `CrowdPleaserUI`, **prefix `cp`** (free: no game or stylesheet uses `cp-`), state `s.cp`, options `s.cpOpts`. Cap 8, `players: [2, 8]`.

## Research notes

**The family.** Lizzie Magie's *The Landlord's Game* (1904) set the shape: a square lap of properties, rent to whoever owns the space you land on, a wage for passing the start, a jail corner. *Monopoly* (1935) added colour groups, houses and hotels, Chance and Community Chest, auctions, mortgages and trading. The lighter descendants cut it down:
- *Monopoly Junior* ends the game the moment one player runs out of money, and the richest wins;
- the online clones (*Rento*, *Business Tour*) put the landing card in the middle of the board and run a turn clock;
- the mobile *Monopoly GO* keeps only roll, move, land and a reward.

The sister games share the beats: *Ludo* (from Pachisi), *Sorry!* (cards for dice), *Snakes and Ladders* (no choices at all), and *The Game of Life* (a spinner, forks and payday spaces).

**What makes it fun**
- **The landing.** Everyone watches the piece hop towards the expensive space. Groans, cheers, "one more, one more!"
- **Owning the street.** Your spaces earn while you sit back; a rival walking into your trap is the best moment in the game.
- **The bump.** Sending a rival back (Ludo, Sorry!) is the loudest table moment in the whole family.
- **Big swings.** A pot, a card, a ladder: anyone can still win.

**What players complain about** (the "real rules" articles, Straight Dope threads, TV Tropes' Monopoly page, BGG)
1. **It never ends.** Free Parking jackpots keep everyone solvent and skipped auctions slow the buying. Even by the book, a tournament game runs 90 minutes.
2. **Elimination.** The first player to go broke watches for an hour.
3. **No choices.** Roll, move, do what the space says. Snakes and Ladders has no decisions at all.
4. **The rich get richer.** Once someone has a full colour group with hotels, the result is settled long before the game ends.
5. **Trading and haggling stall the table.** They also lead to kingmaking.
6. **Fiddly bits:** jail, doubles, mortgages and a stack of paper money.

**How the apps handle it.** *Ludo King* lights up the tokens you can move after a roll and lets you tap the one to move. The property clones show the landed space as a big card in the middle of the board, with Buy and Pass under it. We copy both:
- the movable things are lit;
- the centre of the ring is the stage where the landing card plays.

## The lite cuts

| Complaint | The cut |
|---|---|
| Never ends | **Sundown:** a fixed number of rounds (below), and the day ends early the moment anyone goes broke. About 15 minutes. |
| Elimination | **Nobody is out.** Going broke ends the day for everyone at the end of that turn (the *Monopoly Junior* fix). |
| No choices | **Our twist: Stroll or Dash** (below). Every turn starts with a real choice. |
| Rich get richer | **Pairs, not groups of three; one upgrade only** (a crowd). The worst tip is 16 coins, against a start of 10. Rounds are capped, so a lead can't snowball for an hour. |
| Trading, haggling | **No trading, no auctions, no mortgages.** A pitch you pass on stays free. |
| Fiddly bits | **No jail, no doubles, no paper money.** Coins only, small numbers. |

## The twist: Stroll or Dash

**Before you roll, choose your pace: the Stroll die (1–4) or the Dash die (3–8).** The board lights both reaches the moment your turn starts, so you see what each one risks.
- **It fixes "no choices".** "Do I stroll onto my own Clock Tower, or dash and hope to skip Sam's crowd on the Café Terrace?"
- **A real trade-off:**
  - Dash laps faster, so you pass the Station (payday) more often, and it can leap over a danger zone;
  - Stroll lands where you aim: your own pitch to draw a crowd, a free pitch to claim, or a rival to drown out.
- **It arms the bump.** To drown someone out you need the exact number. Stroll makes the target likely; Dash makes a long shot possible.
- **A table moment.** Everyone sees the pick before the roll. "You *dashed*? With my whole street in front of you?"
- **It reads at once:** two big dice in the button row, two lit reaches on the board.
- **Distinct from Shell Out's "two from the pot".** There you pick after you see the dice; here you commit before the roll.

## Theme

**Buskers working an old-town square on a summer day, from the morning commuters to sundown.** It is a generic European town with no one country: cobbles, a fountain, a clock tower, a bandstand and café chairs. Busking is understood everywhere and needs no explaining. The jokes:
- a rival who steps onto your pitch has to stop and tip;
- two acts on one spot means the louder one wins;
- the fountain fills with coins that someone gets to fish out.

**Vocabulary on screen:**
- **busker** (a player's piece);
- **the square** (the board) and **the promenade** (the lap);
- **pitch** (a property) and **claim** (buy);
- **tips** (rent) and **the hat** (your purse);
- **coins**;
- **a crowd** (the one upgrade: tips ×2);
- **Stroll** and **Dash** (the two dice);
- **the Station** (the start: the commuter rush pays on passing);
- **the Fountain** (the pot);
- **the Permit check** (a fine into the Fountain);
- **the Bandstand** (a free gig);
- **Word on the street** (the event cards);
- **drowned out** (the bump);
- **sundown** (the end by rounds);
- **last call** (the end by going broke).

## Our numbers ("Distance includes the numbers")

| | Monopoly | Crowd Pleaser |
|---|---|---|
| Spaces | 40 | **20** (a 6 × 6 ring) |
| Dice | 2d6, doubles roll again | **Stroll 1, 2, 2, 3, 3, 4 or Dash 3, 4, 5, 6, 7, 8**, chosen before the roll; no doubles |
| Properties | 28 (22 streets in 8 groups of 2–3, 4 stations, 2 utilities) | **12 pitches in 6 pairs**, no specials |
| Prices | 60–400 | **2, 3, 4, 5, 6, 7** (one per pair, rising along the lap) |
| Rent | 2–50 base, up to 2,000 | **tips 1, 1, 2, 2, 3, 4**; ×2 for the pair; ×2 for a crowd (max 16) |
| Building | 4 houses then a hotel, built on your turn | **one crowd**, only by landing on your own pitch; it costs the price again |
| Start purse | 1,500 | **10 coins** |
| Passing the start | +200 | **+4** (passing or landing on the Station) |
| Cards | Chance 16 + Community Chest 16 | **Word on the street: 12** |
| Corners | Go, Jail, Free Parking, Go to Jail | **Station (+4), Fountain (take the pot), Permit check (pay 2 into the Fountain), Bandstand (+2)** |
| Pot | none (Free Parking money is a house rule) | **the Fountain**, starting at 2, fed by every fine |
| Bump | none | **drowned out:** land on a rival on any non-corner space and they step back 3 (no landing effect) |
| End | all but one bankrupt | **sundown** after a set number of rounds, or **last call** at the end of the turn in which anyone can't pay |
| Winner | last one solvent | **the fullest hat:** coins plus the price of every pitch and crowd you own |

**Rounds to sundown** (full / Short show):

| Players | 2–3 | 4 | 5–6 | 7–8 |
|---|---|---|---|---|
| Full | 18 | 15 | 12 | 10 |
| Short show | 12 | 10 | 8 | 7 |

These are the starting numbers. The sim tunes them (see "Sim plan").

## Engine phase: what the sim changed (7 Dec 2026)

`games/crowd/{cast,engine,meta,strings}.js` and `test/crowd-sim.js` are built. The sim tuned the starting numbers above as follows:
- **Purse 14 (was 10), Station +5 (was +4).** With 10 / +4 the day ended at last call in 60-70% of games.
- **Rounds** (Full / Short): 2p 34 / 23, 3p 30 / 20, 4p 28 / 19, 5p 26 / 17, 6p 18 / 12, 7p 15 / 10, 8p 13 / 9. Median 14-16 min at 4-8 players (9 s a turn).
- **Last call ends the round, not the turn** (`end.bust: 'round'`). Ending at the end of the turn gave the early seats more turns. `'turn'` is still a cast key.
- **Start spread, not all on the Station** (`board.stagger`). The first player starts on the Station and the others are spread evenly round the ring in turn order. Everyone on the Station gave the first player a 30-36% win rate at 4p (25% fair), because they claim first. The spread plus `money.late: 0.17` (one extra coin for the last seats at 7-8p) brings every turn-order slot inside noise. Per-slot wins from 1000 games: 4p 26 / 23 / 30 / 22%, 8p 14 / 12 / 11 / 11 / 13 / 12 / 15 / 11%.
- **Last call 52% of games** (44-64% by size). **Pace** chosen well beats random pace in **73%** of decided 2p games. The half-time leader wins 48-64% at 4-8p, but 68-76% at 2-3p, where any lead is large.
- **Drowned-out landing** still resolves for the mover; a card that moves you (Moved on, Shortcut, Busy morning) does not bump.
- Extra cast keys added by the engine: `over: 'clamp'` (stop on the last space), `money.late`, `board.stagger`, `end.bust: 'turn' | 'round'`. Not built: the `fork` space kind (Life), which no fixture needs yet. Fixtures in the sim: Snakes and Ladders (36-space line, 5 ladders, 4 snakes, bounce at the end) and Ludo (2 pieces, yard, enter on a 6, safe spaces, bump to the yard, seat home lanes), both through the unchanged engine.

## Rules as built

1. **The square.** 20 spaces clockwise from the Station (bottom left):

| # | Space | # | Space | # | Space | # | Space |
|---|---|---|---|---|---|---|---|
| 0 | **Station** (corner) | 5 | **Fountain** (corner) | 10 | **Permit check** (corner) | 15 | **Bandstand** (corner) |
| 1 | Bus Stop (A) | 6 | Library Steps (B) | 11 | Market Hall (D) | 16 | Opera Steps (E) |
| 2 | Bakery (A) | 7 | Clock Tower (C) | 12 | Café Terrace (D) | 17 | Word on the street |
| 3 | Word on the street | 8 | Word on the street | 13 | Word on the street | 18 | Arcade (F) |
| 4 | Flower Stall (B) | 9 | Old Bridge (C) | 14 | Museum Steps (E) | 19 | Town Hall (F) |

   Pairs A–F cost 2, 3, 4, 5, 6, 7 and tip 1, 1, 2, 2, 3, 4.

2. **Set-up.** Everyone starts on the Station with 10 coins. The Fountain holds 2. The first player is random, and play goes round the seats.
3. **A turn: roll.** Choose **Stroll** (1–4) or **Dash** (3–8). The die rolls.
4. **A turn: move.** Your busker hops that many spaces clockwise. Passing or landing on the Station pays +4.
5. **A turn: the space resolves.**
   - **Free pitch:** **Claim** it for its price, or **Walk on**.
   - **A rival's pitch:** tip the owner. The tip doubles if they own the pair, and doubles again if the pitch has a crowd.
   - **Your own pitch:** **Draw a crowd** (pay the price again; tips ×2 from now on, once per pitch), or Walk on.
   - **Word on the street:** draw the top card and do what it says. The deck reshuffles when it is empty.
   - **Corners:**
     - the Fountain: take the whole pot;
     - the Permit check: pay 2 into the Fountain;
     - the Bandstand: +2 from the bank;
     - the Station: +4 (once per turn, even when you land on it).
6. **Drowned out (the bump).** If you land on a space where a rival stands, every rival there steps **back 3 spaces**. They get no landing effect, and stepping back past the Station pays nothing. Corners are safe: nobody is drowned out on a corner. Your own landing still resolves as normal.
7. **Word on the street** (12 cards, one of each):
   - **Tourist coach:** +3.
   - **Street party:** each rival pays you 1.
   - **Rain:** everyone pays 1 into the Fountain.
   - **Snapped string:** pay 2 into the Fountain.
   - **Shortcut:** go to the Fountain and take the pot (passing the Station pays).
   - **Encore:** take another turn.
   - **Moved on:** step back 2, and resolve where you land.
   - **Free spot:** claim the next free pitch ahead at no cost (if there is none, +2).
   - **Swap spots:** swap places with a busker of your choice (no landing effects).
   - **Busy morning:** go to the Station (+4).
   - **Lost hat:** pay 1 to each busker poorer than you.
   - **Fan mail:** +1 for each pitch you own.
8. **Paying.** If you can't pay, you pay everything you have and the day ends at **last call**, at the end of your turn. Nobody is out before that.
9. **The end.**
   - **Sundown:** at the end of the last round.
   - **Last call:** as rule 8.
   - The winner has the fullest hat: coins, plus the price of every pitch they own, plus the price again for each crowd. Ties are broken by coins in hand, then shared.
10. **Clock.** A turn has 20 s by default (lobby: 15 / 20 / 30 / Off). At zero you Stroll. A decision (Claim, Draw a crowd, pick a busker to swap) has its own 10 s. At zero you Walk on, or swap with no one.
11. **Lobby options** (§8 #5: one clock, one switch): the clock, and **Length: Full / Short show** (default Full).

**The lite version** is the Short show switch: about two thirds of the rounds, everything else the same. Nothing is cut from the twist, so a short game teaches the full game.

## Clocks (D12)

| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| pace | `turnSec` 15 / 20 / 30 / off | **Stroll** (button slot 1) on my turn; the wait slot otherwise | "Strolls for you" | "Ola · strolls at zero" |
| decide | `DECIDE_SEC` 10 s (clock on) | **Walk on** | "Walks on" | "Ola · walks on at zero" |
| hop | `HOP_MS` a space | none (a moment to watch) | | |
| land | `LAND_MS` | none (the landing card plays, then the next turn) | | |

## Strings (D13)

`games/crowd/strings.js` holds every player-visible string:
- space names are keys (`space.busStop` …);
- the cards are keys (`card.coach` …);
- log lines are `{ k: 'crowd.log.<key>', p }`;
- plurals use `{ one, other }`.

Casts swap the whole string table, never the engine.

## Cast config: one engine, four families

The engine reads a **cast file** (`games/<id>/cast.js`). Everything a cast can change is a key in it. The beats never change: choose (if any), roll, move (pick a piece or a branch if any), resolve, next seat.

**The space kinds** (each space is one kind plus its numbers):

| Kind | Does on landing | Does on passing |
|---|---|---|
| `pitch` | claim / tip / upgrade (price, tip, group, upgrade ×) | |
| `payday` | +n | +n (optional per cast) |
| `pot` | take the pot | |
| `fine` | pay n into the pot (or the bank) | |
| `bonus` | +n | |
| `card` | draw from a named deck | |
| `jump` | move to space `to` (up = ladder, down = snake, sideways = shortcut) | |
| `fork` | | stop and choose the next branch (`next: [a, b]`) |
| `safe` | nothing; no bump here | |
| `home` | a piece that reaches it is finished (exact roll optional) | |
| `entry` | where a piece comes onto the board from its yard | |

**The keys, per cast:**

| Key | **Crowd Pleaser** (the mould) | **Property lap** (Monopoly-style) | **Ludo / Sorry!** | **Snakes and Ladders** | **Life** |
|---|---|---|---|---|---|
| Board | 20-space ring on 6 × 6 | 28-space ring on 8 × 8, groups of 2–3 | 24-space ring on 7 × 7 plus a 3-space home lane per seat into the centre | a 36- or 49-space snake path on 6 × 6 or 7 × 7, filling the grid | one path with 2–3 forks, about 40 spaces winding over 7 × 7 |
| Players | 2–8 | 2–6 | 2–4 (one side each) | 2–8 | 2–6 |
| Pieces each | 1 | 1 | 4 (lite: 2), start in the yard | 1 | 1 |
| Dice | Stroll or Dash, picked before the roll | 2 dice summed, or the twist | 1d6; Sorry!: a card deck as the "die" (faces 1–12, back 4, swap, start) | 1d6 | a 1–10 spinner |
| Choice in the roll | pace | pace (or none) | none | **none** | none |
| Choice in the move | none | none | **which piece** (movable ones lit) | none | **which branch** at a fork |
| Money | on, 10 to start | on, bigger numbers | **off** | **off** | on, plus payday spaces |
| Space kinds used | pitch, payday, pot, fine, bonus, card | pitch, payday, card, fine, a jail-like `skip` | entry, safe, home | jump (up and down), home | payday (on passing), card (job, house, family), fork, bonus/fine, home |
| Bump | back 3, corners safe | none, or back n | **to the yard**, safe spaces | none | none |
| Extra roll | card only | doubles (optional) | on a 6 (lite: off) | none | none |
| Exact finish | n/a | n/a | yes (lite: no) | bounce back off the end (or stop) | no |
| End | sundown (rounds) or last call (first bust) | **last player in** (bankruptcy knocks out) or rounds | first with every piece home; places by progress | first to the last space | everyone reaches `home` (retired) |
| Winner | fullest hat | last solvent or richest | first home | first home | richest |
| Stage | centre of the ring | centre of the ring | centre of the ring (the home lanes meet in the middle cell) | below the board (the path fills the grid) | centre or below, set per board |
| Fingerprint test (§1) | the mould | near cast (numbers, groups) | far cast: the end is "all home", a new end screen | far cast: the end is a finish line | far cast: everyone finishes, then richest |

**Why these are config, not new beats:**
- Ludo's "pick a piece" and Life's "pick a branch" happen inside the move beat. They use the same lit-target, tap-to-pick pattern as the Stroll/Dash pick inside the roll beat.
- Sorry!'s cards are the roll beat made of a card ("what a beat is made of", §1).
- A snake, a ladder, a shortcut and Life's payday-on-passing are all space kinds.
- "Last player in" is an end key. What it needs is end-screen work, which §1 already counts as a far cast.

**What the engine must hold for that to be true** (the checklist for step 3):
- spaces carry grid coordinates, so the layout comes from the cast and not from the code;
- pieces are a list per player, never a single position;
- money is a switch: with it off, the hats, prices and payday disappear from the UI;
- the pot and the decks are named, and there can be any number of them;
- the end and the winner are separate keys.

## UI (to build on the Board family layout)

**Phone, 390 × 650, 8 players, no TV (the hard case, §5).** The answer: **the board is the table and its centre is the stage.** A 6 × 6 ring leaves a 4 × 4 hole in the middle, and that hole carries everything that would otherwise need a panel.

| Zone (top to bottom) | Height | Holds |
|---|---|---|
| Top strip | 36 | the sundown track (a small sun moving along a bar: "Round 6 of 12"), the Fountain's pot, Rules |
| Status line | 28 | "Ola's turn" / "Sam claims the Bakery" |
| Buskers | 52 | 8 chips in one row, about 46 px each: face, coins; a ring on whose turn; tap a chip to light their pitches on the board (no panel) |
| The square | 390 | the 6 × 6 ring at full width, cells about 62 px; the centre 4 × 4 (about 248 px) is the stage |
| Buttons | 64 | slot 1, slot 2, reactions (D14) |
| Spare | ~80 | gutters (P1: 8 px between neighbours) |

- **A cell** (62 px):
  - the paving pattern of its pair (six patterns: herringbone, setts, flagstones, brick basketweave, fan cobbles, diamond tiles), so a pair reads by pattern and not by a colour bar;
  - the number as type: the price in a cream coin while free, the tip once owned;
  - the owner's **flat cap** in their colour; a crowd adds a band of tiny heads behind the cap;
  - up to 8 busker tokens (the shell's faces, 18 px) in a 3 × 3 grid; the one moving sits on top.
  - The corners get an icon each (a station clock, the fountain with its pot number, a permit stamp, a bandstand). Word on the street is a speech bubble.
- **The stage (centre):**
  - On a turn, the two dice sit there big, Stroll and Dash.
  - The chosen die tumbles. The busker hops cell by cell.
  - The landed space flips up as a **landing card**: its name, its pattern, the owner's face and the tip, or the price, or the card text.
  - The card stays until the next roll (5b).
  - Coins fly from the payer's chip to the owner's chip (4d: towards the target). A claim flies a cap from the chip to the cell.
- **The reach (the twist on screen):** the moment my turn starts, the cells within Stroll's reach (1–4) get brass dots and Dash's (3–8) get green rings. Spaces 3 and 4 get both. Each lit cell already shows its owner's cap and tip, so the choice is one look.
- **Buttons:**
  - **Pace:** slot 1 **Stroll** (a cream die showing "1–4", with the turn clock) and slot 2 **Dash** (a brass die, "3–8"). Two big, separate targets, so one tap rolls (5a).
  - **Decide:** slot 1 **Claim** or **Draw a crowd**, and slot 2 **Walk on** (with the clock). The price is on the landing card, so it is not repeated in the button (P1).
  - **Swap spots:** tap a lit busker token, then **Swap** (two steps: the tokens are small).
  - Not my turn: the wait slot ("You're up in 3 turns").
- **Moments (P2: a simple game, so loud):**
  - **Drowned out!** a brass blast sticker, the rival's token shoved back 3 cells with a jolt;
  - **Big tip!** for 8 or more coins;
  - **Jackpot!** as the Fountain empties into a hat;
  - **Full house!** when a pair is completed;
  - a cap thump on a claim;
  - the sundown sky drops a shade per round, and **Last call!** gets a bell.
- **Casts with more pieces** (Ludo at 4 × 4 = 16 tokens) use the same 3 × 3 token grid. Movable pieces get a ring, and tapping a cell picks its piece.

**Big screen (spectator, nothing private: there is no private information in this game).**
- The square takes the left two-thirds as a true square. Cells are big enough for the space names under the icons.
- The stage is in the centre, as on the phone: the same dice, the same reach, the same landing card, the same flights (4c).
- A right column lists the 8 buskers: face, name, coins, their pitches as small paving swatches. The sundown track sits on top.
- Clock plates as in the table above.

**End.**
- The winner's face and name as the headline ("Ola tops the bill"), with "Sundown" or "Last call" under it.
- The hats count up: coins, then pitches, then crowds, from the smallest hat to the biggest.
- Highlights: the biggest tip paid, the most drowned out, the Fountain jackpot, the best Dash.
- Back to room on 30 s, and Play again.

### UI phase: as built (7 Dec 2026)

`games/crowd/{ui.js,crowd.css,art.js}`, `art/crowd/` (cover by `make_cover.py`), `test/scenes/crowd.js`, `test/rows/crowd.mjs` (scene `crowdrec` is the 3-seat Short show recording). What differs from the plan above:
- **The board is drawn from `view.cast`:** each cell is placed by the cast's `x` / `y` (`grid-column` / `grid-row`), the stage by `board.grid` (rows and columns 2 to grid-1), tokens by `players[].pieces[].at`. Every size inside the board is a multiple of one cell (`--cell`), so the phone (62 px cells) and the TV (about 117 px) share one stylesheet, and a 7 × 7 Ludo cast needs no new layout. The reach is read from `cast.modes` (mode 0 gets brass dots, mode 1 green rings) and works for ring boards; line and seat boards would need their own reach (not built).
- **The stage** always holds the dice row on top (both dice show their range; after the roll the chosen one shows the number and the other dims) and the landing card below. Before the first roll of a day, and while the busker is still hopping, the card slot shows the player on turn (or "…"); the card flips in once the hops are done, then stays until the next roll.
- **Swap spots** is picked on the busker chips (lit with a dashed ring), not on the small tokens: the chips are the bigger target. The status line then reads "Swap with Amara" and slot 1 (Swap) turns on.
- **Dice labels** sit under the dice (not beside them), so a 40% longer "Stroll" / "Dash" still fits.
- **TV:** the square left (74vh), a column of buskers on the right (face, name, paving swatches of their pitches, coins). Space names sit under the icons in two lines.
- **End:** the hats are bars split coins / pitches / crowds that grow from the smallest hat to the biggest; highlights (biggest tip, most drowned out, Fountain jackpot, best Dash).
- A shell collision found on the way: the global `.hl` class (a rotated note card in style.css) broke a modifier called `hl`; modifiers in this game are `cp-…` or sit under a `cp-` parent.

## Sim plan (`test/crowd-sim.js`, step 3)

- **Coverage:** seats 2–8 (refuse 1 and 9); every space kind and card; tips with pair and crowd; the bump (back 3, corners safe, no effect on the bumped, no pay backwards past the Station); last call; sundown; ties; the clocks; leavers; the host's end; again.
- **Targets** (tune the numbers above until they hold):
  - median about 15 minutes at 4–8 players, counting about 9 s a turn;
  - **last call ends 30–60% of games** (any lower and going broke never matters; any higher and the day is too short);
  - **the twist is a real choice:** a bot that picks its pace well beats an identical bot that picks at random in at least 65% of decided games (Shell Out's was 73%);
  - **no runaway:** the leader at half time wins at most about 60%;
  - no seat advantage.
- **Casts:** run one bot game per cast config (Ludo, Snakes, Life) through the same engine as a smoke test that the keys really are enough.

## Art direction

- **Mood:** bouncy, cheeky, sunny.
- **Style reference:** **1920s–30s rubber-hose cartoon figures, printed like Jazz-Age sheet-music covers**.
  - Even black brush line, bendy tube limbs that stretch with the music, simple dot eyes.
  - Flat two-ink colour plus black on warm paper, the colour a little off-register under the line.
  - Lots of bare paper.
  - Two guards:
    - **no white gloves and no pie-cut eyes** (both come from minstrel caricature);
    - no painted watercolour backgrounds (that is a video game's look, not the tradition).
  - Unlike the other covers: no screen-print poster (Shell Out, Zingers), no engraving (Bewick, Mutiny), no UPA angularity, no collage.
- **Palette** (flat, no gradients):
  - paper cream `#F3E9D2` (the ground, the cells, the TV);
  - ink `#1E1A18` (line, type);
  - brass `#C9962E` (instruments, coins, the Dash die, Stroll's reach dots);
  - bottle green `#2E5E4E` (paving lines, the stage plate, Dash's reach rings);
  - brick `#B0452F` (accents, stickers).
  - Player colours appear only on tokens, caps and chips. No pinks or violets (clear of Spin Cycle and Shell Out).
- **Light:** flat print light; at most one flat hard-edged shadow under a figure. No glow, gloss or rim light.
- **Empty space:** a lot. The cover is two-thirds bare cream. The board is pale paving on cream with wide gutters, so the caps and tokens carry the colour.
- **Cover subject:** **one rubber-hose tuba busker leaning back so far that the tuba's bell points at the sky, one foot kicked up, his upturned flat cap on the cobbles at the lower edge and a single coin arcing through the air towards it.**
  - Lower right, cropped by the frame.
  - Nothing else: no crowd, no buildings, no text.
- **Distance from Monopoly's look** (check at the art step):
  - no white cells with coloured title bars (pairs are paving patterns);
  - no top hat anywhere (the cap is a flat cap);
  - no paper money, houses, hotels, jail, "GO" arrow, question-mark cards or diagonal centre logo.
- **Pieces:** all drawn in code (SVG):
  - the six paving patterns and the four corner icons;
  - the flat cap, the crowd band, the coin;
  - the two dice (rounded squares, numbers as type, never pips);
  - the speech bubble and the landing card frame;
  - the sundown bar.
  - Tokens are the shell's faces (§8 #2), so casts need no new character art. Only the cover is painted.
- Numbers and names are always type (D13); no text inside drawings.

## Sources (research)

- [The Landlord's Game and Monopoly's history (Wikipedia)](https://en.wikipedia.org/wiki/The_Landlord%27s_Game)
- Monopoly length, the Free Parking house rule and skipped auctions:
  - [Upworthy: the official rule no one uses](https://www.upworthy.com/man-explains-the-official-monopoly-rule-no-one-uses-that-ends-the-game-way-faster/)
  - [Marco Arment: The Campaign for Real Monopoly](https://marco.org/2011/07/25/campaign-for-real-monopoly)
  - [Straight Dope: why Monopoly goes on forever](https://boards.straightdope.com/t/how-did-monopoly-get-a-reputation-as-a-game-that-goes-on-forever/423244)
  - [TV Tropes: Monopoly (YMMV)](https://www.tvtropes.org/pmwiki/pmwiki.php/YMMV/Monopoly)
- Ludo and Ludo King (six to start, safe squares, capture to base, exact finish):
  - [Official Ludo Rules](https://officialgamerules.org/game-rules/ludo-rules/)
  - [Ludo (Wikipedia)](https://wikipedia.com/wiki/Ludo)
- Name checks:
  - [Sundae Drive](https://idownload.it.com/game/3944330)
  - [Ice Cream Empire](https://kallax.io/boardgame/H0TR8-Ice-Cream-Empire)
  - [Beaks review (Zatu)](https://zatu.com/blogs/reviews/beaks-review)
  - [Big Easy Busking](https://dicetower.com/board-game/263051)
  - [Gullible review](https://boardgamereview.co.uk/game-reviews/gullible-review/)
