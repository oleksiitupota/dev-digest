import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startPg, dockerAvailable, type PgFixture } from './helpers/pg.js';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/platform/config.js';
import { seed } from '../src/db/seed.js';
import * as t from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

const hasDocker = await dockerAvailable();
const d = hasDocker ? describe : describe.skip;

const config = () => loadConfig({ ...process.env, NODE_ENV: 'test' } as NodeJS.ProcessEnv);

d('GET /pulls/:id/smart-diff (Testcontainers pg)', () => {
  let pg: PgFixture;
  let prId: string;

  beforeAll(async () => {
    pg = await startPg();
    await seed(pg.handle.db);
    const [pr] = await pg.handle.db
      .select()
      .from(t.pullRequests)
      .where(eq(t.pullRequests.number, 482));
    prId = pr!.id;
  });

  afterAll(async () => {
    await pg?.stop();
  });

  it('returns grouped files with finding_lines from latest review — no LLM', async () => {
    const app = await buildApp({ config: config(), db: pg.handle.db });
    const res = await app.inject({ method: 'GET', url: `/pulls/${prId}/smart-diff` });
    expect(res.statusCode).toBe(200);

    const body = res.json();
    expect(body.groups.length).toBeGreaterThan(0);

    const allPaths = body.groups.flatMap((g: { files: { path: string }[] }) =>
      g.files.map((f: { path: string }) => f.path),
    );
    expect(allPaths).toContain('src/middleware/ratelimit.ts');
    expect(allPaths).toContain('package-lock.json');

    const boilerplate = body.groups.find((g: { role: string }) => g.role === 'boilerplate');
    expect(boilerplate?.files.some((f: { path: string }) => f.path === 'package-lock.json')).toBe(
      true,
    );

    const configFile = body.groups
      .flatMap((g: { files: { path: string; finding_lines: number[] }[] }) => g.files)
      .find((f: { path: string }) => f.path === 'src/config.ts');
    expect(configFile?.finding_lines).toContain(12);

    await app.close();
  });
});
