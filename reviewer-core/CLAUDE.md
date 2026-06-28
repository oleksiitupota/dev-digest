# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in `reviewer-core/` (`@devdigest/reviewer-core`). See the root `CLAUDE.md` for cross-package rules.

The pure review engine: diff → prompt → LLM → grounded findings. Uses **npm**.

## Commands

- `npm test` — vitest, fully hermetic (a stubbed `LLMProvider`; no keys, no
  network). Single test: `npx vitest run path/to/file.test.ts -t "name"`.
- `npm run typecheck` — `tsc --noEmit`; this doubles as the build. The package
  ships as source and is consumed via `../reviewer-core/src`, so a type error here
  breaks the server too.

## Invariants — do not break these

- **Pure / no I/O.** The engine does no network, FS, or DB access. The
  `LLMProvider` is injected into `reviewPullRequest({ llm, ... })`
  (`src/review/run.ts`). Keep it deterministic and testable with a stub.
- **Grounding gate** (`src/grounding.ts`): keep a finding only if its line range
  intersects a real diff hunk (full-file kinds — `secret_leak`, `lethal_trifecta`,
  `phantom`, `hook` — need only the file present). **Recompute the score from
  survivors**; never trust the model's self-reported score. Report dropped findings.
- **Untrusted input** (`src/prompt.ts`): diff, PR description, repo map, skills, and
  code are wrapped as `<untrusted>` data, and the shared injection guard is appended
  to every system prompt. Never pass external text as instructions.
- **Mode selection** (`src/review/run.ts`): `auto` uses map-reduce (one LLM call per
  file, then merge) only for diffs that are both large and multi-file; otherwise
  single-pass. Emit progress via `onEvent`.

More: `reviewer-core/README.md`.
