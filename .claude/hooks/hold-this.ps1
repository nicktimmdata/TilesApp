# UserPromptSubmit hook: handle "hold this" fragments without invoking LLM.
#
# Per-session buffer at .claude/holds/{session_id}.md. No coupling to conversation docs.
#
# Block path:
#   - Prompt starts with "hold this" -> append bullet to buffer, print
#     "Held. N total." to stderr, exit 2 (LLM never invoked).
#
# Surface path:
#   - Non-hold prompt + buffer non-empty -> emit one-line additionalContext on
#     stdout telling the LLM to incorporate then clear (delete) the buffer.
#
# Otherwise: exit 0, no-op.

$ErrorActionPreference = 'Stop'

try {
    $payload = [Console]::In.ReadToEnd() | ConvertFrom-Json
} catch {
    exit 0
}

$prompt = [string]$payload.prompt
$cwd = [string]$payload.cwd
$sessionId = [string]$payload.session_id

if (-not $cwd) { $cwd = (Get-Location).Path }
if (-not $sessionId) { exit 0 }  # No session id -> can't isolate; bail.

$holdsDir = Join-Path $cwd '.claude/holds'
$bufferPath = Join-Path $holdsDir "$sessionId.md"

# --- Hold-this fast path ---
$holdMatch = [regex]::Match($prompt, '^\s*hold this[:\s\-,]*(.*)$', 'IgnoreCase,Singleline')

if ($holdMatch.Success) {
    $fragment = $holdMatch.Groups[1].Value.Trim()
    if (-not $fragment) {
        [Console]::Error.WriteLine("hold this: empty fragment, nothing held.")
        exit 2
    }

    if (-not (Test-Path $holdsDir)) {
        New-Item -ItemType Directory -Path $holdsDir -Force | Out-Null
    }

    $timestamp = Get-Date -Format 'HH:mm'
    $bullet = "- [$timestamp] $fragment"

    Add-Content -Path $bufferPath -Value $bullet -Encoding utf8

    $count = 0
    if (Test-Path $bufferPath) {
        $lines = Get-Content $bufferPath
        $count = ([regex]::Matches(($lines -join "`n"), '(?m)^- \[\d{2}:\d{2}\]')).Count
    }

    [Console]::Error.WriteLine("Held. $count total.")
    exit 2
}

# --- Surface path: non-hold prompt, flag buffered fragments ---
if (Test-Path $bufferPath) {
    $content = Get-Content $bufferPath -Raw
    if ($content -and $content.Trim()) {
        $bullets = [regex]::Matches($content, '(?m)^- \[\d{2}:\d{2}\].*$')
        if ($bullets.Count -gt 0) {
            $bulletList = ($bullets | ForEach-Object { $_.Value }) -join "`n"
            $relPath = ".claude/holds/$sessionId.md"
            $msg = "[hold-this] $($bullets.Count) buffered fragment(s) for this session:`n$bulletList`n`nIncorporate into your response, then delete the buffer file at ``$relPath`` (use the Bash tool: ``rm $relPath``)."
            Write-Output $msg
        }
    }
}

exit 0
