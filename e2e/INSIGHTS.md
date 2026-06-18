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
