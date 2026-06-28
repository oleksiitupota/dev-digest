# Homework L02 — Conventions Extractor + API Contract Reviewer

Checklist for demo video, PR, and local verification.

## Prerequisites

```bash
./scripts/dev.sh
# or: cd server && pnpm db:migrate && pnpm db:seed
```

After seed you should have:

- Agent **API Contract Reviewer** with 4 linked skills
- Skills: `breaking-change`, `response-schema`, `semver-discipline`, `deprecation-policy`

Re-seed refreshes skill bodies from `docs/homework-skills/*.md`.

## Part A — Conventions Extractor

1. Add **dev-digest** as a repo (or use existing clone) and wait for **Indexed**.
2. Open **Skills Lab → Conventions** (`/repos/<repoId>/conventions`).
3. Click **Run extraction** (uses Settings → Feature Models → Conventions model).
4. Review candidates — **Accept** useful ones, **Reject** noise.
5. **Create skill** from accepted conventions → saves to Skills.
6. **Agents → API Contract Reviewer** (or General) → **Skills** tab → link `dev-digest-conventions`.

Evidence links open GitHub at `default_branch` + file:line.

## Part B — API Contract Reviewer experiment

Target diff: **`feat/run-cost-badge`** vs `main` — adds `cost_usd`, `tokens_in`, `tokens_out` to shared contracts (`PrMeta`, `ReviewRecord`, trace).

### Option 1 — Review existing branch PR on GitHub

Import/checkout PR from `feat/run-cost-badge` into DevDigest and run reviews.

### Option 2 — Compare agents on the same PR

1. Open a PR that touches `server/src/vendor/shared/contracts/*`.
2. Run **General Reviewer** (no API skills) — note verdict/findings.
3. Run **API Contract Reviewer** (with 4 skills) — should flag response-schema / semver notes on new public fields.

### Option 3 — Stronger breaking change (optional PR)

Rename `cost_usd` → `run_cost_usd` in `PrMeta` on a branch → API Contract Reviewer should CRITICAL; General may miss.

## Import skill from URL (homework extra)

After pushing your branch:

```
https://raw.githubusercontent.com/<you>/dev-digest/<branch>/docs/homework-skills/deprecation-policy.md
```

Skills → Add Skill → From URL → paste URL → vet → enable → link to agent.

## Demo video script (~8 min)

1. Conventions: extract → accept 2–3 → create skill → link to agent (2 min)
2. API experiment: same PR, General vs API Contract Reviewer side-by-side (3 min)
3. Show trace: skills section in prompt assembly (1 min)
4. Show GitHub evidence link from conventions (30 s)

## PR description template

- Summary: conventions module, skills module, review pipeline skills wiring
- Test plan: migration, extract, create skill, agent skills tab, API reviewer seed
- Quality report: N candidates, X% grounded, examples of good vs noisy conventions
