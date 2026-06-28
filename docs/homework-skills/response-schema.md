# response-schema

Flag changes to the **shape** of API responses and persisted transport DTOs.

## Good
```typescript
// Adding nullable cost fields — backward compatible
cost_usd: z.number().nullable(),
tokens_in: z.number().int().nullable(),
```
Clients that don't read these fields keep working.

## Bad
```typescript
// Renamed field — breaks clients parsing `cost_usd`
run_cost_usd: z.number().nullable(),  // was cost_usd

// Required → optional flip can break strict clients expecting the field
score: z.number().int().nullish(),     // was required int

// Wrong nullability — clients expecting number get null
cost_usd: z.number(),                  // was nullable, now rejects null
```

## Review instruction
Compare old vs new Zod/TypeScript shapes in the diff. Report WARNING or CRITICAL
when field names, types, nullability, or array element shapes change on types
returned by HTTP routes or listed in shared contracts.
