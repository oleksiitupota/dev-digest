# Tasks — Add Run Cost Badge

Ordered by data flow: schema → contracts → server persistence/reads → client. Tasks with no
dependency between them can run in parallel. IDs match the mission task list & validation
contracts in `tasks/add-run-cost-badge/mission.md`.

## 0. Baseline (do first, do not skip)
- [ ] Establish the test baseline BEFORE any edit: `reviewer-core` (`npm test`), `server`
  unit (`pnpm exec vitest run --exclude '**/*.it.test.ts'`) and integration if Docker is up
  (`pnpm exec vitest run .it.test`), and the client test suite. Record pass/fail so later
  "all pass" claims are measured against reality, not assumed.

## 1. Server — schema & migration
- [ ] T1. Re-add `costUsd: doublePrecision('cost_usd')` to `agent_runs` in
  `server/src/db/schema/runs.ts`. Run `pnpm db:generate` to emit migration `0010_*.sql`
  (`ADD COLUMN "cost_usd" double precision`) + drizzle meta snapshot. Apply with
  `pnpm db:migrate`.

## 2. Shared contracts (both vendored copies, byte-identical)
- [ ] T2. `contracts/trace.ts`: add `cost_usd: z.number().nullable()` to **RunStats** and
  **RunSummary** (server + client copies). Update `server/test/contracts.test.ts` RunTrace
  fixture to include `cost_usd`.
- [ ] T3. `contracts/platform.ts`: add `cost_usd: z.number().nullable()` to **PrMeta**.
  `contracts/review-api.ts`: add `cost_usd`, `tokens_in`, `tokens_out` (all nullable) to
  **ReviewRecord** (server + client copies).

## 3. Server — persistence & GET routes
- [ ] T4. `run-executor.ts` + `repository/run.repo.ts`: destructure `costUsd` from the review
  outcome, add it to the `completeAgentRun` values + insert, write it into the trace `stats`,
  and persist `null` on the failed/cancelled paths. Re-map `cost_usd` in `listRunsForPull`.
  (depends: T1, T2)
- [ ] T5. `modules/pulls/routes.ts`: extend the `latestReviewByPr` query to join the latest
  review's `runId → agent_runs.cost_usd`; populate `PrMeta.cost_usd` (null when no
  review/run/cost). (depends: T1, T3)
- [ ] T6. `modules/reviews/repository/review.repo.ts`: left-join `agent_runs` via
  `reviews.run_id`; populate `ReviewRecord.cost_usd/tokens_in/tokens_out` (nullable).
  (depends: T1, T3)

## 4. Client — component & surfaces
- [ ] T7. Create `RunCostBadge` (compact + detailed variants) on the `Badge` primitive, plus a
  `formatCostUsd` helper (magnitude-aware; null → «—»; never «$0.00» for non-zero) and token
  formatting for the detailed variant. Unit-test formatter + both variants incl. null.
  (depends: T2, T3)
- [ ] T8. PR list COST column: add the column to `constants.ts` (GRID + COLUMN_KEYS), header in
  `pulls/page.tsx`, and a `RunCostBadge variant="compact"` cell in `PRRow.tsx` reading
  `pr.cost_usd`; i18n label in `prReview.json`. (depends: T5, T7)
- [ ] T9. Verdict panel: add a `RunCostBadge variant="detailed"` row to `VerdictBanner.tsx`
  reading the review's `cost_usd/tokens_in/tokens_out`. (depends: T6, T7)
- [ ] T10. Re-wire run-trace modal + timeline: COST `Stat` in `TraceBody.tsx` (re-add
  `trace.stat.cost` i18n) and per-run cost in `RunHistory.tsx`, both via the badge/formatter
  reading `cost_usd`; update `RunHistory`/`TraceBody` fixtures. (depends: T2, T7)

## 5. Verify & finalize
- [ ] T11. e2e: if a deterministic fixture covers the PR list / verdict panel, assert the COST
  column + badge («—» for null). Skip if no such fixture. (depends: T8, T9, T10)
- [ ] T12. Full re-verify against baseline (all four suites) + typecheck per package; then run
  `engineering-insights` to append lessons to touched modules' `INSIGHTS.md`.
