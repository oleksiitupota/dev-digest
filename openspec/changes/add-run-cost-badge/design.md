# Design — Add Run Cost Badge

## Context

The cost pipeline below the persistence layer is intact and must not be touched:

```
OpenRouter usage.{prompt_tokens, completion_tokens, cost}
  → OpenRouterProvider.completeStructured → StructuredResult.costUsd (real cost, or
    injected estimateCost = tokens × price via PriceBook/static table, or null)
  → reviewPullRequest() → ReviewOutcome.{tokensIn, tokensOut, costUsd}   ✅ already returned
  → [GAP: d45ab0d cut everything from here down]
  → run-executor → completeAgentRun → agent_runs.cost_usd
  → GET routes → contracts → client UI
```

So implementation is: **re-attach the dropped persistence/display layer, then branch it to
two new read surfaces.** The engine and provider need no changes.

## Decisions

### D1 — Per-run cost is the unit of truth
`agent_runs.cost_usd double precision NULL` (re-added). Populated once, at run completion,
from `ReviewOutcome.costUsd`. Failed/cancelled runs persist `null`. **No second model call**
is ever made to compute cost — it is a by-product of the review that already ran.

### D2 — PR-list cost = latest review's linked run cost  (NOT a sum)
The PR list already computes `score` from the latest `reviews` row per PR
(`pulls/routes.ts` `latestReviewByPr`). Cost is derived the **same way**: join the latest
review's `runId → agent_runs.cost_usd`. This makes the list value identical to the verdict
panel value for that PR (mockup: list #482 `$0.014` == verdict `$0.014`).
*Rejected alternative:* sum of all runs (cumulative spend) — diverges from the verdict and
is not what the mockup shows. (Confirm with stakeholder before build; see open question.)

### D3 — Verdict cost = the displayed review's linked run
`ReviewRecord` gains `cost_usd`, `tokens_in`, `tokens_out`, left-joined from `agent_runs`
via `reviews.runId`. Nullable: a review whose run row is gone (or had no cost) → all null →
badge renders «—». This keeps the verdict panel self-contained (no dependency on the runs
list being loaded).

### D4 — `null` means "no data"; `0` is real
The badge's contract: `cost_usd === null → "—"`. A real number — **including 0** (free
models like `z-ai/glm-4.7-flash`) — is rendered. This satisfies "run without data → «—»,
not «$0.00»" while not lying about genuinely-free runs.

### D5 — Magnitude-aware cost formatting
A single `formatCostUsd(usd: number | null): string`:
- `null` → `"—"`
- `usd >= 0.01` → `$X.XXX` (3 decimals, e.g. `$0.014`)
- `0 < usd < 0.01` → `$X.XXXX` (4 decimals, e.g. `$0.0013`) — never `$0.00`
- `usd === 0` → `$0.00`
This matches all four mockups (list `$0.012`, verdict `$0.014`, timeline `$0.0013`,
trace-modal `$0.06`). Token flow for the detailed variant: `Xk→Yk` style
(reuse/extend the existing `formatTokens`).

### D6 — `RunCostBadge` is one component, two variants
```
<RunCostBadge costUsd={n|null} variant="compact" />            → $0.012  (or —)
<RunCostBadge costUsd={n|null} tokensIn={n|null}
              tokensOut={n|null} variant="detailed" />          → $0.014 · 8.2K→1.3K  (or —)
```
Built on the existing `Badge` primitive (`@devdigest/ui`). The trace-modal stat and the
timeline row reuse the same formatter (the modal keeps its `Stat` tile shape).

### D7 — Contract propagation
`contracts/trace.ts` (RunStats, RunSummary), `contracts/platform.ts` (PrMeta), and
`contracts/review-api.ts` (ReviewRecord) each exist in **two** vendored copies
(`server/src/vendor/shared` and `client/src/vendor/shared`). Every edit lands in both,
byte-identical; server is source of truth. `server/test/contracts.test.ts` fixtures must be
updated to include `cost_usd`.

## Migration

`pnpm db:generate` from the schema change produces `0010_*.sql`
(`ALTER TABLE "agent_runs" ADD COLUMN "cost_usd" double precision;`) + a drizzle meta
snapshot. Apply with `pnpm db:migrate`. testcontainers integration tests run migrations, so
`0010` must be committed for `*.it.test.ts` to see the column.

## Open questions

1. **PR-list COST semantics** — latest-review-run cost (D2, recommended, matches mockup) vs
   cumulative sum of all runs for the PR. *Resolve before T5.*
2. **e2e coverage** — does a deterministic e2e fixture exercise the PR list / verdict panel?
   If yes, extend it (T11); if not, skip.
