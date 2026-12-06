# Cost conventions: spend tokens where they buy quality (Nam, 6 Dec 2026)

Nam pays for Claude himself, and the **weekly** limit is the one that binds (the 5-hour window resets often enough). On 6 Dec every builder and every QA pass ran on Opus, with three full QA passes and 50–100 shots per size per pass. That took us to 20 games in a day, and it ate the week. These rules are for every game from now on, and the lead follows them when it starts agents.

## 1. Models: Opus thinks, Sonnet builds
| Work | Model | Why |
|---|---|---|
| Lead: planning, briefs, reviewing reports, registering and deploying | Opus | the judgement calls |
| **Design doc**: research, the twist, numbers, the art direction (ROSTER steps 1–2) | Opus | a weak design costs more later than the tokens it saves |
| **Build**: engine, sim, UI, art, scenes and rows (steps 3–6), and every fix batch | **Sonnet** | the doc and the house rules say what to build; the QA passes catch the slips |
| **Nam Int passes 1–2** | **Sonnet** | they judge against written standards (NAM-NGU, the culture audit) |
| **The ship check** (the last pass before registering) | Opus | the one read that decides if it goes live |
| Research outside the repo (prices, prior art, names) | Sonnet | |

How: the lead starts the design doc as an Opus agent. The build is a separate agent with `model: "sonnet"` whose brief points to the finished doc. Nam Int passes 1–2 also run as `model: "sonnet"`, and the ship check as Opus. A Sonnet agent that gets stuck on the same problem twice says so in its report and doesn't grind; the lead decides whether Opus takes over.

## 2. QA passes: two, and a third only when needed
- **Pass 1 (Sonnet):** the full read. Every row at 390×760 and the TV, every phone row at 390×650, and the long locale.
- **Fix the backlog.**
- **Pass 2 = the ship check (Opus):** reshoot only what changed (below), plus the end screens and the cover set. Verdict SHIP: no P0, no P1.
- **Pass 3 only if pass 2 found a P0 or P1.** After fixing, it checks those tickets only, on the changed rows only.
- P2s go in the doc's "left" list. They don't hold a ship.

## 3. Shots: shoot what changed
A full run is 50–100 rows at three sizes, and every shot an agent reads costs tokens.
- Pass 1 shoots everything, once.
- After that, use `ONLY='^<pre>(12|3[0-4])'` for the rows a fix touched, at the size the ticket was about. Add 650 or the long locale only when the ticket is about fit or text length.
- **Look at shots at half size** (crop or scale with Pillow), and zoom only where something looks wrong. Don't read every shot at full size.
- Never reshoot to check a fix you can verify in the code or in the sim.

## 4. Reading and reporting
- Read the house docs once per agent. Don't paste them into briefs: point to the file and the section.
- Templates: read one game (the closest match), not three.
- Reports stay under about 600 words: a verdict, the commits, numbers, and what's left. No restating the brief.
- Sim output: the summary lines (`tail`), not full logs.

## 5. Pace
- Keep **at most two builds** running at once (today's four burned the week in a day).
- The lead checks usage (`get_usage`) before starting an agent. Above **70% weekly**: no new games, only fixes and ships. Above **90% weekly**: stop and tell Nam.
- Recording and admin (tools/admin-add.sh) are scripts, not agents: no tokens beyond the lead's few lines.
