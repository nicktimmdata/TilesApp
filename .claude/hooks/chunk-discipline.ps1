$context = "CHUNK DISCIPLINE ACTIVE. Default cap <=25 lines per response. Long blocks need 'how to approach' header naming structure + reading order before the block. Chunk by default; let user pull more. CITE EXAMPLES: when referencing prior work ('already resolved', 'per X', 'already locked'), include concrete shape/example so user can verify without re-deriving."
$output = @{
    hookSpecificOutput = @{
        hookEventName = "UserPromptSubmit"
        additionalContext = $context
    }
} | ConvertTo-Json -Compress
Write-Output $output
