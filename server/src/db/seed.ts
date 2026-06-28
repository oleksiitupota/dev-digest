import 'dotenv/config';
import { createDb, type Db } from './client.js';
import * as t from './schema.js';
import { eq, and, desc } from 'drizzle-orm';
import {
  GENERAL_REVIEWER_PROMPT,
  SECURITY_REVIEWER_PROMPT,
  PERFORMANCE_REVIEWER_PROMPT,
  API_CONTRACT_REVIEWER_PROMPT,
} from './seed-prompts.js';
import {
  API_CONTRACT_AGENT_NAME,
  API_CONTRACT_SKILLS,
} from './seed-skills.js';

/** Default provider/model for the built-in reviewer agents. */
const DEFAULT_PROVIDER = 'openrouter' as const;
const DEFAULT_MODEL = 'deepseek/deepseek-v4-flash';

/**
 * Seed the starter's demo data. Idempotent: re-running upserts the default
 * workspace/user and the demo fixtures.
 *
 * Seeds: default workspace + system user + membership, default settings,
 * demo repo (acme/payments-api), PR #482 with files/commits, a sample review
 * with a few findings, and the three built-in agents (General + Security +
 * Performance), all on the default openrouter/deepseek-v4-flash provider+model.
 *
 * Course lessons populate the other tables (skills, conventions, memory, eval,
 * …) once their features are built — they start empty here.
 */

export const DEFAULT_WORKSPACE_NAME = 'default';
export const SYSTEM_USER_EMAIL = 'you@local';

export async function seed(db: Db): Promise<{ workspaceId: string; userId: string }> {
  // ---- workspace + user (no-auth defaults) ----
  let [ws] = await db
    .select()
    .from(t.workspaces)
    .where(eq(t.workspaces.name, DEFAULT_WORKSPACE_NAME));
  if (!ws) {
    [ws] = await db
      .insert(t.workspaces)
      .values({ name: DEFAULT_WORKSPACE_NAME })
      .returning();
  }
  const workspaceId = ws!.id;

  let [user] = await db.select().from(t.users).where(eq(t.users.email, SYSTEM_USER_EMAIL));
  if (!user) {
    [user] = await db
      .insert(t.users)
      .values({ email: SYSTEM_USER_EMAIL, name: 'You' })
      .returning();
  }
  const userId = user!.id;

  await db
    .insert(t.workspaceMembers)
    .values({ workspaceId, userId, role: 'owner' })
    .onConflictDoNothing();

  // ---- default settings ----
  const defaultSettings: Record<string, unknown> = {
    polling_interval_min: 5,
    theme: 'dark',
    density: 'regular',
    sync_to_folder: true,
  };
  for (const [key, value] of Object.entries(defaultSettings)) {
    await db
      .insert(t.settings)
      .values({ workspaceId, userId, key, value })
      .onConflictDoNothing();
  }

  // ---- demo repo (acme/payments-api) ----
  let [repo] = await db
    .select()
    .from(t.repos)
    .where(and(eq(t.repos.workspaceId, workspaceId), eq(t.repos.fullName, 'acme/payments-api')));
  if (!repo) {
    [repo] = await db
      .insert(t.repos)
      .values({
        workspaceId,
        owner: 'acme',
        name: 'payments-api',
        fullName: 'acme/payments-api',
        defaultBranch: 'main',
        clonePath: null,
        createdBy: userId,
      })
      .returning();
  }
  const repoId = repo!.id;

  // ---- PR #482 (rate limiting) ----
  let [pr] = await db
    .select()
    .from(t.pullRequests)
    .where(and(eq(t.pullRequests.repoId, repoId), eq(t.pullRequests.number, 482)));
  if (!pr) {
    [pr] = await db
      .insert(t.pullRequests)
      .values({
        workspaceId,
        repoId,
        number: 482,
        title: 'Add rate limiting to public API endpoints',
        author: 'marisa.koch',
        branch: 'feat/rate-limit-public',
        base: 'main',
        headSha: 'a1b2c3d4e5f6',
        additions: 247,
        deletions: 38,
        filesCount: 8,
        status: 'needs_review',
        body: 'Add rate limiting to public API endpoints to prevent abuse from unauthenticated clients.',
      })
      .returning();

    // pr_files (full mega-PR set for Smart Diff demo)
    await db.insert(t.prFiles).values([
      { prId: pr!.id, path: 'src/middleware/ratelimit.ts', additions: 84, deletions: 0 },
      { prId: pr!.id, path: 'src/api/public/webhooks.ts', additions: 31, deletions: 6 },
      { prId: pr!.id, path: 'src/api/public/index.ts', additions: 12, deletions: 2 },
      { prId: pr!.id, path: 'src/server.ts', additions: 8, deletions: 1 },
      { prId: pr!.id, path: 'src/config.ts', additions: 4, deletions: 0 },
      { prId: pr!.id, path: 'package.json', additions: 3, deletions: 1 },
      { prId: pr!.id, path: 'package-lock.json', additions: 92, deletions: 24 },
      { prId: pr!.id, path: 'src/api/users.ts', additions: 7, deletions: 2 },
    ]);

    // pr_commits
    await db.insert(t.prCommits).values({
      prId: pr!.id,
      sha: 'a1b2c3d4e5f6',
      message: 'Add token-bucket rate limiter',
      author: 'marisa.koch',
    });

    // a sample review + findings so the PR shows results before the first run
    const [review] = await db
      .insert(t.reviews)
      .values({
        workspaceId,
        prId: pr!.id,
        kind: 'review',
        verdict: 'request_changes',
        summary:
          'Solid middleware approach, but a Stripe secret key is committed in plaintext and the user-list endpoint introduces an N+1 query under the new limiter.',
        score: 61,
        model: 'seed',
      })
      .returning();

    await db.insert(t.findings).values([
      {
        reviewId: review!.id,
        file: 'src/config.ts',
        startLine: 12,
        endLine: 12,
        severity: 'CRITICAL',
        category: 'security',
        title: 'Hardcoded Stripe secret key in commit',
        rationale: 'Line 12 contains a literal `sk_live_` Stripe secret key.',
        suggestion: 'Move to env var and rotate the key immediately.',
        confidence: 0.98,
      },
      {
        reviewId: review!.id,
        file: 'src/api/users.ts',
        startLine: 45,
        endLine: 52,
        severity: 'WARNING',
        category: 'perf',
        title: 'N+1 query in user list endpoint',
        rationale: 'Loop issues one query per user → N+1.',
        suggestion: 'Use a single IN query and group in memory.',
        confidence: 0.86,
      },
    ]);

    await db.insert(t.prIntent).values({
      prId: pr!.id,
      intent:
        'Add rate limiting to public API endpoints to prevent abuse from unauthenticated clients.',
      inScope: [
        'Add middleware for rate limiting',
        'Apply to /api/public/* routes',
        'Return 429 with Retry-After header',
      ],
      outOfScope: [
        'Authentication changes',
        'Adding new endpoints',
        'Logging / observability for the limiter',
      ],
      riskAreas: [
        { kind: 'auth', title: 'Auth surface touched', severity: 'high' },
        { kind: 'dependency', title: 'New dependency: ioredis', severity: 'medium' },
        { kind: 'perf', title: 'Adds Redis round-trip per request', severity: 'low' },
      ],
      headSha: pr!.headSha,
      computedAt: new Date(),
    });
  }

  // ---- link PR #482's latest review to a costed agent_run ----
  // The PR-list COST column and the verdict panel read cost from the LATEST
  // review's linked agent_run (reviews.runId → agent_runs.cost_usd). The block
  // above seeds the review without a run, so the demo would show "—". Attach a
  // realistic completed run and point the review at it so a real `$` shows up.
  //
  // Idempotent + backfill-safe: keyed on (prId, model) so a fresh seed, a DB
  // seeded before this change (review exists, runId null), and a re-run after
  // this change all converge to exactly one costed run linked to the review.
  if (pr) {
    const COST_RUN_MODEL = 'anthropic/claude-3.5-sonnet';
    const [latestReview] = await db
      .select()
      .from(t.reviews)
      .where(and(eq(t.reviews.prId, pr.id), eq(t.reviews.kind, 'review')))
      .orderBy(desc(t.reviews.createdAt));

    if (latestReview) {
      let [costRun] = await db
        .select()
        .from(t.agentRuns)
        .where(and(eq(t.agentRuns.prId, pr.id), eq(t.agentRuns.model, COST_RUN_MODEL)));
      if (!costRun) {
        [costRun] = await db
          .insert(t.agentRuns)
          .values({
            workspaceId,
            prId: pr.id,
            ranAt: latestReview.createdAt ?? undefined,
            provider: DEFAULT_PROVIDER,
            model: COST_RUN_MODEL,
            durationMs: 11_400,
            tokensIn: 8_200,
            tokensOut: 1_300,
            costUsd: 0.014,
            status: 'done',
            source: 'local',
            findingsCount: 2,
            grounding: 'pass',
            score: latestReview.score ?? 61,
            blockers: 1,
          })
          .returning();
      }
      // Point the latest review at the costed run (no-op if already linked).
      if (latestReview.runId !== costRun!.id) {
        await db
          .update(t.reviews)
          .set({ runId: costRun!.id })
          .where(eq(t.reviews.id, latestReview.id));
      }
    }
  }

  // ---- built-in agents (the three starter presets) ----
  // Prompt bodies live in ./seed-prompts.ts (mirrored in docs/agent-prompts/*.md).
  const seedAgents: Array<typeof t.agents.$inferInsert> = [
    {
      workspaceId,
      name: 'General Reviewer',
      description: 'Reviews a PR diff for bugs, correctness, and clarity.',
      provider: DEFAULT_PROVIDER,
      model: DEFAULT_MODEL,
      systemPrompt: GENERAL_REVIEWER_PROMPT,
      enabled: true,
      version: 1,
      createdBy: userId,
    },
    {
      workspaceId,
      name: 'Security Reviewer',
      description: 'Flags secrets, injection, SSRF and the lethal trifecta before merge.',
      provider: DEFAULT_PROVIDER,
      model: DEFAULT_MODEL,
      systemPrompt: SECURITY_REVIEWER_PROMPT,
      enabled: true,
      version: 1,
      createdBy: userId,
    },
    {
      workspaceId,
      name: 'Performance Reviewer',
      description: 'Catches N+1 queries, missing indexes, and hot-path allocations.',
      provider: DEFAULT_PROVIDER,
      model: DEFAULT_MODEL,
      systemPrompt: PERFORMANCE_REVIEWER_PROMPT,
      enabled: true,
      version: 1,
      createdBy: userId,
    },
  ];
  for (const a of seedAgents) {
    const [existing] = await db
      .select()
      .from(t.agents)
      .where(and(eq(t.agents.workspaceId, workspaceId), eq(t.agents.name, a.name)));
    if (!existing) {
      await db.insert(t.agents).values(a);
    } else if (existing.systemPrompt !== a.systemPrompt) {
      // Refresh the built-in prompt preset from source on re-seed, but preserve the
      // user's chosen provider/model (they may have switched off the flaky default).
      await db
        .update(t.agents)
        .set({ systemPrompt: a.systemPrompt })
        .where(eq(t.agents.id, existing.id));
    }
  }

  // ---- API Contract Reviewer skills (homework L02) ----
  const skillIdByName = new Map<string, string>();
  for (const def of API_CONTRACT_SKILLS) {
    const [existing] = await db
      .select()
      .from(t.skills)
      .where(and(eq(t.skills.workspaceId, workspaceId), eq(t.skills.name, def.name)));
    if (!existing) {
      const [row] = await db
        .insert(t.skills)
        .values({
          workspaceId,
          name: def.name,
          description: def.description,
          type: def.type,
          source: def.source,
          body: def.body,
          enabled: def.enabled,
          version: 1,
        })
        .returning();
      skillIdByName.set(def.name, row!.id);
      await db.insert(t.skillVersions).values({ skillId: row!.id, version: 1, body: def.body });
    } else {
      skillIdByName.set(def.name, existing.id);
      if (existing.body !== def.body) {
        await db
          .update(t.skills)
          .set({ body: def.body, description: def.description, version: existing.version + 1 })
          .where(eq(t.skills.id, existing.id));
        await db
          .insert(t.skillVersions)
          .values({ skillId: existing.id, version: existing.version + 1, body: def.body })
          .onConflictDoNothing();
      }
    }
  }

  // ---- API Contract Reviewer agent + skill links ----
  let [apiAgent] = await db
    .select()
    .from(t.agents)
    .where(and(eq(t.agents.workspaceId, workspaceId), eq(t.agents.name, API_CONTRACT_AGENT_NAME)));
  if (!apiAgent) {
    [apiAgent] = await db
      .insert(t.agents)
      .values({
        workspaceId,
        name: API_CONTRACT_AGENT_NAME,
        description:
          'Reviews PR diffs for breaking API contract changes in shared Zod contracts and routes.',
        provider: DEFAULT_PROVIDER,
        model: DEFAULT_MODEL,
        systemPrompt: API_CONTRACT_REVIEWER_PROMPT,
        enabled: true,
        version: 1,
        createdBy: userId,
      })
      .returning();
    await db.insert(t.agentVersions).values({
      agentId: apiAgent!.id,
      version: 1,
      configJson: {
        provider: DEFAULT_PROVIDER,
        model: DEFAULT_MODEL,
        system_prompt: API_CONTRACT_REVIEWER_PROMPT,
        output_schema: null,
        strategy: 'single-pass',
        ci_fail_on: 'critical',
        repo_intel: true,
        skills: API_CONTRACT_SKILLS.map((s) => s.name),
      },
    });
  } else if (apiAgent.systemPrompt !== API_CONTRACT_REVIEWER_PROMPT) {
    await db
      .update(t.agents)
      .set({ systemPrompt: API_CONTRACT_REVIEWER_PROMPT })
      .where(eq(t.agents.id, apiAgent.id));
  }

  const apiSkillIds = API_CONTRACT_SKILLS.map((s) => skillIdByName.get(s.name)).filter(
    (id): id is string => !!id,
  );
  if (apiAgent && apiSkillIds.length > 0) {
    const linked = await db
      .select()
      .from(t.agentSkills)
      .where(eq(t.agentSkills.agentId, apiAgent.id));
    if (linked.length === 0) {
      await db.insert(t.agentSkills).values(
        apiSkillIds.map((skillId, order) => ({
          agentId: apiAgent!.id,
          skillId,
          order,
        })),
      );
    }
  }

  return { workspaceId, userId };
}

// CLI entrypoint
if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL is required');
    process.exit(1);
  }
  const handle = createDb(url);
  seed(handle.db)
    .then(async (r) => {
      console.log('✓ seeded', r);
      await handle.close();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('✗ seed failed:', err);
      await handle.close();
      process.exit(1);
    });
}
