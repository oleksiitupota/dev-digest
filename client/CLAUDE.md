# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in `client/` (`@devdigest/web`). See the root `CLAUDE.md` for cross-package rules.

Next.js 15 (App Router) + React 19. Uses **pnpm**.

## Commands

- `pnpm dev` — dev server on :3000
- `pnpm build` / `pnpm start`
- `pnpm typecheck` — `tsc --noEmit`
- `pnpm test` — vitest (jsdom). Single test: `pnpm exec vitest run path/to/file.test.tsx -t "name"`

## Conventions

- **Data access goes through TanStack Query hooks** in `src/lib/hooks/*`
  (`reviews`, `agents`, `repo-intel`, `core`, `trace`), which call the typed client
  in `src/lib/api.ts`. Don't `fetch` from components directly. Providers are set up
  in `src/lib/providers.tsx`.
- **Pages are thin.** Route UI lives in colocated `app/<route>/_components/`, each
  component with its own test (routes: `repos`, `repos/[repoId]`, `agents`,
  `agents/[id]`, `settings/[section]`, `onboarding`).
- `src/vendor/ui` (design system) and `src/vendor/shared` (Zod contracts) are
  **vendored** — edit deliberately; they mirror sources outside this package.
- i18n via `next-intl` (`src/i18n`, strings under `messages/`).
- In tests, `fetch` is mocked — no API, DB, or real browser.

More: `client/README.md`.
