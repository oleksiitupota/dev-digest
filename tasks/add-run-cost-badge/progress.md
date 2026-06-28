# Progress — add-run-cost-badge

Resume anchor. Status: **COMPLETE — all tasks drained, integrated tree GREEN.** O1 = latest-review-run cost.

| Task | Description | Status | Validated |
|------|-------------|--------|-----------|
| B0 | Test baseline recorded | ✅ done | rc 23 · srv-unit 101 · srv-int 27 · client 21 · 0 pre-existing fails |
| FX | Pre-add cost keys to contracts.test.ts fixtures | ✅ done | validated PASS (Review/findings.ts left untouched) |
| T1 | Schema + migration 0010 (`agent_runs.cost_usd`) | ✅ done | `0010_first_microbe.sql` ADD COLUMN nullable; validated PASS |
| T7 | RunCostBadge component + formatters | ✅ done | `@/components/run-cost-badge`; formatCostUsd edge cases validated |
| T2 | Contracts: RunStats + RunSummary `cost_usd` (×2) | ✅ done | copies identical |
| T3 | Contracts: PrMeta + ReviewRecord cost/tokens (×2) | ✅ done | copies identical |
| T4 | Server persistence (run-executor + run.repo + facade) | ✅ done | NO new model call (verified) |
| T5 | PR-list route cost (pulls/routes.ts) | ✅ done | latest-review-run join, not sum (verified) |
| T6 | Review route cost+tokens (review.repo+helpers+service) | ✅ done | leftJoin agent_runs via reviews.runId |
| T8 | PR-list COST column | ✅ done | GRID/COLUMN_KEYS/cells in sync (7); compact badge |
| T9 | Verdict panel cost row | ✅ done | detailed badge wired via ReviewRunAccordion |
| T10 | Trace modal + timeline cost | ✅ done | COST Stat + per-run cost via formatCostUsd |
| T11 | e2e (conditional) | ✅ done | added `wait --text "Cost"` to spec 02; e2e tsc 0 (full run needs stack) |
| T12 | Re-verify + engineering-insights | ✅ done | final integrated verify GREEN; insights appended (server/client/root/e2e) |

**Final integrated verify (GREEN):** reviewer-core 3/23 · server tsc 0 · server-unit 16/101 · server-int 6/28 · client tsc 0 · client 11/29.

**Adversarial checks passed:** PR-list cost = latest review run (not sum) · zero extra model calls · null→«—» (em dash), 0→«$0.00» everywhere · both vendored contract copies byte-identical · no stale `formatCost`.

**T13 (demo seed) — ✅ done (user-approved follow-up):** `seed.ts` now links PR #482's
latest review to a costed `agent_runs` row (`cost_usd 0.014`, 8200→1300 tok, idempotent;
verified by double-seed against a real DB). Demo PR list now shows `$0.014` for #482 and the
verdict panel shows the detailed badge. e2e spec 02 strengthened to `wait --text "$0.014"`.
Integration test asserts `[0].cost_usd === 0.014`; null path («—») covered client-side by
`formatCostUsd(null)` (the seeded list this test sees is fully costed, so no server null case).

**Commit:** NOT done — user will review the working tree and commit later. Nothing committed.
