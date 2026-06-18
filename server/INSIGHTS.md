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
