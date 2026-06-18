# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in `e2e/` (`@devdigest/e2e`). See the root `CLAUDE.md` for cross-package rules.

Deterministic browser end-to-end flows over the main user journeys. Uses **npm**.
No LLM is involved.

## Commands

- `npm test` — run the flows (`tsx run.ts`); requires a running stack and the
  `agent-browser` CLI (`npm i -g agent-browser && agent-browser install`).
- `npm run e2e:hermetic` — `../scripts/e2e.sh`, which brings up the full seeded
  stack and runs the flows from scratch.
- `npm run typecheck`

## Conventions

- Specs are **deterministic batch JSON** in `specs/*.flow.json` (boot, repo→PR
  detail, agents, findings, diff, onboarding, settings). Use only `--url` /
  `--text` / `find` locators — **never the AI `chat` command**, and never a model
  key.
- Assertions/helpers live in `lib/assert.ts`; browser config in `agent-browser.json`.

More: `e2e/README.md`.
