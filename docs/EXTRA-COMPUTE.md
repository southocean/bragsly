# Extra compute: spread the work beyond Claude (Nam, 7 Dec 2026)

Nam's rule: **use the other subscriptions as much as possible** to save the Claude weekly limit (docs/COST.md). Claude stays the lead: it writes the brief, reviews every diff, runs the sims and commits. The others do well-specified work. More providers will be plugged in later; add each one here.

| Provider | Nam's plan | Valid | Use it for |
|---|---|---|---|
| **OpenAI Codex** (ChatGPT login) | ChatGPT Pro | ongoing | Fix tickets, small features, refactors, sims: anything with a clear spec and a check. Default first choice for B3 fix batches |
| **Google Antigravity CLI `agy`** (Google login; was Gemini CLI) | Gemini Pro (Google AI Pro) | **until 27 Dec 2026** | Same kinds of jobs; also long-context reading (whole folders), research summaries, second-opinion reviews. Use it hard before it lapses |

No API keys live in the repo or in chat: both log in with Nam's own account in the browser.

## Setup on a new computer (once)

**Codex**
1. `npm i -g @openai/codex`
2. `codex login` (choose "Sign in with ChatGPT").
3. In the repo folder, run `codex` once, trust the folder, choose the default sandbox (Windows: needs an Administrator PowerShell). Nam does this step himself.
4. If the Claude desktop app installed it, it lives in the app's redirected AppData (`…\Packages\Claude_*\LocalCache\Roaming\npm\codex.cmd`); a normal terminal install puts it on PATH.

**Gemini: Antigravity CLI (`agy`)**

**Gemini CLI no longer works with a personal account** (checked 7 Dec 2026): it signs in, then every request fails with "This client is no longer supported for Gemini Code Assist for individuals". Google stopped serving Gemini CLI to AI Pro, AI Ultra and free personal accounts on 18 June 2026; the replacement is the Antigravity CLI. Gemini CLI still works with a paid Gemini API key.
1. Install (Nam runs it): `irm https://antigravity.google/cli/install.ps1 | iex`. It puts `agy.exe` in `%LOCALAPPDATA%gyin` and checks the SHA-512.
2. Run `agy` once in the repo folder and sign in with the Google account that has AI Pro.
3. Headless: `agy -p "<prompt>"` with `--output-format json`. Confirm the flag for edits without prompts with `agy --help`, then point tools/gemini-job.ps1 at `agy`.

**Gemini CLI (old; works only with an API key)**
1. `npm i -g @google/gemini-cli`
2. Run `gemini` once in the repo folder and sign in with the Google account that has Gemini Pro; trust the folder.
3. Non-interactive use: `gemini -p "<prompt>"` (pipe a brief file in with `Get-Content brief.md | gemini -p "Do the task in the brief"`). Edits without prompts: `--approval-mode auto_edit` (edits only) or `--approval-mode yolo` (also shell; no sandbox on Windows). `--output-format json` gives the answer plus token stats. Checked on CLI 0.72.1.

## How the lead uses them
- **Codex job:** `tools/codex-job.ps1 <brief.md> <label>` (writes the answer and log to %TEMP%\codex-<label>, prints the diff stat).
- **Gemini job (still calls the old Gemini CLI: switch it to `agy` once agy is set up):** `tools/gemini-job.ps1 <brief.md> <label> [-Yolo] [-Model <name>]` (auto_edit by default, so the lead runs the checks; writes answer.md, result.json and log to %TEMP%\gemini-<label>, prints tokens and the diff stat).
- **A brief always says:** the ticket; the files it may touch (one game folder); the checks to run (the game's sim, `node --check`); "do not commit, do not deploy". The lead reviews `git diff`, reruns the checks and commits with the right Co-Authored-By line.
- **Web research goes to them, not Claude** (Nam, 7 Dec): price checks, deal hunts, "what do people say about X", market scans, rules lookups. Gemini CLI has Google Search built in; Codex searches with `codex --search exec ...` (the flag goes before `exec`; checked on 0.174.0, a 7 Dec limits question cost 72k ChatGPT tokens). Claude writes the question and the output format, then reads only the short answer.
- **Never** hand them: deploys, pushes, registry.js/games.gen.js, business docs, anything needing Nam's accounts.
- **One job per working tree at a time**, and they count toward the memory gate (docs/COST.md §7) when they run browsers.
- **Track it:** note in the commit message which tool did the work, so we can compare quality per provider.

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

