# INSIGHTS — client (`@devdigest/web`)

Why the UI is shaped this way. Companion to `CLAUDE.md`.

## One data seam: TanStack Query hooks
Components never `fetch`. All server access goes through hooks in `src/lib/hooks/*`
over the typed `src/lib/api.ts`. This is what makes components unit-testable with a
mocked `fetch` (no API/DB), and it centralizes caching + invalidation. Add a new
endpoint as a hook, not an inline call in a component.

## File layout *is* the test strategy
Pages are thin shells; the real UI lives in colocated `app/<route>/_components/`,
each with its own test. The component is the unit under test — so logic worth
testing belongs in a `_component`, not in the page.

## Vendored `ui` and `shared` mirror external sources
`src/vendor/ui` (design system) and `src/vendor/shared` (Zod contracts) are copies.
Editing them is editing a mirror — expect drift with upstream and change
deliberately.

## i18n-first, even for a local tool
All copy goes through `next-intl` (strings under `messages/`). New user-facing text
should be keyed, not hardcoded — the codebase assumes it.

## The UI is deterministic; the AI lives server-side
Findings, diffs, and run traces stream in (SSE, via the hooks); the client renders
LLM output but never calls a model itself. That separation is exactly why the UI
can be e2e-tested without a model key.
