# semver-discipline

API contract breaks should signal a **major** semantic version bump for consumers.

## Good
- Breaking rename shipped with major version note in PR description + changelog.
- New major-only route prefix `/v2/...` while `/v1` unchanged.
- Patch release: bug fix with identical response schema.

## Bad
- Removing `cost_usd` from `PrMeta` in a patch release ("just a small UI fix").
- Renaming shared contract fields without major bump or deprecation window.
- Changing JSON field meaning (e.g. `cost_usd` now in cents instead of dollars)
  without version or migration — same field name, different semantics.

## Review instruction
When the diff changes shared contracts or public routes, ask: "Would this require
a MAJOR bump for API consumers?" If yes and the PR treats it as a minor/internal
change, report WARNING (missing semver discipline) or CRITICAL (if consumers break
silently).
