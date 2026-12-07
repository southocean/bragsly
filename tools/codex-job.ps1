# tools/codex-job.ps1 <brief.md> [label]: hand one small, well-specified fix ticket to Codex (ChatGPT Pro quota, not Claude's).
# The lead writes the brief: the ticket, the files Codex may touch (one game folder), the checks (the game's sim, node --check),
# "do not commit". Codex edits the working tree only; the lead reviews `git diff`, reruns the checks and commits.
#
# One-time setup (done 7 Dec 2026): npm i -g @openai/codex; codex login; open `codex` once in the repo and trust it, then
# choose "default sandbox" (needs an Administrator window). Installed from the Claude app, codex lives in the app's
# redirected folder (…\Packages\Claude_*\LocalCache\Roaming\npm), which the app's own shells see.
param([Parameter(Mandatory)][string]$Brief, [string]$Label = 'job')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$out = Join-Path $env:TEMP "codex-$Label"
New-Item -ItemType Directory -Force $out | Out-Null
Get-Content $Brief -Raw | codex exec -s workspace-write -c 'approval_policy="never"' -c 'model_reasoning_effort="medium"' `
  -C $root -o "$out\answer.md" - *> "$out\log.txt"
"exit $LASTEXITCODE"
Select-String -Path "$out\log.txt" -Pattern '^(model|sandbox):' | ForEach-Object Line
$used = Select-String -Path "$out\log.txt" -Pattern '^tokens used' -Context 0,1 | ForEach-Object { $_.Context.PostContext }
"tokens used: $used"
# Codex has no quota command in exec mode; a hit limit shows in the log. The lead then tells Nam work moves to Claude.
if (Select-String -Path "$out\log.txt" -Pattern 'usage limit|rate limit|quota|429' -Quiet) { "QUOTA HIT? the log mentions a usage/rate limit: check $out\log.txt" }
Get-Content "$out\answer.md" -ErrorAction SilentlyContinue
git -C $root diff --stat
