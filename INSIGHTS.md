# INSIGHTS — DevDigest

Why things are built the way they are. Companion to `CLAUDE.md` (which says *what
to do*); this captures the *why* and the non-obvious. Distilled from the code and
docs — orientation, not contract.

## The thesis: make LLM review *trustworthy*, not just possible
Almost every architectural choice exists to constrain an unreliable model:
- The **grounding gate** drops findings whose line citations aren't in the diff and
  recomputes the score from survivors — the model's own score is discarded.
- The **injection guard** treats every byte of repo/PR/diff/skill text as untrusted
  data, so a PR can't talk the reviewer out of flagging a real defect.
- Output is a **Zod-validated `Review`**, not free text.
The interesting engineering here is the guardrails, not the LLM call.

## It's a teaching starter — infra is finished, features are lessons
READMEs reference course lessons (Skills, Blast Radius, Onboarding, Phantom-API,
memory, eval, multi-agent). Expect **stable facades with stubbed bodies**:
`repo-intel` exposes more queries than the starter wires; finding `kind`s like
`lethal_trifecta` / `phantom` / `hook` anticipate scanners not built yet; even
`.gitignore` pre-reserves `agent-runner/dist` for a GitHub Action a later lesson
adds (the dir doesn't exist today). Don't mistake a stub or a reserved path for
dead code — it's a seam for a future lesson.

## "No workspace" is deliberate, and `shared` is vendored on purpose
Four packages with no root `package.json` keeps each independently
installable/buildable/deployable — which matters because the engine is meant to run
standalone too (the reserved `agent-runner` action above). The cost, paid
knowingly: `@devdigest/shared` is **copied** into every package as
`src/vendor/shared` and can drift. Treat `server`'s copy as canonical and propagate
contract changes by hand.

## Everything external is a port, so the whole thing is hermetically testable
LLM, GitHub, git, ast-grep, embedder, etc. sit behind adapters with mocks
(`server/src/adapters/mocks.ts`). That's why the unit and engine suites need no keys
and no network — the seams exist for testing, not just abstraction.

## Local-first is a positioning choice
The only outbound calls are GitHub (PR data) and the LLM (via OpenRouter); Postgres
is Dockerized and everything else runs on your machine. Secrets never enter
`AppConfig` — they live in `~/.devdigest/secrets.json` (mode 0600) so config stays
safe to log and serialize.

## Review context is precomputed
`repo-intel` indexes on clone/fetch into Postgres (pgvector); at review time it's
read-only. Enriching a prompt with repo structure therefore costs no analysis — the
expensive work is amortized to import time.
