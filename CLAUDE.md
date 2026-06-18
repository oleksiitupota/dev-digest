# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

DevDigest is a local-first AI pull-request reviewer (and a teaching starter: the
infrastructure is complete; many features are course lessons built on stable
facades). It clones a repo, indexes it, imports PRs from GitHub, and on **Review**
asks an LLM for structured, severity-scored findings — each one mechanically
verified against the diff. The only outbound calls are to GitHub and the LLM
(via OpenRouter).

## Repository layout (read first — this is NOT a workspace)

Four **independent** packages. There is **no root `package.json`** and **no
workspace**: install and run commands *inside each package*, and the package
manager differs per package.

| Dir              | Package                    | PM       | Role |
|------------------|----------------------------|----------|------|
| `server/`        | `@devdigest/api`           | **pnpm** | Fastify 5 API · Drizzle · Postgres/pgvector (:3001) |
| `client/`        | `@devdigest/web`           | **pnpm** | Next.js 15 studio (:3000) |
| `reviewer-core/` | `@devdigest/reviewer-core` | **npm**  | Pure review engine: diff → LLM → grounded findings |
| `e2e/`           | `@devdigest/e2e`           | **npm**  | Deterministic browser e2e (no LLM) |

- `@devdigest/shared` (Zod contracts) is **vendored** — physically copied into
  each package as `src/vendor/shared`, not imported as a dependency. A contract
  change must be propagated to every copy; treat `server` as the source of truth.
- `server` type-checks against `../reviewer-core/src` directly (a path alias, not
  a built artifact), so reviewer-core changes can break the server build/tests.

## Navigating the code

A **ckb** SCIP index is maintained for this repo. Prefer ckb's MCP tools over
`grep`/`find` for code analysis — they are semantic and far cheaper on context:
`searchSymbols` (find symbols), `understand` / `explainSymbol` (a function or
type), `findReferences` (callers), `explore` (a file or directory). Fall back to
`grep` only for non-code text or when ckb returns no match.

## Engineering insights (read + capture loop)

- **Before working in a module, read its `INSIGHTS.md`** (root for cross-package
  work); treat it as high-confidence guidance unless told otherwise.
- **At end of session, run `engineering-insights`** to append what you learned to
  the touched module's `INSIGHTS.md`. Do not skip this.

## Running it

- **Full stack from zero:** `./scripts/dev.sh` — starts Dockerized Postgres,
  writes `.env` files, installs deps, runs migrations, and launches the API
  (:3001) and web (:3000). Requires **Node ≥ 22** and Docker.
- **The server process does NOT migrate on boot.** If you start the server
  directly (not via `dev.sh`), run `cd server && pnpm db:migrate` first or you'll
  hit `relation ... does not exist`. `pnpm db:seed` loads idempotent demo data.

Per-package commands and conventions live in each package's `CLAUDE.md`.

## Architecture (the cross-package flow)

add repo → server clones it → `repo-intel` indexes it (symbols, import graph,
PageRank/hotness, a compact "repo map"; stored in Postgres) → import PRs →
**Review** → server gathers diff + repo map + callers-of-changed-symbols →
`reviewer-core.reviewPullRequest()` assembles a prompt, calls the LLM, reduces,
runs the grounding gate → server persists findings and streams progress over SSE
→ client renders them.

- **Server = Fastify feature modules (`src/modules/*`) on a DI container.** Every
  external system (LLM, GitHub, git, ast-grep, embedder, code index, dep graph,
  tokenizer, secrets) is an **adapter/port** with a mock — see `server/src/adapters/`.
- **`repo-intel` is read-only at review time**; indexing happens on clone/fetch, so
  adding repo context to a review costs no analysis.

## Invariants that hold across the product

These live in `reviewer-core` but constrain anything that produces or persists
findings — do not weaken them:

- **Grounding gate** (`reviewer-core/src/grounding.ts`): a finding is kept only if
  it cites a line present in the diff (full-file scanner kinds need only the file
  present). The review **score is recomputed from surviving findings** — the
  model's self-reported score is ignored. Dropped findings are reported, never
  dropped silently.
- **Prompt-injection guard** (`reviewer-core/src/prompt.ts`): all repo/PR/diff/
  skill text is **untrusted data**, wrapped in `<untrusted>` blocks, with a shared
  guard appended to every system prompt. Never splice external text in as
  instructions.
- **Secrets are not config.** API keys and `GITHUB_TOKEN` come from a
  `SecretsProvider` (`~/.devdigest/secrets.json`, mode `0600`, or env), never from
  `AppConfig`.

## Testing & CI

- DB-backed tests use the **`*.it.test.ts`** suffix and need Docker (testcontainers
  Postgres); everything else is hermetic via `server/src/adapters/mocks.ts`.
- CI is **path-filtered per package** (5 workflows in `.github/workflows/`).
  Cross-package type aliases are encoded in each workflow's `paths:` (e.g.
  `reviewer-core/**` also triggers the server suite). Strategy in `TESTING.md`.

More: `README.md` (overview), `TESTING.md` (test strategy), each package's `README.md`.
