import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { startPg, dockerAvailable, type PgFixture } from './helpers/pg.js';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/platform/config.js';
import { seed } from '../src/db/seed.js';
import { MockGitClient, MockGitHubClient } from '../src/adapters/mocks.js';
import { API_CONTRACT_AGENT_NAME } from '../src/db/seed-skills.js';

const hasDocker = await dockerAvailable();
const d = hasDocker ? describe : describe.skip;

d('skills + API Contract Reviewer seed', () => {
  let pg: PgFixture;

  beforeAll(async () => {
    pg = await startPg();
    await seed(pg.handle.db);
  });
  afterAll(async () => {
    await pg?.stop();
  });

  function makeApp() {
    const config = loadConfig({ ...process.env, NODE_ENV: 'test' } as NodeJS.ProcessEnv);
    return buildApp({
      config,
      db: pg.handle.db,
      overrides: { git: new MockGitClient(), github: new MockGitHubClient() },
    });
  }

  it('GET /skills returns seeded API contract skills', async () => {
    const app = await makeApp();
    const res = await app.inject({ method: 'GET', url: '/skills' });
    expect(res.statusCode).toBe(200);
    const skills = res.json() as Array<{ name: string }>;
    const names = skills.map((s) => s.name);
    expect(names).toContain('breaking-change');
    expect(names).toContain('response-schema');
    await app.close();
  });

  it('API Contract Reviewer agent has linked skills', async () => {
    const app = await makeApp();
    const agents = await app.inject({ method: 'GET', url: '/agents' });
    const api = (agents.json() as Array<{ id: string; name: string }>).find(
      (a) => a.name === API_CONTRACT_AGENT_NAME,
    );
    expect(api).toBeTruthy();
    const links = await app.inject({ method: 'GET', url: `/agents/${api!.id}/skills` });
    expect(links.statusCode).toBe(200);
    expect((links.json() as Array<{ skill: { name: string } }>).length).toBeGreaterThanOrEqual(4);
    await app.close();
  });
});
