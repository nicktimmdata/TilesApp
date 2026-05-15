$context = @"
WORKFLOW RULES ACTIVE.
- INVARIANTS: Scan docs/invariants.md before surfacing any proposal/option/Q. Contradicts -> reject w/ cite. Resolved -> answer w/ cite.
- WRITERS: Canonical docs name writer skill in **Writers:** block. Route through it (e.g. /pm-decision-explore for decisions/). Don't direct-Edit.
- CONVO DOC: Open /pm-conversation-start reactively at 2nd doc edit / 2nd skill invocation / >1 chat session. Don't wait to be asked.
- TRIAGE: Don't ask 'where does this go?' -- decide + write + announce. User redirects if wrong.
- ANNOUNCE: For CLAUDE.md / NORTHSTAR.md / decisions/ / data-model.md -- show proposed edit, confirm before write.
"@
$output = @{
    hookSpecificOutput = @{
        hookEventName = "UserPromptSubmit"
        additionalContext = $context
    }
} | ConvertTo-Json -Compress
Write-Output $output
