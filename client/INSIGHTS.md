# INSIGHTS — client (`@devdigest/web`)

Why the UI is shaped this way. Companion to `CLAUDE.md`.

## One data seam: TanStack Query hooks
Components never `fetch`. All server access goes through hooks in `src/lib/hooks/*`
over the typed `src/lib/api.ts`. This is what makes components unit-testable with a
mocked `fetch` (no API/DB), and it centralizes caching + invalidation. Add a new
endpoint as a hook, not an inline call in a component.

## File layout *is* the test strategy
Pages are thin shells; the real UI lives in colocated `app/<route>/_components/`,
each with its own test. The component is the unit under test — so logic worth
testing belongs in a `_component`, not in the page.

## Vendored `ui` and `shared` mirror external sources
`src/vendor/ui` (design system) and `src/vendor/shared` (Zod contracts) are copies.
Editing them is editing a mirror — expect drift with upstream and change
deliberately.

## i18n-first, even for a local tool
All copy goes through `next-intl` (strings under `messages/`). New user-facing text
should be keyed, not hardcoded — the codebase assumes it.

## The UI is deterministic; the AI lives server-side
Findings, diffs, and run traces stream in (SSE, via the hooks); the client renders
LLM output but never calls a model itself. That separation is exactly why the UI
can be e2e-tested without a model key.

## Codebase Patterns
- 2026-06-18 — `VerdictBanner` takes FLATTENED scalar props, not a `review` object. New review-record fields (e.g. `cost_usd`/`tokens_in`/`tokens_out`) must be threaded through its sole caller `ReviewRunAccordion`, or the panel renders a permanent value with no data. (evidence: client/src/app/repos/[repoId]/pulls/[number]/_components/VerdictBanner/VerdictBanner.tsx, .../ReviewRunAccordion/ReviewRunAccordion.tsx)
- 2026-06-18 — Adding a field to a vendored contract never breaks client `tsc` (the client only CONSUMES contracts), but test FIXTURES that construct contract objects DO break and must add the field (hit in RunHistory.test.tsx and RunTraceDrawer.test.tsx). (evidence: client/src/app/repos/[repoId]/pulls/[number]/_components/RunHistory/RunHistory.test.tsx)
- 2026-06-18 — PR-list grid integrity: `pulls/constants.ts` GRID track count must equal `COLUMN_KEYS` length must equal the cells `PRRow` renders — an off-by-one misaligns the entire table. (evidence: client/src/app/repos/[repoId]/pulls/constants.ts)

## Tool & Library Notes
- 2026-06-18 — The single cost formatter is `formatCostUsd` exported from `@/components/run-cost-badge` (the old `helpers.formatCost` was removed by commit d45ab0d — do NOT reintroduce it). Precision rule: `null`→«—» (em dash U+2014), `0`→«$0.00», ≥$0.01→3dp stripped to ≥2dp, sub-cent→4dp — so a non-zero cost never renders «$0.00». Use `RunCostBadge` (variants `compact`/`detailed`) for cost UI. (evidence: client/src/components/run-cost-badge/RunCostBadge.tsx)
