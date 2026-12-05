# Research digest, 5–6 Dec 2026

Four web-research passes for the roadmap. Condensed; facts marked [verify] were not confirmed from a primary source. Not legal or tax advice.

## 1. Company, payments, tax (Sweden)

**Recommendation:** start as a sole trader (enskild näringsverksamhet, EF), sell through a merchant of record, switch to an AB when profit or contracts call for it.

| | EF | AB |
|---|---|---|
| Registration | free at verksamt.se (F-skatt + moms); trade-register entry optional ~1,000–1,300 kr [verify] | 2,400 kr online (2,700 paper) + 250 kr beneficial owners [verify]; 25,000 kr share capital (company money, not a fee) |
| Liability | personal, unlimited | the company's |
| Tax | profit on top of salary (30–55%) + self-employment contributions | 20.6% corporate tax; dividends 20% within 3:12 (rules simplified 2026) [verify] |
| Losses | new business: deductible against salary up to 100,000 kr/yr for 5 years | stay in the company |
| Accounts | simplified year-end under 3 MSEK; accountant ~3–8k kr/yr [estimate] | annual report (K2) + INK2; ~8–20k kr/yr [estimate]; audit only above 2 of 3 limits |

- **Switch to AB:** profit ~150–250k kr/yr (sooner if salary is above the state-tax breakpoint), or before publisher deals with guarantees and indemnities, investors or hiring.
- **Side business while employed (bisyssla):** no general ban in the private sector, but the duty of loyalty forbids competing with the employer. Software made as part of job duties belongs to the employer (Copyright Act §40a). Check the contract; build on your own time and equipment.
- **VAT:** digital services to EU consumers are taxed in the customer's country above €10,000/yr of cross-border sales (OSS quarterly return via Skatteverket). UK: no threshold for non-UK sellers. Norway VOEC: NOK 50k. US: per-state nexus (~$100k). **A merchant of record takes all of this on**; we then sell B2B to it.
- **Payments compared (EEA cards):**

| Price | Stripe direct + Tax + Billing | **Stripe Managed Payments** (MoR) | Paddle |
|---|---|---|---|
| €2.49 day | ~8% | ~12% | ~25% |
| €5.99 month | ~5% | ~8% | ~13% |
| €39 year | ~3% | ~6% | ~6% |

  - Stripe Managed Payments: Stripe fees + 3.5% (+0.7% Billing). Sweden is supported; video games and SaaS are eligible. Limits: statement shows LINK.COM, no custom checkout domain, no Swish.
  - Lemon Squeezy is closing (signups closed 16 Nov 2026 [verify]). Paddle bans contests and games of chance and is expensive under $10.
  - Swish: via plain Stripe, one-off SEK only, no recurring.
- **Consumer law:** price incl. VAT; withdrawal right with an express early-start waiver confirmed by email; **online withdrawal function mandatory since 19 Jun 2026** (Directive 2023/2673); cancel as easy as sign-up (Germany: cancellation button); Digital Fairness Act proposed Nov 2026, not law yet. ODR link no longer needed [verify]; ARN for disputes.
- **GDPR and cookies:** privacy policy, record of processing, processor DPAs (Cloudflare, Stripe). Swedish consent age 13 → only paying adult hosts have accounts, players are anonymous guests. Cookie rule (LEK ch. 9 §28, supervised by PTS): no banner if only necessary storage + cookieless analytics. Digital Services Act: a report function for user content.
- **Gambling:** stake + chance + prize = gambling under the Gambling Act (2018:1138). Spelinspektionen treated paid-entry fantasy contests with cash prizes as unlicensed gambling (Aftonbladet, 2022). Safe: free entry, non-cash prizes, chips never bought or cashed out.
- **Trade mark:** EUIPO €850 for 1 class, +€50 for the 2nd, +€150 each after (9+41+42 ≈ €1,050). PRV 2,700 kr + 1,000 per class. 2026 SME Fund (75% refund) closed 4 Dec 2026; watch for 2027.
- **First-year fixed costs (EF + Managed Payments):** ~20,000–50,000 kr including the trade mark and a lawyer's look at the terms.
- Sources: skatteverket.se (OSS, momsbefrielse, aktiebolag), bolagsverket.se/en/fee, stripe.com/sv-se/pricing, docs.stripe.com/payments/managed-payments, paddle.com/pricing, konsumentverket.se, cms.law (withdrawal button 2026), spelinspektionen.se (Aftonbladet decision), data.riksdagen.se (SFS 2018:1138, 2022:482), prv.se fees, euipo.europa.eu.

## 2. Infrastructure

**Recommendation:** stay all-in on Cloudflare, no servers.

- **Rooms:** one SQLite Durable Object per room, created with `jurisdiction("eu")`, WebSocket hibernation (`ctx.acceptWebSocket`), alarms instead of setTimeout. Incoming WS messages bill at 20:1; outgoing is free (spectators are cheap). Soft limit ~1,000 req/s per object: shard audience votes beyond a few hundred per second.
- **Accounts and data:** one D1 database created with jurisdiction `eu` (10 GB max per DB, single writer ~1,000 queries/s). Tables: users, identities, sessions, groups, members, entitlements, free-play counters, results, seasons. No Durable Object per user (cross-user queries).
- **Auth:** Better Auth in the Worker (magic link + Google + Apple, D1), $0 at any scale; Apple needs the $99/yr developer program. Hosted fallback: WorkOS AuthKit (free to 1M MAU, US-hosted). Clerk would cost ~$1,025/month at 100k.
- **Everything else:** Email Service (public beta; 3k/month included, then $0.35 per 1k), Queues, Cron Triggers, Analytics Engine, Web Analytics (cookieless), Turnstile, Access for the admin, R2.
- **Cost estimate:** ~$5/month at 1k players, ~$5–21 at 10k, ~$75–240 at 100k. Durable Object duration is the only line that grows: keep rooms hibernating.
- **Hetzner:** prices up twice in 2026 (CPX +144–176% in June); plans often "unavailable"; no managed Postgres; a single box drops live games on every deploy. Only worth it for a steady batch workload, never for the game layer.
- **Postgres escape hatch:** Neon Frankfurt behind Hyperdrive, if D1's 10 GB or single-writer limit ever bites.
- **Hosting:** GitHub Pages terms forbid commercial SaaS use, and private repos need a paid plan → Workers static assets (free, unlimited static requests), deployed from the private repo.
- Sources: developers.cloudflare.com (workers/platform/pricing, d1/platform/limits, d1 data-location, durable-objects data-location, limits, websockets, email-service pricing), hetzner.com/cloud, heise.de (2026 price rises), neon.com/pricing, supabase.com/pricing, workos.com/pricing, clerk.com/pricing, better-auth.com docs, docs.github.com (Pages limits).

## 3. Game IP: what we can make

**Rules of thumb:** mechanics are free; expression is not. Don't copy the name (most enforcement is trademark), the look (Tetris v Xio), or the text. Write everything from scratch and keep a design log. Germany (UWG §4 Nr. 3, ergänzender Leistungsschutz) and Sweden (Marketing Act §14) punish confusing imitations of distinctive products: a different look and name defeats it. Takedowns are far more common than lawsuits, and almost always over names, art or copied listings.

- **Cases:**
  - *Tetris v Xio* (2012): copying the gameplay was fine; copying the look lost on copyright and trade dress.
  - *Spry Fox v LOLApps* (2012): a reskin that kept the structure and content choices, made after NDA access, settled with the copy going to the original's makers.
  - ***DaVinci v Ziko* (2014/16): Legends of the Three Kingdoms copied Bang!'s mechanics nearly wholesale with its own theme, art and characters, and won.**
  - *Scrabulous* (2008): the name was the trigger; renamed as Lexulous, it lived on.
  - *Allen v Academic Games* (1996): game play is not protected.
  - *Wordle clones* (2022): store removals hit name and look copies; distinct names stayed.
  - No published lawsuits found by Exploding Kittens, CGE (Codenames) or Jackbox against genre games.
- **Distance checklist:** in the roadmap's Game Gate.
- **Twist principles:** change the core verb (guess → place, describe → draw, avoid → pass); change the information structure; switch co-op/competitive or add a traitor; simultaneous or real-time pacing; use phone-only powers (private screens, simultaneous locks, per-player timers, drawing, audience vote, persistent callbacks); change the scoring unit (bets, predictions).
- **Successors that became their own hits:** The Chameleon and Insider (vs Spyfall), Just One and Decrypto (vs Codenames), Wavelength, Coup (vs Resistance), Sushi Go (vs 7 Wonders), Secret Hitler.
- **Free genres:** werewolf/mafia (avoid branded roles), charades, drawing telephone (Gartic Phone shows it), drawing-guessing, trivia (own questions), fictionary, liar's dice, bluff/cheat, Mao, crazy eights, hearts/spades/rummy, ludo, dominoes, mancala, chess family, sea battle, 20 questions, forbidden-words (Taboo is a trademark), would-you-rather. Trademarks to avoid: Pictionary, Balderdash, Boggle, Battleship, Othello, Telestrations, Parcheesi, Catch Phrase.
- **Licensing norms:**
  - Digital royalty roughly 10–30% of net [verify]. Terms usually run 3–5 years, with approvals and termination rights.
  - BGA's free licence: non-exclusive, worldwide, 3 years then yearly renewal; a separate Premium licence. Publishers reportedly get ~33% of the Premium revenue attributed to their game, weighted by play time [verify].
  - **A BGA listing does not block us** (non-exclusive).
  - Asmodee sold Twin Sails (2025) and licenses through BGA and studios.
  - The TTGDA published model contracts in Sept 2026.
- Sources: copyright.gov (games), law.justia.com (DaVinci v Ziko), en.wikipedia (Tetris v Xio, Spry Fox), theregister.com (Scrabulous), openjurist (Allen), ra-plutte.de and IHK Frankfurt (UWG §4 Nr. 3), ar.doc.boardgamearena.com (BGA_TC_Pub_en.pdf), gamedeveloper.com (clone cases), plagiarismtoday.com (Jackbox 2026).

## 4. What's rising (party and light, 2025–26)

- **Awards:**
  - Spiel des Jahres 2026: **Dito!/JinxO** (match-the-group word game, Malaysian indie Tabletoys).
  - Spiel des Jahres 2025: **Bomb Busters** (Cocktail/Pegasus); Flip 7 and Krakel Orakel nominated.
  - **Hot Streak** (CMYK): Golden Geek best party + best light, Origins party, Dice Tower best party.
  - As d'Or 2026: Toy Battle (2-player).
- **Breakout patterns:**
  - Flip 7 (The Op): 2M+ copies, 30-second teach, shareable bust moments, 3–12 players.
  - TikTok hits (Go F*** Yourself: 500M views, 1M copies).
  - Creator IP dominates party crowdfunding (Game Changer: $7M).
- **Prior art for phones+TV:**
  - Big Potato's "Big Screen Games – Pack 1" (Steam, 2022) is now delisted.
  - Jackbox Pack 12 launched Oct 2026.
  - Asmodee owns BGA and is buying Exploding Kittens.
- **Approach first (small and mid):**
  - Hot Streak + Magical Athlete (CMYK);
  - JinxO/Dito!;
  - Bomb Busters;
  - ito (Arclight/Arcane Wonders);
  - Krakel Orakel (Topp);
  - Feed the Kraken (Funtails, as a short mode);
  - Herd Mentality line (Big Potato);
  - Scout, Insider, A Fake Artist (Oink).
- **Already on BGA:** Flip 7, Trio, Take Time, Just One, Decrypto, Skull, 6 nimmt!, Love Letter, The Crew.
- **Own apps:** Wavelength, Codenames, Hitster, Blood on the Clocktower (don't imitate it).
- **Big (benchmark or later):** UNO, Codenames, Exploding Kittens, Hitster, BotC, CAH (avoid), Asmodee party line, Jackbox, Secret Hitler (CC BY-NC-SA: ask for a commercial licence), Pictionary/Taboo.
- **Genres with the strongest signal:**
  1. match-the-group words;
  2. bet-on-chaos racing;
  3. push-your-luck flips;
  4. hidden-hand co-op deduction;
  5. drawing from a constraint;
  6. secret-role social deduction.
- **Monitoring:**
  - BGG XML API needs a registered token and is **non-commercial only** (commercial use needs an agreement).
  - Spiel des Jahres has a WordPress REST feed.
  - BoardGameWire and SU&SD have RSS.
  - BGA has no API (our watcher reads its public catalogue page lightly).
  - Kickstarter has no API and its terms forbid scraping.
- Sources: spiel-des-jahres.de (2025, 2026 winners and lists; app-integration article), boardgamewire.com (As d'Or, Golden Geek, Origins, Dice Tower), theop.games (Flip 7 story), tcf.team (Q2 2026 Kickstarter), dekudeals.com (Big Screen Games), wargamer.com (Asmodee–Exploding Kittens), boardgamegeek.com/wiki/page/BGG_XML_API and XML API terms.
