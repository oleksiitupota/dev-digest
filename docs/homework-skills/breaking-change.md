# breaking-change

Flag changes that break existing API consumers — clients, other packages, or CI
that depend on the current contract.

## Good (non-breaking)
- Add optional field `cost_usd: z.number().nullable()` to `PrMeta` — old clients ignore it.
- Add new route `GET /skills` — existing routes unchanged.
- Deprecate field but keep it populated for one release cycle.

## Bad (breaking — report CRITICAL)
- Rename `cost_usd` → `run_cost_usd` in a shared Zod contract without migration.
- Remove `tokens_in` from `ReviewRecord` response.
- Change route `GET /pulls/:id` → `GET /pull-requests/:id`.
- Make optional body field required in a public POST handler.

## Review instruction
When the diff changes `vendor/shared/contracts/*` or route response shapes, check
whether existing callers would fail. Cite the exact field or path and classify as
CRITICAL if consumers cannot adapt without code changes.
