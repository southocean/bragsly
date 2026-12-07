# Extra compute: spread the work beyond Claude (Nam, 7 Dec 2026)

Nam's rule: **use the other subscriptions as much as possible** to save the Claude weekly limit (docs/COST.md). Claude stays the lead: it writes the brief, reviews every diff, runs the sims and commits. The others do well-specified work. More providers will be plugged in later; add each one here.

| Provider | Nam's plan | Valid | Use it for |
|---|---|---|---|
| **OpenAI Codex** (ChatGPT login) | ChatGPT Pro | ongoing | Fix tickets, small features, refactors, sims: anything with a clear spec and a check. Default first choice for B3 fix batches |
| **Google Gemini CLI** (Google login) | Gemini Pro | **until 25 Dec 2026** | Same kinds of jobs; also long-context reading (whole folders), research summaries, second-opinion reviews. Use it hard before it lapses |

No API keys live in the repo or in chat: both log in with Nam's own account in the browser.

## Setup on a new computer (once)

**Codex**
1. `npm i -g @openai/codex`
2. `codex login` (choose "Sign in with ChatGPT").
3. In the repo folder, run `codex` once, trust the folder, choose the default sandbox (Windows: needs an Administrator PowerShell). Nam does this step himself.
4. If the Claude desktop app installed it, it lives in the app's redirected AppData (`…\Packages\Claude_*\LocalCache\Roaming\npm\codex.cmd`); a normal terminal install puts it on PATH.

**Gemini CLI**
1. `npm i -g @google/gemini-cli`
2. Run `gemini` once in the repo folder and sign in with the Google account that has Gemini Pro; trust the folder.
3. Non-interactive use: `gemini -p "<prompt>"` (pipe a brief file in with `Get-Content brief.md | gemini -p "Do the task in the brief"`). Check `gemini --help` for the flag that allows edits without prompts in this version.

## How the lead uses them
- **Codex job:** `tools/codex-job.ps1 <brief.md> <label>` (writes the answer and log to %TEMP%\codex-<label>, prints the diff stat).
- **Gemini job:** to add: a `tools/gemini-job.ps1` twin of codex-job.ps1, once the CLI is set up and its edit flag is confirmed.
- **A brief always says:** the ticket; the files it may touch (one game folder); the checks to run (the game's sim, `node --check`); "do not commit, do not deploy". The lead reviews `git diff`, reruns the checks and commits with the right Co-Authored-By line.
- **Web research goes to them, not Claude** (Nam, 7 Dec): price checks, deal hunts, "what do people say about X", market scans, rules lookups. Gemini CLI has Google Search built in; Codex can search when its web search tool is enabled (check `codex exec --help`). Claude writes the question and the output format, then reads only the short answer.
- **Never** hand them: deploys, pushes, registry.js/games.gen.js, business docs, anything needing Nam's accounts.
- **One job per working tree at a time**, and they count toward the memory gate (docs/COST.md §7) when they run browsers.
- **Track it:** note in the commit message which tool did the work, so we can compare quality per provider.

## First results
- Codex, 7 Dec: the Pass the Pencil "your book" fix (17b30aa), right first time, 42k ChatGPT tokens.

## Prices and deals (checked 7 Dec 2026; mostly third-party trackers, so verify on the official page before buying)

| Provider | Plans (per month) | Deals now |
|---|---|---|
| Claude | Pro $20 ($17 on annual, $200 up front); Max 5× €112.50; Ultra 10× weekly, no 5-hour limit, €225 (Nam's EU prices) | Only Pro has an annual price. Max/Ultra monthly only; Anthropic offers no standing discounts or codes. No Black Friday deal |
| ChatGPT | Go $8; Plus $20; Pro $100 / $200 / $500 | No annual plan for individuals; the student offer (4 months of Plus) closed 31 Oct. Check which Pro tier Nam is on: the lower tier may cover the Codex use |
| Google | AI Plus $4.99; AI Pro $19.99; Ultra $99.99 / $199.99 | The Black Friday 50% off annual AI Pro ended 26 Nov. Student year of AI Pro free (US students, claim by 31 Dec). Nam's Gemini Pro ends 25 Dec |
| GLM (Zhipu) | coding plan about $18 | flat-rate, the cheapest coding plan |
| Kimi | Kimi Code from about $15 | flat-rate |
| Qwen | coding Pro about $50 | |
| DeepSeek | API only: about $0.30 in / $1.20 out per million tokens, half off-peak | pay as you go, the cheapest per token |

Notes: the Chinese labs' own APIs run in China; for this private codebase prefer the same open models via a US/EU host (OpenRouter, Together, Fireworks) and never send docs/business/. Pay-as-you-go keys live in a local .env, never in chat or git.
