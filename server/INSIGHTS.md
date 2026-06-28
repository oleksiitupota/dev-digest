# INSIGHTS — server (`@devdigest/api`)

Why the backend is shaped this way. Companion to `CLAUDE.md`.

## The DI container + adapter ports *are* the test strategy
Every external system is injected, each with a mock in `src/adapters/mocks.ts`. The
point isn't abstraction for its own sake — it lets unit tests run the real modules
with fake edges (no keys, no Docker). When adding a feature that touches the
outside world, add a port + mock first, or you break the hermetic unit lane.

## The unit/integration split is convention-enforced and fragile
The lanes are chosen by **filename** (`*.it.test.ts`), not by directory or config.
Mis-suffix a DB-backed test and it runs in the unit lane *without a database* — and
can pass for the wrong reason. The split is wired by hand (`--exclude
'**/*.it.test.ts'` vs `.it.test`) because `server/package.json` is `skip-worktree`:
the committed file intentionally diverges from the local copy, so committed
`test:*` scripts can't be trusted — that's why CI invokes `pnpm exec vitest`
directly.

## Migrations-not-on-boot is a safety choice, not a bug
The server refuses to mutate the schema at startup; you migrate explicitly. The
first-run `relation ... does not exist` failure is the system working as intended.
`pnpm db:seed` is idempotent, so re-running it is safe.

## pgvector from migration `0000` signals embeddings are first-class
The schema carries `knowledge` / `eval` / `skills` tables and vector columns from
the very first migration — semantic retrieval is part of the design, not bolted on
later.

## `clones/` is data, not source
Imported repos are checked out under `clones/` (git-ignored). It's runtime state —
never read, lint, or test it as if it were this project's code.

## Codebase Patterns
- 2026-06-18 — A *required* `.nullable()` field on a vendored contract forces EVERY server producer to supply it. Adding `PrMeta.cost_usd` broke `adapters/github/octokit.ts`, `adapters/mocks.ts`, and the `GET /pulls/:id` detail builder until each emitted `cost_usd: null`. Pair a server contract field with all its producers in one change, or `tsc` fails. (evidence: server/src/vendor/shared/contracts/platform.ts, server/src/modules/pulls/routes.ts)
- 2026-06-18 — `modules/reviews/repository.ts` is a facade that DUPLICATES repo-fn signatures (e.g. `completeAgentRun`); changing a signature in `repository/run.repo.ts` (or `review.repo.ts`) requires editing the facade too or the run-executor's call sites won't typecheck. (evidence: server/src/modules/reviews/repository.ts)
- 2026-06-18 — `reviews.run_id` has NO FK to `agent_runs`. Per-run cost/tokens for the verdict panel and the PR-list COST column come from a `leftJoin` of `agent_runs` on `reviews.runId` (null when the run row is gone); the PR-list value is the LATEST review's run cost, not a sum. (evidence: server/src/modules/pulls/routes.ts, server/src/modules/reviews/repository/review.repo.ts)

## Tool & Library Notes
- 2026-06-18 — Per-run cost is already computed upstream: `reviewer-core` returns `ReviewOutcome.costUsd` (OpenRouter `usage.cost`, else injected `PriceBook`/`estimateCost`). Surfacing cost needs ZERO extra model calls — read it off the outcome; never add an LLM call to price a run. (evidence: reviewer-core/src/review/run.ts:216, server/src/platform/container.ts:185)
- 2026-06-18 — `agent_runs.cost_usd` was dropped by migration 0009 and re-added by 0010; the whole cost path was excised by commit d45ab0d, so `git show d45ab0d` is the exact inverse to re-add server-side. (evidence: server/src/db/migrations/0010_first_microbe.sql)
