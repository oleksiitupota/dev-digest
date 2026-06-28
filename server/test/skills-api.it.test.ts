import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startPg, dockerAvailable, type PgFixture } from './helpers/pg.js';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/platform/config.js';
import { seed } from '../src/db/seed.js';
import { MockGitClient, MockGitHubClient, MockLLMProvider } from '../src/adapters/mocks.js';
import type { RepoIntel } from '../src/modules/repo-intel/types.js';
import * as t from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

const hasDocker = await dockerAvailable();
const d = hasDocker ? describe : describe.skip;

d('skills + conventions API smoke', () => {
  let pg: PgFixture;
  let workspaceId: string;
  let repoId: string;

  beforeAll(async () => {
    pg = await startPg();
    const seeded = await seed(pg.handle.db);
    workspaceId = seeded.workspaceId;
    const [repo] = await pg.handle.db.select().from(t.repos).where(eq(t.repos.workspaceId, workspaceId));
    repoId = repo!.id;
  });
  afterAll(async () => {
    await pg?.stop();
  });

  function makeApp(llm?: MockLLMProvider) {
    const config = loadConfig({ ...process.env, NODE_ENV: 'test' } as NodeJS.ProcessEnv);
    const mockRepoIntel = {
      getConventionSamples: async () => ['src/sample.ts'],
    } as RepoIntel;
    return buildApp({
      config,
      db: pg.handle.db,
      overrides: {
        git: new MockGitClient(),
        github: new MockGitHubClient(),
        repoIntel: mockRepoIntel,
        ...(llm ? { llm: { openai: llm, openrouter: llm, anthropic: llm } } : {}),
      },
    });
  }

  it('POST /skills/import/file creates a skill', async () => {
    const app = await makeApp();
    const res = await app.inject({
      method: 'POST',
      url: '/skills/import/file',
      payload: { body: '# test-skill\nAlways use await.' },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().name).toBe('test-skill');
    await app.close();
  });

  it('POST /repos/:id/conventions/extract with mock LLM', async () => {
    const llm = new MockLLMProvider('openai', {
      structuredBySchema: {
        ConventionExtraction: {
          candidates: [
            {
              category: 'async-await',
              rule: 'Use async/await instead of .then()',
              evidence_path: 'src/sample.ts',
              evidence_start_line: 2,
              evidence_end_line: 2,
              evidence_snippet: 'return await bar();',
              confidence: 0.91,
            },
          ],
        },
      },
    });
    const app = await makeApp(llm);
    const root = await mkdtemp(join(tmpdir(), 'conv-api-'));
    await mkdir(join(root, 'src'), { recursive: true });
    await writeFile(
      join(root, 'src/sample.ts'),
      'export async function foo() {\n  return await bar();\n}\n',
      'utf8',
    );
    await writeFile(join(root, 'tsconfig.json'), '{"compilerOptions":{"strict":true}}', 'utf8');
    await pg.handle.db.update(t.repos).set({ clonePath: root }).where(eq(t.repos.id, repoId));

    const res = await app.inject({
      method: 'POST',
      url: `/repos/${repoId}/conventions/extract`,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.candidates.length).toBe(1);
    expect(body.candidates[0].rule).toContain('async/await');
    expect(body.dropped_count).toBe(0);

    const list = await app.inject({ method: 'GET', url: `/repos/${repoId}/conventions` });
    expect(list.json().candidates.length).toBe(1);
    await app.close();
  });

  it('POST /skills/from-conventions bundles accepted rules', async () => {
    const llm = new MockLLMProvider('openai', {
      structuredBySchema: {
        ConventionExtraction: {
          candidates: [
            {
              category: 'async-await',
              rule: 'Use async/await instead of .then()',
              evidence_path: 'src/sample.ts',
              evidence_start_line: 2,
              evidence_snippet: 'return await bar();',
              confidence: 0.91,
            },
          ],
        },
      },
    });
    const app = await makeApp(llm);
    const root = await mkdtemp(join(tmpdir(), 'conv-bundle-'));
    await mkdir(join(root, 'src'), { recursive: true });
    await writeFile(
      join(root, 'src/sample.ts'),
      'export async function foo() {\n  return await bar();\n}\n',
      'utf8',
    );
    await pg.handle.db.update(t.repos).set({ clonePath: root }).where(eq(t.repos.id, repoId));
    await app.inject({ method: 'POST', url: `/repos/${repoId}/conventions/extract` });

    const list = await app.inject({ method: 'GET', url: `/repos/${repoId}/conventions` });
    const cid = list.json().candidates[0].id;
    await app.inject({
      method: 'PATCH',
      url: `/repos/${repoId}/conventions/${cid}`,
      payload: { accepted: true },
    });
    const res = await app.inject({
      method: 'POST',
      url: '/skills/from-conventions',
      payload: { repo_id: repoId },
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().name).toContain('conventions');
    expect(res.json().body).toContain('async/await');
    await app.close();
  });
});
