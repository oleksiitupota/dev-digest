# Capability: run-cost

Cost & token reporting for review runs — persistence, read APIs, and UI badges.

## ADDED Requirements

### Requirement: Persist per-run cost
The server SHALL store the dollar cost of each completed review run on `agent_runs.cost_usd`
(`double precision`, nullable), taken from the review outcome's already-computed `costUsd`.
No additional model call SHALL be made to compute cost.

#### Scenario: Completed run with known cost
- **WHEN** a review run completes and `ReviewOutcome.costUsd` is a number
- **THEN** that number is written to `agent_runs.cost_usd` for the run

#### Scenario: Completed run with unknown cost
- **WHEN** a review run completes and `ReviewOutcome.costUsd` is `null` (unknown model / no usage.cost)
- **THEN** `agent_runs.cost_usd` is `null`

#### Scenario: Failed or cancelled run
- **WHEN** a run ends in `failed` or `cancelled` status
- **THEN** `agent_runs.cost_usd` is `null`

#### Scenario: No extra model calls
- **WHEN** cost is persisted and surfaced anywhere
- **THEN** the number of LLM calls is exactly the number the review itself required (cost is a by-product of usage already returned)

### Requirement: Expose cost on run-read APIs
Run-read responses SHALL include the run's input tokens, output tokens, and cost.
`RunSummary` (PR runs timeline) and `RunStats` (run trace document) SHALL each carry
`cost_usd: number | null`.

#### Scenario: Timeline run summary
- **WHEN** `GET` runs for a PR returns `RunSummary[]`
- **THEN** each item includes `tokens_in`, `tokens_out`, and `cost_usd` (nullable)

#### Scenario: Run trace stats
- **WHEN** a run trace document is read
- **THEN** its `stats` include `tokens_in`, `tokens_out`, and `cost_usd` (nullable)

### Requirement: Expose per-PR cost on the PR list API
The PR list API SHALL include `cost_usd: number | null` on each `PrMeta`, equal to the cost
of the **latest review's linked run** for that PR. It SHALL be `null` when the PR has no
review, no linked run, or the run has no cost.

#### Scenario: PR with a reviewed run
- **WHEN** the PR list is read and a PR's latest review links a run with cost `0.014`
- **THEN** that PR's `cost_usd` is `0.014`

#### Scenario: PR never reviewed
- **WHEN** the PR list is read and a PR has no review
- **THEN** that PR's `cost_usd` is `null`

### Requirement: Expose review cost and tokens on the review API
The review/verdict API SHALL expose, on each `ReviewRecord`, the `cost_usd`, `tokens_in`,
and `tokens_out` of the review's linked `agent_run`, joined via `reviews.run_id`. Each is
`null` when the linked run is missing or lacks the value.

#### Scenario: Verdict with a linked run
- **WHEN** a review's `run_id` references an `agent_run` with cost and tokens
- **THEN** the `ReviewRecord` carries that run's `cost_usd`, `tokens_in`, `tokens_out`

#### Scenario: Verdict without a linked run
- **WHEN** a review has no `run_id` or its run row is gone
- **THEN** `cost_usd`, `tokens_in`, `tokens_out` are `null`

### Requirement: RunCostBadge component with two variants
The client SHALL provide a `RunCostBadge` component with a `compact` variant (cost only) and
a `detailed` variant (cost · token flow). Both SHALL render «—» when `cost_usd` is `null`.

#### Scenario: Compact variant with cost
- **WHEN** `RunCostBadge` renders `variant="compact"` with `costUsd=0.012`
- **THEN** it shows «$0.012»

#### Scenario: Detailed variant with cost and tokens
- **WHEN** `RunCostBadge` renders `variant="detailed"` with `costUsd=0.014`, `tokensIn≈8200`, `tokensOut≈1300`
- **THEN** it shows «$0.014 · 8.2K→1.3K»

#### Scenario: No cost data
- **WHEN** `RunCostBadge` renders with `costUsd=null`
- **THEN** it shows «—» and never «$0.00»

### Requirement: Cost formatting never collapses a non-zero cost to zero
Cost formatting SHALL preserve enough precision that a non-null, non-zero cost never renders
as «$0.00».

#### Scenario: Sub-cent cost
- **WHEN** a cost of `0.0013` is formatted
- **THEN** the output is «$0.0013» (not «$0.00»)

#### Scenario: Genuine zero
- **WHEN** a cost of `0` (free model) is formatted
- **THEN** the output is «$0.00» (it is data, not "—")

### Requirement: COST column in the PR list
The Pull Requests list SHALL show a COST column rendering `RunCostBadge` (`compact`) for
each PR's `cost_usd`, displaying «—» when null.

#### Scenario: List shows compact badges
- **WHEN** the PR list renders
- **THEN** a COST column appears with a compact cost badge per row, «—» where cost is null

### Requirement: Cost row in the PR-detail verdict panel
The verdict panel SHALL show `RunCostBadge` (`detailed`) for the displayed review's cost and
token flow.

#### Scenario: Verdict panel shows cost row
- **WHEN** the verdict panel renders for a review with a linked run
- **THEN** it shows «$<cost> · <in>→<out>», or «—» when cost is null

### Requirement: Cost in run-trace modal and runs timeline
The run-trace modal SHALL show a COST stat and each completed run in the timeline SHALL show
its cost alongside tokens; both render «—» when null.

#### Scenario: Trace modal COST stat
- **WHEN** the run-trace modal renders `stats.cost_usd`
- **THEN** a COST stat appears (formatted cost, or «—» when null)

#### Scenario: Timeline per-run cost
- **WHEN** a completed run renders in the runs timeline
- **THEN** it shows its cost next to its token count, «—» when null
