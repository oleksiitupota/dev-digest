# Mission — add-run-cost-badge

**Goal:** Show the dollar cost and token usage of every completed review run in the UI —
a compact «$0.012» in the PR-list COST column and a detailed «$0.014 · 8.2K→1.3K» row in the
PR-detail verdict panel — backed by server persistence + GET-route fields, with **zero extra
model calls**.

**Source of truth:** OpenSpec change `openspec/changes/add-run-cost-badge/`
(`proposal.md`, `design.md`, `specs/run-cost/spec.md`, `tasks.md`). Do not restate it here;
this file holds locked decisions + validation contracts.

## Locked decisions (from design.md)
- D1 Per-run cost lives on `agent_runs.cost_usd` (nullable), written once from the existing
  `ReviewOutcome.costUsd`. No second model call, ever.
- D2 PR-list `cost_usd` = the **latest review's linked run** cost (mirrors `score`); NOT a sum.
  *(Open question O1 — confirm at gate.)*
- D3 Verdict cost/tokens = the displayed review's linked run, joined via `reviews.run_id`.
- D4 `null` ⇒ «—»; a real `0` (free model) is data ⇒ «$0.00».
- D5 Magnitude-aware formatting: ≥$0.01 → 3dp; sub-cent → 4dp; never «$0.00» for non-zero.
- D6 One `RunCostBadge`, two variants (`compact`, `detailed`).
- D7 Contracts vendored in 2 copies (server source of truth) — edit both, byte-identical.

## Baseline policy
Run all four suites BEFORE editing and record the result. Never claim "pass" except against
that recorded baseline. Suites: reviewer-core `npm test`; server unit
`pnpm exec vitest run --exclude '**/*.it.test.ts'` (+ `.it.test` when Docker is up); client tests.

## Validation contracts (one per task — the "done/correct" bar)

- **T1 schema+migration:** migration `0010` applies on a fresh DB; `agent_runs.cost_usd` is
  `double precision NULL`; existing rows are `null`; `pnpm db:migrate` is idempotent; typecheck green.
- **T2 run contracts:** `RunStats` & `RunSummary` parse with `cost_usd: number|null` in BOTH
  vendored copies (identical); `server/test/contracts.test.ts` RunTrace fixture includes
  `cost_usd` and passes; server + client typecheck green.
- **T3 list/review contracts:** `PrMeta.cost_usd` and `ReviewRecord.{cost_usd,tokens_in,tokens_out}`
  added in BOTH copies (identical), all nullable; typecheck green; no consumer breaks.
- **T4 persistence:** a completed run row has `cost_usd` = outcome cost (or null); failed/cancelled
  runs have `cost_usd=null`; `RunSummary` & trace `stats` return `cost_usd`; **LLM call count
  unchanged** (assert no new provider calls). Proven by a `*.it.test.ts` or repo unit test.
- **T5 PR-list route:** `GET /repos/:id/pulls` returns `cost_usd` = latest review run cost; `null`
  when no review/run/cost. Integration test asserts both a priced PR and an unreviewed PR.
- **T6 review route:** review/verdict response carries linked-run `cost_usd/tokens_in/tokens_out`;
  null when run absent. Test covers linked and orphaned review.
- **T7 RunCostBadge:** unit tests prove compact→«$0.012», detailed→«$0.014 · 8.2K→1.3K»,
  null→«—», `0.0013`→«$0.0013» (never «$0.00»), `0`→«$0.00». No console errors.
- **T8 PR-list column:** COST column present; renders compact badge per row; «—» for null;
  grid alignment intact; no regression in existing column tests.
- **T9 verdict row:** verdict panel shows detailed badge for a priced review; «—» when null.
- **T10 modal+timeline:** trace modal shows COST stat (re-added i18n); timeline rows show
  «tok · $cost»; «—» for null; updated `RunHistory`/`TraceBody` fixtures pass.
- **T11 e2e:** if a fixture exists, e2e asserts COST column + badge and stays green (no LLM);
  else explicitly noted as skipped (with why).
- **T12 finalize:** all four suites pass against baseline; per-package typecheck green;
  `engineering-insights` appended to touched modules.

## Open questions
- **O1 — RESOLVED (2026-06-18):** PR-list COST = latest-review-run cost (D2). Not a sum.
- **O2** e2e: is there a deterministic fixture covering the PR list / verdict panel? (resolve in T11)

## Gate
APPROVED 2026-06-18 — proceed to Phase 2 (workers + adversarial validation). Commit only with
explicit permission per CLAUDE.md (workers must never run git commit/push/merge/rebase/reset).

## Adversarial validation
Each task → a `code-reviewer` validator prompted to **refute** that it meets its contract
(default FAIL if uncertain), running the actual proof (tests/typecheck/migration). The
"zero extra model calls" invariant (T4) and "null→«—», never «$0.00»" (T7) get explicit refutation attempts.
