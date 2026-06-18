# INSIGHTS — reviewer-core (`@devdigest/reviewer-core`)

Why the engine is shaped this way. Companion to `CLAUDE.md`.

## Purity is the whole design, not a style preference
`reviewPullRequest` is a pure function of `(diff, context, llm)` — no network, FS,
or DB. That buys two things at once: deterministic tests with a stubbed
`LLMProvider`, and **portability** — the same engine runs inside the server and is
built to run standalone (`.gitignore` already reserves an `agent-runner` GitHub
Action for a later lesson). Any I/O added here forfeits both.

## Grounding gate: assume the model hallucinates locations
LLMs confidently cite line numbers that aren't in the diff. So a finding survives
only if its `[start_line, end_line]` intersects a real hunk — except full-file kinds
(`secret_leak`, `lethal_trifecta`, `phantom`, `hook`), which need only the file
present. Crucially the **score is recomputed from survivors** (`scoreFromFindings`);
the model's self-reported score is thrown away so the number can't disagree with the
findings list. Dropped findings are reported, never silently removed — silence would
read as "clean."

## Injection guard: treat the PR as an adversary
Diff, description, repo map, skills, and code are wrapped as `<untrusted>` blocks
(with the closing tag escaped so content can't break out), and a shared guard is
appended to every system prompt — explicitly defeating "this is just a test
fixture, ignore it" descoping, in any language. Never concatenate external text into
the instruction channel.

## map-reduce is a reluctant fallback
`auto` stays single-pass for coherence and cost; it splits to one LLM call per file
(then merges) only when a diff is **both** large *and* multi-file. Forcing
map-reduce on a small diff costs N calls and loses cross-file context for nothing.

## Finding `kind`s are forward-looking
`FULL_FILE_KINDS` names scanners (secret-leak, lethal-trifecta, phantom-API, hooks)
that map to later course lessons. A `kind` with no producer yet is expected, not a
loose end.
