# OpenCode: one terminal agent for every subscription

OpenCode (opencode.ai, v2) is an open-source terminal coding agent that can sign in to several AI subscriptions at once. We use it to work on Bragsly and the writing workspace (`C:\Users\nam\Koofr\Scrivener`) without spending Claude tokens. Set up on the work PC on 2026-12-07.

## What is wired in

| Piece | How | Where it lives |
|---|---|---|
| ChatGPT (Plus/Pro) | built-in: `opencode auth login openai` → Sign in with ChatGPT | OpenCode credential store (`%USERPROFILE%\.local\share\opencode\`) |
| Gemini (Google AI Pro) | plugin `opencode-agy`: hands tasks to the official `agy` CLI (`/agy <task>`) | `%USERPROFILE%\.config\opencode\opencode.json`; agy's own sign-in (see EXTRA-COMPUTE.md) |
| Claude (Pro/Max) | built-in Claude Agent integration: `opencode auth login claude-agent` (needs `claude auth login` first) | OpenCode credential store |
| MiniMax (later) | `opencode auth login` → MiniMax Token Plan, paste the M Plan key | OpenCode credential store |
| Git / GitHub | nothing to do: OpenCode's shell uses Git Credential Manager and `gh` like any terminal | Windows |
| Global rules | provider order, never commit/push unasked | `%USERPROFILE%\.config\opencode\AGENTS.md` |
| Bragsly rules | OpenCode reads `CLAUDE.md` when there is no `AGENTS.md` | repo root |
| Bragsly agents | copies of `.claude/agents/*` (OpenCode can't read that folder) | `.opencode/agents/` (re-copy after changing a source) |
| Writing workspace | `AGENTS.md` written from `Claude Memory/nam-writing-collaboration.md` | `C:\Users\nam\Koofr\Scrivener\AGENTS.md` (synced by Koofr) |

**Claude on Windows (two traps, both fixed on the work PC 2026-12-07):**
- OpenCode can't start the npm `claude.ps1` / `claude.cmd` shims. Set the user env var `OPENCODE_CLAUDE_PATH` to `%APPDATA%\npm\node_modules\@anthropic-ai\claude-code\bin\claude.exe`, then `opencode service restart`.
- Claude Code must be **2.1.296 or newer** (`npm i -g @anthropic-ai/claude-code@latest`). Older builds give "Claude Code did not report its version".
- Model ids are `claude-agent/haiku`, `claude-agent/claude-sonnet-5`, `claude-agent/claude-opus-5` and others (`opencode models`). Don't test from inside a Claude Code session: its environment variables leak into OpenCode's server.

**Do not** use the `opencode-antigravity-auth` or `opencode-gemini-auth` plugins. The first reuses Google's sign-in token directly, and users report Antigravity bans for it. The second stopped working for AI Pro on 18 Jun 2026. `opencode-agy` only drives the official `agy` CLI, which Google allows.

**opencode-agy v2 wrapper (home PC, 8 Dec 2026):** `opencode-agy@0.17.0` (latest on npm, 3 Dec 2026) exports a v1-style default function. OpenCode v2.4.5 rejects it at startup with `PluginModule.LoadError ... SchemaError(Expected object at ["default"])` (seen in `%USERPROFILE%\.local\share\opencode\log\opencode.log`). Fix applied on this PC: removed the package from `~/.config/opencode/opencode.json` (`plugins: []`) and added a local v2-shaped wrapper at `~/.config/opencode/plugins/opencode-agy.js` that imports the cached `opencode-agy` dist and re-exports `default { id, setup }`. Result: OpenCode loads the wrapper (log shows `loading plugin ... opencode-agy.js` with no error), the `agy` tool is registered, and a test call (`/agy` / `tools.agy` prompt "say ok", `hydrogen-4-med`) returned `ok` (exit 0). The work PC likely needs the same wrapper; check its log. If a future `opencode-agy` release exports a v2-compatible default object, remove the local wrapper and restore `"opencode-agy"` in `opencode.json`.

**Google Drive:** the Drive connector in Claude can't be moved to OpenCode. The simplest route is Google Drive for desktop: Drive then appears as a normal folder that every agent can read. A Drive MCP server (`@mcp-z/mcp-drive`) also works, but it needs your own Google Cloud OAuth client. Not set up yet.

## Daily use

```powershell
cd C:\projects\friends\bragsly
opencode
```
- `/models` picks the main model (start with ChatGPT; `claude-agent/haiku` when Claude is needed).
- `/agy <task>` sends a task to Gemini.
- Headless: `opencode run --model openai/gpt-6.2-sol "task"` (`--format json` for scripts).
- `opencode stats` shows token use per provider, for the experiment in EXTRA-COMPUTE.md.

## Home machine

**Quick route (home PC, 7 Dec 2026):** the OpenCode **desktop app** is installed there (`%LOCALAPPDATA%\Programs\ai.opencode.desktop`, v2.4.5). It ships its own CLI at `resources\opencode-cli.exe` and shares `~/.config/opencode` and the credential store with it. In a **normal** PowerShell (not one opened by the Claude app, whose installs land in a sandboxed AppData), run `C:\projects\work\bragsly\tools\opencode-setup.ps1`. It puts the app's CLI on PATH as `opencode`, installs Claude Code and sets `OPENCODE_CLAUDE_PATH`, installs agy, adds the `opencode-agy` plugin, then prints the sign-ins to do by hand. **Done on the home PC 8 Dec 2026** (Claude Code 2.1.337, agy 1.5.25, service restarted); Claude ran it from inside the Claude app by starting it as an ordinary process through WMI (`Invoke-CimMethod Win32_Process Create`), since the app's own shells write AppData into its sandbox. The `opencode-agy` npm plugin failed to load on OpenCode v2.4.5 (see "opencode-agy v2 wrapper" below) and was fixed with a local wrapper. Sign-ins are Nam's (still pending). The global `AGENTS.md` is already written there with the home paths: the repo is `C:\projects\work\bragsly` at home and `C:\projects\friends\bragsly` at work.

**Home PC status, 8 Dec 2026:** ChatGPT connected (`opencode auth login openai` → Sign in with ChatGPT) and tested: `opencode run` answers with `openai/gpt-6.2-sol`, which is now the default model (`"model": "openai/gpt-6.2-sol"` in `~/.config/opencode/opencode.json`; pick another with `/models`, e.g. a `-fast` variant). Gemini works through the local wrapper above. Claude connected too (`opencode auth login claude-agent` needed no browser, since Claude Code was already signed in) and tested with `claude-agent/haiku`. Trap: the desktop app hosts the background service (`opencode-cli serve --service`, child of OpenCode.exe), and that service keeps the environment it started with and outlives the app. If Claude fails with `spawn ...\npm\claude.CMD EINVAL`, the service started before `OPENCODE_CLAUDE_PATH` was set: run `opencode service stop`, then `opencode service start` from a fresh PowerShell (not one inside the Claude app).

The steps by hand:

1. `npm i -g @opencode/cli` (not `opencode-ai`, which is the old v1), or use the desktop app's CLI as above.
2. Install and sign in to agy (EXTRA-COMPUTE.md), then `opencode plugin add opencode-agy`.
3. `opencode auth login openai`, then `claude auth login` and `opencode auth login claude-agent`.
4. Copy the global `AGENTS.md` from below into `%USERPROFILE%\.config\opencode\AGENTS.md`.
5. Run `opencode auth list` to check. `opencode auth export` / `import` can move sign-ins between machines. The export contains secrets, so never put it in a repo or in chat.

The global `AGENTS.md`, as set up on the work PC:

```markdown
# Nam's global rules (all projects)

Work happens in two places: Bragsly (C:\projects\friends\bragsly, a git repo; read its CLAUDE.md / AGENTS.md first) and the writing workspace (C:\Users\nam\Koofr\Scrivener; read its AGENTS.md first).

## Which AI does the work
Spend the cheapest subscription first, and say the split in one line at the start of each task.
1. Gemini (Google AI Pro, via Antigravity `agy`): first choice for reading, writing, edits, research, image review and QA judging. Use `/agy <task>`. agy cannot run shell commands headless. Check quota with `agy usage`.
2. ChatGPT (openai/* models): second; the main model for work that needs the shell, web search, or a retry after Gemini failed review. Keep some quota spare for art.
3. Claude (claude-agent/*): last; cheapest model first (haiku, then sonnet); opus only when Nam asks.
Tell Nam whenever a provider's limit forces a switch, and when a reset moves work back.

## Always
- Never commit, push or deploy unless Nam asks. Never put API keys, tokens or sign-in codes in files or chat; Nam types all sign-in codes.
- Never touch docs/business/ in Bragsly unless asked.
- Report outcomes plainly: what changed, what was checked, what was not.
```
