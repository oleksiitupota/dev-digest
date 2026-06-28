import { describe, it, expect } from 'vitest';
import type { UnifiedDiff } from '@devdigest/shared';
import { formatFileHunkHeaders, buildIntentUserPrompt, extractEmbeddedSpec } from '../src/modules/intent/helpers.js';

describe('formatFileHunkHeaders', () => {
  it('lists paths and hunk headers without patch bodies', () => {
    const diff: UnifiedDiff = {
      raw: 'full diff with bodies',
      files: [
        {
          path: 'src/middleware/ratelimit.ts',
          additions: 84,
          deletions: 0,
          hunks: [{ file: 'src/middleware/ratelimit.ts', oldStart: 1, oldLines: 0, newStart: 1, newLines: 84, newLineNumbers: [] }],
        },
      ],
    };
    const out = formatFileHunkHeaders(diff);
    expect(out).toContain('src/middleware/ratelimit.ts');
    expect(out).toContain('@@ -1,0 +1,84 @@');
    expect(out).not.toContain('full diff with bodies');
  });
});

describe('extractEmbeddedSpec', () => {
  it('pulls plan/spec markdown sections from PR body', () => {
    const body = `# PR

## Plan
- add rate limiter

## Spec
Must return 429`;
    const spec = extractEmbeddedSpec(body);
    expect(spec).toContain('add rate limiter');
    expect(spec).toContain('Must return 429');
  });

  it('returns undefined when no plan headings', () => {
    expect(extractEmbeddedSpec('just a description')).toBeUndefined();
  });
});

describe('buildIntentUserPrompt', () => {
  it('includes title, body, linked issue, and file headers', () => {
    const user = buildIntentUserPrompt({
      title: 'Add rate limiting',
      body: 'Prevent abuse',
      linkedIssue: { number: 42, title: 'Rate limits', body: 'Spec text', state: 'open' },
      fileHeaders: '- a.ts\n  @@ -1,1 +1,2 @@',
    });
    expect(user).toContain('Add rate limiting');
    expect(user).toContain('Prevent abuse');
    expect(user).toContain('Linked issue #42');
    expect(user).toContain('Rate limits');
    expect(user).toContain('hunk headers only');
    expect(user).toMatch(/Spec text/);
  });
});
