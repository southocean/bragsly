# Pivot: one repo, two editions

**Decision (Nam, 5 Dec 2026):** keep one repo and one set of game engines, and build **two editions** from it:

| | VN edition | International edition |
|---|---|---|
| Who | Nam's friends | the commercial market (Europe first) |
| Where | southocean.github.io/bubble-arena (as today) | its own domain (brand not chosen; Deal Me In is the top pick) |
| Language | Vietnamese game UI | **English first**, more languages later |
| Characters and motifs | as today | mostly European, with an Asian mix; universal motifs |
| Games | all of them | party + light strategy in our lane; no gambling, no Vietnamese card games |
| Friends' photos and club profiles | yes | no: generic avatars, real accounts |
| Payments | none | passes (see ECONOMICS.md) |

Why one repo: the rules code is the same game in both editions, so fixes, polish and new games land once. A fork would double every change from now on. A password-gated "secret" section would still ship the Vietnamese and gambling games inside the commercial site, and couldn't give a game a different look per audience.

## How the code changes

What the repo looks like today: 31 games; ~4,800 lines of Vietnamese spread through `games/<id>/ui.js` **and** `engine.js`. Engines run on the Cloudflare Worker too, and hold card names, bot names and log lines. Plus 1,023 art files, `art/people/` (friends' photos) and club profiles in `app.js`.

1. **Editions.** One small config per edition (`editions/vn.js`, `editions/intl.js`): game list, default language, brand, features (club photos, payments). The build writes two sites; the international build **physically leaves out** VN-only games, art and people.
2. **Strings.** All player-facing text moves out of code into per-game string tables (`games/<id>/strings.js`: `{ vi: {...}, en: {...} }`) and shell tables, read through one `t(key, params)` helper. **Engines stop producing sentences:** a log line becomes `{ k: 'played', p: { who, card } }`, and the phone/TV renders it in the room's language. Card and character *ids* stay; their names come from the pack.
3. **Content packs.** Per game and edition: card and character names, flavour text, art paths, word lists and prompts (`games/<id>/packs/<edition>.js`, art under `art/<id>/<edition>/` when it differs). The engine never knows which pack is loaded.
4. **Rooms know their edition.** The Worker serves both; each room carries its edition and language.
5. **Shell.** Lobby, profiles and the game picker read the edition: no club photos or regulars' bubbles in international; English shell copy is already the convention.

## What each game needs (international)

- **Text:** the English string table, written natively, not translated. The hardest are the word and writing games: Chém Gió prompts, Mật Mã and Gián Điệp word lists, Tranh Kể clue culture.
- **Characters:** mostly European with an Asian mix; avatars, card people, hosts and mascots.
- **Motifs:** Tết, lì xì, phở, áo dài, conical hats and similar become universal, with some Asian flavour kept as seasoning. Map and setting games (Xuyên Việt, Khẩn Hoang, Tam Quốc…) need new settings, and **not** anything that copies a famous game's look (e.g. no European rail map for the Ticket-to-Ride-like game).
- **Name:** an English game name; check trademarks (Unô → new name).
- **Distance review** for close versions of famous games (Pháo Nổ, Mật Mã, Tranh Kể, Giang Hồ, Khẩn Hoang, Xuyên Việt, Tỷ Phú, Unô, Gián Điệp, Chém Gió).
- **Sound:** English versions of any Vietnamese voice lines.
- **QA:** Nam Ngu passes on the international build: English copy, character mix and motifs are now part of the standard.

**Out of the international edition:** Bầu Cua, Poker (stakes), Swish; Tiến Lên, Sâm, Tá Lả. Ô Ăn Quan is a 2-player abstract, outside the lane. The rest go through the triage below.

## Phases

0. **Triage** (game-build session, read-only): one table of all 31 games covering genre, closest famous game, gambling, how Vietnamese it is (text, art, theme), party or light strategy, effort (S/M/L), and keep / retheme / drop for international.
1. **Foundation** (head session): editions config, `t()` and string tables, engine log keys, rooms carry edition and language, two builds, people/club VN-only. The VN site must look and play **exactly** as before (screenshot diff of every game).
2. **Pilot: one game end to end**, in English with new characters, motifs and name, reviewed by Nam Ngu. It produces the **conversion recipe** (`docs/INTL-RECIPE.md`) that every other game follows.
3. **Convert the launch set** (8–10 games) in parallel: each session takes its own games, on its own branch.
4. **Commercial layer:** accounts, passes and payments, the free-game limit, spectator/streamer mode, cookie consent, privacy and terms, an English landing page and one page per game.
5. **Soft launch** in English, then more languages.

**From now on new games are built English-first, with string tables:** each game built the old way adds ~150 lines to convert later.

## Branches

- `master` stays the live VN site; only fixes land there until the foundation is ready.
- Pivot work happens on an `intl` branch. When two sessions work at once, each uses its own branch and worktree (`intl-foundation`, `intl-<game>`), merged into `intl` after review.
- `intl` merges into `master` once the VN edition is proven unchanged; from then on both editions deploy from `master`.

## Open decisions for Nam

- Brand name and domain.
- The launch set (from the triage).
- The character mix (roughly how European vs Asian).
- Repo visibility (public for now).
