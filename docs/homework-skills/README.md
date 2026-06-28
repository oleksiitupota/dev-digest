# Homework API Contract skills

Markdown skill bodies for the **API Contract Reviewer** agent. Loaded by `pnpm db:seed` into the `skills` table.

| Skill | Focus |
|-------|--------|
| `breaking-change.md` | Removed/renamed public fields and routes |
| `response-schema.md` | DTO shape, types, nullability |
| `semver-discipline.md` | Major bump when contracts break |
| `deprecation-policy.md` | Deprecate before delete |

## Import from URL (homework)

After pushing your branch, import via Skills → From URL:

```
https://raw.githubusercontent.com/<owner>/dev-digest/<branch>/docs/homework-skills/deprecation-policy.md
```

Use a **different name** (e.g. `deprecation-policy-url`) if the seeded copy already exists.
