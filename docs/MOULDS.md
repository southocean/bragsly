# Moulds: one perfected game per motif (7 Dec 2026)

Nam's rule: scale back to **one role-model game per motif**, polish it hard, distil its principles, and then every other game of that motif is a chore: a reskin with tweaks. This doc names the motifs, gives each a recipe, picks the mould for each, and maps all our games.

**Status.** Motifs 1–14 and their moulds are in use (games/registry.js). Nam's decisions of 7 Dec are written in: the plan now covers **every popular genre** (strategy, co-op and dexterity too, so Bragsly is not pigeonholed as "only party games"), and **Boom Brew stays on the landing page**, marked as a cast of Spin Cycle. Motifs 15–25, their working ids and the build order in §9 are a proposal for Nam to lock. The open calls are in §7.

## 1. The words

| Word | Meaning |
|---|---|
| **Motif** | A set of games with the same fingerprint |
| **Fingerprint** | The ordered list of a game's primary beats, and what repeats |
| **Recipe** | The fingerprint as one or two plain sentences: the gist in five seconds |
| **Mould** | The one game per motif we perfect. Test: every other game of the motif can be made from it with tweaks, with no change to the beats |
| **Cast** | A game made from a mould: new theme, numbers, roles, content |
| **Table family** | The layout a mould plays on (§5). Five families carry all the moulds |

On the name: keep **mould**, and **cast** for what comes out of it ("Fox & Owl is a cast of Palette"). A mould is the thing you pour copies from, which is exactly the plan.

### The fingerprint test

| Change | Verdict |
|---|---|
| New theme, names, art, numbers, content | Cast |
| Roles or special cards added or cut, beats the same | Cast |
| Who acts in a beat (one player in turn, or everyone at once) | Cast |
| What a beat is made of (a word, a drawing, a tap on a board) | Cast |
| What ends the loop (a goal score, a last player in, an empty hand) | Cast, a **far** one: it needs its own end screen work |
| A primary beat added, removed or reordered | A different motif |

"Far cast" means the beats hold but the cast is more than a reskin: one of the last three rows applies, or the cast stacks a second system on top (a deck that pays for worker spots, a campaign of scenarios, an economy over a map). We build near casts first. In §10 a far cast carries a †.

## 2. The research

### The base

docs/research/bgg-top1000-by-ratings.csv: BoardGameGeek's official ranks export, the 1000 most-rated games with expansions already removed. This doc uses its **top 500**. It replaces the hand sample of 117 titles this doc used before. (docs/research/bgg-most-rated-500.txt is the same ranking read from the public pages, with expansions still in it.)

| Step | Result |
|---|---|
| Titles | The 500 most-rated games, no expansions |
| Editions and re-themes folded into their base game | 50 (Ticket to Ride: Europe into Ticket to Ride, the two Pandemic Legacy seasons into Pandemic, and so on) |
| Base games counted | **450** |
| Weight of a game | **Its number of user ratings** (`usersrated`), the base game's own count. Catan has 145,832; the 500th game has 11,316. This is better than a weight made from the rank: it is the real head-count, so it shows that Catan is played by thirteen times as many people as game 500, where a rank only says "first" and "last" |
| Clustering | By fingerprint, not by theme or by BGG's own categories. Every title's motif is listed in §10, so the count can be checked |

### Coverage

| | Games | Unweighted | Weighted by ratings |
|---|---|---|---|
| The 25 motifs, near and far casts | 395 of 450 | **87.8%** | **90.6%** |
| The 25 motifs, near casts only | 215 | 47.8% | 52.2% |
| The first 14 motifs alone (the old plan) | 109 | 24.2% | 23.5% |
| The moulds live today (13, plus Hush) | 112 | 24.9% | 24.4% |
| Who Goes Boo?, a one-off of ours (Betrayal at House on the Hill, 52) | 1 | 0.2% | 0.4% |
| Left out (below) | 54 | 12.0% | 9.0% |

The old plan covered under a quarter of what BGG's voters play. That is Nam's worry in one number: a visitor who plays Catan, Wingspan or Pandemic found nothing of theirs.

**The smallest set that reaches 80%:** twelve motifs give 79.8% weighted, and a thirteenth passes it. In order of weight: Worker placement 13.8%, Engine building 11.0%, Draft & place 10.4%, Crisis co-op 10.2%, Area control 7.5%, Network building 4.8%, Hand & pile 4.7%, Pick at once 4.2%, Deck building 4.0%, Raise or call 3.4%, Clue & guess 3.1%, Push your luck 2.8%; then Quiet co-op 1.9%, which we have (Hush), for 81.8%. Seven of the thirteen are new, and the top six are all new.

### Coverage by BGG's own categories

BGG tags each game with one or two of its categories, so a game can count in two rows. "Old plan" is the first 14 motifs.

| BGG category | Base games | In a motif (weighted) | Near casts only (weighted) | Old plan (weighted) |
|---|---|---|---|---|
| Strategy | 208 | **94.2%** (96.7%) | 49.5% (53.5%) | 8.2% (6.7%) |
| Family | 171 | **91.8%** (94.7%) | 59.1% (67.0%) | 35.7% (33.1%) |
| Thematic | 75 | **73.3%** (77.4%) | 26.7% (25.8%) | 9.3% (10.9%) |
| Party | 47 | **95.7%** (97.6%) | 68.1% (67.7%) | 87.2% (89.8%) |
| Abstracts | 23 | **60.9%** (68.9%) | 26.1% (47.2%) | 8.7% (4.0%) |
| Wargames | 10 | **60.0%** (67.4%) | 10.0% (13.0%) | 0% |
| Customisable card games | 7 | **42.9%** (47.6%) | 0% | 0% |
| Children's | 4 | **75.0%** (76.0%) | 50.0% (51.9%) | 25.0% (27.9%) |

What it says. **Party was already done:** the old plan held 87% of BGG's party games, and it held 8% of the strategy games and a third of the family games. The new motifs take strategy to 94% and family to 92%. **Thematic is the weak one** (73%, and only 27% near): it is the home of story boxes, sandbox adventures and campaign dungeon games, which are content more than recipe. Abstracts, wargames and customisable card games are mostly left out on purpose (below). The "near" column is the honest reach of one mould each: about half of strategy is far casts, games that stack a second system on the recipe.

| Popularity band | Base games | In a motif |
|---|---|---|
| 1–50 | 48 | 47 |
| 51–100 | 47 | 40 |
| 101–250 | 140 | 125 |
| 251–500 | 215 | 183 |

**How to read it.** BGG's voters are hobbyists. The list under-counts the mass market and leaves out digital party games (Kahoot!, Jackbox, Gartic Phone) altogether, so motifs 1, 2, 4, 5, 6 and 13 look tiny here (0.2% to 0.6% each) and are not. They stay: the old sources (the party top 25, the Spiel des Jahres winners, retailer bestsellers) put them at the front of the mass market, and they are what a room of 8 to 12 plays. The BGG list tells us what was missing, not what to drop.

### Did the data ask for a new motif? The candidates, tested

| Candidate | Verdict | The data |
|---|---|---|
| Worker placement | **Motif 15** | 67 games, 13.8%: the largest cluster on the list |
| Engine and tableau building | **Motif 16** | 41 games, 11.0% |
| Deck building | **Motif 21**, apart from 16 | 19 games, 4.0%. The draw-play-buy-discard cycle is its own loop: cards go back into a deck, not onto the table |
| Tile laying | **Motif 17**, named Draft & place | 38 games, 10.4%. The shared beat is "take from the offer, fit it into a layout"; tiles, dice and cards are what the beat is made of |
| Route and network building | **Motif 20** | 12 games but 4.8%: Catan is rank 1 and Ticket to Ride rank 10 |
| Area control | **Motif 19** | 32 games, 7.5% |
| Roll-and-write, flip-and-write | **Motif 24**, named One draw, every sheet | 9 games, 1.6%. Small, but the cheapest strategy mould for phones and it has no player cap |
| Co-op against the game | **Two motifs: 18 and 22** | Co-op is no outlier: 53 games, 12.1%. They split in two by fingerprint. Crisis co-op (Pandemic, rank 3): act, then the game strikes back. Quiet co-op (Hanabi 45, The Mind 81): hidden hands and limited talk. **Hush is already the mould of the second** |
| One against many | **Motif 23 for the hidden-movement half; no motif for the rest** | The overlord dungeon games (Descent, Imperial Assault, HeroQuest) have the Crisis co-op beats with a player running the monsters. Their own publishers moved that seat to an app. They are far casts of 18. The hidden-movement games (Scotland Yard, Letters from Whitechapel, Fury of Dracula) share a fingerprint with the notebook deduction games (Clue, Cryptid): 12 games, 1.6% |
| Real-time and dexterity | **Motif 25 Flick, a tail motif** | The data calls dexterity an outlier on BGG: 6 base games, none above rank 234, 0.7% in all. Three are flick games (Crokinole, ICECOOL, PitchCar), which a phone can carry. Jenga, Rhino Hero and KLASK need hands and stay out. Real-time co-op (Magic Maze, 5-Minute Dungeon, Escape) casts from Hush |

### Left out, and why

| Genre | Games | Weighted | Examples (rank) | Why |
|---|---|---|---|---|
| Two-player battle games and collectable card duels | 13 | 2.3% | Magic: The Gathering (66), Star Wars: Rebellion (89), Memoir '44 (118), Android: Netrunner (121), War of the Ring (163), X-Wing (167) | Two players only, and the product is a card pool of thousands or a box of miniatures: content, not a recipe. Magic alone is a company |
| Abstract duels | 9 | 2.0% | Chess (72), Hive (75), Santorini (70), Onitama (169), Go (276), Stratego (290), Battle Line (280), Hanamikoji (232), Hey, That's My Fish! (208) | Open information, two players, no room and no reveal: nothing a phone party adds. Chess and Go are served free by huge dedicated sites. Each is its own game, so no mould casts the others. Without them the base is 441 games and coverage is 89.6% (92.5% weighted). Backgammon and Battleship are not here: they are far casts of 14 and 23 |
| Story and puzzle boxes | 10 | 1.5% | T.I.M.E Stories (135), Chronicles of Crime (173), The 7th Continent (204), Sherlock Holmes Consulting Detective (205), MicroMacro (249), EXIT (461) | Played once. The game is the written case, so each box is new authoring, not a cast |
| One-offs | 11 | 1.4% | Survive (142), Food Chain Magnate (192), Villainous (202), Labyrinth (328), Hegemony (415), Sequence (439), three solo games, Cribbage (500) | No family on the list |
| Sandbox adventures | 6 | 0.8% | Mage Knight (99), Star Wars: Outer Rim (349), Merchants & Marauders (372), Firefly (443) | Two to four hours, a rulebook each, small family |
| Open trading | 2 | 0.5% | Bohnanza (49), Chinatown (447) | The trade beat lives on inside motif 20 (the Catan shape). On its own it has two hits |
| Hands-only dexterity | 3 | 0.3% | Jenga (291), KLASK (444), Rhino Hero (454) | The fun is in the hands; a screen fakes it |

## 3. The summary table

In "Famous casts" a number is the rank by number of ratings; a title with no number is not in the BGG 500 (mass-market and digital hits).

| # | Motif | Recipe | Fingerprint (↻ = what repeats) | Mould | Ours that are casts | Famous casts |
|---|---|---|---|---|---|---|
| 1 | **Answer & vote** | Everyone answers a prompt in secret, the answers face off, the room votes, points. Repeat per prompt. | Prompt → everyone answers in secret → answers shown → everyone votes → score ↻ per prompt | **Zingers** (ours) | — | Cards Against Humanity 124, Apples to Apples 255, Quiplash, What Do You Meme?, Fibbage, Balderdash |
| 2 | **Answer & check** | A question goes up, everyone answers at once, the right answer is shown, the standings move. Repeat per question. | Question → everyone answers at once → a key marks them (the truth, the majority, or the first right tap) → standings ↻ per question | **Sure Thing** (ours) | Mine! (far) | Wits & Wagers 337, Spot it! 210, SET 384, Kahoot!, Scattergories 487, Trivial Pursuit, Herd Mentality |
| 3 | **Clue & guess** | One player sees a secret and gives a clue. The others guess. The closer the guess, the more points. Then the next clue-giver. | One player sees a secret → gives a clue → the others guess → the secret is shown → score by how close ↻ the clue-giver moves on | **Palette** (ours) | Fox & Owl | Codenames 9, Dixit 20, Mysterium 53, Just One 92, Decrypto 140, Wavelength 259, Hues and Cues, Pictionary |
| 4 | **Chain** | Everyone makes something and passes it on. Everyone remakes what they got. At the end the chains are shown. | Everyone makes something → all pass along → everyone remakes what they got ↻ until home → the chains are shown | **Pass the Pencil** (ours) | — | Telestrations 239, Gartic Phone |
| 5 | **Odd secret** | Everyone shares a secret except one. Each gives a clue, the room talks and votes, the odd one is unmasked. | Deal: all share a secret but one → each gives a clue in turn → talk → everyone votes → unmask ↻ or end | **Odd One Out** (ours) | — | Spyfall 219, The Chameleon, Undercover, A Fake Artist Goes to New York, Insider |
| 6 | **Night & day** | Secret roles. At night the bad side picks a victim. By day everyone talks and votes one player out. Repeat until a side wins. | Deal roles → night: secret picks → dawn: who is gone → talk → everyone votes one out → reveal ↻ until a side wins | **Fleeced** (ours) | — | One Night Ultimate Werewolf 120, The Werewolves of Miller's Hollow 423, Blood on the Clocktower 428, Mafia, Among Us |
| 7 | **Team missions** | Secret roles. A leader picks a team, everyone votes on it, the team passes or sinks the mission in secret. First side to three wins. | Deal roles → a leader picks a team → everyone votes yes or no → the team acts in secret → reveal ↻ until a side has enough | **Mutiny** (ours) | — | The Resistance 69, Avalon 87, Secret Hitler 98 |
| 8 | **Push your luck** | Draw again or stop. Stop and you bank it; bust and you lose the round's haul. First to the goal wins. | Draw → safe or bust → push on or bank ↻ until out → score the round ↻ to a goal | **High Board** (ours) | Moon Dash | King of Tokyo 16, Quacks 30, Flip 7 143, Diamant 178, Can't Stop 226, Yahtzee 287, Farkle, Blackjack |
| 9 | **Hand & pile** | On your turn play a card from your hand to the pile, or draw. Its effect hits someone. First out of cards, or last one in, wins. | Deal hands → your turn: draw or play a card to the pile → its effect lands on someone ↻ round the table → someone goes out (or is the last in) → score | **Spin Cycle** (ours) | **Boom Brew** (far; stays visible), Thumbs Down (far) | Love Letter 21, Jaipur 35, Munchkin 43, Exploding Kittens 67, UNO 105, Rummikub 214, Phase 10 467, Crazy Eights, Skip-Bo |
| 10 | **Tricks** | Everyone calls how many tricks they will take. Each plays one card in turn, the best card takes the trick. Score against your call. | Deal → everyone calls → lead → each plays one card in turn → the best takes the trick and leads ↻ until hands are empty → score against the call | **Called It!** (ours) | — | The Crew 54, SCOUT 126, Tichu 313, Skull King 320, Wizard 395, Hearts, Spades, Euchre |
| 11 | **Pick at once** | Everyone picks one card in secret, all are shown together, then the hands pass on. Repeat until the hands are empty. | Everyone picks one in secret → all shown together → resolve → hands pass on ↻ until hands are empty → score | **Picnic Pass** (ours) | — | 7 Wonders 6, Sushi Go! 44, Heat 64, Colt Express 94, Take 5 115, Draftosaurus 304 |
| 12 | **Raise or call** | A stake is on the table. On your turn raise it or end it. Then the reveal, and someone pays. | A stake is on the table → your turn: raise it or end it ↻ round the table → the reveal → someone pays ↻ | **Lids Up** (ours) | Sold! | Coup 46, Sheriff of Nottingham 82, For Sale 106, Ra 114, No Thanks! 123, Skull 130, Liar's Dice 310, Poker 457 |
| 13 | **Bet on chance** | Place your bets, chance moves the field, checkpoints pay out. Repeat to the finish. | Place bets → chance moves the field ↻ → a checkpoint pays out ↻ to the finish | **Shell Out** (ours) | — | Camel Up 131, Downforce 356, Ready Set Bet, Roulette, Bingo |
| 14 | **Roll & move** | Roll, move, and do what your space says. Round the table until someone finishes or one player is left. | Your turn: roll → move → the space you land on resolves ↻ round the table → a finish or a last player in | **Crowd Pleaser** (`crowd`, ours, in build) | — | Monopoly 76, Talisman 335, Backgammon 354, The Game of Life 382, Magical Athlete 469, Ludo, Sorry!, Snakes and Ladders |
| 15 | **Worker placement** | Take turns putting your few workers on shared action spots; a taken spot is closed. When all are placed, collect, pay upkeep, go again. | Round opens → your turn: place one worker on a free spot → take its action now ↻ round the table until the workers are out → workers come home, upkeep ↻ a set number of rounds → score | **To build: `errand`** | — | Agricola 15, Everdell 23, Dune: Imperium 31, Lords of Waterdeep 32, Lost Ruins of Arnak 33, Stone Age 39, Viticulture 40 |
| 16 | **Engine building** | On your turn take resources or buy a card. Every card you own makes your later turns stronger. Someone hits the goal, then count. | Your turn: gain (resources, cards) or build (pay a card into your tableau) → the tableau pays out or discounts from then on ↻ round the table → an end trigger → final count | **To build: `tinker`** | — | Wingspan 4, Terraforming Mars 5, 7 Wonders Duel 8, Splendor 13, Puerto Rico 19, Ark Nova 28, Race for the Galaxy 34, Machi Koro 91 |
| 17 | **Draft & place** | Take one piece from the shared offer, fit it into your own layout, score the pattern. Repeat until the layouts are full. | The offer refills → your turn: take a piece from the offer → place it in a layout under a fit rule → score now or at the end ↻ round the table until the pieces run out → count the patterns | **To build: `plot`** | — | Carcassonne 2, Azul 7, Patchwork 18, The Castles of Burgundy 22, Cascadia 36, Kingdomino 42, Sagrada 55, Scrabble 97 |
| 18 | **Crisis co-op** | One team against the game. On your turn do a few actions to hold the threat back, then the game strikes. Finish the goals before the board is overrun. | Deal roles → your turn: a few actions (move, fix, share, collect) → draw your reward → the game's turn: threat cards add trouble, overflow spreads ↻ round the table → all win at the goals, all lose when a track fills | **To build: `rescue`** | — | Pandemic 3, Gloomhaven 25, Spirit Island 27, Forbidden Island 41, Robinson Crusoe 61, Arkham Horror 77, Flash Point 168, Horrified 247 |
| 19 | **Area control** | Each round add pieces to the map and move them. Where rivals meet, they fight. Hold the most regions to score. | Round: gain pieces → your turn: place or move on the shared map → contested regions resolve (dice, cards or a plain majority) ↻ round the table → score the regions held ↻ a set number of rounds | **To build: `turf`** | — | Scythe 12, Small World 17, Root 26, Blood Rage 47, Twilight Struggle 48, Risk 79, A Game of Thrones 86, El Grande 112 |
| 20 | **Network building** | Collect cards, spend a matching set to claim a link or a site on the map, and connect your goals before the spots run out. | Your turn: gain cards (draw from an offer, or a roll that pays every player) → trade, if the cast has it → spend a set to claim a link or site on the shared map; a claimed spot is closed ↻ round the table → an end trigger → score the network and the goals | **To build: `lines`** | — | Catan 1, Ticket to Ride 10, Power Grid 24, Brass: Birmingham 29, Terra Mystica 51, Concordia 62, Thurn and Taxis 244 |
| 21 | **Deck building** | Draw five cards from your own deck, play them for coins, buy one better card into the deck, discard. The deck gets stronger every lap. | All start with the same weak deck → your turn: draw a hand → play it all → buy a card from the market into your discards → discard all, redraw ↻ → an end trigger (piles empty, a race won, a rival beaten) → count | **To build: `stack`** | — | Dominion 11, Star Realms 58, Clank! 60, The Quest for El Dorado 110, Aeon's End 181, Legendary 198, Hero Realms 250, Ascension 387 |
| 22 | **Quiet co-op** | One team. Everyone holds hidden cards. Together get them onto the shared piles in the right order, with talking limited. A wrong card costs a life. | Deal hidden hands → signal within the limit (or not at all) → a card goes to the shared piles → the right order holds, the wrong one costs a life ↻ until the cards are out or the lives are gone ↻ per level | **Hush** (ours) | — | Hanabi 45, The Mind 81, Sky Team 93, Magic Maze 186, Bomb Busters 318, The Game 393, 5-Minute Dungeon 466 |
| 23 | **Hunt & deduce** | Something is hidden. On your turn probe for it; a true but partial answer comes back. Narrow it down and name it first. | A secret is set (a case, a place, a hidden player's position) → your turn: probe (ask, suggest, search) → a true partial answer → everyone narrows it down ↻ round the table → an accusation: right wins, wrong pays | **To build: `trail`** | — | Clue 211, Scotland Yard 282, Cryptid 293, Letters from Whitechapel 311, The Search for Planet X 336, Fury of Dracula 350, Battleship 450 |
| 24 | **One draw, every sheet** | One roll or flip for the whole room. Everyone uses it on their own sheet at the same time. Best sheet wins. | A shared draw (dice or a card) → everyone picks how to use it and marks their own sheet, all at once → bonuses on the sheet chain ↻ until the draws run out or a sheet is full → score the sheets | **To build: `tally`** | — | Cartographers 85, Welcome To... 100, That's Pretty Clever! 136, Tiny Towns 209, Qwixx 342, Railroad Ink 366 |
| 25 | **Flick** | On your turn pull back and flick your piece across the board. Where it stops scores, and it can knock rivals away. | Your turn: aim → flick → the pieces settle → score or position ↻ round the table ↻ a set number of rounds or laps | **To build: `flick`** | — | Crokinole 234, ICECOOL 453, PitchCar 476 |

No motif (a one-off): **Who Goes Boo?**

## 4. Each motif: what bends, what breaks, and why this mould

### Motifs 1–14: the moulds we have

Nothing in the BGG data argues for a merge or a split among the first 14. Two splits were tested and turned down: auctions out of Raise or call (8 games, about 1.5% weighted: Ra, Modern Art, For Sale, High Society; still the same two-button turn), and racing out of Pick at once (Heat, Flamme Rouge, Jamaica: a secret pick shown together, with a track for the picks to land on). One thing changed: **Hush is no longer a one-off** (motif 22).

| # | Motif | A cast may change | It breaks the motif when | Why this mould carries the others |
|---|---|---|---|---|
| 1 | Answer & vote | The answer's form (text, a card from a hand, a caption, a drawing); who votes (the room or one judge); head-to-head or all-in. *Fibbage and Balderdash:* the answers are lies and the vote is "pick the truth". Also Drawful, Joking Hazard, Superfight | Nobody judges the answers (→ 2); the prompt comes from a player as a clue to a secret (→ 3) | Zingers has every beat, with free text (the hardest input) and a room vote (the hardest reveal). A judge is a vote with one voter; a card hand is a text box with fixed choices. Cap 10 |
| 2 | Answer & check | The key (a fact, the majority's answer, a named player's own answer); scoring (speed, a wager, a streak); the clock (fixed, or "first right tap ends it": Spot it!, SET, Jungle Speed). Also Family Feud, Blank Slate, Hitster, Boggle | The players judge each other (→ 1); the key is a secret one player hints at (→ 3) | Sure Thing has the question, the all-at-once answer, the reveal and the swing in the standings, at our top cap of 12. Herd Mentality swaps the key for the majority; Mine! shortens the clock to "first tap wins" |
| 3 | Clue & guess | The clue (one word, two, a drawing, a picture card, live talk); the guess (a spot on a board, a card, a typed word); teams; one guess or several; the reverse (all clue, one guesses: Just One, So Clover!). Far: timed team games (Taboo, Monikers); a hidden culprit among the guessers (Deception) | The clue-giver is unknown, or the guessers vote on each other | Palette is the motif with nothing added: one clue-giver, everyone guesses at once on one board, closeness scores. Wavelength is Palette on a dial. Fox & Owl adds teams and a board that lasts; a drawing game swaps the clue for the Pass the Pencil canvas |
| 4 | Chain | What is made (a drawing, a sentence, a line of a story); the chain's length; dares; a vote for the best page at the end | A score per round, or no passing | The only game we have, and the motif's two hits are the same game |
| 5 | Odd secret | The secret (a word pair, a place, a picture); the clue (a sentence, a question, a pen stroke); one round or several; a last guess by the odd one | A night, powers that remove players (→ 6) | Odd One Out has the deal, the clue round, the vote and the unmasking, with several rounds and an optional blank role, at cap 12. Spyfall and The Chameleon are it with one round and a last guess |
| 6 | Night & day | The roles; who knows whom; what the dead may do; one night only | No night (→ 5); missions in place of a vote-out (→ 7) | Fleeced has the app as narrator, the same-screen night, the vote-out and the dead still playing, at cap 12: the worst case for faces on one phone. Cutting roles gives Mafia; one night gives One Night |
| 7 | Team missions | The roles and whispers; the team sizes; a power after a mission (Secret Hitler); the last guess (Avalon) | Players are voted out (→ 6) | Mutiny is live, QA'd and already the model for docs/kits/hidden-roles.md. Avalon is Mutiny with roles added: Nam's own example of an adaptation |
| 8 | Push your luck | Cards, dice or chips from a bag (Quacks); one player in turn or everyone at once (Diamant); what a bust costs; action cards. Far: roll, keep and re-roll with no bust (Yahtzee, King of Tokyo) | No choice to stop (→ 9, see Boom Brew in §7) | High Board is the current hit's shape (Flip 7), turn-based with action cards and eight tableaux on one phone. Moon Dash is the same beats played all at once: one dial |
| 9 | Hand & pile | What makes a card legal; the effects; draw-then-play or play-or-draw; the end (go out, or last in). Far: sets and melds (Rummikub, Jaipur, Lost Cities, Phase 10); hidden teams on top (Saboteur, BANG!); a level race (Munchkin) | A trick with a winner (→ 10); everyone playing at once (→ 11) | Spin Cycle has the hand, the legal-card rule, effects on a neighbour, stacking, a whole-table effect and scored hands, on the D11 skeleton. It is the shape of UNO, the mass market's best-known card game. Far casts change the end: Boom Brew and Thumbs Down end by knockout, and Thumbs adds hidden roles on top without changing the turn |
| 10 | Tricks | The call (exact, or none: Hearts); trumps; the deck; partners; co-op goals (The Crew). Far: climbing games (SCOUT, Tichu, President), where "follow" becomes "beat it or pass" and the goal is to go out | No trick: cards land on one pile with effects (→ 9) | Called It! has the call, the lead, the follow, the trick winner and the score against the call. Hearts cuts the call; Spades adds partners |
| 11 | Pick at once | Whether hands pass (Sushi Go!, 7 Wonders) or not (Take 5, Libertalia); what the picks do when shown; the rounds. Far: the picks move pieces on a track or a board (Heat, Flamme Rouge, RoboRally, Colt Express) | Turns (→ 9); the picked cards build an engine that is the point of the game (→ 16) | Picnic Pass has the secret pick, the joint reveal, an effect between neighbours and the pass. Take 5 cuts the pass and resolves the picks in order |
| 12 | Raise or call | What the stake is (a claim about hidden dice, a bid in coins, a claimed role, a row of cards that keeps growing: Coloretto); what "end it" means (call the bluff, take the lot, fold); who pays. Far: Poker (several betting rounds), Coup (the claim is a role), the big auction games (Ra, Modern Art) | No escalation round the table | Lids Up has the escalation, the call, the reveal and a side-pick for everyone who is not in the duel, so nobody watches. Sold! is the same two-button turn with coins for claims |
| 13 | Bet on chance | What runs (racers, a wheel, dice, a drawn number); bets in turn or all at once; one checkpoint or many | Skill decides the result | Shell Out has bets in turn, a chance step each turn and two payouts (the leg and the race). A wheel game is one bet round and one checkpoint |
| 14 | Roll & move | What a space does (buy, pay, bump a rival, draw a card, a shortcut); one piece or several; money or none. Far: a race with gears and a bust (Formula D); two players and fifteen pieces each (Backgammon) | No dice and no track | Crowd Pleaser (docs/games/crowd.md) is designed and in build: a short property lap, mechanics from the Landlord's Game family. Every rule is data, so cutting money and adding pieces gives a Ludo cast, and cutting both gives Snakes and Ladders |

### Motifs 15–25: the new ones

Working ids only: each gets a name, a theme and a web check in its own design doc. Mechanics only, never a name or a look. Hush (22) is the one that is already ours.

| # | Motif | A cast may change | It breaks the motif when | The mould (mechanics only) |
|---|---|---|---|---|
| 15 | Worker placement | How many workers; spots that open round by round; dice as workers (Marco Polo, Troyes); a personal board the actions fill (Agricola, Caverna); what upkeep costs. Far: one piece that walks a loop of spots (Great Western Trail, Istanbul, Tokaido); a deck that pays for the spots (Dune: Imperium, Lost Ruins of Arnak) | Nothing is ever blocked (→ 16); map adjacency is the score (→ 20) | `errand`, from the Lords of Waterdeep and Stone Age shape: three workers each, about a dozen spots, a taken spot is closed, resources fill orders for points, five rounds. One spot hands out the first seat, one lets you copy a taken spot. The personal farm board is a cast's addition |
| 16 | Engine building | The currency; when a card pays (once when built, every turn, on a shared roll: Machi Koro, Space Base; when its row is used: Wingspan); a shared map as the end clock (Terraforming Mars); two players and a pyramid of cards (7 Wonders Duel). Far: a role pick decides the action and everyone follows (Puerto Rico, Race for the Galaxy, Citadels); civilisation-length games (Through the Ages) | The cards go back into a deck you redraw (→ 21); everyone picks at once and passes the rest (→ 11); a spot can be blocked (→ 15) | `tinker`, from the Splendor shape with card powers added: a face-up market, "take resources or buy a card", and three kinds of power as data (a discount for ever, a bonus when built, an income when triggered). A race to a score, with shared goal tiles. Wingspan and Machi Koro casts are then card lists |
| 17 | Draft & place | What a piece is (a tile, a die, a card, a shape); the fit rule; the price (free, coins, time: Patchwork); a penalty for pieces you cannot place (Azul); goals that change per game (Cascadia). Far: one shared map and a claim on what you placed (Carcassonne, Kingdom Builder); words as the fit rule (Scrabble: a dictionary per language); real time (Galaxy Trucker) | Everyone gets the same piece (→ 24); the pieces are fighters that hold regions (→ 19) | `plot`, from the Kingdomino and Cascadia shape: an offer row, your pick sets your seat in the next pick, a small grid of your own, and three scoring rules drawn per game. The shared map is one switch (one layout for all, plus a claim marker), which gives the Carcassonne cast |
| 18 | Crisis co-op | The board (a map, a row of cards); the roles; the goals; how the threat spreads; the loss tracks. Far: a hidden traitor (Battlestar Galactica, Dead of Winter, Shadows over Camelot); heroes and monsters on a scenario map, the app running the monsters (Gloomhaven, Descent, Zombicide, Mansions of Madness); card heroes against a villain deck (Marvel Champions, Sentinels); everyone plans at once (Spirit Island); real time (Space Alert) | Hidden hands and limited talk are the game (→ 22); one player can win alone | `rescue`, from the Pandemic and Forbidden Island shape: a few actions, then draw, then the game's turn from a threat deck that reshuffles its discards on top. About a dozen places, three goals, two ways to lose, a power per role. The app runs the threat deck, which is the fiddly half of the paper games |
| 19 | Area control | How a clash resolves (dice: Risk; a secret card each: Game of Thrones, Kemet; a plain majority with no fight: El Grande, Ethnos); orders in turn or all at once (Diplomacy); a power per side (Small World). Far: fully different sides (Root); cards drive the moves, two players (Twilight Struggle); an economy and a tech tree on top, three hours or more (Eclipse, Twilight Imperium, Scythe) | Nothing can be contested | `turf`, from the Small World and El Grande shape: about a dozen regions, six rounds, no knock-outs, a region scores for whoever holds most. Everyone sets their moves at once and they are shown together, with one secret card each to settle a clash. That is the Game of Thrones beat, and it removes the wait |
| 20 | Network building | Where cards come from (an offer: Ticket to Ride; a roll that pays everyone on the map: Catan); open trade, or none; secret goal tickets; a robber-style block. Far: an auction for the turn and fuel to buy (Power Grid); a market and a second era (Brass); a board of your own to upgrade (Terra Mystica, Gaia Project); share-holding railways (Age of Steam) | The links are worth nothing (→ 17); pieces fight (→ 19) | `lines`, the larger shape of the two: a roll pays every player, a trade window, then spend sets to claim links and sites, with goal tickets. Turning off the roll and the trade and turning on the card offer gives the Ticket to Ride cast. See §7 |
| 21 | Deck building | A fixed market (Dominion) or a flowing row (Star Realms, Ascension); attacks on rivals; chips in a bag or dice in place of cards (Quarriors). Far: a board the cards move you along (Clank!, The Quest for El Dorado); co-op against a villain deck (Aeon's End, Legendary, Hogwarts Battle); bag-and-board (Orléans) | The cards stay on the table as a tableau (→ 16); the cards place workers (→ 15, as a far cast) | `stack`, from Dominion's mechanics, lite: a starting deck of ten, a hand of five, eight market piles, one buy per turn, the game ends when three piles are empty. Attack cards and a race track are switches |
| 22 | Quiet co-op | Turns or none; what may be signalled (nothing: The Mind; clue tokens: Hanabi; a spoken range: The Game); who sees which cards (Hanabi: all but your own); the clock as the limit, with talk allowed (5-Minute Dungeon, Escape). Far: a board in place of piles (Magic Maze); two players and dice (Sky Team) | A threat deck strikes back between turns (→ 18) | **Hush** (ours, built): hidden numbers, one shared line, no turns and no talk, lives, levels. It is the motif with nothing added. The far casts add a turn order and a signalling rule on top of the same piles |
| 23 | Hunt & deduce | Who holds the secret: the game (Clue, Cryptid, The Search for Planet X) or one player who moves each turn and leaves traces (Scotland Yard, Letters from Whitechapel, Fury of Dracula, Not Alone); whether an answer is private or public; the notebook. Far: two teams in real time (Captain Sonar); two players and a grid (Battleship) | The secret's holder gives free clues (→ 3); the room votes (→ 5) | `trail`, from the Clue and Cryptid shape: a hidden case, a probe each turn, a true partial answer, and a notebook the phone keeps for you. The hider seat is a switch: one player becomes the secret and moves every round |
| 24 | One draw, every sheet | Dice or cards; what the sheet is (number rows: Qwixx, That's Pretty Clever!; a map: Cartographers, Railroad Ink; a street: Welcome To...); whether the roller gets first pick; a nasty draw you mark on a neighbour's sheet (Cartographers). Far: real pieces placed on a grid in place of pen marks (Tiny Towns, My City, Karuba) | Players take different pieces from an offer (→ 17) | `tally`, from the Qwixx and Welcome To... shape: one draw gives two or three options, everyone picks one and fills a slot, rows and columns pay bonuses that chain. About 15 draws |
| 25 | Flick | What a stop scores (rings: Crokinole; a lap: PitchCar; doors passed: ICECOOL); knock-offs; teams | The game needs real hands (stacking, grabbing, balancing) | `flick`: pull back to aim, release to shoot, the server runs the physics so every screen sees the same shot. A ring-target board first, a race track as the cast |

### Motifs 15–25 on phones

Strategy games are long and built for 2 to 4. A Bragsly lite keeps every primary beat and cuts the count of rounds, the size of the board and the wait. The three tools that do most of the work: **everyone acts at once** wherever the beats allow it (the test in §1 calls that a cast), **the app does the upkeep** (shuffling, income, the threat deck, the scoring), and **a short clock with a default move**.

| # | Motif | On the phone, and on the TV | The player-count problem and the answer | Lite session |
|---|---|---|---|---|
| 15 | Worker placement | Phone: the spots as a grid of tiles, with a face on each taken one; my stock and orders in a drawer. TV: the same board, large, plus the standings | Blocking needs scarcity, so the board is for 2–5. The spot count grows with the room, and the cap is 6. The wait is the risk: 20 seconds a turn and a "next spot" you can queue | 5 rounds × 3 workers. About 25–30 min |
| 16 | Engine building | Phone: the market on top, my tableau below, rivals as a row of counts. TV: the market and every tableau | Turns are short (one action), so 2–5 play as on paper. At 6–8 everyone takes their action at once, and a clash over one market card goes by seat order | A race to a score that takes about 12 turns. 20–25 min |
| 17 | Draft & place | Phone: my grid fills the screen (5 × 5 fits 390 px), the offer above it. TV: every layout side by side | The offer grows with the room; cap 6 in turn order. The shared-map cast needs the TV, or a pinch-and-pan map | 12 picks each. 15–20 min. The easiest strategy mould to carry |
| 18 | Crisis co-op | Phone: the map, my role and my hand; the app runs the game's turn as a short show. TV: the map and the loss tracks | Paper co-op is 2–4, and one loud player can run the table. At 5–8 everyone plans their actions at once in 30 seconds, then they resolve in seat order. Hands are private on phones, which also quiets the loud player | A deck of about 30 threat cards. 20–30 min, win or lose |
| 19 | Area control | Phone: the map with a dozen regions, my pieces and my orders. TV: the map and the clashes, one by one | Maps crowd, and a player with no chance left picks the winner. The map grows with the room, cap 6 (8 in teams); six fixed rounds, no knock-outs, the scores hidden until the end | 6 rounds, all orders at once. 25–30 min |
| 20 | Network building | Phone: the map (about 20 sites), my cards, and a trade sheet: offer, tap to accept. TV: the map. Trade is better on phones than on paper, since offers can be private and are quick to count | Paper is 3–4. Every roll pays everyone and trade is open to all, so the off-turn players stay busy; cap 6 on a larger map | A lower goal score and a richer start. 30–40 min: the longest of our moulds |
| 21 | Deck building | Phone: my hand of five, one "play all" button, the market. TV: the market piles and each deck's size and score | The turns barely touch each other, so **everyone plays their turn at once**; only the market stock and the attack cards need an order. That lifts the cap to 8 and removes the wait | About 12 laps of the deck. 15–20 min |
| 22 | Quiet co-op | Live today: my hidden cards, the shared line, the lives. TV: the line and the tension | 2–8 already. The silence is the room's job, which is the fun | 7–14 min |
| 23 | Hunt & deduce | Phone: my private answers and a notebook that fills itself in. TV: the public clues and the board. The best fit of all: private answers are what phones are for | Every probe teaches the whole table something, so the wait is short; cap 8. With a hider, one phone holds the secret position | 15–20 min |
| 24 | One draw, every sheet | Phone: my sheet is the whole screen. TV: the draw, and every sheet's progress | **No cap.** Everyone plays every draw, so 12 or 40 play as well as 2. No wait at all | About 15 draws. 10–15 min |
| 25 | Flick | Phone: drag to aim on a small copy of the board. TV: the shot, in full. Without a TV each phone replays the shot | Turn order is the only limit; cap 8, in two teams above 4 | 4 rounds. About 10 min. New technology for us: physics that every screen agrees on |

## 5. The five table families

The big-table layout is locked once per family, not once per mould. Polish in one mould moves to its whole family. Strategy adds one family (the personal board) and gives the Board family a second, harder case (a map).

| Family | What the phone shows | Moulds | The hard case to solve first |
|---|---|---|---|
| **Stage** | No table. One task fills the screen; the TV is the stage | Zingers, Sure Thing, Palette, Pass the Pencil | Sure Thing at 12: the standings and "who is still answering" on 390 × 650 |
| **Circle** | Faces to talk about and vote on | Fleeced, Odd One Out, Mutiny | Fleeced at 12: twelve tappable faces plus their state, the vote and its reveal |
| **Card table** | My hand, the centre, and every rival | Spin Cycle, Called It!, Picnic Pass, High Board, Lids Up, Hush, `stack` | High Board at 8: seven rivals' tableaux and my own. Spin Cycle: a hand of 15 or more. `stack` adds a market of eight piles |
| **Personal board** (new) | My own sheet, grid or tableau fills the phone; a shared offer sits on top; rivals are small pictures | `tally`, `plot`, `tinker` | `tinker` at 6: a tableau of 15 cards with powers, the market, and five rivals' engines at a glance |
| **Board** | A shared board, and my own pocket. Two kinds: a **track** (Shell Out, `crowd`, `flick`) and a **map of sites** (`errand`, `rescue`, `turf`, `lines`, `trail`) | Shell Out, `crowd`, `errand`, `rescue`, `turf`, `lines`, `trail`, `flick` | A map of 12 to 20 tappable sites on a phone with no TV in the room. `errand` is the first: its "map" is a plain grid of spots |

## 6. All our games

21 are live; Crowd Pleaser is in build.

| id | Game | Motif | Verdict |
|---|---|---|---|
| zingers | Zingers | 1 Answer & vote | **Mould** |
| surething | Sure Thing | 2 Answer & check | **Mould** |
| mine | Mine! | 2 Answer & check | Cast of surething (far: the first right tap ends the question). Hidden |
| palette | Palette | 3 Clue & guess | **Mould** |
| drop | Fox & Owl | 3 Clue & guess | Cast of palette (near: teams, several guesses). Hidden |
| pencil | Pass the Pencil | 4 Chain | **Mould** |
| oddone | Odd One Out | 5 Odd secret | **Mould** |
| fleeced | Fleeced | 6 Night & day | **Mould** |
| mutiny | Mutiny | 7 Team missions | **Mould** |
| highboard | High Board | 8 Push your luck | **Mould** |
| moondash | Moon Dash | 8 Push your luck | Cast of highboard (near: everyone at once). Hidden |
| spin | Spin Cycle | 9 Hand & pile | **Mould** |
| brew | Boom Brew | 9 Hand & pile | Cast of spin (far: ends by knockout). **Stays on the landing page**, marked as a cast of Spin Cycle: Nam's decision, 7 Dec (§7) |
| thumbs | Thumbs Down | 9 Hand & pile | Cast of spin (far: knockout, hidden roles on top). Hidden |
| calledit | Called It! | 10 Tricks | **Mould** |
| picnic | Picnic Pass | 11 Pick at once | **Mould** |
| bigfib | Lids Up | 12 Raise or call | **Mould** |
| going | Sold! | 12 Raise or call | Cast of bigfib (near: coins for claims). Hidden |
| shellout | Shell Out | 13 Bet on chance | **Mould** |
| crowd | Crowd Pleaser | 14 Roll & move | **Mould** (designed 7 Dec, in build; on the landing page when it ships) |
| hush | Hush | 22 Quiet co-op | **Mould** (was a one-off: the BGG data shows a family behind it, §2). Proposed for the landing page (§7) |
| whoboo | Who Goes Boo? | none (nearest: 18, with a traitor) | One-off. Hidden; nothing is cast from it |

**On the landing page (14):** the 13 moulds zingers, surething, palette, pencil, oddone, fleeced, mutiny, highboard, spin, calledit, picnic, bigfib, shellout, and **brew**, shown right after spin and marked as its cast.
**To add:** hush (if Nam agrees, §7), then crowd when it ships.
**Hidden (6):** mine, drop, moondash, thumbs, going, whoboo. Hidden means off the landing page; the code, docs and tests stay, each stays playable by room link, and each comes back as a cast once its mould is locked.

## 7. The judgment calls

### Decided by Nam

| Call | Decision |
|---|---|
| **The scope** | Every popular genre, not only party games: strategy, co-op and dexterity too. The keyword is *popular*. If people play a game and look for a digital version, Bragsly has an adaptation or a mould that can carry one. Strategy moulds are harder to adapt from; there is still a recipe |
| **Boom Brew** | Stays visible on the landing page, marked as a cast (an adaptation) of Spin Cycle. It is the first game and Nam has QA'd it the most. By fingerprint it is still a Hand & pile game: its turn is "play cards, then you must draw", with no choice to stop and bank, so it is not Push your luck. It is a far cast because it ends by knockout |
| **A recipe per mould** | Every motif has one, in §3 |

### Open: Nam decides

| Call | What this doc did | The other way |
|---|---|---|
| **Hush on the landing page** | Made Hush the mould of Quiet co-op (Hanabi 45, The Mind 81 and eight more) and proposed to show it: it is built, and it would be the first co-op game a visitor sees | Keep it hidden until `rescue` exists, and show the two co-op moulds together |
| **Two co-op motifs** | Split co-op by fingerprint: 18 (act, then the game strikes back) and 22 (hidden hands, limited talk). Neither mould can cast the other's games | One "co-op" motif with `rescue` as the mould. Then Hanabi and The Mind are not casts of anything, and Hush is a one-off again |
| **Catan and Ticket to Ride in one motif** | One motif, Network building, with the Catan shape as the mould (a roll that pays, a trade window, build) and Ticket to Ride as the cast with the roll and the trade switched off. Where the cards come from is "what a beat is made of" | Two motifs: "Produce, trade & build" and "Claim routes". Truer to how the two feel, but a second map mould to build |
| **Dungeon crawlers under Crisis co-op** | Gloomhaven, Descent, Zombicide and the like are far casts of `rescue`: heroes act, then the game's monsters act. With the traitor games and the card-hero games, the far casts are 24 of the motif's 43 games (5.1% weighted of its 10.2%). A real cast needs scenario maps and a monster script, so it is the farthest kind of far | A 26th motif, "Dungeon crawl", with its own mould. Decide after `rescue` is locked |
| **Hybrids** | A game with two systems is filed under the beat its turn starts with, as a far cast: Dune: Imperium and Lost Ruins of Arnak under Worker placement, Clank! under Deck building, Everdell under Worker placement | Give "deck-building worker placement" its own mould. No: it is two moulds' kits on one table, and it should be built as a cast once both exist |
| **Flick** | Kept as motif 25 because Nam asked for dexterity and a phone can carry a flick. The data says it is a tail: 3 games, 0.4% | Drop it. It is last in §9 either way |
| **Three deduction moulds** | Kept Odd secret, Night & day and Team missions apart: each has a beat the others lack (the clue round, the night, the mission). They share one kit (docs/kits/hidden-roles.md) and one table family | Fold Odd secret into Night & day. That hides Odd One Out, an opening-four game |
| **Sold! under Raise or call** | An auction turn and a bluff turn are the same two buttons: raise the stake, or end it. The BGG auctions (about 1.5%) sit here as far casts | Give auctions their own motif with Sold! as the mould |
| **Mine! under Answer & check** | A spot-it round is a question whose clock is "the first right tap" | Give speed-matching its own motif (Spot it! 210, SET 384, Jungle Speed 381) |
| **Drawing games** | Pictionary-style games are casts of Palette with the Pass the Pencil canvas as the clue | Build a live draw-and-guess mould. Decide after Palette is locked and one drawing cast has been tried |

## 8. What every mould shares: lock these once, before the moulds

| # | Room-level piece | What to lock |
|---|---|---|
| 1 | **Room and lobby** | The code, the link and the QR; joining in under a minute; the host and passing the host on |
| 2 | **Who I am** | Name, face and colour, the same in every game and on the TV |
| 3 | **Player list** | One component at 2–12: who is here, who is the host, who is away, who is a bot |
| 4 | **Game choice** | The picker: covers judged as a set, player counts, session length, "fits this room" at a glance, hidden games off the list. With strategy moulds the picker needs a second axis: a quick game or a long one |
| 5 | **Game setup** | One options sheet: at most one clock choice and one or two rule switches, with defaults that need no reading |
| 6 | **Seating order** | One order that is also the turn order; how it is set and shown; games that ignore it (`noSeats`) |
| 7 | **Teams** | The split, the swap and team colours (needed by casts of Clue & guess, and by the co-op moulds, where the room is one team) |
| 8 | **Rejoin and leavers** | Reconnect to the same seat; a bot plays for a leaver at once; late joiners watch until the next game. A 30-minute game makes this matter more |
| 9 | **The big screen** | The TV as a spectator that sees nothing private; the same story as the phones (NAM-NGU 4c); a room with no TV still works |
| 10 | **The big-table layout** | The five families in §5, each solved at its cap on 390 × 650 |
| 11 | **The game frame** | The D11 skeleton, the D12 clock, D13 strings, the D14 reactions slot, how-to-play, the host's End game |
| 12 | **The results** | The show (NAM-NGU §7, D4c): the winner, the story of the game, highlights, the brag line; Play again and Change game; the room's running score across games. Co-op needs a "we won" and a "we lost" show |
| 13 | **Sound and motion** | One juice vocabulary (NAM-NGU 0b, D5): the same reveal, win and bust language in every mould |
| 14 | **Teach as you play** (new) | A strategy mould cannot open with a rules page. One pattern for all of them: the first round is guided, one beat at a time, and the legal moves are always lit |

## 9. New moulds to build, in order

The order is **popularity reach per build cost**. Reach is the motif's share of the BGG base weighted by ratings, near casts only (what one mould really delivers; the share with far casts is beside it). Cost is in points: 1 = a layout we have and no new system; 2 = a new family or a content-heavy card set; 3 = a map, an economy to balance, or a game-run opponent.

| Order | Working id | Motif | Family | Reach: near (with far) | Cost | Reach per cost | Why here |
|---|---|---|---|---|---|---|---|
| 0 | `crowd` | 14 Roll & move | Board (track) | 0.7% (1.1%) | in build | — | Finish it. Small on BGG, large in the mass market (Monopoly, Ludo), and it proves the track board |
| 1 | `plot` | 17 Draft & place | Personal board | 6.3% (10.4%) | 2 | 3.2 | The best ratio, and the easiest strategy mould for a phone. It opens the Personal board family. Carcassonne 2, Azul 7 |
| 2 | `tinker` | 16 Engine building | Personal board | 6.0% (11.0%) | 2 | 3.0 | A tie with `errand`; it goes first because it is the same family as `plot`, so the layout carries. The cost is the card set. Wingspan 4, Terraforming Mars 5, Splendor 13 |
| 3 | `errand` | 15 Worker placement | Board (map) | 9.3% (13.8%) | 3 | 3.1 | The largest motif on the list, and the plainest map (a grid of spots), so it is the first step into the map board |
| 4 | `rescue` | 18 Crisis co-op | Board (map) | 5.1% (10.2%) | 3 | 1.7 | Pandemic is rank 3, and it is the first full co-op mould. The cost is the game-run threat and its balance |
| 5 | `stack` | 21 Deck building | Card table | 2.6% (4.0%) | 2 | 1.3 | Sits on a family we have; all play at once, so it reaches 8 players. Dominion 11 |
| 6 | `tally` | 24 One draw, every sheet | Personal board | 1.2% (1.6%) | 1 | 1.2 | The cheapest of all, and the only strategy mould for a room of 12 or more. A good filler between two large builds |
| 7 | `turf` | 19 Area control | Board (map) | 3.1% (7.5%) | 3 | 1.0 | Large, but most of it is far (three-hour games). The lite needs the most balancing |
| 8 | `lines` | 20 Network building | Board (map) | 2.1% (4.8%) | 3 | 0.7 | By the ratio it is eighth: three near casts, and a map plus a trade sheet to build. **But Catan is rank 1 and Ticket to Ride rank 10**, the two titles a visitor is most likely to look for. If name pull counts for more than the ratio, build it fourth, before `rescue`. Nam's call |
| 9 | `trail` | 23 Hunt & deduce | Board (map) | 1.0% (1.6%) | 2 | 0.5 | A fine fit for phones, a small family. Clue 211 has mass-market pull that BGG under-counts |
| 10 | `flick` | 25 Flick | Board (track) | 0.4% (0.4%) | 3 | 0.1 | New technology for 3 games. Last |
| only if §7 goes that way | `scribble` | Live draw and guess | Stage | — | 2 | — | Only if a drawing cast of Palette proves to need its own beats |

**What each build buys** (coverage of the BGG base weighted by ratings, near and far casts): today 24.4% → `crowd` 25.4% → `plot` 35.8% → `tinker` 46.7% → `errand` 60.6% → `rescue` 70.8% → `stack` 74.8% → `tally` 76.4% → `turf` 83.9% → `lines` 88.7% → `trail` 90.3% → `flick` 90.6%. Four new moulds pass 70%; seven pass 80%.

Polish of the moulds we have still comes first, one family at a time so the layout work carries:

| Step | Do | Why this order |
|---|---|---|
| 0 | The room-level pieces in §8 | Every mould stands on them |
| 1 | **Circle:** Mutiny → Fleeced → Odd One Out | The kit is designed and Mutiny is its first port; Fleeced is the 12-face worst case |
| 2 | **Stage:** Zingers → Sure Thing → Palette → Pass the Pencil | The party front door, and the simplest layouts |
| 3 | **Card table:** Spin Cycle → High Board → Called It! → Picnic Pass → Lids Up → Hush | Six moulds on one layout; Spin Cycle sets the hand, High Board the rivals. Boom Brew is re-cast on Spin Cycle here |
| 4 | **Board (track):** Shell Out → `crowd` | `crowd` is built on a locked board layout |
| 5 | Prove each mould with its nearest cast | Moon Dash, Fox & Owl and Sold! come back first: if the port is not a chore, the mould is not done |
| 6 | **Personal board:** `plot` → `tinker` (→ `tally`) | The new family, started with its two best ratios |
| 7 | **Board (map):** `errand` → `rescue` → `turf` → `lines` → `trail` | One map layout, five moulds, from the plainest map to the busiest |

## 10. Every title, by motif

The 450 base games of the BGG top 500 (expansions out). The number after a title is its rank by number of ratings; (+2) means two more titles on the list were folded into it; † marks a far cast.

| Motif | Games | Titles |
|---|---|---|
| 1 Answer & vote | 2 | Cards Against Humanity 124; Apples to Apples 255 |
| 2 Answer & check | 5 | Spot it!† 210; Wits & Wagers 337; Jungle Speed† 381; SET† 384; Scattergories 487 |
| 3 Clue & guess | 10 | Codenames 9 (+2); Dixit 20 (+1); Mysterium 53; Just One 92; Decrypto 140; Deception: Murder in Hong Kong† 164; Concept 220; Wavelength 259; Taboo† 386; So Clover! 424 |
| 4 Chain | 1 | Telestrations 239 |
| 5 Odd secret | 1 | Spyfall 219 |
| 6 Night & day | 3 | One Night Ultimate Werewolf 120; The Werewolves of Miller's Hollow 423; Blood on the Clocktower 428 |
| 7 Team missions | 2 | The Resistance 69 (+1); Secret Hitler 98 |
| 8 Push your luck | 12 | King of Tokyo† 16 (+1); Quacks 30; Flip 7 143; BANG! The Dice Game† 151; Diamant 178; Can't Stop 226; Deep Sea Adventure 236; Port Royal 261; Zombie Dice 262; Yahtzee† 287; Pick-omino 418; Celestia 427 |
| 9 Hand & pile | 19 | Love Letter 21 (+1); Jaipur† 35; Munchkin† 43; Lost Cities† 50; Exploding Kittens 67; Saboteur† 88; BANG!† 103; UNO 105; Sea Salt & Paper† 170; Arboretum† 185; Rummikub† 214; Guillotine 218; Fluxx 270; Fantasy Realms† 271; Red7 298; Gloom 325; Monopoly Deal Card Game 417; Phase 10 452; Unstable Unicorns 463 |
| 10 Tricks | 8 | The Crew: The Quest for Planet Nine 54 (+1); SCOUT† 126; The Fox in the Forest 274; Tichu† 313; Skull King 320; Wizard 395; Cat in the Box: Deluxe Edition 412; The Fellowship of the Ring: Trick-Taking Game 458 |
| 11 Pick at once | 19 | 7 Wonders 6 (+1); Sushi Go! 44 (+1); Heat: Pedal to the Metal† 64; Colt Express† 94; Take 5 115; RoboRally† 182; It's a Wonderful World 189; Jamaica† 215; Faraway 248; Flamme Rouge† 252; Draftosaurus 304; Nidavellir 323; Ca$h 'n Guns: Second Edition 330; Bunny Kingdom† 364; Libertalia 371; Notre Dame† 401; Glass Road† 435; Between Two Cities 477; Broom Service† 488 |
| 12 Raise or call | 18 | Coup† 46; Sheriff of Nottingham† 82; For Sale 106; Ra† 114; No Thanks! 123; Skull 130; Modern Art† 160; Coloretto† 206; Biblios† 279; High Society 309; Liar's Dice 310; Cockroach Poker 317; The Princes of Florence† 340; Zooloretto† 347; Welcome to the Dungeon 365; Poker† 457; Goa† 470; Mascarade† 494 |
| 13 Bet on chance | 2 | Camel Up 131 (+1); Downforce 356 |
| 14 Roll & move | 7 | Monopoly 76; Formula D† 245; Talisman: Revised 4th Edition 335; Zombies!!!† 353; Backgammon† 354; The Game of Life 382; Magical Athlete 469 |
| 15 Worker placement | 67 | Agricola 15 (+2); Everdell 23; Dune: Imperium† 31 (+1); Lords of Waterdeep 32; Lost Ruins of Arnak† 33; Stone Age 39; Viticulture Essential Edition 40 (+1); Five Tribes† 63; Great Western Trail† 65 (+1); Tzolk'in: The Mayan Calendar 68; Caverna: The Cave Farmers 84; A Feast for Odin 108; Le Havre 109; Istanbul† 111; Architects of the West Kingdom 116; Parks† 122; Caylus 129; Tokaido† 133; Targi 148; Raiders of the North Sea 150; The Voyages of Marco Polo 154; Grand Austria Hotel† 161; Troyes 171; The White Castle 172; Keyflower 177; Alchemists† 179; Village 180; Underwater Cities 195; Flamecraft 213; Barrage 221; Teotihuacan: City of Gods 227; Anachrony 229; Paladins of the West Kingdom 241; Kingsburg 253; Obsession 263; Trajan† 265; Maracaibo† 266; Russian Railroads 267; Champions of Midgard 269; The Pillars of the Earth 278; Beyond the Sun† 288; Dinosaur Island 305; Above and Below† 307; Imhotep† 315; The Gallerist 319; Rajas of the Ganges 331; The Red Cathedral† 339; Lorenzo il Magnifico 346; Dungeon Petz 351; Alien Frontiers 352; Charterstone 357; On Mars 358; Dungeon Lords 388; Yokohama† 392; Mombasa† 399; Fresco 410; Lisboa† 419; Coimbra† 420; Darwin's Journey 422; Trickerion: Legends of Illusion 429; In the Year of the Dragon† 441; Fields of Arle 442; Endeavor: Deep Sea† 451; Carnegie† 455; Viscounts of the West Kingdom† 480; Ora et Labora 485; Euphoria: Build a Better Dystopia 493 |
| 16 Engine building | 41 | Wingspan 4 (+1); Terraforming Mars 5 (+1); 7 Wonders Duel† 8; Splendor 13 (+1); Puerto Rico† 19; Ark Nova 28; Race for the Galaxy† 34; Citadels† 38 (+1); Machi Koro 91; Through the Ages: A New Story of Civilization† 101 (+1); Roll for the Galaxy† 113; Century: Spice Road 144 (+1); Seasons 152; Res Arcana 156; Imperial Settlers 165; Dice Forge 176; San Juan† 183; Space Base 184; Forest Shuffle 190; SETI: Search for Extraterrestrial Intelligence 197; The Lord of the Rings: Duel for Middle-earth† 199; Tapestry† 201; Tiny Epic Galaxies† 225; Earth 228; Innovation† 242; Boss Monster: The Dungeon Building Card Game† 281; Evolution† 284; Abyss† 314; Saint Petersburg 324; Gizmos 362; Glory to Rome† 368; 7 Wonders: Architects 380; Meadow 385; Oh My Goods! 398; Furnace 407; Revive† 409; Nations† 440; Bruges 459; La Granja† 467; At the Gates of Loyang† 483; The Bloody Inn† 486 |
| 17 Draft & place | 38 | Carcassonne 2 (+1); Azul 7 (+2); Patchwork 18; The Castles of Burgundy† 22 (+2); Cascadia 36; Kingdomino 42 (+1); Sagrada 55; Takenoko† 57; Alhambra 95; Galaxy Trucker† 96; Scrabble† 97; Harmonies 104; Tsuro† 125; Blokus† 128; Castles of Mad King Ludwig 141; Isle of Skye: From Chieftain to King 146; Suburbia 153; Photosynthesis† 157; The Isle of Cats 162; Kingdom Builder† 175; Calico 188; Point Salad† 191; Roll Player 212; Qwirkle† 216; Acquire† 222; Potion Explosion† 224; Bärenpark 238; Ingenious† 285; Castle Combo† 301; Canvas† 316; Planet Unknown 367; Bananagrams† 400; Project L† 404; Quadropolis 411; Sprawlopolis† 436; Dorfromantik: The Board Game† 462; Lanterns: The Harvest Festival 471; Cacao 475 |
| 18 Crisis co-op | 43 | Pandemic 3 (+3); Gloomhaven† 25 (+1); Spirit Island 27; Forbidden Island 41; Dead of Winter† 56; Arkham Horror: The Card Game† 59; Robinson Crusoe 61; Mansions of Madness: Second Edition† 74 (+1); Arkham Horror 77 (+1); Eldritch Horror 78; Nemesis† 80; Battlestar Galactica: The Board Game† 83; Forbidden Desert 117; Shadows over Camelot† 137; Marvel Champions: The Card Game† 139; Elder Sign 155; Star Wars: Imperial Assault† 158; Descent: Journeys in the Dark (Second Edition)† 159 (+1); Flash Point: Fire Rescue 168; The Lord of the Rings: The Card Game† 174; Ghost Stories 230; Legends of Andor 243; Mice and Mystics† 246; Horrified 247; Zombicide† 257 (+1); The Lord of the Rings: Journeys in Middle-Earth† 273; Mechs vs. Minions† 275; Too Many Bones† 292; Cthulhu: Death May Die† 296; Castle Panic 303; Paleo 321; Space Alert† 326; Sentinels of the Multiverse† 329; The Lord of the Rings 334; HeroQuest† 360; This War of Mine: The Board Game† 374; Last Night on Earth: The Zombie Game† 389; Space Hulk: Death Angel – The Card Game 406; Marvel United 408; The Lord of the Rings: Fate of the Fellowship 416; One Deck Dungeon† 421; Pathfinder Adventure Card Game† 434; Burgle Bros. 437 |
| 19 Area control | 32 | Scythe† 12; Small World 17 (+1); Root† 26; Blood Rage 47; Twilight Struggle† 48; Risk 79; A Game of Thrones: The Board Game (Second Edition) 86; Cosmic Encounter† 102; El Grande 112; Tigris & Euphrates† 127; Twilight Imperium: Fourth Edition† 132 (+1); Eclipse: New Dawn for the Galaxy† 134 (+1); Smash Up† 138; Inis 193; Rising Sun 194; Cyclades 207; Dominant Species† 217; Tikal† 235; Kemet 251; Arcs† 260; Pax Pamir: Second Edition† 283; Samurai† 306; Through the Desert† 312; Sid Meier's Civilization: The Board Game† 333; Chaos in the Old World 338; Ethnos 369; Shogun 376; Diplomacy† 397; Las Vegas† 445; Mission: Red Planet (Second/Third Edition)† 448; Ankh: Gods of Egypt 472; Axis & Allies† 492 |
| 20 Network building | 12 | Catan 1 (+1); Ticket to Ride 10 (+2); Power Grid† 24; Brass: Birmingham† 29 (+1); Terra Mystica† 51; Concordia† 62; Gaia Project† 119; Clans of Caledonia† 200; Thurn and Taxis 244; Hansa Teutonica† 294; Age of Steam† 432; Railways of the World† 446 |
| 21 Deck building | 19 | Dominion 11 (+2); Star Realms 58; Clank! 60 (+3); Orléans† 90; The Quest for El Dorado 110; Aeon's End† 181; Friday† 196; Legendary† 198 (+1); Harry Potter: Hogwarts Battle† 223; Hero Realms 250; The Taverns of Tiefenthal 299; Lewis & Clark: The Expedition† 322; Slay the Spire: The Board Game† 363; Ascension: Deckbuilding Game 387; Quarriors! 394; Mystic Vale 438; Fort† 464; Star Wars: The Deckbuilding Game 482; Paperback† 491 |
| 22 Quiet co-op | 10 | Hanabi† 45; The Mind 81; Sky Team† 93; Magic Maze† 186; Escape: The Curse of the Temple† 297; Bomb Busters† 318; The Grizzled† 348; The Game 393; 5-Minute Dungeon 466; The Gang† 495 |
| 23 Hunt & deduce | 12 | Captain Sonar† 187; Clue 211; Mr. Jack† 264; Scotland Yard 282; Cryptid 293; Letters from Whitechapel 311; The Search for Planet X 336; Fury of Dracula (Third/Fourth Edition) 350; Trio† 425; Tobago† 433; Battleship† 450; Not Alone 465 |
| 24 One draw, every sheet | 9 | Cartographers 85; Welcome To... 100; That's Pretty Clever! 136; Tiny Towns† 209; Qwixx 342; Railroad Ink: Deep Blue Edition 366; My City† 405; Roll Through the Ages: The Bronze Age 456; Karuba† 468 |
| 25 Flick | 3 | Crokinole 234; ICECOOL 453; PitchCar 476 |
| One-off of ours (Who Goes Boo?) | 1 | Betrayal at House on the Hill 52 |
| Left out: two-player battle games and collectable card duels | 13 | Magic: The Gathering 66; Star Wars: Rebellion 89; Memoir '44 118; Android: Netrunner 121; War of the Ring: Second Edition 163; Star Wars: X-Wing Miniatures Game 167; Neuroshima Hex 344; Radlands 370; Watergate 373; Undaunted: Normandy 377; War Chest 431; KeyForge: Call of the Archons 481; Unmatched: Battle of Legends, Volume One 498 |
| Left out: abstract duels | 9 | Santorini 70; Chess 72; Hive 75 (+1); Onitama 169; Hey, That's My Fish! 208; Hanamikoji 232; Go 276; Battle Line 280 (+1); Stratego 290 |
| Left out: story and puzzle boxes | 10 | T.I.M.E Stories 135; Chronicles of Crime 173; The 7th Continent 204; Sherlock Holmes Consulting Detective 205; MicroMacro: Crime City 249; Sleeping Gods 327; Tainted Grail: The Fall of Avalon 390; Tales of the Arabian Nights 426; EXIT: The Abandoned Cabin 461; Detective: A Modern Crime Board Game 489 |
| Left out: one-offs | 11 | Survive: Escape from Atlantis! 142; Food Chain Magnate 192; Villainous 202; Labyrinth 328; Under Falling Skies 383; Hegemony: Lead Your Class to Victory 415; Sequence 439; Final Girl Core Box 460; Blood Bowl: Team Manager – The Card Game 479; Onirim (Second Edition) 497; Cribbage 500 |
| Left out: sandbox adventures | 6 | Mage Knight Board Game 99; Star Wars: Outer Rim 349; Merchants & Marauders 372; Western Legends 414; Firefly: The Game 443; Xia: Legends of a Drift System 499 |
| Left out: open trading | 2 | Bohnanza 49; Chinatown 447 |
| Left out: hands-only dexterity | 3 | Jenga 291; KLASK 444; Rhino Hero 454 |
