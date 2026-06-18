# Design — `engineering-insights` skill

**Date:** 2026-06-18
**Status:** Approved (design phase)
**Author:** Oleksii Tupota (with Claude)

## Purpose

A project skill that captures **non-obvious engineering lessons** into the
`INSIGHTS.md` of whichever module the work touched, as a **dated, append-only,
seven-section log**. The next session working in that module reads its own
lessons and starts already knowing them — institutional knowledge that lives in
the repo, not in a context window that evaporates at session end.

This is the **first skill of the course**, written immediately after `CLAUDE.md`
so every later lab accumulates lessons. It is deliberately **lean** (YAML
frontmatter + ~6 lines of instruction) and explained live.

## Decisions (and why)

| # | Decision | Rationale |
|---|----------|-----------|
| 1 | **Append into the existing per-module `INSIGHTS.md`** (not a separate `LEARNINGS.md`). | `INSIGHTS.md` already exists at root + each package (commit `277e35a`). User directive: "call it insights." The existing curated prose becomes the file's intro and the quality benchmark. |
| 2 | **Targets: root + `client/` + `server/` + `reviewer-core/` + `e2e/`** (the 5 files that already exist). `repo-intel` work → `server/INSIGHTS.md`. | The slide's `apps/*` / `packages/repo-intel` are generic; the real repo has no such prefixes and `repo-intel` is a module *inside* `server` (`src/modules/repo-intel`). |
| 3 | **No bulk migration.** Sections are created **lazily** on first write beneath the existing prose. | Avoids rewriting 5 carefully-written essays; keeps scope tight; append-only stays literal. |
| 4 | **Trigger model A — skill-only, dual-trigger.** Auto-activates via `description` on discovery + a wrap-up pass at session end; also invokable as `/engineering-insights`. | Matches the course arc: L01 ships the skill and shows auto-trigger is imperfect → L06 adds a Stop-hook for reliability. No infra in lesson one. |
| 5 | **Close the loop with 2 lines in root `CLAUDE.md`** (read half + capture half). Forcing-function line deferred. | The skill only *writes*; without a *read* instruction the log is a diary nobody opens and nothing compounds. 2 lines, minimal noise. |

## The artifact

Location: `.claude/skills/engineering-insights/SKILL.md` (alongside the 10
existing project skills; auto-symlinked to `.cursor/skills/`).

```markdown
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
```

## File shape (per module)

```
# INSIGHTS — <module>
<existing curated prose — kept as-is, the "why">

## What Works
## What Doesn't Work
## Codebase Patterns
## Tool & Library Notes
## Recurring Errors & Fixes
## Session Notes          ← dated per-session summaries
## Open Questions
```

Headings appear only once they first receive an entry (lazy creation).

## Entry quality bar

Every entry must be **actionable cold** and pass the **anti-banality test**.
Real, repo-grounded examples (these double as seed entries):

- ❌ "be careful with tests"
  ✅ `2026-06-18 — A DB-backed test must use the *.it.test.ts suffix or it runs in the unit lane with no database and can pass for the wrong reason (evidence: server/CLAUDE.md)`
- ❌ "watch out for shared types"
  ✅ `2026-06-18 — @devdigest/shared is vendored (copied into each package as src/vendor/shared); a contract change must be propagated to every copy — server is source of truth (evidence: CLAUDE.md)`

## Closing the loop — root `CLAUDE.md`

Add a short section:

```markdown
## Engineering insights (read + capture loop)

- **Before working in a module, read its `INSIGHTS.md`** (root for cross-package
  work); treat it as high-confidence guidance unless told otherwise.
- **At end of session, run `engineering-insights`** to append what you learned to
  the touched module's `INSIGHTS.md`. Do not skip this.
```

## Out of scope (deliberately deferred)

- **Stop-hook for reliable auto-capture** — this is the L06 lesson; its whole
  point is to fix the unreliability L01 exposes.
- **Forcing-function read line** ("summarize top 3 relevant points").
- **Bulk migration** of existing prose into the 7 sections.
- **Automated pruning / 200-entry split** — manual, periodic, per the research.

## Course arc

L01 (this task): write the skill, observe that auto-trigger fires imperfectly →
L06: a Stop-hook makes capture automatic and dependable — *"if it requires a human
trigger, it won't happen consistently enough to be useful."*
