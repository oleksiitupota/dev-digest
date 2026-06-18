---
name: engineering-insights
description: Captures non-obvious engineering lessons into the touched module's INSIGHTS.md (client / server / reviewer-core / e2e / root) as a dated, append-only, 7-section log. Use when discovering a convention, gotcha, recurring error and its fix, dead end, or open question while working — and during end-of-session wrap-up — so the next session in that module starts already knowing it.
---

# Engineering Insights

When you learn something non-obvious, append it to the `INSIGHTS.md` of the module you worked in (`client/`, `server/`, `reviewer-core/`, `e2e/`); use root `INSIGHTS.md` for cross-package lessons and for `repo-intel` use `server/`.

- **Append-only** — never edit or delete an entry; supersede a wrong one with a new dated entry.
- **Right section** — file under: What Works · What Doesn't Work · Codebase Patterns · Tool & Library Notes · Recurring Errors & Fixes · Session Notes · Open Questions. Create the heading if absent.
- **Format** — `- YYYY-MM-DD — <lesson> (evidence: path/file.ts:line)`
- **Actionable cold** — an entry must tell a future agent what to do or avoid without re-investigating. *If it'd be obvious to anyone reading the code, don't write it.* Hold off rather than log noise.
- **Triggers** — capture the moment you hit a non-obvious fact; and do a wrap-up pass before the session ends.
