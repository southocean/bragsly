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
- **Never** hand them: deploys, pushes, registry.js/games.gen.js, business docs, anything needing Nam's accounts.
- **One job per working tree at a time**, and they count toward the memory gate (docs/COST.md §7) when they run browsers.
- **Track it:** note in the commit message which tool did the work, so we can compare quality per provider.

## First results
- Codex, 7 Dec: the Pass the Pencil "your book" fix (17b30aa), right first time, 42k ChatGPT tokens.
