import { describe, it, expect } from 'vitest';
import { classifyFileRole } from '../src/modules/smart-diff/classify.js';

describe('classifyFileRole', () => {
  it('puts lock files in boilerplate', () => {
    expect(classifyFileRole('package-lock.json')).toBe('boilerplate');
    expect(classifyFileRole('pnpm-lock.yaml')).toBe('boilerplate');
    expect(classifyFileRole('nested/yarn.lock')).toBe('boilerplate');
  });

  it('puts generated / snapshot paths in boilerplate', () => {
    expect(classifyFileRole('dist/bundle.js')).toBe('boilerplate');
    expect(classifyFileRole('src/__snapshots__/foo.test.ts.snap')).toBe('boilerplate');
  });

  it('puts configs and entrypoints in wiring', () => {
    expect(classifyFileRole('src/config.ts')).toBe('wiring');
    expect(classifyFileRole('src/server.ts')).toBe('wiring');
    expect(classifyFileRole('package.json')).toBe('wiring');
    expect(classifyFileRole('src/api/public/index.ts')).toBe('wiring');
  });

  it('defaults business logic to core', () => {
    expect(classifyFileRole('src/middleware/ratelimit.ts')).toBe('core');
    expect(classifyFileRole('src/api/public/webhooks.ts')).toBe('core');
    expect(classifyFileRole('src/api/users.ts')).toBe('core');
  });
});
