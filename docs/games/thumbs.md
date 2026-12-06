# Thumbs Down (`thumbs`)

Game #17 on the roster (docs/ROSTER.md): **hidden roles with hero skills**, lite. 4–8 players, about 6–15 minutes (longer with more players), under a minute to start. Built 6–7 Dec 2026: research, this doc, `games/thumbs/engine.js`, `strings.js`, `test/thumbs-sim.js` (all green), then the UI, the art and the cover (see "UI as built").

**Pitch:** the Emperor steps into the arena, and some of the fighters around him want him gone. Everyone has a hidden role and an open fighting style with one skill. Strike someone in reach with a **Sword**, a **Shield** in your hand blocks by itself, **Bread** keeps you going, and **Lions** go for everyone. When a fighter falls, the whole arena (the knocked-out too, from the stands) gives a **thumb**: up, and they're spared; down, and they're out.

**Brag hook:** "I was the Usurper. You all gave me a thumbs up."

## Name

| Option | For | Against |
|---|---|---|
| **Thumbs Down** (pick) | Two plain words everyone knows, in every language's gesture too; it names our twist (the crowd's vote) and the end of a fighter; a natural cover (one fist, thumb down); funny in the room ("thumbs down for Lukas?") | Doesn't say "hidden roles" (the blurb does) |
| Et Tu | The famous betrayal line, two syllables | Senate, not arena; Latin-ish; some players won't get it |
| Ides | Short, ominous | Obscure, and says nothing about play |

**Web check (6 Dec 2026):** no well-known card, board or party game is called "Thumbs Down". Nearby: *Loser* (a card game with a thumbs-up/down guess), *Thumbs Up Mr. Duck* (an unpublished single-card game), *Hands Down* (1964 slap game). Gladiator games use a thumbs gesture (Avalon Hill's *Gladiator* rolls a die for the crowd; *Spartacus* lets the host decide; *Vox Populi* has supporters vote on a duel's loser), but none is named for it and none uses it as a hidden-role tell, which is our twist.

Id `thumbs` (state `s.td`, options `s.tdOpts`, prefix `td`, engine `window.ThumbsDown`, UI `window.ThumbsUI`).

## Research notes

**The genre.** Bang! (Emiliano Sciarra, 2002) set the shape: an open Sheriff, hidden Deputies, Outlaws and a lone Renegade; every player a character with one ability; shots that must be dodged; a range set by seats round the table and equipment. Legends of the Three Kingdoms (Sanguosha, 2008) kept the roles and gave each hero more and stronger skills, a bigger deck and judgement cards. Bubble Arena has our own two takes (Giang Hồ and Tam Quốc, read for mechanics only); its Tam Quốc sim ran about 35 turns, roughly 24 minutes. The engine is a free motif (docs/GAME-MOTIFS.md); only names, text and art belong to anyone.

**What makes it fun**
- **The open leader.** One person everyone knows, and a table that must decide who's protecting them and who's lying.
- **Every attack is a statement.** Who you shoot says what you are. The table reads it.
- **Heroes.** "I'm the one with two swords" gives each player an identity and a favourite.
- **The Renegade's tightrope:** helping the Sheriff until they don't.
- **Comebacks:** a beer at the last moment, a dodge at one life.

**What players complain about** (reviews and threads; sources at the end)
1. **Player elimination.** You die in minute ten and watch for forty. The most common complaint by far.
2. **Too long for what it is.** A light, random game that runs an hour (BGA and table reports; our own Tam Quốc measured ~24 minutes with bots and no talk).
3. **Equipment and card text.** Weapons, horses, barrels, jail, dynamite: lots to read, and on a phone each item is one more chip on a seat.
4. **The reply phase.** Every shot waits for the target to decide whether to dodge. On a phone that's a round trip per attack.
5. **Slow endgames.** The last two players trade shots that both dodge, turn after turn.
6. **The Renegade almost never wins** and is the hardest role to play.

## The lite cuts

| Complaint | The cut |
|---|---|
| Elimination | **The crowd** (our twist, below): the fallen keep voting from the stands, and a fall isn't final until the arena says so. |
| Length | **3 life** (Brute 4), the Emperor a little more; **Draw 2, keep 5**; one Sword a turn. Medians of 16–33 turns (6–13 minutes at 20 s a turn). |
| Equipment, card text | **No equipment at all.** Four cards: Sword, Shield, Bread, Lions. **Reach 2 for everyone**, changed only by two heroes. |
| The reply phase | **Nobody answers on someone else's turn.** A Shield in your hand blocks by itself; Bread at 0 life is eaten by itself. The only off-turn act is the thumb. |
| Hand management | **No discard step:** the hand keeps its 5 newest cards; the oldest go at the draw. |
| Slow endgames | **The showdown:** two fighters left, Shields stop working. |
| Skill text | One sentence per hero, and every skill fires by itself (no buttons). |
| Slow start | One deal card (role + hero), one Got it, and the Emperor is already playing. |

## The twist: the crowd's thumbs
**When a fighter hits 0 life with no Bread, they fall, and everyone else votes at once, thumbs up or down (10 s). At least as many ups as downs: spared, back on 1 life. More downs: out, and the role turns over.** Each fighter can be spared once a game (the Darling twice, back on 2).
- **It keeps the knocked-out playing.** Out players vote from the stands for the rest of the game, so being out early still matters.
- **Every thumb is a tell.** The thumbs turn over on every face. Who voted to keep the Emperor? Who wanted the Guard gone? The vote is the genre's best moment (the hidden side shows a little) made into a ritual everyone takes part in.
- **It's a bluff.** A Rebel can thumbs-up the Emperor to look loyal, and pay for it if the vote goes up.
- **Missing thumbs count down** (the crowd is hungry), so nobody stalls a vote.
- It can be turned off in the lobby (classic play: a fall is out).
- **Theme:** the arena, the stands, *pollice verso*.

## Theme
**A Roman arena, about the 2nd century.** The Emperor has stepped onto the sand (some did), the fighters around him are hand-picked, and some of them are plotting. The **Guards** protect him; the **Rebels** want him gone; the **Usurper** wants the throne, which means everyone else gone first and the Emperor last. Every fighter has an arena fighting style: Twin Blades, Archer, Brute, Trident, Medic, Darling (the crowd's favourite), Veteran, Charioteer, Lion Tamer, Pickpocket, Hothead.

Why this world: Rome is understood everywhere, the arena gives the twist (the crowd's thumb), the Lions write themselves, and it's neither China nor the Wild West. It is also far from the other two roster worlds in this genre family (a ship at night for Mutiny, a narrated village for Werewolf).

**Our vocabulary on screen:** **Emperor**, **Guard**, **Rebel**, **Usurper** (roles); **Sword**, **Shield**, **Bread**, **Lions** (cards); **life**, **reach**, **fall**, **spared**, **out**, **the stands**, **the showdown**; **Spare** / **Down** (the thumb buttons).

## Rules as built
1. **Seats and roles.** 4–8 players. The Emperor is open; the rest are hidden. The split is public:

   | Players | 4 | 5 | 6 | 7 | 8 |
   |---|---|---|---|---|---|
   | Emperor | 1 | 1 | 1 | 1 | 1 |
   | Guards | 1 | 1 | 1 | 2 | 2 |
   | Rebels | 2 | 2 | 3 | 3 | 4 |
   | Usurper | 0 | 1 | 1 | 1 | 1 |
   | Emperor's life | 5 | 3 | 8 | 4 | 8 |

2. **Heroes.** Everyone gets a random hero (all different, all public). Life is 3 (the Brute 4); the Emperor adds the bonus above (2 / 0 / 5 / 1 / 5). Nobody else's life depends on their role, so life never gives a role away.
3. **The deal.** Three cards each; everyone looks at their role and hero (Got it, or the 20 s clock). The Emperor goes first; turns go round the seats.
4. **A turn.** Draw 2 (the Veteran 3); the hand keeps its 5 newest. Then play any cards, **one Sword a turn** (Twin Blades two), and End turn (or the clock, 30 s by default, ends it).
   - **Sword:** someone within reach loses 1 life, unless they hold a Shield, which blocks it by itself (the Trident's Sword takes two).
   - **Shield:** not played; it blocks a Sword or the Lions by itself.
   - **Bread:** +1 life (the Medic +2), not above the maximum. At 0 life, Bread in hand is eaten by itself.
   - **Lions:** everyone else blocks with a Shield or loses 1 (the Lion Tamer is never hurt).
5. **Reach.** Seats round the living table, the short way. Everyone reaches 2 (the Archer 4); the Charioteer counts as one seat further away. The fallen close the gap.
6. **The fall and the crowd** (above). Lions can fell several at once; they go to the vote one at a time, and the turn clock waits.
7. **The showdown.** With two fighters left, Shields stop working.
8. **Winning.** The Emperor and the Guards win when every Rebel and the Usurper are out. The Rebels win when the Emperor is out (dead or alive), with two exceptions where the Usurper wins alone: the Usurper is the only one left, or **the coup**. In the coup, the Usurper's own blow (a Sword or the Lions) brings the Emperor down while few enough are left with him: 1 at 5 players, 2 at 6, 3 at 7, 4 at 8, the Usurper included.
9. Leavers keep their seat; a bot plays their turns and thumbs at once, and they can't win. The host can end the game from the rules sheet.

### Heroes
| Hero | Skill (fires by itself) |
|---|---|
| Twin Blades | Two Swords a turn. |
| Archer | Reach 4. |
| Brute | One more life. |
| Trident | Your Sword takes two Shields to block. |
| Medic | Your Bread heals 2. |
| Darling | The crowd counts one extra thumb up for you, and can spare you twice, back on 2 life. |
| Veteran | Draw 3 a turn. |
| Charioteer | You count as one seat further away. |
| Lion Tamer | Lions never hurt you. |
| Pickpocket | When your Sword hits, steal a card. |
| Hothead | When you lose a life, draw a card. |

### The deck (41)
Sword 20 · Shield 11 · Bread 7 · Lions 3. The discard is reshuffled when the deck runs out.

## Distance includes the numbers
The shape of each rule is the genre's (an open leader, hidden sides, a lone renegade, shots and dodges, range in seats, one-ability characters). The numbers are ours at every point and were set by the sim:

| | Bang! (the original) | Thumbs Down |
|---|---|---|
| Deck | 80 cards: Bang! 25, Missed! 12, Beer 6, Gatling 1, Indians 2, plus 34 equipment and specials | **41: Sword 20, Shield 11, Bread 7, Lions 3**, no equipment |
| Roles at 4 | Sheriff, Renegade, 2 Outlaws | **Emperor, Guard, 2 Rebels** (no Usurper) |
| Roles at 8 | Sheriff, 2 Deputies, 3 Outlaws, **2 Renegades** | Emperor, 2 Guards, **4 Rebels, 1 Usurper** |
| Life | 3–4 by character, Sheriff +1 | **3** (Brute 4), Emperor **+2 / +0 / +5 / +1 / +5** by table size |
| Start hand | equal to life | **3** |
| Hand limit | discard down to life at the end of the turn | **keep 5 newest at the draw**, no discard step |
| Range | 1, raised by weapons (up to 5) and horses | **2 for everyone**, Archer 4, Charioteer +1 distance |
| Answering | the target chooses to play Missed! | **automatic** Shield and Bread |
| Leaving play | out at 0 | **the crowd's vote**, spared once; out players keep voting |
| End | last ones standing | plus **the showdown** (Shields stop at two left) |

At 5–7 players the role split has the genre's shape (one leader, a renegade, the rest split loyal/rebel); every number around it (life, bonus, deck, hand, reach) differs, and 4 and 8 differ too. Sanguosha's 108-card deck (30 attacks, 15 dodges, 8 peaches, equipment, tricks, judgements) and its 4-life generals are further still.

## Art direction
- **Mood:** rowdy, sly, theatrical.
- **Style reference:** **Roman arena floor mosaics** (the gladiator mosaics of Zliten and the Villa Borghese, 2nd–4th century): flat objects laid in square tesserae on a plain ground, each ringed in one row of dark stones, set on a lot of empty floor. In the game the mosaic is suggested, not literal: flat shapes with a single thick dark outline (the ring of stones), a faint tessera grid on plain surfaces, and the arena's edge as a ring of square stones (a dashed stroke). The cover is a real mosaic: every stone is a square.
  - Why this and not a painted gladiator scene: a crowd of fighters fills every space (the first AI tell) and fights mutiny's engraving and zingers' crowd for attention. One object on a wall of stones is a signature nothing else on the front page has: texture, not illustration.
- **Palette** (flat, no gradients):
  - Pompeian red `#A3322A` (the wall, the shields, the hits; the Rebels' colour once public);
  - arena sand `#D8B26E` (the floor, the bread, the lion);
  - limestone `#EDE3CC` (the ground of every card and the phone);
  - lamp black `#22201D` (the outline stones, the text);
  - verdigris `#3F7466` (the laurel, the Guards once public, the heal);
  - Tyrian purple `#5A2D5C` (only the Emperor).
  - Role colours show only on a public role (the Emperor, the fallen, the end), never during play for a hidden one.
- **Light:** none. A mosaic is flat; no shading, no glow, no gloss.
- **Empty space:** a lot. The phone is limestone with the sand oval in the middle; the TV is a limestone floor with the oval and nothing else.
- **Cover subject:** **one fist with the thumb turned down**, off-centre right, the arm in a white tunic coming in from the top edge, the thumb pointing at a band of arena sand along the bottom; the rest is a Pompeian red wall of stones. No face, no text. One subject.
- **Pieces drawn (games/thumbs/art.js, SVG):** the four cards (gladius, scutum, round loaf, lion's head), the two thumbs (one fist, turned), the role marks (laurel for the Emperor, spear and round shield for the Guards, a broken chain for the Rebels, a dagger with a purple grip for the Usurper), eleven hero marks (crossed blades, bow, club, trident, a herb sprig, a rose, a crested helmet, a wheel, a whip, a purse, a flame), the card back (red stones, a sand lozenge), the arena ring.
- **Shapes and line:** one line weight (5 in a 100 box, the stone ring), rounded joins, simple heavy shapes. Exaggeration comes from size (a big fist, a big lion head), never from detail.

## Clocks (D12)
| Stage | Engine | Phone chip on | Label at zero | TV plate |
|---|---|---|---|---|
| deal | `DEAL_SEC` 20 s (clock on) | **Got it** | "The games begin" | same |
| turn | `turnSec` 20 / 30 / 45 / off (default 30) | **End turn** (the turn player's default); the wait slot for the rest | "Turn ends" | "Lukas · turn ends at zero" |
| thumbs | `VOTE_SEC` 10 s (clock on) | **Down** (the default at zero) before I vote; the wait slot after; the fallen's wait slot | "Missing thumbs go down" | "Thumbs lock · 4/7 in" |
| beat | `DONE_MS` 0.9 s | none | | |
| verdict | `VERDICT_MS` 3.4 s | none (a moment to watch) | | |

With the clock off, nothing is timed except the verdict; leavers are played at once.

## Bots
Bots know their own role, the Emperor and the roles of the fallen, and read the public record: every Sword, Lions hit and thumb moves a "lean" score per player (hitting the Emperor, or someone who looks loyal, looks rebel; voting the Emperor down looks very rebel).
- **Rebels** strike the Emperor whenever he's in reach, otherwise whoever looks most loyal.
- **Guards and the Emperor** strike whoever looks least loyal (only once someone does, now and then at random before), and the least loyal-looking survivor once no Rebel is left.
- **The Usurper** backs the weaker side and leaves the Emperor for last, but takes the coup when it is on (the Emperor at 1 life, in reach).
- Everyone eats Bread when low, releases the Lions when they hit more foes than friends, and gives thumbs by side.
- A player who times out gets the clock's default (End turn, a thumb down). A leaver keeps the seat; the bots play it at once.

## Sim results (`node test/thumbs-sim.js`, all green)
- Seats 4–8 (3 and 9 refused); the deal at every size (roles, a different hero each, life, 3 cards, the Emperor first).
- **Privacy:** at every stage, for every player, swapping two hidden roles among the others (or another player's cards) leaves the view byte-identical; nobody sees another hand or an unrevealed role; thumbs are secret until the verdict; spectators see nothing private; roles turn over on a fall and at the end.
- Reach (short way round, Archer, Charioteer, the fallen closing the gap); every card; every hero skill; the hand keeping 5; the reshuffle; Bread at 0; the thumbs (secret, the fallen can't vote, the stands can, missing = down, tie = down, once a game, the Darling twice and on a tie, off in the lobby); two falls in a row; the showdown; all three wins (Rebels win dead or alive); clocks and timeouts; leavers; the host; reserved message types.
- **1000 mixed bot games** (4–8 players, every clock, the crowd on and off, leavers, lazy players): all end, every card conserved; about 29 turns, 3.8 falls and 0.5 spares a game.
- **Fairness and length** (1500 seeded bot games per size; the test asserts Emperor's side and Rebels 38–58%, Usurper 5–28%, median length ≤ 16 minutes at 20 s a turn):

| Players | Emperor's side | Rebels | Usurper | Median turns | Median minutes (90% under) |
|---|---|---|---|---|---|
| 4 | 54% | 46% | none | 16 | 6 (9) |
| 5 | 46% | 42% | 13% | 25 | 10 (15) |
| 6 | 42% | 40% | 18% | 32 | 13 (19) |
| 7 | 39% | 44% | 17% | 27 | 11 (18) |
| 8 | 39% | 42% | 18% | 32 | 13 (21) |

- **The crowd (pass 1):** with "more ups than downs" the bots spared about 1 fall in 22 (a tie and a missing thumb both went down), so the ritual nearly always ended Out. A tie now spares: about 1 fall in 7 overall (a quarter to a third of falls at 5 and 7 players, where the voters are even; rarer at 4, 6 and 8). That shifted the odd tables towards the Emperor's side, so his bonus there dropped (5 players +1 → +0, 7 players +2 → +1). Humans who vote with their hearts will spare more often; watch it in real games.
- Heroes win 33–52%: the Lion Tamer is highest and the Archer lowest, with the Darling now at 44%. The test asserts 30–60%.
- **Balance pass (8 Dec 2026):** the Usurper won only 6% of games at 7–8 players, and the Darling won 34%. There are two rule changes:
  - **The coup** (above). It brings the Usurper to 13–18% at 5–8 players, and to 17–18% at 7–8. Bots now strike, or release the Lions, on an Emperor at 1 life once the coup is on.
  - **The Darling's extra thumb up**, which takes the Darling from 34% to 44%.
  - The coup took wins from both sides at 6, so the Emperor's bonus there went from +4 to +5. The thresholds are in the engine's `TUNE.coupMax`; the test covers the coup, the too-early case and a Rebel's blow.
- **Caveats:** bots don't talk, bluff thumbs or read faces. The Usurper is the genre's hardest role and our bots play it plainly; the coup gives it a real late-game shot. If the Emperor's side runs away with real games, lower its bonus at that size first. A "Usurper bonus life" was tried and dropped: life is public, so it would name the Usurper.

## Engine interface
- `require('games/thumbs/engine.js')(E)` / `window.ThumbsDown`; the standard set `start, again, act, tick, due, needed, botMove, kick, view`, plus `DEFAULTS` (`turnSec: 30, thumbs: 1`), `OPTS_OK` (`turnSec: [20, 30, 45, 0]`, `thumbs: [1, 0]`), `ROLES`, `LIFE`, `EMP_BONUS`, `DECK`, `HEROES`, `HAND_MAX`, `REACH`, the timing constants and `dist`, `inReach`, `reachOf`.
- Moves: `{ type: 'seen' }`, `{ type: 'play', card, target }` (Sword needs a target), `{ type: 'end' }`, `{ type: 'thumb', up: bool }`, `{ type: 'endgame' }` (host).
- Events: `deal`, `seen`, `turn` (who, drew, dropped), `sword` (by, to, blocked, hit, trident, showdown, stole), `bread`, `lions` (hits, blocks, safe), `skill` (Hothead), `rescue`, `fall` (who, vote), `voted`, `verdict` (who, spared, ups, downs, role), `reshuffle`, `gameover`.
- View: mine only `role`, `hero`, `hand`, `myThumb`, `seen`, `myTurn`, `swordsLeft`, `reach`; the table `players[]` (`hero`, `life`, `max`, `count`, `spared`, `role` only if public, `turn`, `fallen`, `done`, `thumb` at the verdict, `dist`, `reach` from me), `stage`, `turn`, `emp`, `round`, `deck`, `discardTop`, `counts` (`all`, `left`: public role totals and how many of each are still in), `fallen`, `voters`, `votesIn`, `verdict`, `last` (the last play), timing, and at the end `side`, `winners`, `roles`, `order`, `kills`, `stats`.

## UI as built
- **Phone, top to bottom (D11):** the top strip (the Emperor's laurel, then Guards, Rebels and the Usurper still in, by public count; the round; Rules) · the status line · the table · my bar · my hand · the button row.
- **The table:** everyone round the sand oval (a ring of square stones), me at the bottom; 8 players sit on a rectangle's edge (§4b). Each seat: the face, a hero badge (bottom left), a red card-count tab (bottom right), life as small red tiles under the name (a number past 6), the laurel and a purple ring on the Emperor, a sand ring on whoever's turn it is. An out seat greys and shows its role tag.
- **The plate in the middle:** the deck (with its count) and the discard's top card; on my turn a hint ("Tap a card to play it", "Tap someone in reach", "+1 life", the hand-full drop); in the showdown a red "Shields stop working". On a fall: the fallen face, the crowd's two fists and how many thumbs are in. The verdict (§5b): every voter's thumb turns over on their face one by one, then the tally, then the stamp (Spared, or Out · Guard).
- **Plays land where they happen (§4d):** a Sword flies from the striker to the target and stays beside them a moment (it spins away on a block); a −1, a Shield or a +n pops above the seats it touched; the Lions' head roars in the plate. Everything is a pure render: the delays come from how long ago the play happened, so a re-render never restarts them.
- **My bar:** the held role card ("Hold: your role", nothing private until held; on desktop a click opens it for 4 s), my hero and skill, and my reach. **My hand:** up to five cards, oldest on the left (it goes first). On my turn: tap a card to pick it; a Sword rings everyone in reach (dashed red), a tap on a face aims (solid red), and with one fighter in reach the aim is already set. A tap on a face with no card picked picks a Sword.
- **Buttons (D12):** my turn [End turn ◔] [Strike / Eat / Release / Play]; the crowd [Down ◔] [Spare] (a missing thumb is down); otherwise the wait slot with the clock ("Erik is playing", "You voted Spare", "The crowd decides").
- **The end:** the title and art (the laurel, the broken chain or the dagger), roles turning over one by one (the Emperor's side first, the Usurper last; winners in sand), the falls in order ("2. Amara, by Erik"; "to the lions of Mateo"), who is still standing, and up to three highlights (sharpest blade, wall, saved by the crowd, cold thumb, lion keeper).
- **Big screen:** the same table larger, the public counts with totals, the status, the play-by-play log in a side column ("The arena") and the clock plate ("Lukas · turn ends at zero", "Thumbs lock · 4/6 in").
- **Juice ladder:** a block (blocked) < a hit (attack, shake 1) < a hit on me (shake 2, buzz) < a fall (explode and gong, shake 2–3) < out (thump, the stamp slams) < the end (win, confetti for the winners). With a big screen in the room, phones only sound for their own moments.
- **Harness:** test/scenes/thumbs.js (fixed roles and heroes: at 7, Lukas the Emperor, Sofia and Amara Guards, Erik, Chloé and Noah Rebels, Mateo the Usurper; `thumbsrec` is the recording) and test/rows/thumbs.mjs (phone, 4 and 8 players, the ends, the TV, the long language).

## Nam Int pass 1 (7 Dec 2026): what changed
No P0. Fixed from the backlog (admin/qa/thumbs-pass1.md):
1. **The verdict no longer gives itself away:** until the stamp lands, the fallen seat keeps its old look (not out, no role, the old counts), the status says "Amara falls", and the TV log holds the line back.
2. **Spares happen:** a tie spares (above), the Darling comes back on 2 life; the Emperor's bonus re-tuned at 5 and 7.
3. **The end tells the crowd's part:** every verdict is a row with its tally (spares too), and two new highlights: "Lukas gave the Usurper a thumbs up" and "The crowd saved Amara, the Rebel". The engine keeps every verdict (`verdicts`, public once the thumbs have turned).
4. **The TV stages the vote:** the fallen face, the fists, the tally and the stamp big in the middle; the plate names the fallen (the clock plate has the count).
5. **Seats keep off the stone ring** (a narrower oval at 4 and 8 players and on the TV); the −1 pops sit on the face, never over the status line or the counts.
6. **The end fills the screen** (bigger rows and type on the 760 phone and the TV).
7. **Art:** the cover's fist has knuckles, a thumb that stands apart with a nail, and a lighter hand with a contour row; the Lions have a round shaggy mane; the Brute's club has knobs.
8. **Copy and polish:** the Emperor named on the deal plate; hero names under the TV seats; the wait slot says who's next ("Then Mateo"), and "Back to the fight" after the stamp; "Hold to peek"; Hothead and Pickpocket skills reworded; "released the Lions twice"; "Spare Amara, or thumbs down?"; one gold play button whatever the card; the Reach pill hides for the Archer (the skill says it); out players see "Out · Guard" instead of a card to hold.

## Nam Int pass 2 (7 Dec 2026): what changed

Pass 2 (admin/qa/thumbs-pass2.md) said SHIP AFTER FIXES, with no P0. Of the 15 pass-1 tickets, 10 were fixed and 5 partly fixed. It raised 14 new tickets.

**Fixed**
- The verdict now lands on its own. The phone and the TV each book one redraw for the stamp moment (`arm()` in ui.js), so "is out", "Back to the fight", the empty seat and the log line all arrive at the stamp. This also works after a reload. Checked live: they flip at about 1.2 s into the `tdverdictmid` scene.
- The end screen:
  - On the phone, the role rows take the slack, so there is no empty band.
  - On the TV, the falls list gets compact at five or more, so the highlights fit at 8 players.
- Geometry:
  - The ring rides higher and the plate follows its centre, so the bottom "You" seat is clear of it.
  - TV seats sit higher, so the bottom seat no longer meets the clock plate.
  - The TV verdict plate is smaller: the fallen face is 11 vh and the stamp is 4.6 vh.
  - At 8 players on the phone, the seat rectangle is tighter (12–88%).
  - "X is the Emperor" ellipsises and is smaller at 8.
- When you are out, your seat drops its role tag, because your bar already says "Out · Guard".
- Icons: the Veteran's helmet is now side-on, with a crest, a brim, a cheek guard and a neck guard. The Tamer's whip is a long open lash with a crack.
- Copy: the Lions log line now says "2 fighters hit". The rules headings are dark red, not gold.
- Harness: there is a new `tdendmixed` scene with a spare and mixed votes, shot as rows td44 (phone) and td59 (TV).

**Left**
- The cover's stones still don't follow the fist's contour (P2, art).
- At 390x650 with 7 players, the bottom seat still grazes the ring, because the ring is limited by width there. It is clear at 760 and at 8 players.
- There is still no frozen shot from before the stamp: a still can't hold that moment, but the timing was checked live.

## Nam Int pass 3 (8 Dec 2026): what changed

Pass 3 (admin/qa/thumbsdown-pass3.md) said SHIP AFTER FIXES, with no P0. All the pass-2 blockers were fixed. It raised 2 P1s, both about making the new rules readable.

**Fixed**
- **The coup is explained (P1).**
  - The engine marks a coup win (`why: 'coup'`, `coupBy`).
  - Under the title, the end says "The coup: Mateo struck the Emperor down".
  - The Emperor's fall gets a "the coup" tag.
  - The log reads "The coup: Mateo struck the Emperor down and wins".
- **The Darling's extra thumb is visible (P1).** It shows as its own "+rose 1" tile, both in the verdict tally and in the end's tallies (`bonus` in the verdict and the verdicts list).
- **Role cards:**
  - At 6–8 players, the Usurper card says one thing: "Win alone: be the last one standing, or bring the Emperor down yourself (Sword or Lions) once N or fewer are left with him, you included". At 5 players, where the coup is the same as the last-standing win, it keeps the plain goal.
  - At 6–8 players, the Rebel card warns about the last blow.
- **rules.6** lists the coup numbers for 6, 7 and 8 players.
- **Smaller fixes:**
  - The flown Sword shows only during a turn.
  - "gave Chloé, the Rebel, a thumbs up" now names the Rebel.
  - "spared" is short enough to fit in the role row.
  - The doc has the Emperor's 6-player life right: 8, a +5 bonus.
  - The ring is trimmed on the TV, and at 8 players on a short phone.
- **New harness scenes:** `tdendcoup` (rows td45 and td5a) and `tddarling` (rows td34 and td5b).

**Left (P2)**
- The 7-player TV end is half empty.
- There is no public "coup on" cue on the table before the coup happens.

## Sources (research)
- [Bang! (Wikipedia)](https://en.wikipedia.com/wiki/Bang!_(card_game)): roles, the Renegade, the deck.
- [Bang! review (Zatu)](https://zatu.com/blogs/reviews/bang-the-card-game-review) and [Ode to the shoot-outs (Tampere PlayLab)](https://blogs.tuni.fi/playlab/game-reviews/ode-to-the-shoot-outs-of-spaghetti-westerns-bang-review/): elimination and the Renegade's task.
- [This table ain't big enough (I Slay the Dragon)](https://islaythedragon.com/game-reviews/this-table-aint-big-enough-a-review-of-bang): too long for a light game.
- [Board Game Arena: Bang!](https://en.boardgamearena.com/gamepanel?game=bang&sp=1hxc5n): how the online version stages range and replies.
- Name check: [Hands Down](https://en.wikipedia.org/wiki/Hands_Down_(game)), [Loser rulebook](https://rulespal.com/loser/rulebook), [Thumbs Up Mr. Duck](https://www.thegamecrafter.com/games/thumbs-up-mr.-duck), [Vox Populi](https://boardgamematcher.com/game/vox-populi), [Spartacus review](https://www.meeplemountain.com/reviews/spartacus/).
- Bubble Arena (read only, mechanics): docs/TAMQUOC.md, docs/GIANGHO.md.
