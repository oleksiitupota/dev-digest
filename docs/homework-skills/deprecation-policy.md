# deprecation-policy

Prefer **explicit deprecation** over silent removal of public API surfaces.

## Good
```typescript
/** @deprecated Use run_cost_usd — removed in v2.0 */
cost_usd: z.number().nullable(),
```
- Field kept in schema, documented, with removal timeline.
- Route returns both old and new field during transition period.

## Bad
- Delete `cost_usd` from `PrMeta` with no `@deprecated`, no changelog, no dual-field period.
- Remove endpoint with no redirect or versioned replacement.
- Change behavior of existing field without renaming (clients can't detect the shift).

## Review instruction
When the diff removes or narrows a public field/route, check for deprecation markers,
migration notes, or parallel support. Silent removal of a field present in shared
contracts is at least WARNING; if consumers break immediately, CRITICAL.
