# Bragsly roadmap: from zero to the vision

Written 6 Dec 2026 from Nam's brief, the old repo's economics work and four research reports (`docs/business/research/RESEARCH-2026-12.md`). Not legal or tax advice: the items marked ⚖ need a professional's check before money changes hands.

## The vision in one paragraph

Bragsly is where friends play party games and light strategy on their phones, with a big screen if there is one, and **find out who's best**. Each phone is a private hand. Winning and losing are front and centre even at a casual table: rivalries, crews, seasons, brag cards, self-hosted tournaments. It grows into the platform where people play competitively, publishers bring their games, and prize tournaments run once the law allows. Competitor to beat: Jackbox (no purchase, no device, real online play, the phone is a real game).

## Four decisions this plan rests on

1. **New repo, fresh start.** The friends' site (`bubble-arena`) is frozen and stays Nam's. Nothing comes over wholesale: the platform is rebuilt from the best of it, and **each game re-enters through the Game Gate below**, rethought from the theme down.
2. **Rethink, don't reskin.** The Crackers! pilot proved a reskin isn't enough: "Xào Bài" is Vietnamese wordplay, firecrackers are a Vietnamese motif, and swapping art and names leaves both behind (`docs/lessons/`). A game's concept, motif, card names and jokes are designed in English from scratch; only the engine's skeleton is reused.
3. **Three lanes of games** (from the IP research, `research/RESEARCH-2026-12.md` §3):
   - **Lane A, ours, no risk:** traditional and public-domain genres (werewolf, drawing telephone, prompt-and-vote comedy, word impostor, match-the-group, trivia, bluffing, classic cards) made with our own theme and twist.
   - **Lane B, our version of a famous game with a real twist:** for brands that will never license (Exploding Kittens, Codenames, Catan…). Mechanics are free to use; names, art, text and look are not. Every Lane B game passes the distance checklist and changes at least one core thing (the main verb, who knows what, or the pacing), not just the skin. Lead marketing with Lane A, never with B.
   - **Lane C, licensed or co-built** with small and mid publishers (`business/ECONOMICS.md`, co-build model). Rule: **never build our own version of a game we plan to pitch.**
4. **One platform, no servers:** Cloudflare only (Workers, Durable Objects in the EU jurisdiction, one EU D1 database, Better Auth, static assets on bragsly.com). About $5/month at launch, under ~$250/month at 100k players. A Hetzner server or Postgres would mean running a server ourselves for nothing we need (`research` §2).

---

## The Game Gate: every game passes it before it ships

A one-page **game brief** per game (`docs/games/<id>.md`), approved by Nam before any build:

1. **Lane:** A, B or C. For C, the licence or co-build terms in writing first.
2. **Concept from the top:** the fantasy and motif, chosen for an international table (works in English, no culture-only wordplay). Asian flavour as seasoning is welcome; a whole culture-bound premise is not.
3. **The twist in one sentence:** "Like X, but ___", where ___ changes the core verb, the information structure (who knows what), co-op vs competitive, or pacing. "Different art" is not a twist.
4. **Phone-native:** what only phones make possible here (private screens, simultaneous locking, per-player timers, drawing, audience voting).
5. **Brag hook:** what a winner brags about, and what goes on the brag card.
6. **Distance checklist** (Lane B always, A when close to a known product): new name (trademark-searched), theme, art, card names, card text written fresh, rule text from scratch, different component counts, no signature colours or layout, original sounds, no rival names in marketing, a design log kept, a patent check for originals under ~20 years old, and the "German shopper" glance test.
7. **Content volume** to be fun on night three, not just night one (e.g. 400+ prompts, 300+ word pairs).
8. **QA:** engine sim, then three Nam Ngu passes with fixes, then a play-test with people who never saw the game.

---

## Milestones

Durations are rough build time with Nam steering part-time and two Claude sessions building; they overlap where noted.

### M0 · Groundwork (now, ~1–2 weeks, mostly Nam's errands)
Goal: the legal and practical floor, before money or users.

- [x] Private repo with the persona, design principles, economics and the watcher (this repo).
- [ ] **Nam:** buy bragsly.com (and point its DNS at Cloudflare). Later: bragsley.com redirect, a short join domain.
- [ ] **Nam ⚖:** check the employment contract: side-business rules (bisyssla) and who owns IP made outside work. Build only on own time and own machine.
- [ ] **Trademark clearance:** search "Bragsly" in TMview, EUIPO eSearch, PRV and USPTO (classes 9, 41, 42), plus app stores and BGG. (Claude can run the searches; filing comes in M4.)
- [ ] **Watcher weekly:** run `node tools/watcher/watch.mjs` every week. Growth figures start with the second snapshot.
  - **Nam:** decide on the BoardGameGeek API key. Its terms say **non-commercial only**, so for a commercial company ask BGG for a commercial agreement, or skip it and rely on Board Game Arena data plus awards and press feeds.
- [ ] **Decide the starter set** (M2 below).

### M1 · The platform core (~3–4 weeks)
Goal: a clean, English-first platform that one game runs on, on bragsly.com behind a "coming soon" page.

- **Extract the best of bubble-arena, not copy it:** lobby, room codes, phone and TV system, the reconnection logic, reactions, the shared components (cards, seats, timers, results screens), the design tokens, the test harness (sims, scene shots, recordings).
- **English-first and multilingual from day one:**
  - every player-facing string lives in a string table;
  - engines emit keys plus parameters, never sentences;
  - room language is part of the room's state.
- **Server:**
  - a new Worker `bragsly` with rooms as Durable Objects in the EU jurisdiction, using WebSocket hibernation and alarms instead of timers (this keeps the bill low);
  - the old `phao-party` Worker stays untouched for the friends' site.
- **Hosting:** Workers static assets on bragsly.com, deployed from the private repo. GitHub Pages is out: its terms bar commercial use.
- **Game SDK:** one documented way to add a game (engine, phone view, TV view, strings, scenes, sim), so each game is a self-contained folder.
- **Exit test:** a stranger opens bragsly.com on a phone, makes a room, friends join, a game plays end to end, the TV shows it, and nothing is Vietnamese.

### M2 · The starter set: no-brainer party games (~6–8 weeks, overlaps M1's end)
Goal: **five or six games** that are fun the first night, carry no IP risk and show off the phone. All Lane A, each through the Game Gate.

| # | Genre (free to use) | Starting point | Twist direction to brief | Why first |
|---|---|---|---|---|
| 1 | **Match the group**: write the answer you think others will write | new build (genre of the 2026 Spiel des Jahres winner and Herd Mentality) | score most when exactly one other player matches you, or bet on who will match | Simultaneous typing on phones; reveals are TV moments; tiny rules. |
| 2 | **Prompt, answer, vote** comedy | the old Chém Gió engine | bet on which answer wins; team answers; answer remixes | The "whole room laughs" game. Needs 400+ English prompts written natively. |
| 3 | **Word impostor**: everyone gets a word, the impostor a near one | the old Ai Là Gián Điệp engine | two impostors who don't know each other; a drawing round | Plays great with groups; content is word pairs. |
| 4 | **Drawing telephone**: draw, guess, draw | new build | draw from a scribble or constraint; votes for the best mangle | Drawing on a phone is a native strength; the reveal chain is shareable. |
| 5 | **Hidden roles with an app narrator** (werewolf genre) | the old Ma Sói engine | the app narrates; original roles and setting; private night actions | The evergreen big-group game. Avoid branded role names. |
| 6 | **Push your luck** | the old Đào Vàng (stay or leave) or the Crackers! engine | a new motif from the top; players secretly plant the hazards | The draw-and-scream moment. Only after a fresh concept (not firecrackers). |

- Brag cards from day one: the end screen makes a shareable card (who won, the best moment).
- **Exit test:** each game gets three Nam Ngu passes, then a real party of non-gamers plays three games in a row and asks for a fourth.

### M3 · Accounts and the competitive layer (~4 weeks)
Goal: the "brag" in Bragsly, which is the reason to come back.

- **Accounts:** Better Auth in the Worker, with email magic link plus Google and Apple sign-in, stored in an EU D1 database.
  - **Only hosts need an account. Players join as guests with a nickname.** This keeps children's data, consent and cookies simple.
- **Groups (crews):** saved tables of friends, with crew stats, rivalries (head-to-head records) and per-game ratings.
- **Seasons:** monthly crew leaderboards with a season recap card.
- **Self-hosted tournaments:** a bracket or a points series over one evening, with free entry and no money involved.
- **Exit test:** a crew that played three nights sees its rivalries and season standing, and someone shares a brag card.

### M4 · The business goes live: closed beta, then paid (~3–4 weeks)
Goal: legal, paid and small. Friends of friends and a few Nordic groups.

- **Nam ⚖: register a sole trader (enskild näringsverksamhet)** at verksamt.se.
  - Registration is free; apply for F-tax (F-skatt) and VAT (moms) together.
  - Losses can be set against salary: up to 100,000 kr a year for the first 5 years.
  - Bookkeeping: Bokio or Fortnox, about 270–420 kr/month.
  - **Switch to a limited company (AB)** before signing publisher deals that carry guarantees or indemnities, or once profit passes roughly 150–250k kr a year. It needs 25,000 kr of share capital.
- **Payments: Stripe Managed Payments.** Stripe is the merchant of record and handles VAT, sales tax and chargebacks worldwide.
  - Fees: Stripe's card fee plus 3.5%, plus 0.7% on subscriptions. That's about 12% of a €2.49 day pass and about 6% of the €39 year.
  - Switch to plain Stripe with our own OSS VAT filing at around €150–300k a year of revenue.
  - Don't use Lemon Squeezy (it is shutting down). Paddle costs too much on small passes.
  - Swish only later, as a plain Stripe add-on for Swedish one-off passes.
- **Passes:** a free taste first, then day €2.49, weekend €3.99, monthly €5.99 (launch price €4.99), yearly €39.
  - One pass covers the host's whole room.
  - The free limit is counted per player and per crew, so rotating hosts doesn't reset it.
- **Consumer law ⚖:**
  - prices shown including VAT;
  - a "start now, I lose my right to withdraw" checkbox, confirmed in the receipt email;
  - **the online withdrawal function required since 19 Jun 2026**;
  - cancelling as easy as subscribing;
  - a renewal reminder before the yearly plan renews;
  - day passes never auto-renew.
- **Privacy:**
  - a privacy policy and a record of what data we process;
  - Cloudflare's and Stripe's data processing agreements;
  - **no cookie banner needed if we use only necessary storage and cookieless analytics** (Cloudflare Web Analytics).
- **Terms of service:** Swedish law, consumer rights intact, rules for user content (drawings, answers) and a report button.
- **Trademark ⚖:** file "Bragsly" as an EU trade mark, about €1,050 for classes 9, 41 and 42 (or €900 for 41 and 42 only). Watch for the 2027 EU SME Fund, which refunds 75% but needs the voucher before filing.
- **Exit test:** 20 crews play in a closed beta, 5 of them buy a pass, and no support issue goes unanswered.

### M5 · Public launch and growth (~ongoing from ~3 months in)
- An English landing page, a page per game and short "brag moment" clips for TikTok, Shorts and Reels (the Flip 7 and TikTok-hit pattern: a 30-second teach and shareable bust moments).
- **Spectator and streamer mode:** the audience votes from their phones. One room can take hundreds of voters; shard beyond that.
- **Lane B games**, one at a time through the gate, each with a real twist: Codenames-like, Exploding-Kittens-like, Catan-like, at party length.
- **More languages:** the wordless games first (cheap), then the word games with native content.
- **Metrics to watch:**
  - weekly active crews;
  - nights per crew per month;
  - free-to-paid conversion per host;
  - D30 retention of crews.

### M6 · Publisher track (in parallel from M2)
Goal: a pipeline of licensed and co-built games, approached **before** they get big.

- **Watcher:** a weekly ranked list (watch / pitch now / already big). Add award, press and crowdfunding feeds. The first pass on 5 Dec 2026 listed 33 "pitch now" and 72 "watch" games in our lane from BGA alone.
- **Shortlist from the research** (all phone-friendly, none with a party-format digital version we know of; check each before contact):
  - Hot Streak + Magical Athlete (CMYK; Hot Streak swept the 2025–26 party awards);
  - JinxO / Dito! (Tabletoys, 2026 Spiel des Jahres);
  - Bomb Busters (Cocktail Games / Pegasus, 2025 Spiel des Jahres);
  - ito (Arclight / Arcane Wonders);
  - Krakel Orakel (Topp);
  - Feed the Kraken (Funtails), as a shorter party mode;
  - Scout, Insider, A Fake Artist (Oink);
  - Herd Mentality line (Big Potato): their phones+TV Steam pack was pulled, so ask why.
- **Avoid by default:** Asmodee studio titles. They route digital rights to BGA (which Asmodee owns), and Asmodee is buying Exploding Kittens.
- **The spec pitch** (`business/ECONOMICS.md`): build a private vertical slice, show it on a per-publisher review page, and offer co-build terms (`business/TERM-SHEET.md`, `LICENSING-EMAIL.md`).
  - Use the September 2026 model licensing contract from the Tabletop Game Designers' Association (TTGDA) as a checklist.
  - Meet publishers at Spielwarenmesse (Nuremberg, January–February) and Spiel (Essen, October).
- **Order:** 1–2 small publishers first (proof), then mid-size, giants last with player numbers in hand.
- **Exit test:** one signed co-build deal, its game live, and the publisher promoting it to their audience.

### M7 · The vision (year 2)
- Competitive seasons across crews, public leaderboards and self-hosted leagues.
- **Prize tournaments only after a legal check ⚖.** Under the Swedish Gambling Act, a paid entry plus any element of chance plus a prize counts as gambling and needs a licence (Spelinspektionen took this line against paid fantasy contests in 2022). The safe pattern is free entry, non-cash or sponsored prizes, and never buyable or cash-out chips. Ask Spelinspektionen in writing before anything paid.
- A catalogue of 20–30 games across all three lanes, apps for the stores, several languages, and 100k monthly players.

---

## What Nam decides or does (the rest is ours)

| When | Decision or errand |
|---|---|
| Now | Approve this roadmap and the six starter genres (or swap some). |
| Now | Buy bragsly.com. Check the employment contract. |
| Now | BGG key: non-commercial terms, so ask BGG or skip it. |
| M2 | Approve each game brief (concept, twist, name) before its build. |
| M4 | Register the sole trader; sign up for Stripe; approve the terms and privacy pages; file the trade mark. |
| M6 | Approve each publisher contact and every term sheet before it's sent. |

## Who does what (Claude)

- **Head session (business and product):** this roadmap, game briefs, the watcher, the publisher track, legal-page drafts, art direction, Nam Ngu reviews.
- **Build session(s):** M1 platform extraction, then one game at a time (each in its own branch and worktree), with the three QA passes.
- **The old repo:** fixes only when Nam asks.
