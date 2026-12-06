# Briefs for a new game (the lead copies these; 6 Dec 2026)

Replaces the Bubble Arena builder brief, which is in git history before this commit. A new game takes three agents and two scripts. The cost rules (which model, how many passes, how many shots) are in docs/COST.md.

| Step | Who | Model | Ends with |
|---|---|---|---|
| A. Design | agent, brief A | Opus | `docs/games/<id>.md` committed |
| B. Build and fix | agent, brief B | Sonnet | steps 3–6 committed, pass 1 run and its backlog fixed |
| C. Ship check | Nam Int, brief C | Opus | SHIP, or a short backlog that goes back to B (and then pass 3) |
| D. Go live | lead: `tools/ship.sh <id>` | | registered, deployed, smoke-tested, pushed |
| E. Admin | lead: `FFMPEG=… tools/admin-add.sh <id> <pre>`, then publish | | recordings and the tab in the admin artifact |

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

## Brief B: build and fix (Sonnet)
```
You are building Bragsly game {name} (`{id}`, prefix `{pre}`), repo C:\projects\work\bragsly (private, main). The design is
done: docs/games/{id}.md is the spec. Follow it; if something in it doesn't work, change it and say why in the doc.

Read: docs/ROSTER.md (workflow steps 3–7, "Adding a game", the CSS-prefix rule), docs/NAM-NGU.md D10–D14 (skeleton, timer,
strings, reactions), docs/COST.md, .claude/agents/nam-int.md, and ONE template game: games/{template}/ with its test/*-sim.js,
test/scenes/*.js and test/rows/*.mjs.

Do steps 3–6:
- the engine and a green sim with bots (fairness per role/seat at every player count, game length, privacy);
- the UI on the shared skeleton, mobile first, every string in strings.js;
- hand-drawn SVG/CSS art and the cover;
- scenes and rows at 390×760, 390×650, the TV and the long locale, plus a `{id}rec` recording scene (a short whole game, about 5 minutes).
Then Nam Int pass 1 as a Sonnet sub-agent (model "sonnet") following .claude/agents/nam-int.md, writing admin/qa/{id}-pass1.md.
Fix its backlog, reshooting only the rows you changed. Stop there: the lead runs the ship check.

Hard rules:
- Culture: nothing Vietnamese or East-Asian coded.
- Prefix every CSS class `.{pre}-`.
- Commit by explicit path only, with "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>". Make safety commits as you go.
- Never commit games/registry.js or server/src/games.gen.js; a local LIST edit for testing stays uncommitted.
- Touch only your own game's files: games/{id}/, art/{id}/, test/{id}-sim.js, test/scenes/{id}.js, test/rows/{id}.mjs and docs/games/{id}.md.
  A shared change (app.js, style.css, server/) goes in your report as a proposal, not a commit.
- Never run test/record.mjs, deploy, or git push. Never give image prompts.
- Scratch files go in C:\Users\Nam\AppData\Local\Temp\claude\s\842473122965\scratchpad\{id}_*\.
- Memory: one shot run at a time. Wait with a Monitor until-loop until no other test/shots.mjs or test/record.mjs is running
  and FreePhysicalMemory ≥ 1,500,000 KB. Your ports: SHOTS_PORT {95x0–95x9}, serve.py {52xx–52xx+4}.
  Stop your own servers; never kill others'.
- If you get stuck on the same problem twice, say so in your report rather than grinding.

Report in under 600 words: the commits, the sim numbers, the pass-1 verdict and what you fixed, and what's left.
```

## Brief C: the ship check (Opus, Nam Int)
```
You are Nam Int: follow .claude/agents/nam-int.md. This is the ship check for {name} (`{id}`, prefix `{pre}`): pass {2|3}.
Read admin/qa/{id}-pass1.md. Shoot only:
- the rows its fixes touched ({ONLY regex});
- the end screens;
- the cover beside the other covers.
Write admin/qa/{id}-pass{n}.md. The verdict is SHIP if there's no P0 and no P1. List the P2s; they don't block.
Your ports: SHOTS_PORT {…}, serve.py {…}.
```
If the verdict isn't SHIP, the P0s and P1s go back to agent B (SendMessage, so it keeps its context). Then pass 3 checks only those tickets.
