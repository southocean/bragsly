# Bragsly: working notes for Claude

Bragsly is a commercial party-game platform: party games through light strategy, played on phones (each phone is a private hand) with an optional big screen, competitive-casual (rivalries, crews, seasons, brag cards, self-hosted tournaments). English first, international audience. Domain: bragsly.com (Nam is buying it).

- **Private repo.** Business docs live in `docs/business/` and are committed here (unlike the old public repo).
- **Origin:** the friends' site `southocean/bubble-arena` (public, Vietnamese, frozen; Nam maintains it only for his friends). Nothing is copied from it wholesale: each game comes back one at a time through the game gate in `docs/ROADMAP.md`, rethought from the theme down, not reskinned (`docs/lessons/`).

## Read first
- **`docs/HANDOFF.md`**: START HERE. Where everything stands, the weekend's decisions (moulds), conventions, procedures and Nam's working preferences.
- **`docs/MOULDS.md`**: one perfected mould per motif; every other game is a cast of one.
- **`docs/EXTRA-COMPUTE.md`**: hand well-specified jobs to other providers: Gemini (agy) first, then Codex (ChatGPT, kept spare for art), Claude last; setup steps.
- **`docs/COST.md`, `docs/BUILD-BRIEF.md`**: how agents are run (lean agent types in `.claude/agents/`, one phase per fresh agent, two QA passes).
- **`docs/ROADMAP.md`**: the milestones from zero to the vision, and the gate every game passes.
- **`docs/NAM-NGU.md`**: THE UX standard every screen is judged by (written for the old site; Parts 0–3 hold, game-specific notes are history).
- **`docs/business/`**: economics and pricing, publisher co-build model, term sheet, licence emails, the triage of the old games.

## The tester: Nam Int
- **The agent:** `.claude/agents/nam-int.md` is Bragsly's international tester. It judges the game from the seat against `docs/NAM-NGU.md` and returns a numbered backlog. It never edits code. The legacy `nam-ngu` persona is for Bubble Arena; use `docs/PERSONA-BRIEF.md` to give any provider the Bragsly brief.
- **QA per game, two passes** (docs/COST.md): pass 1 on Sonnet, then the ship check with `model: "opus"`; a third only for P0/P1 tickets. A green engine sim comes first.
- Use the persona whenever in doubt.

## Rules
- **Commit as you go; push and deploy are authorised for Bragsly** (Nam, 6 Dec). Commits end with the Co-Authored-By line, by explicit path. Agents never commit games/registry.js or server/src/games.gen.js.
- **Original games only:** our own names, theme, rules text and art. Every game passes the distance check in the roadmap before it ships.
- **English first, string tables from day one:** no player-facing text hard-coded in engines (log lines are keys + params).
- **Culture:** nothing Vietnamese or East-Asian coded; no friend photos or names.
- **Art:** Claude drives ChatGPT itself in the existing "Art prompts" chat (recipe: `docs/ART-RECIPE.md`); never hand Nam prompts.
- **Watcher:** `node tools/watcher/watch.mjs` weekly; output in `admin/` is git-ignored.

## Windows gotchas
- **Python:** `python`, with `PYTHONIOENCODING=utf-8`.
- **Patch scripts:** write them to files; heredocs with JS strings or non-ASCII text break.
- **Preview servers:** a Range-capable server (bubble-arena's `test/serve.py`), never `python -m http.server`.
