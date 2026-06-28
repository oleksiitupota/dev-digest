import { describe, it, expect } from 'vitest';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { groundConventionCandidates } from '../src/modules/conventions/grounding.js';

describe('groundConventionCandidates', () => {
  it('keeps candidates whose snippet matches the cited line range', async () => {
    const root = await mkdtemp(join(tmpdir(), 'conv-'));
    await mkdir(join(root, 'src'), { recursive: true });
    await writeFile(
      join(root, 'src/a.ts'),
      ['export async function load() {', '  return await db.query();', '}'].join('\n'),
      'utf8',
    );

    const result = await groundConventionCandidates(root, [
      {
        category: 'async',
        rule: 'Use async/await',
        evidence_path: 'src/a.ts',
        evidence_start_line: 2,
        evidence_snippet: 'return await db.query();',
        confidence: 0.9,
      },
    ]);

    expect(result.kept).toHaveLength(1);
    expect(result.dropped).toHaveLength(0);
  });

  it('drops candidates when the file is missing', async () => {
    const root = await mkdtemp(join(tmpdir(), 'conv-'));
    const result = await groundConventionCandidates(root, [
      {
        category: 'async',
        rule: 'Use async/await',
        evidence_path: 'missing.ts',
        evidence_start_line: 1,
        evidence_snippet: 'foo',
        confidence: 0.5,
      },
    ]);
    expect(result.kept).toHaveLength(0);
    expect(result.dropped[0]?.reason).toContain('not found');
  });
});
