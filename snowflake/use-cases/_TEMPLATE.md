# Use case: {{name}}

> **Writers:** user (plain-language input). Agent reads this verbatim as its run guidance — do not edit after the agent has started.
> **Reader:** smoke-test agent assigned this use case. Translates each scenario's `Insert intent` to SQL, executes, runs the `Question` query, records outcome in the run log.

## Metadata

- **Use case slug:** `{{slug}}` (matches DB name `TILES_{{SLUG}}` and run log `snowflake/runs/{{slug}}-run.md`)
- **Anchor behaviors:** {{e.g. loggable, scheduled, completable, list, alertable}}
- **Properties expected:** {{e.g. severity (number), trigger (text), checklist (json_array)}}
- **Complexity flag:** {{low | medium | high}} — agent uses this to scale patience before applying give-up threshold

## Story narrative

Plain-language description of who the user is, what they're tracking, and why. 2-4 sentences. Focus on the lived shape, not the schema.

> Example (migraine): "I get migraines roughly weekly. I want to log each one when it happens, capture severity (1-10), trigger guesses (often more than one), how long it lasted, and what meds I took. Sometimes I forget to log in the moment and need to retro-log later. I want to look back and see patterns — am I getting worse, what triggers correlate."

## Scenarios

Numbered. Each scenario = one step. Per scenario provide three things: **Setup**, **Insert intent**, **Question**.

### Scenario 1 — {{short label}}

**Setup:** What's already in the DB before this scenario runs (refer to prior scenarios by number when chaining; "fresh DB" for the first).

**Insert intent:** Plain-language description of what the user does at this step. Don't write SQL — describe the action and the data it produces.

> Example: "User logs a migraine that just started. Captures severity 7, single trigger 'stress', duration 90 minutes, no meds taken yet."

**Question:** What does the user (or app) want to know after this step? The agent runs a query against the current DB state to answer.

> Example: "Show me my most recent migraine with all its properties."

---

### Scenario 2 — {{short label}}

**Setup:** {{...}}

**Insert intent:** {{...}}

**Question:** {{...}}

---

### Scenario N — {{short label}}

(repeat as needed)

## Notes / open questions for the agent

Optional. Use this section to flag ambiguities you want the agent to surface rather than silently resolve.

> Examples:
> - "Multi-kid amoxicillin: I'm not sure if each kid should be a separate item or sub-items under one parent. Try one approach; if it feels wrong at scenario 3, switch and note the bend."
> - "Skip-a-weekend: should there be an explicit `lifecycle:cycle_skipped` event, or is absence-of-data the signal? Surface this when it comes up."

## Out of scope

Optional. Things that belong to a different use case or a later sprint — agent should not get distracted.

> Example: "Don't try to model my partner's separate migraine log here — that's a multi-user concern, out of scope for Phase 1."

## Run log pointer

After agent runs, link to its log:

- `snowflake/runs/{{slug}}-run.md` (filled in at run time)
