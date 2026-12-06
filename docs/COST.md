# Cost conventions: spend tokens where they buy quality (Nam, 6–7 Dec 2026)

Nam pays for Claude himself, and the **weekly** limit is the one that binds. On 6 Dec 2026, 20 games in a day used most of a week. These rules hold for every game from now on. The lead follows them when it starts agents.

## What actually costs (measured, 7 Dec 2026)
We measured 110 agent transcripts from 6 Dec (scratchpad `cost/analyse.py`). Weights: cache write ×1.25, cache read ×0.1, output ×5.

| Share | Where |
|---|---|
| **33%** | Base overhead re-read on every step: the system prompt, **tool definitions** (about 23k tokens of connectors no builder uses), and the agent's own earlier messages |
| **~30%** | Reading files: Read, plus whole files dumped through `cat`/`sed`/`grep` in the shell |
| 14% | Writing (output) |
| 13% | Screenshots |
| 4% | House docs: read once, so they're cheap |

- **By job:** builds 66%, QA passes 27%, other work 7%.
- **Context size:** a builder starts at about 53k tokens of context and ends at a median of 225k. The longest ran 1,251 steps.
- **Why long sessions cost so much:** every step re-reads the whole context, so cost grows faster than the work.

## 1. Lean agents (`.claude/agents/`, also copied to `~/.claude/agents/`)
| Agent | Model | Tools | Use |
|---|---|---|---|
| `bragsly-designer` | Opus | files, shell, web | a game's design doc; a motif kit |
| `bragsly-builder` | Sonnet | files, shell, Monitor: no connectors | one build phase, or one fix batch |
| `nam-int` | Sonnet by default | read-only, shell | QA pass 1; the ship check runs it with `model: "opus"` |

Never use `general-purpose` for Bragsly work. It carries every connector's tools into every step.

## 2. Short sessions: one phase per agent
A new game is a chain of fresh agents. They hand over through files (the design doc, the code, the QA report), not through context:
1. **design** (designer);
2. **engine + sim** (builder);
3. **UI + art + scenes** (builder);
4. **QA pass 1** (nam-int, Sonnet);
5. **fix batch** (builder, or Codex);
6. **ship check** (nam-int, Opus).

A fix batch after the ship check goes to a fresh builder with the QA report as its brief. Resuming an old builder makes it re-read its whole history on every step.

## 3. Read lean (in every agent definition)
- Search first, then read the lines you need (offset and limit). Never dump whole files through the shell.
- Cap command output: `| tail -15` on sims, quiet flags, `| head` on lists.
- Don't re-read a file you just edited.
- Read the house docs once, and only the sections the brief names.

## 4. Screenshots: contact sheets
- `python tools/shot-sheet.py <shots dir> <out prefix> [regex]` puts six phone shots (or four TV shots) at half size in one image. That's about a third of the tokens, and small text stays readable. Open a single shot only where a sheet shows a problem.
- **Pass 1** shoots everything once.
- **Later passes** shoot only the rows a fix touched (`ONLY='^<pre>(12|3[0-4])'`), at the size the ticket was about.
- Never reshoot to check a fix you can verify in the code or in the sim.

## 5. Models and QA passes
- **Opus:** the lead, design, the ship check.
- **Sonnet:** builds, fixes, QA pass 1, research.
- **Codex** (your ChatGPT Pro, not the Claude limit): small, well-specified fix tickets through `tools/codex-job.ps1`. The lead reviews the diff and runs the sim before committing. First trial, 7 Dec: the Pencil "your book" fix. It was right first time, used 42k ChatGPT tokens, and the lead only had to trim one comment.
- **Two QA passes:** pass 1, then the ship check. A third only if the ship check finds a P0 or P1, and it checks only those tickets.
- **P2s** go in the doc's "left" list; they don't hold a ship.

## 6. Motif kits (docs/kits/)
Most of a build's cost is rediscovering the same structure: the screens, the layout at 650 px, the scenes, the sim harness. One kit per motif makes the second game of a motif mostly rules, numbers, art and words. A kit's model game is costly once; every game after it is cheap. Kits: hidden roles, card hand, everyone picks at once, write and vote, board/race on the TV.

## 7. Pace
- Keep **at most two builds** running at once. That's for memory too: three browser jobs ran a 16 GB machine out of RAM on 6 Dec.
- The lead checks usage (`get_usage`) before starting an agent.
  - Above **70% weekly:** no new games, only fixes and ships.
  - Above **90% weekly:** stop and tell Nam.
- Recording and the admin step are scripts (`tools/ship.sh`, `tools/admin-add.sh`), not agents.
