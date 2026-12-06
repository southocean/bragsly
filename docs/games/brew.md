# Boom Brew

Apprentice alchemists draw from one shared deck. Hidden in it are Boom Potions: draw one without a Cork and your
cauldron blows, and you turn into a frog. The last alchemist standing wins. Phones hold the hands; a TV or laptop can
be the big screen. 2–8 players.

Code: `games/brew/engine.js` (rules, also the room lobby every game uses), `games/brew/cards.js` (card table and faces),
`games/brew/tutorial.js` (the how-to-play scenes); the phone and TV screens live in `app.js`. Simulation:
`node test/brew-sim.js` (6000 bot games plus targeted rule tests; passes).

## Rules as built

- **Setup.** Everyone gets 7 cards (6 with 5–6 players, 5 with 7–8) plus one Cork. The deck gets players − 1 deadly
  cards: with the Big Cauldron Pack one of them is the Big Cauldron (so players − 2 Boom Potions, at least 1), and
  Charms & Curses adds one more Boom Potion and the Lucky Charm. Two spare Corks go in with 2–4 players, one with 5+.
  Both packs are off by default (the classic game); the host toggles them in the waiting room. Internally the packs are `mega` and `charms`.
- **A turn.** Play any number of cards, then draw one. Drawing ends the turn.
- **Boom Potion.** Holding a Cork, it is used at once and you hide the potion back anywhere in the deck, in secret
  (30 s, then it goes in at random). No Cork: you are out and become a frog.
- **Not Today.** After any play, everyone else has 4 s to block it; a Not Today can be blocked by another. Instant
  cards (Sneak Out, Double Trouble…) take effect at once and a Not Today rewinds them. Boom Potion and Cork cannot be
  blocked.
- **Ingredients** (Toad, Mandrake, Bat Wing, Garlic, Stinky Cheese; Dragon Pepper is wild): a pair steals a face-down
  card (the victim arranges their hand for 20 s, the thief picks within 15 s), three of a kind names the card you
  want, five different take any card from the discard pile.
- **Frog powers.** A player who blows up keeps playing as a frog, with four one-time powers: Peek (top card, secret),
  Frog Trap (a Boom Potion to the top; first frog only, secret), Stir (shuffle, secret) and Frog's Gift (give a living
  player a random ingredient from the discard pile, public). One power per turn of the table.
- **Big Cauldron.** The first person to draw it puts it back face-up wherever they like; whoever draws it face-up is
  out, Cork or not.
- **Lucky Charm.** Held in hand, it keeps a drawn Boom Potion safely in your hand; lose the charm and the potion goes off.
- **Clocks.** 4 s for Not Today, 30 s for prompts, 45 s idle on your turn before a bot plays for you (10 s if your
  phone drops). Unchanged from the original.

Mechanics, timers and deck sizes are exactly the original game's; only names, art and text changed.

## Card table

The old key is what the original game used (and the art file name before); internal keys that were already English
stay as they were (`bomb`, `defuse`, `ghost`…), the Vietnamese-named keys were renamed.

| old key | key now | name | family |
|---|---|---|---|
| bomb | bomb | Boom Potion | danger |
| defuse | defuse | Cork | save |
| nope | nope | Not Today | block |
| attack | attack | Double Trouble | dodge |
| skip | skip | Sneak Out | dodge |
| favor | favor | Borrow a Pinch | take |
| shuffle | shuffle | Stir the Pot | stir |
| future | future | Crystal Ball | fate |
| banhmi | toad | Toad | ingredient |
| pho | mandrake | Mandrake | ingredient |
| trasua | batwing | Bat Wing | ingredient |
| chagio | garlic | Garlic | ingredient |
| saurieng | cheese | Stinky Cheese | ingredient |
| mega | mega | Big Cauldron | danger (pack) |
| reverse | reverse | Backwards Spell | dodge (pack) |
| bottom | bottom | Scrape the Bottom | dodge (pack) |
| nuocmam | pepper | Dragon Pepper | ingredient, wild (pack) |
| alter | alter | Meddle | fate (pack) |
| targeted | targeted | Point the Wand | dodge (pack) |
| charm | charm | Lucky Charm | save (Charms & Curses) |
| superskip | superskip | Vanish | dodge (C&C) |
| future5 | future5 | Oracle | fate (C&C) |
| alter5 | alter5 | Rewrite Fate | fate (C&C) |
| swap | swap | Topsy-Turvy | stir (C&C) |
| garbage | garbage | Spring Cleaning | take (C&C) |
| catomic | catomic | Boil Over | stir (C&C) |
| mark | mark | Snitch | take (C&C) |
| blind | blind | Blindfold | take (C&C) |
| ghost (player state) | ghost (internal) | Frog | — |
| ghost power `lixi` | `gift` | Frog's Gift | — |
| ghost bomb | ghostBomb (label) | Frog Trap | — |

Packs: Big Cauldron Pack (was the expansion), Charms & Curses (was the charm pack).

All player-visible names come from one table, `LABEL` in `games/brew/engine.js`; `cards.js`, the tutorial, the
phone and TV all read it.

## Art direction
*(6 Dec 2026, replaces the glossy chibi sticker set.)*
- **Mood:** silly, risky, bubbling.
- **Style reference:** a 1950s–60s limited-animation cartoon (the UPA tradition and Hanna-Barbera backgrounds): flat stylised shapes, thick brushy black ink lines of slightly uneven weight, fills a little off-register, angular simplified forms, big exaggerated faces. Funny from exaggeration, never from clutter.
- **Palette (5 flat colours):** bottle green (#2f5d46), cream (#f1e6c8), copper (#c46a32), poison lime (#b6d437), black ink. No purple, pink or violet (they key out with the magenta), no gold trim.
- **Light:** none. Flat colour; at most one hard-edged flat shadow shape. No gloss, no highlights, no sparkles, no glow, no stars.
- **Empty space:** one object per card on a transparent ground (the card face colour is CSS). Cover and scene keep at least half the frame as one flat colour field.
- **Characters:** the frog (the player who blew up) is the recurring face: a squat, grumpy cartoon frog with half-lidded eyes and a floppy pointed hat, drawn the same way every time.
- **Cover's single subject:** one round potion flask with a panicked cartoon face, its cork rocketing off and lime foam erupting, off-centre on a flat bottle-green field.
- **Pieces:** transparent stickers with no cream outline; the TV cauldron's brew levels (`art/brew/cauldron-brew-*`, `cauldron-over-*`) are re-cut from the new `cauldron.webp` by `art/brewcards/new/cut_new.py`.

## Art

All 28 card faces, the card back emblem, the frog and six extra pieces are painted (art/brewcards/new/, listed in
`NEW_ART` in `games/brew/cards.js`; descriptions in `art/brewcards/WISHLIST.md`). The extras are used like this:
frogpeek / frogtrap / frogstir / gift on the frog-power buttons and in the frog rules; cauldron as the TV boom meter;
boom as the burst in the explosion effect. The cover is `art/brew/cover.webp`.

A key missing from `NEW_ART` falls back to a placeholder: the card's emoji in a round glass flask tinted by its
family colour (`art()` in cards.js). None of the old Vietnamese-coded pictures are referenced or shipped (deleted).

## Decisions

- **Toad, not Toadstool.** The ingredient is a toad (the painted art is a toad). A player who blows up is a *frog*
  in a wizard hat; the toad card has no hat and is an ingredient, which keeps the two apart.
- **Boil Over** for `catomic` (everything rises to the top, like a pot boiling over).
- **TV twist: the cauldron meter.** The danger bar on the big screen is now a cauldron (painted) with rising bubbles
  and steam. Level 0–4 by boom odds: under 12 %, 12–25, 25–50, 50+, and 4 when the Big Cauldron is face-up on top.
  More and faster bubbles per level; from level 3 the pot rattles; at level 4 the bubbles turn orange. Bubble
  positions are deterministic so the DOM diff keeps them steady. Reduced motion: no animation.
  Pass 2: the cauldron is the hero of the table's left column (deck and discard sit side by side on the right). Each
  stage reads in a still: the brew shifts colour, the steam climbs higher, foam spills over the rim from level 3, and
  under the pot the odds are written big with a stage word (Calm, Simmering, Bubbling, Boiling over, About to blow!).
  QA pass 2: the pot is never filtered (CSS hue-rotate turned the copper magenta). Only the brew changes colour: a
  cut-out of the painted brew per level is laid over the pot (`art/brew/cauldron-brew-1..4.webp`: lime, amber, orange,
  red; level 0 is the painting itself), and from level 3 the painted brew boils over the rim
  (`art/brew/cauldron-over-3/4.webp`, the brew's own drip copied round the rim). The bubbles take the brew's colour.
  The cut-outs were made from the cauldron painting with PIL (a true HSV hue shift, not a CSS filter).
- **Sounds.** New synthesized `fizz` (a Boom Potion drawn), `croak` (frog moments), `erupt` (Big Cauldron); the cork
  pop is `saved`. Removed the sounds tied to the old theme (temple bell, rooster, moo…).
- **Bots** in a room keep robot names (Beep, Boop…); the demo room and harness use the engine's European name list
  (Emma, Lukas, Sofia, Mateo, Amara, Finn, Chloé, Oskar, Lena, Yusuf, Ana, Niko).
- **End screen (pass 2).** Its own page on the phone and the TV (the table and the turn chips are gone): the winner,
  then the story (who turned into a frog on which turn, first frog first, and how many Corks each used; the engine
  view carries `outTurn` and `corks` once the game is over), then the highlight. Confetti when the win lands.
- **Phone layout (pass 2).** The play screen is one screen at 390×760 and 390×650: a column of header, status strip,
  hand, button row. The hand's card size comes from the height left over (measured after each render). The button row
  holds only real actions: Play (once a selection is playable) and DRAW on your turn, the Not Today button in the
  window, otherwise the wait slot with its clock. The react button sits in the header. A Rules pill opens the rules
  and the card library.
- **Room menu (pass 2).** Only the host sees Remove (a row of name chips, never yourself: Leave room covers that) and
  "End game for everyone"; the server enforces it (a guest's admin kick/abort gets "Only the host…"; the big screen
  can always do both). The prompt that changes the deck order is "Rewrite the brew" (modal, TV caption, log).
- **One clock per prompt.** While your own prompt modal is open, the button row is an empty slot; the wait slot with
  its clock shows only for someone else's prompt.
- **House words.** End buttons "Back to room" (30 s ring) and "Play again", on phones and the TV, for every game.
