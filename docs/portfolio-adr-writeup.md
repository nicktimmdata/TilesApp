# How We Use Architectural Decision Records (ADRs)

An ADR is a short, immutable document that captures a significant technical decision: the context that forced it, the choice made, and the consequences accepted. When a decision is later revised, a new ADR supersedes the old one rather than overwriting it.

**Standard fields:** Status · Context · Decision · Consequences

## Principles

1. **Decisions, not designs.** ADRs record choices between alternatives, not implementation details. If there was no real fork in the road, no ADR is needed.
2. **Written at the moment of decision.** Retrospective ADRs lose the context that made the choice non-obvious.
3. **Immutable.** Status changes (Accepted → Superseded), but the record never gets edited. History is the value.
4. **Lives with the code.** `/docs/decisions/` in the repo, numbered sequentially. Not in a wiki, not in a deck.
5. **Short by design.** One page. If it needs more, it is probably two decisions.

## Why this matters on data & analytics engagements

Data platforms accumulate decisions that look arbitrary in hindsight: grain choices, SCD strategies, where validation lives, batch vs. streaming, ELT ordering, tooling selections. Without a record, every new team member, audit, or migration reopens these debates from scratch.

ADRs convert that institutional memory into a durable artifact owned by the project, not by individuals.

## Example

```
ADR-012: Land raw events before transformation

Status: Accepted
Date: 2025-03-14

Context:
- Source APIs change schema without notice
- Analysts need data within 30 minutes of ingestion
- Limited team capacity for complex recovery logic

Decision:
Land raw API payloads as-is into a raw schema (JSON, no casting).
Transform in a separate dbt layer on a 15-minute cadence.

Consequences:
+ Source schema changes break transformation, not ingestion
+ Raw data is always available for reprocessing
- Storage cost ~15% higher than landing transformed records only
- Two-layer debugging when downstream issues arise
- Raw schema gated from analyst access by policy
```

## Where ADRs pay off

- **Onboarding** — new engineers read the log and understand the platform's reasoning in an hour
- **Audit and governance** — decisions on PII handling, access control, and data contracts are evidenced, not recalled
- **Migrations and replatforming** — the ADR log defines the scope: each entry is a decision to carry forward, revisit, or retire
- **Client handover** — the platform leaves with a documented decision trail, not a dependency on the original team
