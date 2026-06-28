# DevDigest agents

Subagent definitions for the **planner → implementer** coding flow (and specialized reviewers). Each file is Markdown with YAML frontmatter (`name`, `description`, `tools`, `model`, optional `readonly` / `write_paths`).

## Pipeline

```mermaid
flowchart LR
  R[researcher] --> P[planner]
  P --> I[implementer]
  I --> AR[architecture-reviewer]
  I --> TW[test-writer]
  AR --> PV[plan-verifier]
  TW --> PV
  I --> DW[doc-writer]
```

Fixed pipeline — not a dynamic workflow engine. Read-only agents must not write files.

## Agents

| Agent | Access | Model | Role |
|-------|--------|-------|------|
| [researcher](./researcher.md) | read-only | Sonnet | Codebase or web research; structured tables; interview mode |
| [planner](./planner.md) | read-only | Sonnet | Development Plan; INSIGHTS + skills at plan time |
| [implementer](./implementer.md) | write | Sonnet | Code; module INSIGHTS; backend/UI skills |
| [brainstorm](./brainstorm.md) | read-only | inherit | Options before planning |
| [test-writer](./test-writer.md) | tests only | Sonnet | vitest / RTL / `*.it.test.ts` |
| [architecture-reviewer](./architecture-reviewer.md) | read-only | Sonnet | Module boundaries, adapters, reviewer-core purity |
| [security-reviewer](./security-reviewer.md) | read-only | inherit | Security findings + severity |
| [plan-verifier](./plan-verifier.md) | read-only | Sonnet | Plan requirements vs diff evidence |
| [doc-writer](./doc-writer.md) | `docs/**` | Sonnet | Feature docs, mermaid |

## Practices applied

These agents combine ideas from:

| Practice | Source | Where applied |
|----------|--------|-------------|
| **Planner / executor split** | Anthropic — [Building effective agents](https://docs.anthropic.com/en/docs/build-with-claude/agentic-patterns) | planner (read-only) vs implementer (write) |
| **Specialized subagents** | Cursor — subagents with isolated context | researcher, reviewers, test-writer |
| **Skills as domain playbooks** | Cursor Skills + this repo's `.claude/skills/` | planner lists skills; implementer applies by area |
| **INSIGHTS.md loop** | DevDigest `engineering-insights` skill | planner reads up front; implementer reads per module |
| **Structured researcher output** | Internal lesson + table-driven reports | researcher codebase vs web formats |
| **Interview mode** | Human-in-the-loop clarification | researcher asks before searching when vague |
| **Read-only enforcement** | YAML `readonly: true` + tool allowlists | planner, researcher, reviewers |
| **Cheap vs capable LLM cascade** | DevDigest model tiering | Intent Layer lab (flash classifier + review model) |
| **Requirement traceability** | QA / acceptance testing | plan-verifier coverage table |

## Skills map (implementer)

- **Backend:** `fastify-best-practices`, `drizzle-orm-patterns`, `postgresql-table-design`, `zod`, `security`
- **Client:** `next-best-practices`, `react-best-practices`
- **Tests:** `react-testing-library`, `TESTING.md`
- **Docs:** `mermaid-diagram`

## Usage

In Claude Code / Cursor, invoke by name, e.g.:

```
Use the planner agent to write a Development Plan for Intent Layer.
```

Researcher first when you need repo or web context:

```
Use researcher (web) for agent prompt best practices, then planner for the plan.
```

## Intent Layer (example feature)

Built with this harness: cheap `review_intent` model → persist → inject into review prompt → UI card. See server `modules/intent/` and client `IntentCard`.
