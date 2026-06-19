# INSIGHTS — e2e (`@devdigest/e2e`)

Why the e2e suite is shaped this way. Companion to `CLAUDE.md`.

## Determinism by exclusion: the LLM is deliberately out of the loop
This is e2e for an *AI* product, yet specs never invoke the model (no `chat`
command, no key) and use only `--url` / `--text` / `find` locators against
**seeded** data. The suite gates the deterministic shell around the LLM — boot,
navigation, PR list/detail, findings, diff, agents, settings, onboarding — so a
failure means a real regression, not model variance.

## Specs are data, not code
Flows are declarative JSON (`specs/*.flow.json`) interpreted by `run.ts`. That keeps
them reviewable as diffs and low-friction to author; reusable assertion logic lives
in `lib/assert.ts`, not scattered across specs.

## It tests journeys, not quality
Because data is seeded and the model is absent, this suite answers "does the app
work end-to-end," never "are the reviews good." Review quality is the engine suite's
job — don't try to assert finding *content* here.

## 2026-06-18 — assert static chrome, not seeded values (Run Cost Badge)
Adding e2e coverage for a new PR-list column (the COST column): the robust
assertion is the **column header text** (`wait --text "Cost"`), NOT a `$`/value.
The demo seed (`server/src/db/seed.ts`) inserts PR #482's review with `model:
'seed'` and **no linked `agent_runs` row**, and the list derives `cost_usd` via a
leftJoin on `reviews.run_id → agent_runs.cost_usd` — so the seeded cost cell
renders «—» (em dash), never a dollar figure. Asserting `$` would fail against
seeded data. General rule for this suite: assert deterministic page chrome
(headers/labels) over seeded row *values*, which depend on whether a run is linked.
A header assertion is a pure spec edit (deterministic JSON) — no new fixtures or
infra. (Open: the demo never shows a real cost because the seed has no linked run;
if a demo `$` is ever wanted, give the seeded review a real `agent_runs` row with
`cost_usd`.)
