# OpenSpec — DevDigest

Spec-driven change tracking for DevDigest (local-first AI PR reviewer).

## Conventions

- One change = one folder under `openspec/changes/<change-id>/` with:
  - `proposal.md` — Why / What Changes / Impact
  - `design.md` — technical decisions & trade-offs (optional but used here)
  - `tasks.md` — ordered, checkable implementation checklist
  - `specs/<capability>/spec.md` — requirement deltas (`## ADDED|MODIFIED|REMOVED Requirements`)
- A **capability** is a behavioural area of the product (e.g. `run-cost`).
- Requirements use `SHALL`; each requirement has at least one `#### Scenario:`.
- When a change ships, its deltas are folded into `openspec/specs/<capability>/spec.md`
  (the living truth) and the change folder is archived.

## Project facts that constrain changes

- Four independent packages, **no workspace**: `server/` (pnpm), `client/` (pnpm),
  `reviewer-core/` (npm), `e2e/` (npm). See root `CLAUDE.md`.
- `@devdigest/shared` (Zod contracts) is **vendored** — physically copied into each
  package as `src/vendor/shared`. A contract change must be propagated to every copy;
  `server` is the source of truth.
- Migrations are **not** applied on boot: `cd server && pnpm db:migrate`.
- Invariants in `reviewer-core` (grounding gate, prompt-injection guard, secrets-not-config)
  must not be weakened.
