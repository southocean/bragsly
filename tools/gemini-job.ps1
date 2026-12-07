# tools/gemini-job.ps1 <brief.md> [label] [-Model <name>] [-Effort <level>]: hand one well-specified ticket, research
# question or long-context read to Gemini via the Antigravity CLI `agy` (Nam's Google AI Pro quota, valid until 27 Dec 2026,
# not Claude's). Twin of codex-job.ps1. Gemini CLI itself stopped serving personal accounts on 18 Jun 2026.
# The lead writes the brief: the ticket, the files it may touch (one game folder), the checks, "do not commit".
# agy edits the working tree only; the lead reviews `git diff`, reruns the checks and commits.
#
# Mode: accept-edits. File reads and edits are auto-approved; shell commands are refused in headless mode (permissions.allow
# rules don't match on Windows in agy 1.5.25, and skipping all prompts is not allowed here), so the lead runs the sims.
# Refused actions are printed. Quota: `agy usage` (5-hour and weekly; a Gemini pool and a separate Claude/GPT pool).
# One-time setup: see docs/EXTRA-COMPUTE.md.
param([Parameter(Mandatory)][string]$Brief, [string]$Label = 'job', [string]$Model = '', [string]$Effort = 'medium')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$agy = Join-Path $env:LOCALAPPDATA 'agy\bin\agy.exe'
if (-not (Test-Path $agy)) { $agy = 'agy' }
$out = Join-Path $env:TEMP "gemini-$Label"
New-Item -ItemType Directory -Force $out | Out-Null
$mode = 'accept-edits'
$prompt = (Get-Content $Brief -Raw) + "`n`nDo the task in the brief above. Do not commit, do not push, do not deploy. " +
  "Work directly; do not delegate to subagents (headless mode ends before they answer). You cannot run shell commands here (they are refused): " +
  "read, search and edit with your file tools; the lead runs the checks."
$gargs = @('--mode', $mode, '--effort', $Effort, '--output-format', 'json', '--print-timeout', '30m')
if ($Model) { $gargs += @('--model', $Model) }
# agy writes notices to stderr; under 'Stop', PowerShell 5.1 turns them into a terminating error.
$ErrorActionPreference = 'Continue'
Push-Location $root
try { & $agy @gargs -p $prompt 2> "$out\log.txt" > "$out\result.json" }
finally { Pop-Location }
"exit $LASTEXITCODE (mode: $mode)"
try {
  $r = Get-Content "$out\result.json" -Raw | ConvertFrom-Json
  if ($r.status -ne 'SUCCESS' -and $r.error) { "agy error: $($r.error)" }
  $r.response | Set-Content -Encoding utf8 "$out\answer.md"
  "tokens: total $($r.usage.total_tokens) (in $($r.usage.input_tokens), out $($r.usage.output_tokens), cached $($r.usage.cache_read_tokens)), $($r.duration_seconds)s"
  if ($r.denied_actions) { "refused: " + (($r.denied_actions | ForEach-Object { "$($_.action)/$($_.display_name)" }) -join ', ') }
  Get-Content "$out\answer.md"
} catch { "could not parse result.json; see $out\log.txt"; Get-Content "$out\log.txt" -Tail 20 }
# Quota after the job: the lead tells Nam when Gemini runs low and work moves to Codex (docs/EXTRA-COMPUTE.md, order).
$q = & $agy usage 2>$null | Select-String '^Gemini Models'
$q | ForEach-Object { $c = $_.Line -split "`t"; "quota: $($c[1]) $($c[2]) (resets $($c[3]))" }
if ($q | Where-Object { [int](($_.Line -split "`t")[2] -replace '%','') -le 10 }) { "QUOTA LOW: Gemini at or under 10%; switch to Codex" }
if (Get-Content "$out\log.txt" -ErrorAction SilentlyContinue | Select-String -Pattern 'quota|rate limit|resource.exhausted|429') { "QUOTA HIT? the log mentions quota or rate limits: check $out\log.txt" }
git -C $root diff --stat
