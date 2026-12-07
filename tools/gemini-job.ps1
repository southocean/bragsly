# tools/gemini-job.ps1 <brief.md> [label] [-Yolo] [-Model <name>]: hand one well-specified ticket, research question or
# long-context read to Gemini CLI (Nam's Gemini Pro quota, valid until 27 Dec 2026, not Claude's). Twin of codex-job.ps1.
# The lead writes the brief: the ticket, the files Gemini may touch (one game folder), the checks, "do not commit".
# Gemini edits the working tree only; the lead reviews `git diff`, reruns the checks and commits.
#
# Approval: default is auto_edit (file edits auto-approved, shell commands refused in headless mode, so Gemini cannot run
# the sims itself: the lead runs them). -Yolo allows shell too (no sandbox on Windows: use only for trusted briefs).
# One-time setup: npm i -g @google/gemini-cli; run `gemini` once in the repo, sign in with Google, trust the folder.
param([Parameter(Mandatory)][string]$Brief, [string]$Label = 'job', [switch]$Yolo, [string]$Model = '')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$out = Join-Path $env:TEMP "gemini-$Label"
New-Item -ItemType Directory -Force $out | Out-Null
$mode = if ($Yolo) { 'yolo' } else { 'auto_edit' }
$gargs = @('--approval-mode', $mode, '--output-format', 'json', '-p', 'Do the task in the brief above. Do not commit, do not push, do not deploy.')
if ($Model) { $gargs = @('-m', $Model) + $gargs }
$briefText = Get-Content $Brief -Raw
# Gemini writes harmless warnings to stderr; under 'Stop', PowerShell 5.1 turns them into a terminating error.
$ErrorActionPreference = 'Continue'
Push-Location $root
try { $briefText | gemini @gargs 2> "$out\log.txt" > "$out\result.json" }
finally { Pop-Location }
"exit $LASTEXITCODE (approval: $mode)"
try {
  $r = Get-Content "$out\result.json" -Raw | ConvertFrom-Json
  $r.response | Set-Content -Encoding utf8 "$out\answer.md"
  if ($r.stats -and $r.stats.models) {
    $r.stats.models.PSObject.Properties | ForEach-Object { "model: $($_.Name)  tokens: $($_.Value.tokens.total)" }
  }
  Get-Content "$out\answer.md"
} catch { "could not parse result.json; see $out\log.txt"; Get-Content "$out\log.txt" -Tail 20 }
git -C $root diff --stat
