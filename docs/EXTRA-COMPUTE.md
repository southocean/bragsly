# Extra compute: spread the work beyond Claude (Nam, 7 Dec 2026)

Nam's rule: **use the other subscriptions as much as possible** to save the Claude weekly limit (docs/COST.md). Claude stays the lead: it writes the brief, reviews every diff, runs the sims and commits. The others do well-specified work. More providers will be plugged in later; add each one here.

| Provider | Nam's plan | Valid | Use it for |
|---|---|---|---|
| **Google Antigravity CLI `agy`** (Google login; was Gemini CLI) | Gemini Pro (Google AI Pro) | **until 27 Dec 2026** | **First choice for everything outsourceable:** fix tickets, small features, refactors, long-context reading, research summaries, second-opinion reviews. Use it hard before it lapses |
| **OpenAI Codex** (ChatGPT login) | ChatGPT Pro | ongoing | **Second choice:** when Gemini's quota is out (`agy usage`), when the job needs the shell (running sims, listing folders), when it needs web search with sources (`codex --search`), or when Gemini's result failed review |

**Order (Nam, 7 Dec 2026): Gemini, then ChatGPT, then Claude.**
1. **Gemini (agy)** gets the job first.
2. **ChatGPT (Codex)** only if Gemini can't do it (see the table). Keep ChatGPT's quota spare: it is also the one we use to **generate art** (ChatGPT images; see docs/ART-RECIPE.md), so code jobs must not use it up.
3. **Claude** only for the part no one else can do: the brief, review of every diff, sims and checks, commits and pushes, Nam's accounts, business docs, and judgement calls. A job too small to be worth a brief and a review stays on Claude too.

At every prompt the lead says in one line what goes where, for example "Gemini: the fix; Claude: brief, review, commit".

No API keys live in the repo or in chat: both log in with Nam's own account in the browser.

**OpenCode** (one terminal agent signed in to ChatGPT, Gemini via agy, and Claude): see docs/OPENCODE.md.

## Setup on a new computer (once)

**Codex**
1. `npm i -g @openai/codex`
2. `codex login` (choose "Sign in with ChatGPT").
3. In the repo folder, run `codex` once, trust the folder, choose the default sandbox (Windows: needs an Administrator PowerShell). Nam does this step himself. **Work PC, 7 Dec:** without this step `codex-job.ps1` (workspace-write) hung with empty output, while a read-only `codex exec -s read-only` worked. Run Codex from PowerShell (`codex.cmd`): from Git Bash the npm shim resolves the wrong path ("Cannot find module C:\Program Files\Git\Users\...").
4. If the Claude desktop app installed it, it lives in the app's redirected AppData (`…\Packages\Claude_*\LocalCache\Roaming\npm\codex.cmd`); a normal terminal install puts it on PATH.

**Gemini: Antigravity CLI (`agy`)**

**Gemini CLI no longer works with a personal account** (checked 7 Dec 2026): it signs in, then every request fails with "This client is no longer supported for Gemini Code Assist for individuals". Google stopped serving Gemini CLI to AI Pro, AI Ultra and free personal accounts on 18 June 2026; the replacement is the Antigravity CLI. Gemini CLI still works with a paid Gemini API key.
Done on the work PC on 7 Dec 2026 with agy 1.5.25. On the home machine:
1. **Install** in a normal PowerShell: `irm https://antigravity.google/cli/install.ps1 | iex`. It puts `agy.exe` in `%LOCALAPPDATA%\agy\bin` (checked by SHA-512) and takes a few minutes, since the binary is about 280 MB. If two installs run at once, the second fails with "file in use" in `%LOCALAPPDATA%\antigravity\staging`.
2. **Sign in:** in the repo folder run `& "$env:LOCALAPPDATA\agy\bin\agy.exe"` and choose **1. Google OAuth** with the AI Pro account. If the browser doesn't hand back automatically, paste the authorization code **into that same agy window**. A code belongs to the window that asked for it and expires in minutes.
3. **Check:** `agy usage` shows four lines at 100%: the Gemini 5-hour and weekly limits, and a separate Claude-and-GPT pool.
4. **Smoke test:** write a brief that says "read docs/EXTRA-COMPUTE.md, reply with its first line; create tools/_agy_probe.txt containing ok". Run `tools/gemini-job.ps1 <brief> smoke -Effort low` (about 12k tokens, 8 s), then delete the probe file.

What we learned setting it up:
- Headless is `-p` with `--mode accept-edits --output-format json`. The JSON has `response`, `usage` (tokens) and `denied_actions`.
- **Shell commands are refused in headless mode.** `permissions.allow` rules such as `command(ls)` are read (they show in the agy log) but don't match on Windows (an open agy bug). `--dangerously-skip-permissions` is blocked by Claude's auto mode. So agy jobs read, search and edit files only, and the lead runs the sims.
- Without the shell, agy can't list folders reliably: it tries `ls`, or hands off to a sub-agent and headless mode ends before the answer. Give it file paths in the brief. The script's prompt tells it to work directly.
- Logs are in `~\.gemini\antigravity-cli\log\`.

**Gemini CLI (old; works only with an API key)**
1. `npm i -g @google/gemini-cli`
2. Run `gemini` once in the repo folder and sign in with the Google account that has Gemini Pro; trust the folder.
3. Non-interactive use: `gemini -p "<prompt>"` (pipe a brief file in with `Get-Content brief.md | gemini -p "Do the task in the brief"`). Edits without prompts: `--approval-mode auto_edit` (edits only) or `--approval-mode yolo` (also shell; no sandbox on Windows). `--output-format json` gives the answer plus token stats. Checked on CLI 0.72.1.

## How the lead uses them
- **Codex job:** `tools/codex-job.ps1 <brief.md> <label>` (writes the answer and log to %TEMP%\codex-<label>, prints the diff stat).
- **Gemini job:** `tools/gemini-job.ps1 <brief.md> <label> [-Model <name>] [-Effort low|medium|high]` runs `agy` in accept-edits mode. It writes answer.md, result.json and log.txt to %TEMP%\gemini-<label>, then prints tokens, any refused actions and the diff stat. Name the files in the brief, since agy can't use the shell to look around.
- **A brief always says:** the ticket; the files it may touch (one game folder); the checks to run (the game's sim, `node --check`); "do not commit, do not deploy". The lead reviews `git diff`, reruns the checks and commits with the right Co-Authored-By line.
- **Web research goes to them, not Claude** (Nam, 7 Dec): price checks, deal hunts, "what do people say about X", market scans, rules lookups. Gemini CLI has Google Search built in; Codex searches with `codex --search exec ...` (the flag goes before `exec`; checked on 0.174.0, a 7 Dec limits question cost 72k ChatGPT tokens). Claude writes the question and the output format, then reads only the short answer.
- **Never** hand them: deploys, pushes, registry.js/games.gen.js, business docs, anything needing Nam's accounts.
- **One job per working tree at a time**, and they count toward the memory gate (docs/COST.md §7) when they run browsers.
- **Track it:** note in the commit message which tool did the work, so we can compare quality per provider.

## The experiment (Nam, 7 Dec 2026 onwards)
The goal is **fewer Claude tokens**, measured, not assumed. This is the trial period for a setup Nam expects to keep, possibly with more subscriptions, so the workflow is worth improving as we learn.
- **Net saving is the test.** A job goes out only when writing the brief and reviewing the result costs Claude less than doing the job. Keep briefs short and name the files. Claude reads only the short answer and the diff, never the other tool's log or transcript.
- **Say the split** at every prompt in one line: "Gemini: X; Claude: brief, review, commit".
- **Quota switches:** both job scripts print the provider's quota after each job. gemini-job prints `agy usage` and flags **QUOTA LOW** at 10% or less; both flag **QUOTA HIT?** when the log mentions a limit. **The lead tells Nam every time work moves from one provider to the next** (Gemini → Codex → Claude), and when a reset moves it back.
- **Log every outsourced job** in the table below: what it was, which provider, provider tokens, the quota left afterwards, whether it passed review first time, and roughly how many Claude tokens the brief plus review cost. Nam watches the Claude weekly-limit % in Claude's settings; we compare weeks with similar work. COST.md has the old cost split; its measuring script, `cost/analyse.py`, was in a scratchpad and may need rewriting.
- **Improve as we go:** anything that makes a brief cheaper, a review faster, or a provider more useful goes in "Workflow lessons" below.

### Game QA under this flow (Nam, 7 Dec 2026)
All Bragsly game QA runs **Gemini first, then ChatGPT, then Claude**. QA passes were 27% of Claude's cost, and screenshots alone 13% (COST.md).
1. **Capture: a script, no AI.** The lead runs the existing recording and screenshot tooling, which needs the shell and a browser. Agents spend no tokens looking at the game while it's captured.
2. **Judge: Gemini.** agy reads the frames and screenshots (it views images: tested 7 Dec on art/brew/src/cover2.png, 13k tokens, accurate description). The brief is docs/PERSONA-BRIEF.md plus docs/NAM-NGU.md plus the list of image paths. It returns the numbered backlog in NAM-NGU's format.
3. **Fallback: ChatGPT (Codex)** if Gemini's quota is out or its pass fails review. Codex can also run the sims itself.
4. **Claude:** checks a sample of the findings against the shots and decides which findings need fixes (Gemini first again). The `nam-int` Claude subagent is the last resort for Bragsly.
Not proven yet: whether Gemini's QA judgement matches Nam Ngu's standard. The first QA pass under this flow should be checked against a Claude pass on the same shots, once, to calibrate.

### Job log
| Date | Job | Provider | Provider tokens | Quota left after | Passed review first time? | Claude cost (rough) |
|---|---|---|---|---|---|---|
| 7 Dec | Pass the Pencil "your book" fix (17b30aa) | Codex | 42k | n/a | yes | small |
| 7 Dec | Token-quota research, with sources | Codex `--search` | 72k | n/a | yes, spot-checked | ~5k (brief + reading the table) |
| 7 Dec | Smoke tests: read, create, vision (4 jobs) | Gemini (agy) | ~45k total | 97% weekly, 97% 5-hour | yes | small |
| 7 Dec | Bragsly timer precedent research | Gemini (agy) | 10,611 | 100% weekly, 98% 5-hour | no; headless command denied, no answer | 0 |
| 7 Dec | Phase-clock and recap layout draft | Gemini (agy) | 11,086 | 99% weekly, 99% 5-hour | yes, as a draft; examples checked separately | 0 |
| 7 Dec | Zingers voting timer artifact review criteria | Gemini (agy) | 3,538 | 98% weekly, 99% 5-hour | yes | 0 |
| 7 Dec | Fixed timer position across five admin screenshots | Gemini (agy) | 7,050 | 98% weekly, 98% 5-hour | yes; checked against the actual overlay | 0 |

### Workflow lessons
- Gemini's weekly allowance, measured roughly: ~45k tokens took 3% of the week, so on the order of **1.5M tokens a week** (Google publishes no figure). Re-measure on bigger jobs.
- agy can't run the shell headless: name the files in the brief, and capture shots before the job.

## First results
- Codex, 7 Dec: research on token quotas across providers (below), 72k ChatGPT tokens, with sources.
- Codex, 7 Dec: the Pass the Pencil "your book" fix (17b30aa), right first time, 42k ChatGPT tokens.

## Prices and deals (checked 7 Dec 2026; mostly third-party trackers, so verify on the official page before buying)

| Provider | Plans (per month) | Deals now |
|---|---|---|
| Claude | Pro $20 ($17 on annual, $200 up front); Max 5× €112.50; Ultra 10× weekly, no 5-hour limit, €225 (Nam's EU prices) | Only Pro has an annual price. Max/Ultra monthly only; Anthropic offers no standing discounts or codes. No Black Friday deal |
| ChatGPT | Go $8; Plus $20; Pro $100 / $200 / $500 | No annual plan for individuals; the student offer (4 months of Plus) closed 31 Oct. Check which Pro tier Nam is on: the lower tier may cover the Codex use |
| Google | AI Plus $4.99; AI Pro $19.99; Ultra $99.99 / $199.99 | The Black Friday 50% off annual AI Pro ended 26 Nov. Student year of AI Pro free (US students, claim by 31 Dec). Nam's Gemini Pro ends 27 Dec |
| GLM (Zhipu) | coding plan about $18 | flat-rate, the cheapest coding plan |
| Kimi | Kimi Code from about $15 | flat-rate |
| Qwen | coding Pro about $50 | |
| DeepSeek | API only: about $0.30 in / $1.20 out per million tokens, half off-peak | pay as you go, the cheapest per token |

Notes: the Chinese labs' own APIs run in China; for this private codebase prefer the same open models via a US/EU host (OpenRouter, Together, Fireworks) and never send docs/business/. Pay-as-you-go keys live in a local .env, never in chat or git.

## Token quotas: what the numbers mean (checked 7 Dec 2026 by Codex with web search; spot-checked)
- **"1M tokens" for Gemini on AI Pro is the context window** (how much one chat holds at once), not a monthly allowance. Google states usage as "4x higher than standard limits", refreshing every 5 hours up to a weekly cap. It publishes no token quota.
- **MiniMax "~1.7B tokens/month"** was the legacy Token Plan **Plus ($20)**; Max ($50) was ~5.1B. MiniMax assumed about 50K tokens per call: in agent work most of those are the same context re-read on every call, so it is about 34k calls a month, not 1.7B tokens of new work. **The legacy plan is closed to new buyers.** The current M Plan (Go $22 → Scale $200) gives multiples of Go usage with no stated token figure.
- **OpenAI, Anthropic and Google don't publish token caps** for their subscriptions, only multiples and windows (5-hour plus weekly). A token-for-token comparison with MiniMax is not possible; compare by real jobs done per week instead.
- **Google family slot (resold AI Pro family seats):** Google's help pages don't say whether family members get their own Antigravity quota or share one. Many forum reports say the family **shares one pool**, so a seat in a stranger's family may share quota with five others.

