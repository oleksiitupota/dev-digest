# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in `server/` (`@devdigest/api`). See the root `CLAUDE.md` for cross-package rules.

Fastify 5 + Drizzle ORM over Postgres (pgvector). Uses **pnpm**.

## Commands

- `pnpm dev` — watch-run the API on :3001 (`tsx watch src/server.ts`)
- `pnpm typecheck` — `tsc --noEmit` (no separate build needed for dev)
- `pnpm db:migrate` / `pnpm db:seed` / `pnpm db:generate` — apply migrations, seed
  demo data, generate a Drizzle migration from schema changes

### Tests — the unit/integration split is manual and load-bearing

`server/package.json` is `skip-worktree` (a local copy diverges from the committed
file), so there are **no `test:unit`/`test:integration` scripts** — invoke vitest
directly, exactly as CI does:

- Unit (hermetic, no Docker): `pnpm exec vitest run --exclude '**/*.it.test.ts'`
- Integration (needs Docker): `pnpm exec vitest run .it.test`
- Both: `pnpm test`
- Single test: `pnpm exec vitest run path/to/file.test.ts -t "name"`

A DB-backed test (one that imports `test/helpers/pg.ts`) **must** use the
`*.it.test.ts` suffix, or it runs in the unit lane without a database. Integration
tests self-skip when Docker is unavailable.

## Conventions

- **Feature modules** (`src/modules/*`) are Fastify plugins wired through a DI
  container; cross-cutting setup is in `src/app.ts` (entrypoint `src/server.ts`).
- **Adapters/ports** (`src/adapters/*`) wrap every external system and each has a
  mock in `src/adapters/mocks.ts` — reach for those instead of real network/keys.
- `src/db/schema/*` is the Drizzle schema; pgvector is enabled by migration `0000`.
  Migrations are not applied on boot.
- `clones/` is runtime data (imported-repo checkouts, git-ignored) — never read or
  test against it as source.

More: `server/README.md`; `src/modules/repo-intel/README.md` for the indexer.
