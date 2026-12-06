# Boom Brew card art: wishlist

Style (6 Dec 2026 restyle): a 1950s-60s limited-animation cartoon: flat angular shapes, thick brushy ink lines, five flat
colours (bottle green, cream, copper, poison lime, black ink), transparent background, no outline, no gloss, no text in the
picture. Art direction: docs/games/brew.md "## Art direction". Files go to `art/brewcards/new/<key>.webp` (longest side 440) and are switched on by listing
the key in `NEW_ART` in `games/brew/cards.js`. A key that is not listed shows the placeholder face (the card's emoji
in a tinted glass flask).

Status 6 Dec 2026: **every piece below was redrawn in the new style** at its old name and pixel size (prompts and cutter: `new/PROMPTS.md`, `new/cut_new.py`).

## Cards

| key | name on the card | picture |
|---|---|---|
| bomb | Boom Potion | a round flask, cork popping off, green foam and smoke spilling over |
| defuse | Cork | a chunky cork stopper with a brass ring |
| nope | Not Today | a green leather glove held up in a stop gesture, a wax seal on the palm |
| attack | Double Trouble | two copper cauldrons bubbling side by side |
| skip | Sneak Out | tiptoeing boots under the hem of a green cloak |
| favor | Borrow a Pinch | fingers pinching gold powder out of a jar |
| shuffle | Stir the Pot | a wooden spoon in a swirling whirlpool |
| future | Crystal Ball | a crystal ball on a brass claw stand, teal mist inside |
| toad | Toad | a fat, smug warty toad (an ingredient, not a player frog) |
| mandrake | Mandrake | a mandrake root with leafy hair |
| batwing | Bat Wing | a small cute bat, wings spread |
| garlic | Garlic | a garlic bulb with a few cloves |
| cheese | Stinky Cheese | a wedge of holey, mouldy cheese with green stink lines |
| mega | Big Cauldron | a big black cauldron over a fire, green brew overflowing |
| reverse | Backwards Spell | an open spellbook with a looping golden arrow |
| bottom | Scrape the Bottom | a tipped-over pot with a ladle scraping the last drops |
| pepper | Dragon Pepper | a winged red chilli breathing fire (wild ingredient) |
| alter | Meddle | a hand swapping three potion bottles on a little shelf |
| targeted | Point the Wand | a wand with a star-burst spark at the tip |
| charm | Lucky Charm | a golden horseshoe with a four-leaf clover |
| superskip | Vanish | a wizard hat and boots left in a puff of smoke |
| future5 | Oracle | an owl with spectacles on a stack of books |
| alter5 | Rewrite Fate | a quill writing on a glowing scroll |
| swap | Topsy-Turvy | an hourglass with arrows turning it over |
| garbage | Spring Cleaning | a broom sweeping up dust and corks |
| catomic | Boil Over | a cauldron boiling over with stars and potions rising out of it |
| mark | Snitch | a magpie flying off with a key |
| blind | Blindfold | a crystal ball wearing a green blindfold |
| back | (card back) | round 1950s badge: a copper cauldron and three lime bubbles on a bottle-green disc, centred on the CSS card back |

## Not cards

| key | used for | picture |
|---|---|---|
| frog | the player who blew up ("you're a frog") | a grumpy frog in a wizard hat |
| frogpeek | frog power: Peek | a frog peeking over the rim of a cauldron |
| frogtrap | frog power: Frog Trap (a Boom Potion to the top) | a lily pad hiding a potion |
| frogstir | frog power: Stir | a frog stirring a pot |
| gift | frog power: Frog's Gift | a wrapped parcel with a bow |
| cauldron | the big screen's boom-odds meter | a big copper cauldron, front view, over a fire |
| boom | the boom effect | a green smoke explosion burst |

Cover: `art/brew/cover.webp` (16:9, a panicked potion flask erupting, cork flying, a grumpy frog in the corner, flat bottle green).
Scene: `art/brew/scene.webp` (the tutorial picture: a cauldron blows, one apprentice is now a frog, two leap back).
TV meter levels: `art/brew/cauldron-brew-1..4.webp` and `cauldron-over-3/4.webp`, re-cut from `new/cauldron.webp` by `new/cut_new.py`.
