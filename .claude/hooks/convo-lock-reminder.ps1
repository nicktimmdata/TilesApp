$raw = [Console]::In.ReadToEnd()
if (-not $raw) { exit 0 }
try {
    $payload = $raw | ConvertFrom-Json
} catch {
    exit 0
}
$path = $payload.tool_input.file_path
if (-not $path) { exit 0 }
if ($path -notmatch 'docs[\\/]sessions[\\/]conversation-[^\\/]+[\\/](running|handoff)\.md$') { exit 0 }

$reminder = 'Recent edit landed on a conversation doc (running.md / handoff.md). If this edit contained a numbered lock / matrix-row verdict / ADR-status shift / retraction, commit it now with prefix `convo-lock: {slug} - {summary}` (<=80 char subject) so the diff trail captures the lock. Skip if drafting / mid-thought edit / typo fix.'

@{
    hookSpecificOutput = @{
        hookEventName = "PostToolUse"
        additionalContext = $reminder
    }
} | ConvertTo-Json -Compress | Write-Output
