# Handoff: where Bragsly stands (written 7 Dec 2026, end of the 5–7 Dec weekend)

Everything decided over the weekend, so a fresh session on any computer can pick up without the chat history. The detail lives in the docs linked from here; this page is the map. **Update it at the end of every long session.**

## 1. The state today

- **Live:** https://bragsly.hainam2511.workers.dev (Cloudflare Worker `bragsly`). 21 games registered. The landing page shows **14 moulds (incl. Hush) + Boom Brew**; the other 6 are hidden but playable with `?all=1` on the URL.
- **Repo:** private `southocean/bragsly`, branch `main`, everything pushed. It stays private: docs/business/ (economics, term sheet, licence emails) must not go public, since a public repo's history can't be taken back. Nam OK'd a public QA page; that is the separate bragsly-admin repo.
- **Admin (every screen and recording, one tab per game):** phone-friendly public copy at **https://southocean.github.io/bragsly-admin/** (public repo southocean/bragsly-admin: only the generated pages and videos, no code or docs; sync with `tools/admin-gh.sh <pages dir>`), and the claude.ai artifact https://claude.ai/artifact/6UDoE5uFgqkVyDddDLDUAW (a claude.ai artifact on Nam's account, opens from any computer). Moulds come first with a gold ◆ and their recipe; Boom Brew has a dashed ◇ (cast of Spin Cycle); the rest sit under "Hidden for now". The **◆ Moulds** tab renders docs/MOULDS.md.
  - The admin's source (`admin/`: about 1,000 screenshots and the videos) is **git-ignored on purpose** (too heavy). It is rebuilt by tools: `node test/shots.mjs admin/shots/all <url>` → `node tools/admin.mjs` → `python tools/admin-pages.py admin/pub <out>` → publish the pages (see §5). On a new computer, the artifact link is the admin; rebuilding it locally takes a full shots run.
- **In flight at handoff:**
  - **Crowd Pleaser** (`crowd`, prefix `cp`): the Roll & move mould. Design docs/games/crowd.md; engine + sim 2f40dbc (`test/crowd-sim.js` ALL OK; Ludo and Snakes-and-Ladders run as config only); UI 819b1a2 + 4a08dc4 (board drawn from the cast's x/y; rows cp01–cp77, recording scene `crowdrec`). **Not registered, not live, not QA'd.** Next: Nam Int pass 1 (brief C in docs/BUILD-BRIEF.md). The builder's own "left for QA" list: long-locale rows and the 760-high pass not re-shot after the last CSS change; animations and `crowdrec` untested; reach assumes a ring board (line/seat boards for Snakes and Ludo need their own); the hop shows coins a beat early; names cut to "Maxi…" at 8; the long lobby row overflows.
  - **docs/MOULDS.md v2 (Fable, d708856):** 25 motifs, each with a 5-second recipe, built on BGG's official top 500 (450 base games, weighted by ratings). Coverage 90.6% weighted (87.8% unweighted); by BGG category: party 96%, strategy 94%, family 92%, thematic 73%. Moulds 1–13 ours, 14 `crowd` (in build), 15–21 and 23–25 to build (`errand` worker placement, `tinker` engine building, `plot` draft & place, `rescue` crisis co-op, `turf` area control, `lines` network building, `stack` deck building, `trail` hunt & deduce, `tally` roll-and-write, `flick` dexterity), and 22 Quiet co-op = **Hush (ours, back on the landing page)**. Build order after crowd: plot, tinker, errand, rescue, stack; `lines` (Catan/Ticket to Ride pull) earlier is Nam's call (§7). New table family "Personal board"; §8 adds "Teach as you play".

## 2. The big decision: moulds (Nam, 7 Dec)

Read **docs/MOULDS.md**. In short:
- One perfected **mould** per **motif**. A motif is defined by its **fingerprint**: the ordered list of primary beats and what repeats. Adding or cutting roles, content, theme or numbers without changing the beats makes a **cast** (an adaptation), not a new motif.
- Polish each mould hard and distil from it the principles: design, game flow (what matters), layout, juice, the result screen, the big table on a phone (max players on mobile is the hard case), and the room (player list, game choice, setup, seating). Lock those, then a new game is a chore: a cast of a mould, with art plugged in later.
- **Four table families** carry the moulds (Stage, Circle, Card table, Board; v2 may add more), so the big-table layout is solved once per family.
- **Popular, not just party:** Nam wants the moulds to cover the popular games people look for digitally, strategy and family included (Catan, Ticket to Ride, Carcassonne, Pandemic, Wingspan…), not only party games, so Bragsly isn't pigeonholed. In BGG's 500 most-rated games: 232 strategy, 189 family, 85 thematic, only 53 party.
- **Boom Brew** stays visible as a cast of Spin Cycle (Nam QA'd it a lot; keep its good parts). Mechanism: `SHOWN_CASTS` in games/registry.js.
- **Mechanism:** `MOULDS {id: motif}` and `SHOWN_CASTS` in games/registry.js drive the landing page, the create dialog, the game picker and the admin order. "Decide in the room" opens on the first mould.
- **Next for Nam:** personal QA of the moulds from the admin. Next for the lead: the room-level pieces in MOULDS.md §8, then the mould polish order per table family, then the new moulds in the §9 build order.

## 3. How we work (conventions; all in the repo)

| Topic | Where |
|---|---|
| Cost rules (the weekly limit binds; Nam pays) | docs/COST.md |
| The pipeline for a new game: A design → B1 engine → B2 UI → C1 QA → B3 fix → C2 ship check → D ship → E admin | docs/BUILD-BRIEF.md |
| Agent types (lean, no connectors) | .claude/agents/: `bragsly-designer` (Opus), `bragsly-builder` (Sonnet), `nam-int` (Sonnet; Opus for the ship check) |
| The UX standard and the tester persona | docs/NAM-NGU.md (D12 for Bragsly clocks), .claude/agents/nam-int.md (Bragsly), docs/PERSONA-BRIEF.md (provider brief) |
| Shared screen layout and clock trials | .claude/skills/bragsly-layout/SKILL.md (Nam Int loads it before reviewing shots) |
| Roster decisions, "Adding a game" | docs/ROSTER.md |
| Art | docs/ART-RECIPE.md (+ the rules in §6 below) |
| Motif kits (shared code per motif) | docs/kits/ (hidden-roles is built and live: games/kits/hidden/, Mutiny runs on it) |
| Roadmap, business | docs/ROADMAP.md, docs/business/ |

Key rules:
- **One phase per fresh agent**, handing over through files (design doc, code, QA report). Never resume an old builder; its history is re-read on every step.
- **Two QA passes:** pass 1 (Sonnet), ship check (Opus). A third only for P0/P1, on those tickets. P2s don't block.
- **Read lean:** search first, then read with offset and limit; cap command output; judge screenshots from contact sheets (`python tools/shot-sheet.py <dir> <out> [regex]`), open single shots only where a sheet shows a problem.
- **Pace:** at most two builds at once (memory: three browser jobs crashed the 16 GB machine on 6 Dec). Check usage before starting an agent: above 70% weekly no new games, above 90% stop and tell Nam.
- **Models:** Opus for the lead, design and the ship check; Sonnet for builds, fixes, QA pass 1; **Fable** for high-impact abstract planning (MOULDS.md was Fable). Nam has a free Fable reset until 9 Mar 2027: use Fable where it matters, not for routine work.
- **Other providers first (Nam, 7 Dec): docs/EXTRA-COMPUTE.md.** Order: Gemini via Antigravity CLI `agy` (Gemini Pro, until 27 Dec 2026) first, then Codex (ChatGPT Pro, kept spare for art), Claude last; setup steps for a new computer are there.
- **Codex** (Nam's ChatGPT Pro, not the Claude limit) takes small, well-specified fix tickets: `tools/codex-job.ps1 <brief.md>`; the lead reviews the diff and runs the sim before committing. Setup on a new machine: `npm i -g @openai/codex`, `codex login`, open `codex` once in the repo and trust it (default sandbox needs an Administrator window).

## 4. Data

- docs/research/bgg-most-rated-500.txt: BGG's 500 most-rated games (rank, name, year).
- docs/research/bgg-top1000-by-ratings.csv: from BGG's official ranks export (6 Dec 2026), the 1000 most-rated non-expansion games with usersrated and BGG's category tags. The full export (183k games) is git-ignored under docs/research/bgg-ranks/; re-download it logged in at https://boardgamegeek.com/data_dumps/bg_ranks.
- BGG blocks automated fetching of its pages and its XML API needs a registered app token (and is non-commercial). Read public pages through Nam's browser when needed.

## 5. Operating procedures (the lead)

- **Ship a new game:** `tools/ship.sh <id>` (clean worktree ../bragsly-deploy3: appends the id to LIST, builds, sim must say ALL OK, commits registry + games.gen.js, deploys, smoke-tests live, then pushes).
- **Update a game that is already live:** ship.sh refuses. By hand in ../bragsly-deploy3: `git checkout --detach main`, bump `V` in games/registry.js and the `?v=` of anything changed in index.html, `node tools/build.mjs`, the sims, commit registry by blob from the main tree, `cd server && npx wrangler deploy`, `node test/server-smoke.mjs wss://bragsly.hainam2511.workers.dev`, push.
- **Admin step per game:** `FFMPEG=<ffmpeg.exe> PAGES=<dir> VIDEOS=<dir> tools/admin-add.sh <id> <rowprefix>` (records TV + phone, shoots the rows, rebuilds pages), then publish the changed pages and new videos to the admin artifact (slug 2c4aa959-2f34-4faa-a3d1-8781b3bb9983) in patch mode.
- **Never commit** games/registry.js or server/src/games.gen.js from an agent; build agents put their id in the working-tree LIST to shoot, and the lead commits the registry by blob (`git hash-object -w` + `git update-index --cacheinfo`) so their LIST edits never ship.
- **Local server:** `python test/serve.py 5195` (Range-capable, so admin videos seek); local admin at http://localhost:5195/admin/.
- **Smoke-test flake:** Pass the Pencil's quiet-draft / blob checks fail about 1 run in 4 on timing ("drafts are quiet", "a drawing crosses once"). Re-run passes. Open ticket: make the test wait for the message instead of a time window.

## 6. Working with Nam (his standing preferences)

- **He follows from his phone over Remote Control.** Put the full findings in the chat reply (not "see the page"), send key images with SendUserFile, and keep questions short and clearly separate; say plainly when nothing is waiting on him.
- **Commit as you go** on long builds (local safety commits); push and deploy are authorised for Bragsly.
- **Copy and understand prior art:** research how established games and apps solve a screen, say why, then adapt it to phones in portrait. Faithful to the original rules; all crucial info on the table; every action gets animated feedback.
- **Art:** no house style; each game's mood picks its style. Avoid AI tells (every space filled, gloss, glow, haze, dead-centre symmetry). Covers are judged as a set: each its own signature, some busy, some quiet; "there's no recipe".
- **Never hand Nam image prompts.** Claude drives ChatGPT in the browser itself, in sheets of about 6 images, and cuts them.
- **Culture:** nothing Vietnamese or East-Asian coded in Bragsly; no friend photos or names; mechanics are copied, never names, text or art.
- **Privacy:** never expose payment or bank numbers; Nam's email stays private.
- **Bubble Arena** (the friends' site, public repo) is read-only for Bragsly agents; never put business docs there.
- **Purchases are Nam's.** Don't change another tool's security settings for him (e.g. Codex trust); he does those steps himself.

## 7. Open items

- **Phase-clock QA:** Open `docs/qa/phase-timer-artifact/index.html` from the checkout. The five shots come from the published admin and are included beside the page. The same number-and-ring overlay fits Mutiny's sample but conflicts with some game layouts; keep testing placements before choosing a shared slot. The prototype doesn't change any game clock.
- **Postgame:** The untimed recap and shared **One more game** action are implemented in the checkout (phone recap, phone lobby, room logic, and demo). They have been checked locally, not deployed.
- Nam's QA of the 13 moulds + Boom Brew (from the admin).
- MOULDS.md v2 review by Nam: the 11 new moulds to build, their build order, the judgment calls in its §7.
- Crowd Pleaser: UI → QA pass 1 → fixes → ship check → `tools/ship.sh crowd` → admin step.
- The room-level lock (MOULDS.md §8) before polishing moulds.
- Convention to add to docs/NAM-NGU.md: game CSS must prefix modifier classes; bare `.hl` / `.turn` collide with style.css globals (found in Crowd Pleaser).
- Later kits per table family; the Pencil smoke flake; the art agent's ChatGPT covers; trademark checks on new names; the P2 lists per game.
