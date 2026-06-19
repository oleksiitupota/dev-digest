# Add Run Cost Badge

## Why

Every review run already carries its real token usage **and** dollar cost: OpenRouter
returns `usage.{prompt_tokens, completion_tokens, cost}` and `reviewer-core` surfaces
`costUsd` on every `ReviewOutcome` (real `usage.cost` when present, else a `PriceBook`/
`estimateCost` estimate = tokens × price). The server already wires this estimator into
the provider.

Commit `d45ab0d` ("remove per-PR/run cost") deliberately severed the **persistence and
display** layer: it dropped `agent_runs.cost_usd` (migration 0009), removed `cost_usd`
from the run contracts, and deleted the COST stat from the run-trace modal. As a result a
user cannot see what a review costs.

This change re-introduces per-run cost **and extends it to two surfaces where cost matters
for decisions** — the Pull Requests list and the PR-detail verdict panel — via a reusable
`RunCostBadge` component.

## What Changes

- **server**
  - Re-add `agent_runs.cost_usd` (new migration `0010`) and persist `costUsd` from the
    existing review outcome in `run-executor` + `run.repo` (**no new model calls**).
  - Expose input/output/cost on **GET run-read APIs**: `RunSummary` (timeline) and
    `RunStats` (trace document) regain `cost_usd`.
  - Expose per-PR cost on the **PR-list API**: `PrMeta.cost_usd` = the **latest review's
    linked run cost** (mirrors how `score` is already derived).
  - Expose cost + tokens on the **review/verdict API**: `ReviewRecord` gains `cost_usd`,
    `tokens_in`, `tokens_out` from its linked `agent_run`.
- **client**
  - New `RunCostBadge` component with **two variants**:
    - `compact` → «$0.012» (PR-list COST column).
    - `detailed` → «$0.014 · 8.2K→1.3K» (cost · tokensIn→tokensOut; verdict panel).
  - Add the COST column to the PR list and the cost row to `VerdictBanner`.
  - Re-wire the COST stat in the run-trace modal and per-run cost in the runs timeline.
- **invariants**
  - `cost_usd` is `number | null`. A run **without cost data renders «—», never «$0.00»**.
    (A free-model run with a genuine `0` is data and may render `$0.0000`; only `null` → «—».)
  - Cost formatting is magnitude-aware so a non-null, non-zero cost never collapses to
    «$0.00» (sub-cent runs need ≥4 decimals).

## Impact

- **Affected specs:** new capability `run-cost`.
- **Affected code (server):** `db/schema/runs.ts`, new migration `0010` + drizzle meta,
  `modules/reviews/run-executor.ts`, `modules/reviews/repository/run.repo.ts`,
  `modules/reviews/repository/review.repo.ts`, `modules/pulls/routes.ts`,
  vendored `contracts/{trace,platform,review-api}.ts`.
- **Affected code (client):** new `RunCostBadge`, PR list table (`PRRow`, `page.tsx`,
  `constants.ts`), `VerdictBanner`, `RunHistory`, `RunTraceDrawer` (`TraceBody`,
  `helpers.ts`), vendored `contracts/{trace,platform,review-api}.ts`, `messages/en/*`.
- **Contracts are vendored in 2 copies** (server + client) — every contract edit lands
  in both; server is source of truth.
- **Data:** additive nullable column; historical runs keep `null` cost → render «—».
- **No breaking removals** — all API changes are additive fields.
- **e2e:** deterministic (no LLM); COST column / badge assertions added if a fixture exists.
