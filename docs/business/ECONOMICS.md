# Bubble Arena — economics

Big-picture notes on whether Bubble Arena can make money and what it takes. Written 5 Dec 2026 from web research + a look at the repo. Not legal advice.

## 1. Vietnam rules: what triggers them is who you serve, not the game's style

Vietnam's online-game law (Decree 147/2024, in force 25 Dec 2024) applies to **who you serve**, not to what the game looks like:

- Foreign companies can't offer online games to players in Vietnam from abroad. Serving Vietnam needs a Vietnamese company, a licence for multiplayer server games (G1), and approval for each game before release.
- **Casino-style games and games showing playing cards can no longer get a licence at all**: Tá Lả, Sâm, Tiến Lên, Poker and Bầu Cua can never be legal there.

So Vietnam as a market is mostly closed. Selling to everyone else from Sweden, Vietnamese flavour is legal; it's just a niche (Vietnamese abroad + Westerners curious about Asian games).

Two risks that matter more:

- **Gambling.** No real money or purchasable coins near Bầu Cua or Poker. Swish between friends is fine; commercial betting brings in Spelinspektionen, and app stores restrict simulated gambling.
- **Copying famous games.** Copyright doesn't protect rules; it protects the name, art and rules text, and trademark law protects the name (US: *DaVinci v. Ziko* — a full Bang! rules copy was fine). Our house rule already fits: own names, rules text and art. Once money is involved, also keep publishers' trademarks (Codenames, Dixit, Catan…) out of marketing.

## 2. Reworking art and adding languages

Repo check (5 Dec): about **4,000 lines of Vietnamese text hard-coded** across 26 games (Ma Sói 427, Chém Gió 351, Khẩn Hoang 273, Giang Hồ 247…). No translation layer: only `games/cards/ui.js` (vi/en WORDS) and Ma Sói (VI/EN) have a small switch.

| Layer | Effort | Notes |
|---|---|---|
| Translation system + English for all games | ~1–2 weeks of sessions | Mostly mechanical. After that each language = machine translation + native check. |
| Word/content games (Mật Mã's 397 words, Spy locations, Chém Gió) | Medium, per language | Need a new word list per language, not a translation. |
| Art and theme | ~1 day per game with the art pipeline | Theme packs = art + names + flavour text. |

Advice: **don't strip out the Asian look** — Hanamikoji and Tokaido sell in the West because of it. Translate everything, then:

- **Universal games** (Uno-like, Poker, werewolf, Codenames-like, Spy, Catan-like, Ticket-to-Ride-like): neutral or European theme by default.
- **Vietnamese card games**: stay Vietnamese as a cultural feature.
- Only the flagships (Pháo Nổ, Ma Sói) might be worth two looks.

Languages, roughly by board-game market: English → German → French → Spanish → Portuguese (BR) → Swedish; Asian languages later.

## 3. Board Game Arena (BGA)

- **Owner:** Asmodee since 2021; in Nov 2026 Asmodee said it will invest more in BGA. Founder Grégory Isabelli.
- **Size:** claims ~10.9 M players and ~1,470 games (600+ a few years ago) — adding games quickly.
- **Official names, licensed:** real names and original art. Publishers grant a non-exclusive licence; coding is mostly volunteers or paid freelancers via BGA Studio; BGA checks quality, publisher signs off after a test.
- **Money:** Premium **€42/year or €5/month**. Premium revenue split by **play time** (5% of premium hours → 5% of that month's pool). Publishers get roughly 33–50% of what their game earns. Total revenue not published.
- **What's premium:** the publisher decides; usually newer hits (7 Wonders, Splendor). About **28%** of the catalogue (377 of 1,342 in one 2026 count). Premium also gets early access to games in testing + extra features.
- **Free tier:** worth it. ~70% of games free to start, and **anyone can join a premium game free if one premium member creates the table** → in practice BGA charges one person per group. The key lesson for us.
- **What BGA doesn't cover:** same-room party play with a TV + phones, and Vietnamese card games.

## 4. Other online versions — do they make money?

- **Jackbox** (TV + phones, closest to us): ~$30 party packs; private, no revenue published; pandemic boom then slump.
- **Wolvesville** (werewolf app): free, purchases + ads; tracker estimates low and conflicting.
- **Tabletop Simulator, Tabletopia, official Catan / Ticket to Ride apps:** paid per game or in-app purchases.
- **Free browser games** (skribbl, Gartic Phone): ads only, small unless viral.

Pattern: platforms and party packs make money; single free clones mostly don't.

## 5. One arena or separate games?

**Both: one arena as the product, separate games as the marketing.** People search "werewolf online with friends", not "Bubble Arena". Each game gets its own landing page (`yourdomain.com/werewolf`); every room runs on the arena.

**How to charge** (BGA/Jackbox model): **the host pays, everyone joins free on their phone.**

- €2 party pass for one evening
- €4/month or €30/year
- cosmetic packs (exclusive painted emoji, card backs, tables)

No ads — they ruin a TV party.

**Honest maths:** 1,000 paying hosts × €30 ≈ €30k/year. At a 2–5% paying rate that needs 20–50k groups playing monthly. Cloudflare costs stay tiny. **Building isn't the bottleneck; getting found is.**

**Apps: not yet.** No-install web is an advantage (Jackbox players join through a website too). Stores take 15–30% and Apple requires its own payments. Apps mainly help discovery; a TV app could help later; wrapping the site as an app is cheap then.

**New work:**

- domain + login + payments — a seller-of-record (Paddle / Lemon Squeezy) handles EU VAT
- privacy policy (GDPR)
- support
- marketing — by far the biggest job

Keep rooms private by code, no public lobby or chat, so there's never strangers to moderate.

## 6. An original narrative game

More work, no proven demand — but it's the only thing we fully **own** (Steam, sales, licensing, zero copyright risk) and what makes the arena unique. Ma Sói's narrator + comic strips and Tranh Kể are already narrative party games.

Order:

1. Versions of proven games bring players in.
2. An original story-driven party game launches *inside* the arena to people already there (how Jackbox launches originals).

## Next steps

1. Market: global, English first, sold from Sweden. Vietnam: no marketing, no Vietnamese payments.
2. Domain, translation system, polish the 8–10 strongest games in English.
3. Test the host-pays pass on friends of friends — who actually pays.
4. Short TikTok-style clips of real TV + phone moments from the recording pipeline — cheapest marketing.
5. Design the original narrative game alongside.

Our own pain point ("we can never find an online version") is a real signal; next, check whether groups beyond ours feel it too.

## Decisions (Nam, 5 Dec 2026)

- **No Vietnam focus at all.** The commercial version targets the international market. Nothing explicitly Vietnamese: no Vietnamese game names, text, places or characters.
- **Asian flavour is fine** (e.g. Dixit-like paintings), but **mix in European flavour** to keep the roster neutral: swap *some* characters in some games to European ones rather than redrawing whole rosters.
- **Vietnamese card games are hidden** in the commercial version (Tá Lả, Sâm, Tiến Lên…).
- **No gambling** in the commercial version (Bầu Cua, Poker with stakes, Swish settling: out).
- **Focus: party games** — simple, intuitive, playable drunk. Some strategy games on the side; scale towards whatever demand shows.
- Agrees with the 5 next steps above. Original narrative game: Nam has ideas, thinking about it.

## Part 2 — licensing, free-to-play, marketing, party-game gaps

### How BGA gets licences

- **Both sides start it.** A developer picks a game from BGA's licensing page; if the game isn't licensed yet, the page generates a template email the developer sends to the publisher. Publishers can also approach BGA themselves (a form on the publisher page grants a licence to the volunteer developers).
- **BGA asks for one game at a time**: a developer should finish a game before requesting another, because publishers expect each licence to end in a live game.
- After a playtest the publisher signs off and asks for the official release.
- At ~1,400 games BGA is now the default online destination, so many publishers come to it.
- **History:** founded 2010 by Grégory Isabelli and Emmanuel Colin, started as an amateur service. At the Asmodee deal (Feb 2021): 250+ games, 5 M+ members. No public figures on whether it was profitable before. Isabelli later said earlier prices had been too low.

**For us:** we have to initiate, and nobody owes an unknown platform a licence. Asmodee owns BGA, so Asmodee's studios (Catan, Ticket to Ride, Dixit, 7 Wonders, Just One…) are unlikely to license a competitor. Realistic targets: independent party-game publishers and designers whose games are *not* on BGA (BGA is weak on party games), approached once we show traction. Offer the BGA-style revenue share (a pool split by play hours). Our edge over BGA's volunteer model: one in-house team, consistent quality and speed.

### Free-to-play against BGA

BGA's free tier is generous, so ours has to be too: **every game free to play**. Money then comes from a hybrid:

- **cosmetics**: emoji sets, card backs, table surfaces, avatars, narrator voices
- **content packs**: themed word/prompt packs (holiday, adult — Jackbox's Naughty Pack model)
- **host perks**: bigger rooms, early access to new games, custom word lists, saved groups

Cosmetics alone are usually weak among board-game players, so keep the host pass in the mix. If licensed games are included, the publisher pool can be split by play hours whatever the revenue source.

### Jackbox

- A **party pack** = 5 games sold as one purchase (~$25–30) on Steam, consoles, phones and TV boxes. Only the host buys; players join free at jackbox.tv on their phones. Up to 8 players + a large audience that votes.
- One new pack a year (Pack 11 in Oct 2025, Pack 12 in Oct 2026) plus standalones (Naughty Pack, Survey Scramble, Drawful 2, Quiplash 2 InterLASHional…). Roughly 70 titles in all, many of them sequels (Fibbage, Quiplash, Drawful, Trivia Murder Party).
- **Can we cover them?** The rules are free: many Jackbox games are digital versions of old parlour games (Balderdash → Fibbage, telephone pictionary → Drawful). Their names, prompts, characters, art and jokes are protected. So: same genres, our own names, prompts, art and twist.

### Party games to look at first

The gap is less "not online at all" than **"no good same-room version on a TV + phones"**. To verify title by title before building:

| Game (genre) | Online today, as far as found |
|---|---|
| Herd Mentality (match the majority answer) | No official online version found |
| Hues and Cues (colour-grid clue guessing) | Top Amazon party seller; no strong online version found |
| Monikers / Time's Up (celebrity charades rounds) | Weak online |
| Just One (co-op one-word clues) | Not found online in this search |
| The Chameleon / A Fake Artist (find the one who doesn't know) | Fan sites |
| Wavelength (guess on a spectrum) | Free mobile app exists |
| Decrypto (team codes) | Fan browser helper |
| Telestrations (draw/guess chains) | Gartic Phone dominates |
| Secret Hitler / Avalon (hidden roles) | Fan sites; Secret Hitler is CC BY-NC-SA — commercial use needs a licence |
| Taboo / Articulate, Wits & Wagers, Blank Slate | Unchecked |

### Marketing

- **Built-in virality:** every guest phone sees the brand on join; give guests an easy "host your own" path afterwards.
- **Short video:** TV + phone party moments for TikTok/Reels/Shorts (the recording pipeline already exists).
- **Discord Activities:** social games run inside Discord voice calls — a large ready-made audience.
- **Streamers:** Jackbox grew through Twitch; an audience/stream mode helps.
- **Search + AI answers:** "how to play" and "games like X" pages for each genre. Writing about real games (rules explainers, reviews, comparisons) needs no licence as long as it uses no publisher art or rulebook text and implies no endorsement. Be careful with "play [trademark] online" wording for our own versions.
- **Seasonal pushes:** Christmas, New Year, Halloween packs.

### Domain

- `bubblearena.com` is taken (it serves a site). `.party`, `.games`, `.app` were unregistered on 5 Dec; `.gg`, `.io`, `.tv` couldn't be checked automatically.
- **Problem with the name:** "bubble" collides with endless bubble-shooter games (Bubble Shooter Arena etc.), so search results are crowded. Ranking matters more than the domain for search traffic, but a short, spellable, distinctive name matters for word of mouth (someone shouting it across a room). Worth brainstorming before buying.

## Idea: be the curator, not the biggest catalogue (Nam, 5 Dec)

BGA serves publishers (1,400+ games); players face choice overload. We serve the group that just wants a great game tonight:

- **A short, rotating "best games" list**, backed by sources (BoardGameGeek rankings, award winners such as the Spiel des Jahres, sales charts) and later **our own ranking** from play data: rematch rate, finish rate, reactions per minute, how often a group comes back to it.
- **Published ranking** = content that search engines and AI answers cite ("best party games, ranked by N game nights"), and leverage with publishers ("you're #3 on our party list — want it playable here?").
- **Ranked games we don't host** link out to buy the box (affiliate income), so the list can be honest rather than limited to our catalogue.
- **Tonight's pick**: number of people, time, mood (chill / loud / drunk-proof) → three games. The picker's shelf is already a first step.
- Early on the ranking is editorial + outside sources; our own data takes over once there's volume.

### Ranking before we have players

Our own play data comes later. Day one is a **ranking of rankings** with a public method, like Metacritic does for reviews:

- **BGA's public play counts** (every BGA game page shows "Number of games played", e.g. Catan 9.25 M): real behaviour data, free to read.
- BoardGameGeek rank and number of ratings (party-game family rank too), award wins (Spiel des Jahres, Golden Geek party game), Amazon best-seller rank, search interest.
- **A taste test for non-fans**: Nam and friends play the shortlist and score it on a simple card — learned in 2 minutes? laughed? wanted another round? playable with a drink in hand? Nam not being a board-game enthusiast is the point: the audience isn't either. "Ranked for people who don't like board games."
- Our own numbers (rematch rate, reactions per minute) get blended in once they mean something; until then the page says so.

## Phases: clones first, licences later? (5 Dec)

Nam's plan: get players with our own versions first, then use the numbers to license and upgrade to the official game. Risks:

- **Copy now, license later can backfire.** Asking a publisher for a licence after cloning their game sours the talk; success also makes a clone a legal target. Precedent: *Scrabulous* (a Scrabble clone on Facebook, ~2007) was more popular than the official app; Hasbro sued and it shut down (2008). *Legend of the Three Kingdoms* (a Bang!-like game in China) became far bigger than Bang! and won in court because it had its own theme and art.
- **Yes, our version can outgrow the original.** If it's truly ours (own name, art, rules text, a real twist), that's an asset we own with no revenue share. If it's a thin reskin, popularity makes it a bigger target.
- **Two tracks instead:**
  - **Track A, ours forever:** originals, public-domain games (werewolf, charades, telephone drawing, classic card games) and genre games with a real twist. These bring the players; their success is pure asset.
  - **Track B, licensed:** games we want under their real name. Don't build near-copies of these first; pitch the publisher with Track A traffic, ideally indie party games not online yet.
- **Distance test:** would a fan of the original say "that's X with a different skin"? If yes → license it or change it more before a commercial launch.
- Current close versions to review before going commercial: Mật Mã (Codenames), Tranh Kể (Dixit), Giang Hồ (Bang!), Khẩn Hoang (Catan), Xuyên Việt (Ticket to Ride), Tỷ Phú (Monopoly). Not legal advice.

## Other BGA-like sites and how they're doing (5 Dec 2026)

| Site | Model | How it's doing |
|---|---|---|
| **Board Game Arena** (Asmodee) | Free + Premium €42/yr, licensed games | The leader: ~10.9 M players, ~1,470 games; Asmodee investing more |
| **Tabletop Simulator** (Berserk Games) | ~$20 on Steam; a physics sandbox, no rules enforced | Estimates range from ~1.1 M to ~4.9 M copies (~$13–70 M gross lifetime) |
| **Tabletopia** | Free + subscription, sandbox with licensed games | ~12 staff, traffic slowly slipping; revenue unknown (aggregator guesses aren't credible) |
| **Yucata, BoardGameCore, Boîte à Jeux, Brettspielwelt** | Hobby sites run on donations / small subscriptions, mostly turn-based | Small and loyal; not businesses at scale |
| **AirConsole** (N-Dream) | Phones as controllers on a TV/browser; subscription | Closest format to ours. Raised ~$8–16 M; small revenue (~$2 M reported once); pivoted to games in cars and was taken over by KPIT (Oct 2025) |
| **Jackbox** | ~$30 party packs on Steam/consoles/TV boxes | Profitable private company; pandemic boom then slump |
| **Single-game apps** (official Catan, Ticket to Ride, Exploding Kittens…) | Paid per app + expansions | Asmodee sold its digital studio Twin Sails in 2025: it was ~0.5% of Asmodee's sales |
| **Monopoly GO** (Scopely, Hasbro licence) | Free-to-play mobile, in-app purchases | Huge: $8 B+ lifetime player spending by mid-2026 |
| **Ludo King** (Gametion, India) | Free, mostly ads | 1.25 B+ downloads; revenue modest per player |

Read: browser board-game platforms are a small business except for BGA; the big money is mobile free-to-play built on a famous game (Monopoly GO, Ludo King), and paid party packs (Jackbox). The TV + phones format (AirConsole) didn't make big money as a general console — Jackbox succeeded by having great *content*, not the format.

## Name shortlist (checked 5 Dec 2026)

Domains checked against each registry's RDAP ("free" = not registered; short words on new endings can still carry a premium price — check at a registrar). Trademarks/collisions = web, app-store and Justia (USPTO) search only; a proper TMview/EUIPO + USPTO search is needed before buying.

| Name | Free domains | Collisions found | Verdict |
|---|---|---|---|
| **Deal Me In** | dealmein.party, .games, .tv | A 1988 poker board game (long gone); no app | **Top pick.** "Deal me in!" = count me in; shoutable, inviting |
| **Hubbub** | hubbub.party, .tv | HUBBUB board-game trademark (Hubbub, Inc., 2000s; status unchecked); unrelated software marks | Strong word (the happy noise of a party); check that old mark |
| **Another Round** | anotherround.party, .fun, .tv | No game; but the Oscar-winning 2020 film *Another Round* crowds search | Fits "one more round", drink-friendly; long |
| **Hijinx** | hijinx.party | Hijinx Studios (small video-game developer), an icebreaker browser extension | Fun, but a games-industry name already |
| **Rematch** | rematch.party, .games, .fun | REMATCH (Sloclap, 2025 football video game) | Risky: same industry, big title |

Dropped: Dibs (Skybound's *Ultimate Dibs* party game), Antics (a party-games app with the same idea), Shindig (virtual-events platform), Huddle (Slack Huddles), Ruckus (Ruckus Networks), Encore, Rumpus/Shenanigans (all endings taken). Almost every matching .com is registered (many parked, possibly for sale).

**Ending:** .games and .tv read as games/TV; .party has a past spam reputation (some filters and ad networks distrust it), so prefer .games or .tv for the main site and keep .party as a redirect.

## BGA's one party game: Exploding Kittens vs our Pháo Nổ (5 Dec 2026)

Recorded from BGA's official example replay (admin page, 🃏 BGA party tab). Premium on BGA, tagged "Good on mobile", one volunteer developer, official art, ~170 live games. It's the standard BGA page: solo screens, your hand along the top, a risk meter, a log. On a phone the page is just shrunk (stamp-sized cards, stacked panels, cookie banner). No TV mode. Ours: phone-first hand, a TV with seats/deck/risk/play-by-play, BOOM screen, ghost mode, reactions. **BGA doesn't set up its party game for a party; we do.** BGA still wins on strangers any time, ELO and replays. Pháo Nổ is a close version of Exploding Kittens and stays on the review list.

## Jackbox is the real competitor, not BGA (5 Dec 2026)

BGA serves dedicated players in long desktop sessions. Our pitch (party games + light strategy, phones + big TV, streaming and spectating) puts us in front of **Jackbox**. Side-by-side screens are in the admin page's 🎤 Jackbox tab (their Pack 12 vs our Chém Gió).

| | Jackbox | Bubble Arena |
|---|---|---|
| Price | $29.99 per 5-game pack; ~$300+ for all 12 packs | free today; planned host pass ~€2/night or ~€30/yr |
| Needs | PC/console/Apple TV running the bought game | any browser + phones, nothing to install or buy |
| Playing apart | no matchmaking; screen-share via Zoom/Discord | online by design; TV optional |
| Library | ~70 originals split over 12 packs | ~30 in one place: party + card games + light strategy |
| Kind | writing / drawing / trivia / social; no strategy | party games people know, plus light strategy and originals |
| TV production | studio level: voice-acted hosts, new art per game | good and consistent, no voice acting |
| Phone | deliberately plain controller | a full game (hand, private info), works without a TV |
| Writing | thousands of pro comedy prompts per game | Chém Gió ~340 prompts, Vietnamese |
| Languages | Pack 12 English only | Vietnamese now; translation layer not built |
| Streaming | audience voting for thousands, streamer settings | spectator TV + emoji reactions; no audience vote yet |

**What we offer that Jackbox doesn't:**
1. **No purchase, no device**: a link in any browser. Jackbox's biggest friction is "which pack do I own, and is it on this machine?"
2. **Real online play** without screen sharing (Jackbox's long-standing gap since 2020).
3. **The phone is a real game**: hidden hands, private roles, bluffing. That unlocks card games, social deduction and light strategy, which Jackbox's controller model can't do well.
4. **Games people already know** (Exploding-Kittens-like, Codenames-like, Catan-like) — no rules lesson at a party.
5. **One library, one place**, with a curator's "tonight's best" list instead of 12 separate packs.
6. **Other languages**: Jackbox writing games are English humour and hard to translate; card/strategy games translate cheaply.

**Where we can't beat them (yet):** TV showmanship (voice-acted hosts, animation), comedy writing volume, brand, platform reach (consoles, Netflix). Don't fight them head-on in pure writing/drawing games; there we're the cheaper copy.

**Positioning:** "Jackbox for the games you already know — free in any browser, phones as real hands, on the TV or online." Party games first (playable drunk), light strategy as the second evening.

**To build for this pitch:** audience/streamer mode (viewers vote from their phones, hidden code, delay), the translation layer, a "play online" lobby that needs no TV, and a much bigger prompt bank for the writing games.

## The gap, refined (Nam, 5 Dec 2026)

Party games through light strategy, in one place, played on phones (each phone is a private hand) with a big screen if there is one, plus spectator and streamer modes. Famous games that already have their own apps (Exploding Kittens, Catan, Ticket to Ride) get **our own versions with our own twist** for now. The rest, the many good light-strategy and party games with no app and only a desktop-first BGA page, is the gap nobody fills.

**Leverage:** once players gather for the long tail, the famous games become one option among a hundred, and their owners lose players by staying out. BGA followed this path: Catan has its own app, yet it licensed to BGA (9.25 M games played there). Be realistic: ~100k players is a strong card with small and mid publishers, but the biggest names signed with BGA at millions. Order: mid-tier first, giants last. Pitch big publishers a **new channel** (the living room), not a replacement for their apps. Lead marketing with the gap games, not the close versions.

## Co-build model: build it with the publisher, not just license it (5 Dec 2026)

**The offer to mid-size publishers:** "We build the digital version of your game; you steer it; you see every screen as we go." Most of them have no digital team. Their options today are waiting for a BGA volunteer (months or years, little say), paying a porting studio, or going without. We remove all three problems.

**Why it gets a better deal than a plain licence**
- The publisher shaped it, so it feels like theirs. They **promote it** to their mailing list, social accounts and Kickstarter backers: free player acquisition.
- **No licence fee**, revenue share only, is easy to justify: they're getting a free port.
- Room to ask for a **longer term or exclusivity** on phone + TV play.
- **Crowdfunding hook:** "your backers can play it in their browser before they pledge." Possibly the easiest door in.
- Side revenue: publishers who don't want to share revenue can pay a **fixed fee** for the build (porting-studio model).

**The review page.** The admin page's tab format (numbered shots, phone and TV side by side, short videos, a verdict) becomes a private page per publisher with comments on each shot. A busy publisher reviews a whole build in ten minutes on their phone. Prototype: `admin/publisher-review/` (local, published privately as an artifact for Nam).

### Who owns what

| Layer | Owner |
|---|---|
| The game: name, art, card text, rulebook, trademarks | Publisher |
| Our platform and engine: lobby, accounts, TV/phone system, spectator mode, shared parts | Us |
| The game's digital code | Us, with their IP licensed into it |
| New art we make for it (phone layouts, animations, UI) | Us, usable only with their licence |
| Player accounts and data | Us; publisher gets quarterly stats |

**End of the deal:** the game comes down after a 90-day wind-down; we stop using their name and art; they can't take our code but may **buy the game's code** at a price set in the contract. We don't keep a rethemed version afterwards (agree to a no-reskin clause for ~2 years): if publishers hear we do that, the co-build model dies.

### Stages and review rounds

**Stage 1 — build to launch (about 6–10 weeks)**

| Round | Focus | Publisher has |
|---|---|---|
| 0. Kick-off | Rules questions, art files, what matters most to them | — |
| 1. Look and theme | Card faces, board, colours, how their art sits on a phone and a TV | 10 working days |
| 2. Phone and TV layout | Every screen of a full game, phone, TV and desktop | 10 working days |
| 3. Rules and edge cases | Rules accuracy, scoring, odd situations, tutorial text | 10 working days |
| Launch sign-off | One yes/no | 10 working days |

- Each round has a fixed focus; feedback outside it waits for the next round or the live phase.
- **No reply by the deadline counts as approval.**
- Launch sign-off can only be refused for listed reasons: rules wrong, art misused, harm to their brand. Taste is a request, not a veto.

**Stage 2 — live**
- **Free changes, no approval, same-day:** bug fixes, speed, technical fixes, accessibility, UI tweaks that don't touch rules, art or text. Web games update in minutes; that's our advantage.
- **Changes that need approval:** rules, art, card text, the game's name or look.
- **Quarterly review slot** (monthly if they want): they batch requests, we agree what gets built. **2 working days of our time included per quarter**; beyond that it's paid work or a new deal.
- **Expansions are a new mini-deal**, not a patch.
- We can take the game down or hotfix it **immediately** if it's broken, and tell them after.

Full draft terms: `docs/TERM-SHEET.md`. Email: `docs/LICENSING-EMAIL.md` (co-build version).

## What we offer publishers (5 Dec 2026)

**BGA puts a board game online; we turn it into a video game you play together.** We make the games ourselves, so quality, art and feel are in our hands, and the whole library feels like it belongs together. The side-by-side recordings (BGA Exploding Kittens vs Pháo Nổ) are the proof.

**House style vs the publisher's own feel** (the Jackbox answer):
- **Shared across every game:** how the phone works (hand at the bottom, one big action button, tap to zoom), the TV layout, lobby, reactions, sounds, polish. Players learn it once.
- **Unique per game:** art direction, colours, type, music, and what the big moments look like. Whatever mood the publisher wants, we push it as far as it goes.

**Juice without touching their design.** Inside the game: feel only (animation, sound, big moments, clarity), never extra mechanics. Around the game: XP, trophies, streaks, profiles, group history live on the platform. The promise: "we'll make your game feel amazing, and we won't change how it plays."

**Sales tool:** a one-minute reel per target: their game on BGA (or as a board) vs the same game with us, on a phone and a TV.

## Spec pitch: build a slice first, then ask (Nam, 5 Dec 2026)

Instead of asking for a licence, we build a private **vertical slice** of their game, then send the review page and a private link to play it. The first email is a gift with an obvious next step, not a request.

- **Vertical slice, not the full game (~1–2 weeks):** the core game playable start to finish, their art on the main screens, polished phone and TV views, one or two big moments at full juice. No expansions, edge-case rules or tutorial yet.
- **Private, always:** password-protected link, not indexed, never on social media. Art from their press kit where there is one. Have a lawyer glance at this once.
- **"If it's not for you, we'll delete it"**, in writing, in the first email, and we don't release a lookalike afterwards. **Never a threat.** We play the long game: a publisher who says no this year may say yes next year, and the industry is small and talks.
- **Choose targets carefully:** highly rated and selling, no app, weak or no BGA version, publisher big enough to have a community but too small for a digital team. Five good targets beat twenty random ones. The watcher (below) finds them.
- **Track interest:** the private link shows whether they opened it, which screens they looked at, whether they played; follow up on that.
- **Before a deal there is no deadline and no "silence = approval"**; those rules start when the contract is signed.
- **Fits the stages:** the slice *is* kick-off plus a first build. Their review page opens on "first look", and after a yes there are **two rounds to launch** (look and feel, then the full game and rules) instead of three.

## Player pricing (5 Dec 2026)

| Pass | Price | Role | Kept after VAT + card fees (approx.) |
|---|---|---|---|
| Free | first few games | taste | — |
| Day (24 h) | €2.49 | the party yes | ~€1.77 (71%) |
| Weekend (72 h) | €3.99 | makes the monthly look obvious | ~€3.00 (75%) |
| Monthly (renews, cancel any time, reminder before renewal) | €5.99 | the core business | ~€4.61 (77%) |
| Yearly | €39 | regulars, steady cash; cheaper than BGA's €42 | ~€31.80 (82%) |

- One pass covers the host's whole room: revenue is **per group**, not per player.
- **Launch price:** €4.99/month for early subscribers, kept as long as they stay subscribed.
- Monthly and yearly get more than time: saved groups and profiles, early access, cosmetics, bigger rooms, streamer mode.
- Fees: ~21% VAT and ~€0.25 + 1.5% per card payment; a merchant-of-record service (handles EU VAT for us) costs more per payment. Consider a small wallet (top up once, passes come out of it) and local methods (Swish, iDEAL). Show local currencies with native-looking prices ($2.49, 29 kr).
- Charging slightly more than BGA monthly is fine: party groups compare us with Jackbox ($30 a pack), and the yearly undercuts BGA. Test price points once real groups play.
- Free-game limit is counted per player at the table and per crew (devices that play together), not per host, so rotating hosts doesn't reset it; IP addresses are ignored.

## The watcher: find games before they get big (Nam, 5 Dec 2026)

Approach publishers **before** the curve hits: a rising game from a small publisher has the most to gain from us and the least leverage against us. The watcher tracks both what sells now and what is gaining momentum.

**Signals**
- **BoardGameGeek:** daily "Hotness" list (top 50 by attention), rank movement, and week-on-week growth in ratings, owners and wishlists (BGG has an XML API; access now requires registering an application — check terms).
- **Crowdfunding:** tabletop campaigns on Kickstarter, Gamefound and BackerKit: pre-launch followers, backers, funding speed, late pledges. Use public pages lightly and within their terms.
- **Awards:** Spiel des Jahres / Kennerspiel nominations (May–June), As d'Or, Golden Geek. Nominations spike sales, so approach before them where possible.
- **BGA:** new and upcoming games, play counts, and how weak their phone view is (our gap).
- **Media and community:** big reviewers' coverage, r/boardgames mentions, Google Trends.

**Fit filters** (our lane): party or light strategy; 2–8+ players; under ~45 minutes; BGG weight ≤ 2.5; phone-friendly mechanics (hidden hands, simultaneous play, bluffing); no app yet; not licensed digitally elsewhere; small or mid-size publisher.

**Score** = momentum (growth over 4–12 weeks) × fit × gap (no app, weak BGA) × reachability (publisher size, contact). Output a weekly list in three groups: **watch**, **pitch now**, **already big** (licence later, via player leverage).

**Build path:** a weekly script that snapshots BGG hotness and stats into the repo (CSV/JSON), computes growth, and renders a ranked page (an admin tab). Add crowdfunding and awards next. The same data feeds the curator ranking.

## Sources

- [BGA premium page](https://boardgamearena.com/offer?WELC0MEDE=)
- [BGA price change July 2025](https://forum.boardgamearena.com/viewtopic.php?p=215419)
- [BGA for publishers deck](https://www.slideshare.net/boardgamearena/your-games-on-board-game-arena-bga-for-publishers-255756100)
- [BGA publisher page](https://en.boardgamearena.com/gamepublishers)
- [How a game gets on BGA](https://boardgamegeek.com/thread/3138589/how-a-game-gets-on-board-game-arena)
- [What's free on BGA](https://www.curiorank.com/blog/board-game-arena-beginners-guide)
- [Asmodee to invest in BGA, Nov 2026](https://boardgamewire.com/index.php/2026/11/16/asmodee-eyes-fresh-publishing-board-game-arena-investment-as-board-game-sales-jump-18-tcg-boom-fuels-profit-surge/)
- [Tilleke: Decree 147](https://www.tilleke.com/insights/a-closer-look-at-vietnams-decree-147-on-internet-services-and-online-information/8/)
- [VietnamNet: casino and card games banned](https://vietnamnet.vn/en/vietnam-tightens-online-gaming-rules-bans-casino-style-and-card-based-games-2346909.html)
- [ABA: board games and IP law](https://www.americanbar.org/groups/intellectual_property_law/publications/landslide/2014-15/march-april/not-playing-around-board-games-intellectual-property-law/)
- [Bang! clone ruling](https://gamedeveloper.com/business/texas-court-affirms-game-mechanics-not-protected-under-copyright-law)
- [Jackbox after the pandemic](https://www.gamedeveloper.com/business/how-jackbox-games-navigated-the-post-pandemic-sales-slump-ft-mike-bilder)
- [Wolvesville estimates (AppGoblin)](https://appgoblin.info/apps/org.faudroids.werewolf)
- [BGA game licences (developer docs)](https://be.doc.boardgamearena.com/BGA_Game_licences)
- [BGA available licences](https://da.boardgamearena.com/licensing)
- [Asmodee acquires BGA (press release)](https://www.gamespress.com/ASMODEE-ACQUIRES-THE-DIGITAL-PLATFORM-BOARD-GAME-ARENA-TO-PURSUE-INNOV)
- [BGA acquisition notes](https://mjtsai.com/blog/2023/06/19/board-game-arena-acquisition/)
- [Jackbox Party Pack 12 games](https://www.jackboxgames.com/blog/here-are-all-5-games-in-the-jackbox-party-pack-12)
- [Jackbox catalogue (Backloggd)](https://backloggd.com/company/jackbox-games/)
- [Wavelength (Wikipedia)](https://en.wikipedia.org/wiki/Wavelength_(game))
- [Fan list of online party games](https://alinachin.github.io/onlineboardgames.html)
- [Amazon party-game sales estimates](https://www.asinsight.com/report/US/fun-party-games-for-adults)
- [Tabletopia (Tracxn)](https://tracxn.com/d/companies/tabletopia/__o6qm3-_L5uHPvLdcVmlOM4isIxFyXL2CjdXOI13wNLQ)
- [Tabletopia traffic (Similarweb)](https://www.similarweb.com/website/tabletopia.com/)
- [Tabletop Simulator estimates](https://gamerevenuedata.pages.dev/games/tabletop-simulator) · [Raijin](https://raijin.gg/app/286160/Tabletop_Simulator)
- [AirConsole funding (CB Insights)](https://www.cbinsights.com/company/airconsole/financials) · [AirConsole and cars](https://startupticker.ch/en/news/airconsole-gaming-for-the-car-industry)
- [Asmodee divests Twin Sails](https://investor.asmodee.com/pressreleases/asmodee-divests-twin-sails-interactive-to-focus-on-core-business-mofqjjqo)
- [Monopoly GO passes $8 B](https://www.pocketgamer.biz/monopoly-go-surpasses-8-billion-in-lifetime-player-spending/)
- Names: [Ultimate Dibs](https://www.boardgamebliss.com/products/ultimate-dibs) · [HUBBUB trademarks](https://trademarks.justia.com/owners/hubbub-inc-1798478) · [Deal Me In (1988)](https://en.wikipedia.org/wiki/Deal_Me_In) · [Antics party app](https://devpost.com/software/antics) · [Hijinx Studios](https://giantbomb.com/wiki/Companies/Hijinx_Studios_LLC)
- [Ludo King 1 B+ downloads](https://www.pocketgamer.biz/ludo-king-surpasses-one-billion-play-store-downloads-in-meteoric-moment-for-indian-games-industry) · [Ludo King and ads](https://naavik.co/digest/ludo-king-takes-over-the-indian-mobile-games-market/)
