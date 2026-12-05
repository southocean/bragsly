# International triage: all games

Phase 0 of docs/PIVOT.md. Written 5 Dec 2026 by the game-build session; read-only analysis, **not committed**.

## How the columns were measured

- **Strings:** counted in the code. It is the number of quoted literals that contain Vietnamese diacritics in `ui.js` + `engine.js`. It undercounts plain-ASCII Vietnamese ("Xong", "Luat") and doesn't include word lists that live elsewhere, so treat it as a floor.
- **Art:** the number of `.webp` files in `art/<id>/`.
- **Vietnamese-ness, three ratings (low / med / high):**
  - **T** = text: how much of the fun is in the language, beyond plain UI labels.
  - **A** = art: how Vietnamese the pictures are.
  - **Th** = theme: how Vietnamese the setting and rules story are.
- **Effort:**
  - **S:** under ~150 strings, art mostly reusable or a single sheet.
  - **M:** 150–300 strings, or 2–4 art sheets to redo, or moderate new content.
  - **L:** 300+ strings, a new setting or map, or a large native-English content set to write.
- `games/cards/` is not a game. It is the shared table for Tá Lả, Sâm and Tiến Lên, and goes with them.

## Table

| # | id / name | Genre | Closest famous game | Gamb. | Viet: T / A / Th · note | Party / Strat | Players · length | Effort (str · art · content) | Rec. | Reason |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | phao · Pháo Nổ | push-your-luck card party | Exploding Kittens | n | med / high / high · Tết firecrackers, lì xì, food cards (phở, bánh mì), "Đéo!" | Party | 2–8 · 10–15′ | **M** · 75 + ~150 in the shared cards/charm code · 30 card arts · card names and flavour | **Retheme** | The flagship party game. Needs a distance review: a new hazard instead of a kitten-bomb look-alike, new card names. **Pilot.** |
| 2 | chemgio · Chém Gió | writing / voting party | Quiplash | n | high / med / med · the prompts are the game, and full of VN in-jokes | Party | 3–10 · 15′ | **L** · 921 · 11 · ~300 native-English prompts | **Retheme** | The best "whole room laughs" game we have. Big job, but content-only; the engine is language-neutral. |
| 3 | matma · Mật Mã | team word-deduction | Codenames | n | high / low / low · the 400-word list is everything | Party | 4–12 · 15′ | **M** · 152 · 8 · English word list (~400) | **Keep** (new words) | Cheap and proven. Distance: grid colours and agent framing must not copy Codenames. |
| 4 | spy · Ai Là Gián Điệp | hidden-word social deduction | Spyfall / Undercover | n | high / low / med · VN word pairs (phở/bún) | Party | 4–12 · 10′ | **S–M** · 142 · 8 · ~150 English word pairs | **Keep** (new pairs) | Tiny engine, plays great with groups, word pairs are quick to write. |
| 5 | bangmau · Bảng Màu | colour-clue guessing | Hues and Cues | n | med / low / low · one-word clues, any language | Party | 3–10 · 15′ | **S** · 223 (mostly UI) · 16 · none | **Keep** | Almost no Vietnamese in the play itself. Distance: our own grid size and scoring. |
| 6 | nhanhmat · Nhanh Mắt | speed spot-the-match | Dobble / Spot It | n | low / high / med · the symbols are VN objects | Party | 2–8 · 5–10′ | **M** · 98 · 16 (the symbol set) · 57 new symbols | **Retheme** | Instant fun on a TV, no reading. Redraw the symbols as universal objects. |
| 7 | daovang · Đào Vàng | simultaneous push-your-luck | Diamant / Incan Gold | n | low / med / med · gold mine and gems, lightly VN | Party | 3–8 · 15′ | **S** · 88 · 17 · hazard names | **Keep** (light retheme) | Simple, tense, wordless, so it converts cheaply. |
| 8 | bayla · Bảy Lá | push-your-luck flip | Flip 7 | n | low / low / low · numbers | Party | 2–12 · 10′ | **S** · 133 · 13 | **Keep** | Near-zero VN content. Distance check vs Flip 7 (very recent, very close). |
| 9 | thoikhoi · Thôi Khỏi | auction / avoid-cards filler | No Thanks! | n | low / low / low | Party (filler) | 3–7 · 10′ | **S** · 99 · 13 | **Keep** | Trivial to convert; good second-tier filler. |
| 10 | dongtam · Đồng Tâm | silent co-op ordering | The Mind | n | low / low / med · harmony framing | Party (co-op) | 2–4 · 10′ | **S** · 136 · 12 | **Keep** | Wordless, works across languages; small player cap. |
| 11 | lathinh · Lật Hình | memory | Memory / Concentration | n | low / high / high · 24 VN objects | Party (kids/family) | 1–10 · 5′ | **M** · 104 · 29 · new faces | **Retheme** (later) | Fine for families but weak for the target market. Not in the launch set. |
| 12 | tranhke · Tranh Kể | picture storytelling | Dixit | n | high / high / med · VN-culture paintings and clue culture | Party | 3–8 · 20′ | **L** · 175 · 121 paintings | **Retheme** (later) | Great game, but the 121-painting deck is the cost, plus a Dixit distance review. Phase 2 of the conversions. |
| 13 | noigian · Nội Gián | team hidden-role missions | The Resistance / Avalon | n | med / med / high · nghĩa quân vs quan phủ | Light strat (social) | 5–10 · 20–30′ | **M** · 218 · 14 · role and mission names | **Retheme** | Proven big-group game; a new setting is cheap (heist crew, castle). |
| 14 | giangho · Giang Hồ | hidden-role duel cards | Bang! | n | med / high / high · wuxia sect, VN names | Light strat | 4–7 · 25′ | **L** · 388 · 33 · characters and card names | **Retheme** | Strong game. Wuxia could stay as "Asian seasoning", but the characters need the European/Asian mix. Distance review vs Bang!. |
| 15 | tamquoc · Tam Quốc | hidden-role general cards | Sanguosha | n | med / high / high · Three Kingdoms generals | Light strat | 4–8 · 25′ | **L** · 415 · 29 · 8 generals + skills | **Retheme** (later) or **drop** | Overlaps Giang Hồ (same hidden-role duel lane); a full re-cast is costly. Keep one of the two at launch, and Giang Hồ is cheaper. |
| 16 | masoi · Ma Sói | narrator-assisted werewolf | Werewolf / One Night | n | high / high / med · VN narrator script, 129 role arts | Party (big group) | 5–19 · 30′ | **L** · 633 · 129 · full English narrator script | **Retheme** (later) | Werewolf is public domain and loved, but the script and role art are the biggest single conversion. |
| 17 | duatrau · Đua Trâu | race betting | Camel Up | n (bets with in-game coins only, no stakes) | med / high / high · water buffalo race | Light strat | 2–8 · 20′ | **M** · 145 · 25 · racer theme | **Retheme** | Chaotic, loud, great on a TV. Swap buffalo for a universal racer. Distance: no camels or pyramid. Note: bet framing ≠ gambling, but the copy must avoid "cược/stake" vibes for store review. |
| 18 | chongoc · Chợ Ngọc | sealed-bid auction, stock values | Ra / Modern Art-ish | n | low / med / med · jewel market | Light strat | 3–5 · 20′ | **S–M** · 168 · 17 | **Keep** (light retheme) | Wordless economics. Good light-strategy depth for 3–5. |
| 19 | nhama · Nhà Ma | co-op exploration, ghost endgame | Betrayal at House on the Hill | n | med / high / high · VN haunted house, incense, ancestor altar | Light strat (co-op) | 3–6 · 25′ | **L** · 223 · 35 · rooms, omens, events | **Retheme** (later) | Haunted house is universal, but every room, omen and event is VN-cultural. Phase 2. |
| 20 | khanhoang · Khẩn Hoang | resource trading and building | Catan | n | med / high / high · Mekong delta, canals, buffalo | Light strat | 3–4 · 45′ | **L** · 396 · 21 · new map setting | **Retheme** (later) | Long and close to Catan; the new setting must not look like Catan. |
| 21 | xuyenviet · Xuyên Việt | route-building | Ticket to Ride | n | med / high / high · the Vietnam rail map | Light strat | 2–5 · 40′ | **L** · 304 · 14 · a new map (not Europe, see PIVOT) | **Retheme** (later) | Needs an invented map. Strong game, costly conversion. |
| 22 | typhu · Tỷ Phú | roll-and-move property | Monopoly | n | med / high / high · VN cities, phở tokens | Light strat (family) | 2–6 · 30′ | **M** · 255 · 29 · board names and tokens | **Retheme** (later) | Recognisable genre with broad appeal; new city board and tokens. Not launch: long, and the genre is crowded. |
| 23 | cangua · Cờ Cá Ngựa | race board (ludo) | Ludo / Sorry! | n | low / med / med · horse-fish naming | Party (family) | 2–4 · 20′ | **S** · 126 · 19 | **Keep** (later) | Public-domain ludo; easy, but low pull for adults. |
| 24 | uno · Unô | shedding cards | UNO | n | low / low / low | Party | 2–5 · 10′ | **S** · 21 · 6 · new name and card look | **Retheme** | Trademark: needs a new name and a non-UNO look. Cheap. Good backfill, not headline. |
| 25 | oanquan · Ô Ăn Quan | mancala abstract | Mancala | n | low / med / high · folk game | Abstract 2p | 2 · 10′ | **S** · 109 · 18 | **Drop** | 2-player abstract, outside the lane (as PIVOT says). |
| 26 | baucua · Bầu Cua Tôm Cá | dice betting | (casino dice) | **y** | med / high / high | Gambling | 2–12 · — | — | **Drop** | Gambling. |
| 27 | poker · Poker | Texas Hold'em | Poker | **y** | low / low / low | Gambling | 2–8 · — | — | **Drop** | Stakes and gambling, out of the lane. |
| 28 | tienlen · Tiến Lên | climbing cards | Big Two | n (often played for money) | low / low / high · VN card game | Cards | 2–4 · 10′ | — | **Drop** | VN card game (PIVOT: out). |
| 29 | sam · Sâm Lốc | climbing cards | — | n (often for money) | low / low / high | Cards | 2–5 · 10′ | — | **Drop** | VN card game. |
| 30 | tala · Tá Lả · Phỏm | rummy | Gin rummy variant | n (often for money) | low / low / high | Cards | 2–4 · 15′ | — | **Drop** | VN card game. |

**Totals:** keep 10, retheme 13 (7 of them later), drop 6. Tam Quốc is retheme-later or drop, decided by whether Giang Hồ covers the lane. The count is 30 games plus the shared `cards` table; PIVOT's "31" counts that module.

## Launch set (10): 7 party, 3 light strategy

| Game | Lane | Effort | Why it's in |
|---|---|---|---|
| Pháo Nổ (pilot) | party | M | Flagship. Touches every conversion layer. |
| Chém Gió | party | L (content) | Biggest laughs per minute; the streamer favourite. |
| Mật Mã | party | M | A proven team word game for big groups. |
| Ai Là Gián Điệp | party | S–M | A quick social-deduction warm-up. |
| Bảng Màu | party | S | Cheapest, very low VN content, colourful on a TV. |
| Nhanh Mắt | party | M | Wordless speed game, works in any language. |
| Đào Vàng | party | S | Wordless push-your-luck, up to 8 players. |
| Nội Gián | light strat | M | Hidden roles for 5–10, a cheap retheme. |
| Giang Hồ | light strat | L | The deepest party-strategy hybrid we have. |
| Đua Trâu | light strat | M | Chaotic TV spectacle with betting-without-gambling. |

The mix is 2–12 players across the set, mostly 10–25 minutes, and five games are nearly wordless (Bảng Màu, Nhanh Mắt, Đào Vàng, Pháo Nổ, Đua Trâu), so a second language comes cheaply later. Cheap backfill if a slot fails the distance review: Bảy Lá, Thôi Khỏi, Chợ Ngọc, Unô (renamed).

## Pilot: Pháo Nổ

It is a strong party game, and its conversion touches every layer the recipe has to cover:
- **text:** card names, the "Đéo!" Nope-equivalent, and the rules;
- **characters:** the card people and the ghost/haunt mascot;
- **art:** 30 card illustrations plus charm/table art;
- **engine:** log lines and bot names in `games/phao/engine.js`, which runs on the Worker too.

It also has the hardest distance question (Exploding Kittens), so solving that early de-risks the brand.

Runner-up pilot: Giang Hồ. It covers the same layers with more characters, but it's twice the size and a slower loop to review.
