# tools/opencode-setup.ps1: set up OpenCode on a Windows machine (docs/OPENCODE.md, "Home machine").
# Run it in a NORMAL PowerShell (not from inside the Claude app: its shells install into a sandboxed AppData that
# other programs can't see). Safe to re-run: each step skips what is already done. Sign-ins stay manual (printed at the end).
$ErrorActionPreference = 'Stop'

# 1. The opencode command. The desktop app ships its own CLI; put it on the user PATH. Without the app: npm i -g @opencode/cli
$app = "$env:LOCALAPPDATA\Programs\ai.opencode.desktop\resources"
if (-not (Get-Command opencode -ErrorAction SilentlyContinue)) {
  if (Test-Path "$app\opencode-cli.exe") {
    if (-not (Test-Path "$app\opencode.cmd")) { Set-Content "$app\opencode.cmd" '@"%~dp0opencode-cli.exe" %*' -Encoding ascii }
    $up = [Environment]::GetEnvironmentVariable('Path', 'User')
    if ($up -notlike "*$app*") { [Environment]::SetEnvironmentVariable('Path', "$up;$app", 'User') }
    $env:Path += ";$app"
    "opencode: the desktop app's CLI is now on PATH"
  } else { npm i -g @opencode/cli }
}
opencode --version

# 2. Claude Code CLI (OpenCode's claude-agent provider drives it; needs 2.1.296 or newer), and the exe path OpenCode needs
npm i -g @anthropic-ai/claude-code@latest
$claudeExe = "$env:APPDATA\npm\node_modules\@anthropic-ai\claude-code\bin\claude.exe"
for ($i = 0; $i -lt 60 -and -not (Test-Path $claudeExe); $i++) { Start-Sleep 2 } # its postinstall fetches the exe after npm returns
if (Test-Path $claudeExe) { [Environment]::SetEnvironmentVariable('OPENCODE_CLAUDE_PATH', $claudeExe, 'User'); $env:OPENCODE_CLAUDE_PATH = $claudeExe; "OPENCODE_CLAUDE_PATH set" }
else { Write-Warning "claude.exe not found at $claudeExe; find it and set OPENCODE_CLAUDE_PATH by hand" }

# 3. Google Antigravity CLI (agy), the official Gemini route (docs/EXTRA-COMPUTE.md); about 280 MB, a few minutes
if (-not (Test-Path "$env:LOCALAPPDATA\agy\bin\agy.exe")) { Invoke-RestMethod https://antigravity.google/cli/install.ps1 | Invoke-Expression }

# 4. The plugin that hands /agy tasks to agy (never opencode-antigravity-auth or opencode-gemini-auth: see docs/OPENCODE.md)
opencode plugin add opencode-agy

@"

Done with the installs. Now sign in (each opens a browser; you type any codes yourself):
  1. Gemini:  cd C:\projects\work\bragsly; & "`$env:LOCALAPPDATA\agy\bin\agy.exe"   -> choose 1. Google OAuth (AI Pro account), then exit
  2. Claude:  claude auth login
  3. OpenCode: opencode auth login openai          (Sign in with ChatGPT)
               opencode auth login claude-agent
  4. opencode service restart   (picks up OPENCODE_CLAUDE_PATH)
  5. Check:   opencode auth list   and   & "`$env:LOCALAPPDATA\agy\bin\agy.exe" usage
"@
