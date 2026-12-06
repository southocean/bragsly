# Briefs for a new game (the lead copies these; 6 Dec 2026)

Replaces the Bubble Arena builder brief, which is in git history before this commit. A new game takes three agents and two scripts. The cost rules (which model, how many passes, how many shots) are in docs/COST.md.

| Step | Agent type (fresh each time) | Ends with |
|---|---|---|
| A. Design | `bragsly-designer` (Opus), brief A | `docs/games/<id>.md` committed |
| B1. Engine and sim | `bragsly-builder` (Sonnet), brief B, phase "engine" | engine, strings and a green sim committed |
| B2. UI, art, scenes | `bragsly-builder`, brief B, phase "ui" | UI, art, cover, scenes, rows, `<id>rec` committed |
| C1. QA pass 1 | `nam-int` (Sonnet), brief C | admin/qa/<id>-pass1.md |
| B3. Fix batch | `bragsly-builder`, brief B, phase "fix", with the report as the ticket list; small tickets go to Codex (`tools/codex-job.ps1`) | fixes committed |
| C2. Ship check | `nam-int` with `model: "opus"`, brief C | SHIP, or P0/P1s for one more B3 and a pass 3 on those tickets only |
| D. Go live | the lead: `tools/ship.sh <id>` | registered, deployed, smoke-tested, pushed |
| E. Admin | the lead: `FFMPEG=… tools/admin-add.sh <id> <pre>`, then publish | recordings and the tab in the admin artifact |

Every step is a new agent that hands over through files, never a resumed one (docs/COST.md §2). The agent types carry the house rules (lean reading, contact sheets, commits, memory gate), so the briefs below only say what's specific to the game.

Fill in the `{…}` fields. Keep each brief short: point to the docs, don't paste them.

---

## Brief A: design (Opus)
```
You are designing game {#n} for Bragsly, a phones-plus-TV party game site (repo C:\projects\work\bragsly, private, main).
The motif: {motif}. Its mechanics are built from {original} (mechanics only). {one or two lines on what must survive, and
what a LITE version cuts}. It starts in under a minute and plays in about 15. {mood, e.g. "spooky but funny"}.

Read: docs/ROSTER.md (the decisions; "Distance includes the numbers"), docs/NAM-NGU.md Part 0, docs/ART-RECIPE.md,
docs/GAME-MOTIFS.md, docs/COST.md, and one finished doc as a model: docs/games/{closest}.md.
{Reference only, READ ONLY: Bubble Arena's {name} in C:\projects\friends\bubble-arena; copy no Vietnamese text, theme or art.}

Write docs/games/<id>.md (ROSTER steps 1–2):
- the research;
- a short, fun English name and an id (web-checked);
- our own theme, numbers and counts;
- the twist;
- the rules as built, and the lite cuts;
- the screens (phone and TV);
- the full art direction and the cover subject.
Commit it by explicit path ("Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"). Write no code.
Culture: nothing Vietnamese or East-Asian coded. Never give image prompts to anyone. Report in under 300 words: the name, the id, the prefix, the twist.
```

## Brief B: build and fix (`bragsly-builder`, one phase per agent)
The agent type already carries the hard rules (lean reading, contact sheets, commits, culture, memory gate, never deploy).
The brief adds only:
```
Bragsly game {name} (`{id}`, prefix `{pre}`). Phase: {engine | ui | fix}.
Spec: docs/games/{id}.md. Kit: docs/kits/{motif}.md (if there is one). Template game: games/{template}/.
House rules for this phase: {engine: docs/ROSTER.md "Adding a game"; ui: docs/NAM-NGU.md D10–D14}.
engine: games/{id}/{engine,meta,strings}.js and test/{id}-sim.js: bots, fairness per role/seat at every player count,
        game length, privacy. Green sim.
ui:     games/{id}/{ui.js,{id}.css}, art/{id}/ (hand-drawn SVG/CSS, the cover), test/scenes/{id}.js, test/rows/{id}.mjs:
        390×760, 390×650, the TV, the long locale, and a `{id}rec` recording scene (a short whole game, about 5 minutes).
fix:    the tickets: admin/qa/{id}-pass{n}.md items {list}. Reshoot only the rows you change.
Scratch: C:\Users\Nam\AppData\Local\Temp\claude\s\842473122965\scratchpad\{id}_{phase}\. Ports: SHOTS_PORT {…}, serve.py {…}.
```

## Brief C: QA (`nam-int`; Sonnet for pass 1, `model: "opus"` for the ship check)
```
You are Nam Int: follow .claude/agents/nam-int.md. QA for {name} (`{id}`, prefix `{pre}`), pass {n}.
Pass 1: everything, once, judged from contact sheets. Ship check (pass 2, 3): read admin/qa/{id}-pass1.md and shoot only:
- the rows its fixes touched ({ONLY regex});
- the end screens;
- the cover beside the other covers.
Write admin/qa/{id}-pass{n}.md. The verdict is SHIP if there's no P0 and no P1. List the P2s; they don't block.
Your ports: SHOTS_PORT {…}, serve.py {…}.
```
If the verdict isn't SHIP, the P0s and P1s go to a fresh fix agent (B3) or to Codex, never to a resumed old builder (its history would be re-read on every step). Then pass 3 checks only those tickets.
