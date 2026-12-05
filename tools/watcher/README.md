# Market watcher

Finds board games in our lane (party through light strategy, short, 3+ players, phone-friendly) that are **gaining momentum before they get big**, so we can approach their publishers early (see the spec pitch in the economics notes).

```
node tools/watcher/watch.mjs          # fetch, snapshot, report
node tools/watcher/test.mjs           # offline tests
```

Output goes to `admin/watcher/` (git-ignored, like the admin page): `index.html` is the report, `snapshots/YYYY-MM-DD.json` the history. **Keep it out of git:** the repo is public and the report is a list of the publishers we plan to approach.

## Sources

- **Board Game Arena** (works now, no account): BGA's public game page embeds its whole catalogue as JSON: total plays, recent plays, BGA's trend figure, release and beta dates, player counts, length, tags and the BoardGameGeek id. One request per run; `robots.txt` allows it.
- **BoardGameGeek** (optional): the hot list and game stats (owners, wishlists, weight, publishers). Since 2025 the XML API needs a **registered application token**: register at boardgamegeek.com (see "Using the XML API"), then run with `BGG_TOKEN=... node tools/watcher/watch.mjs`. Check BGG's terms for commercial use before relying on it. With a token, the report gains the best list of all: games hot on BoardGameGeek that have **no BGA version**.

## How it scores

- **Our lane:** 45 min or less, 3+ players, not "for core gamers", not abstract, not a public-domain classic. Points for party games, casual/family, 6+ players, phone-friendly mechanics; minus a little if BGA already tags it "good on mobile".
- **Momentum:** growth in recent plays since the previous snapshot; on the first run, BGA's own trend (only with 50+ recent plays). Released in the last year: boost.
- **Groups:** *already big* (1,000+ recent plays or 1M+ in all: licence later), *pitch now* (100+ recent plays, not falling, growing or new), *watch* (in beta or released in the last 6 months, still small).

Run it weekly: growth needs at least two snapshots. Thresholds live in `lib.mjs` (`BIG`, `group`, `fit`).
