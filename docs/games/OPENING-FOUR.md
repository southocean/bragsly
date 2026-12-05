# The opening four (5 Dec 2026)

Nam's brief: port four games from bubble-arena, keeping **only the title's mechanics and the engine**. Concept, motif, card names, art, jokes and every word are redesigned for an international table with **European flavour**. *If there is any doubt that something is Vietnamese, think again.* Mechanics are fine; names, objects, food, festivals, wordplay and pictures are not.

Why these four: the best openers we have that are also cheap to make fully ours. Together they cover four different ways to have fun (cards and luck, writing and laughing, talking and bluffing, looking and guessing), all for 3–10+ players in 10–15 minutes.

All names below are **working titles** (Nam to approve). The domain/brand name is still open, so keep "Bragsly" in one place (the brand constant) so it can change.

---

## 1. Boom Brew — push your luck (from Pháo Nổ)

- **Lane:** B (the genre of a famous game, Exploding Kittens). Distance matters: none of EK's names (Nope, Attack, Skip, Favor, See the Future, Defuse, kittens), no cats, no EK look.
- **Concept from the top:** a guild of apprentice alchemists brewing from one shared shelf of ingredients. Somewhere in the deck are **Boom Potions**. Draw one without a **Cork** and your cauldron blows: you are **turned into a frog** 🐸. Frogs aren't out of the fun: they croak from the sidelines with frog powers (the old ghost powers). Last alchemist standing wins.
- **Flavour:** European fairy-tale alchemy. Stone towers, copper cauldrons, bubbling green glass, spellbooks, toads, mandrakes, cheese and garlic for laughs. Not fireworks, firecrackers, red envelopes, Lunar New Year or any Asian food.
- **The twist in one sentence:** like Exploding Kittens, but losing turns you into a frog who keeps meddling, and the cauldron on the TV bubbles harder as the odds of a boom rise.
- **Card names (suggestions; finalise with care, every name short, funny and native English):**
  - bomb → **Boom Potion**; defuse → **Cork**; nope stamp → **NOT TODAY!** (card: *Not Today*)
  - attack → **Double Trouble** (Macbeth's witches); skip → **Sneak Out**; favor → **Borrow a Pinch**; shuffle → **Stir the Pot**
  - future (peek 3) → **Crystal Ball**; future5 → **Oracle**; alter → **Meddle**; alter5 → **Rewrite Fate**
  - the five pair cards (old food) → ingredients: **Toad**, **Mandrake**, **Bat Wing**, **Garlic**, **Stinky Cheese**
  - mega → **The Big Cauldron**; reverse → **Backwards Spell**; bottom → **Scrape the Bottom**; nuocmam → **Dragon Pepper**; targeted → **Point the Wand**
  - charm → **Lucky Charm**; superskip → **Vanish**; swap → **Topsy-Turvy**; garbage → **Spring Cleaning**; catomic → **Grand Finale**; mark → **Snitch**; blind → **Blindfold**
  - ghost → **Frog**; ghostBomb → **Frog Trap**; the ghost power "lixi" (red envelope) → **Gift**; packs → **The Big Cauldron pack**, **Charms & Curses**
- **Phone-native:** a private hand, the Not Today! window for everyone at once, secret Cork placement.
- **Brag hook:** "Survived 3 Boom Potions", "turned 2 alchemists into frogs".
- **Art:** new card art for every Vietnamese-coded card (all the old food, firecrackers, buckets, red envelopes, people). Until it's drawn, use a clean typographic/emoji card face, never the old art.

## 2. Zingers — prompt, answer, vote (from Chém Gió)

- **Lane:** A (prompt-and-vote comedy is a genre). Distance from Quiplash: our own name, look and prompts.
- **Concept:** a late-night **cabaret**. Everyone answers silly prompts on their phone; answers go head to head on the TV stage; the room throws **roses** for the one they love and **tomatoes** at the other.
- **Flavour:** European cabaret/comedy club: red velvet curtain, spotlight, a moustachioed host with a cane.
- **Content:** 300+ prompts written natively in English, international humour (holidays, flatmates, IKEA furniture, Eurovision, saunas, bad dates, office life). No Vietnamese in-jokes, no translations of the old prompts. Nothing mean about nationalities.
- **Brag hook:** "Most roses", "the zinger of the night" card.

## 3. Odd One Out — word impostor (from Ai Là Gián Điệp)

- **Lane:** A (word-impostor social deduction is a genre). Avoid the names Spyfall, Undercover, Imposter.
- **Concept:** a **Venetian masquerade ball**. Every guest gets the same secret word, except the odd one out, who gets a close word (or a blank card). Describe your word, vote out the guest behind the wrong mask.
- **Flavour:** masks, candles, a ballroom, gondola lights.
- **Content:** 150+ English word pairs in packs (food, drink, places, animals, jobs, sport, films, things, travel…). European and international, no Vietnamese foods or Tết.
- **Brag hook:** "Fooled everyone as the odd one out".

## 4. Palette — colour clues (from Bảng Màu)

- **Lane:** A, with a Hues and Cues distance check (own grid size and scoring, as built).
- **Concept:** a painters' studio in **Montmartre**. One player sees a secret colour and gives one-word clues; everyone places their beret on the colour grid.
- **Flavour:** easels, berets, paint-stained smocks, warm studio light.
- **Content:** nearly wordless. Replace any Vietnamese-coded pawn or mascot (e.g. the conical hat pawn).
- **Brag hook:** "Bullseye from a one-word clue".

---

## Rules for porting (all four)

- **English only.** No Vietnamese strings anywhere a player can see, in engine logs, bot names, sounds, art, file names in URLs, or comments that ship. No `ED.id === 'vn'` branches: Bragsly has one edition.
- **Names of people:** demo and bot names are European with an international mix (no Vietnamese names).
- **Mechanics as built:** keep the engine's rules, timers and balance. Changes only where the theme needs them (e.g. a frog instead of a ghost).
- **Art:** reuse only what is neutral. Anything with Vietnamese objects, clothes, food, writing or festivals is replaced. If new art isn't ready, a clean placeholder beats old art.
- **QA:** engine sim first, then three **Nam Int** passes (`.claude/agents/nam-int.md`), each followed by fixes.
