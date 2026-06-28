import { access } from 'node:fs/promises';
import { join } from 'node:path';
import type { Container } from '../../platform/container.js';
import type { RepoRow } from '../repos/repository.js';

/** Config file paths checked at the clone root (code-only sample selection). */
export const CONFIG_CANDIDATES = [
  'eslint.config.js',
  'eslint.config.mjs',
  'eslint.config.cjs',
  '.eslintrc.cjs',
  '.eslintrc.js',
  '.eslintrc.json',
  'tsconfig.json',
  'tsconfig.base.json',
  'prettier.config.js',
  'prettier.config.mjs',
  '.prettierrc',
  '.prettierrc.json',
  'biome.json',
  'package.json',
] as const;

const MAX_FILE_CHARS = 12_000;
const TOP_SAMPLE_FILES = 12;

export interface SampleFile {
  path: string;
  content: string;
}

/** Discover linter/tsconfig samples + top-ranked source files. */
export async function collectConventionSamples(
  container: Container,
  repo: RepoRow,
): Promise<SampleFile[]> {
  const cloneRoot = repo.clonePath;
  if (!cloneRoot) return [];

  const repoRef = { owner: repo.owner, name: repo.name };
  const paths: string[] = [];

  for (const rel of CONFIG_CANDIDATES) {
    try {
      await access(join(cloneRoot, rel));
      paths.push(rel);
    } catch {
      /* not present */
    }
  }

  const ranked = await container.repoIntel.getConventionSamples(repo.id, TOP_SAMPLE_FILES);
  for (const p of ranked) {
    if (!paths.includes(p)) paths.push(p);
  }

  const out: SampleFile[] = [];
  for (const path of paths) {
    try {
      const raw = await container.git.readFile(repoRef, path);
      out.push({ path, content: raw.slice(0, MAX_FILE_CHARS) });
    } catch {
      /* skip unreadable */
    }
  }
  return out;
}

/** Format samples for the LLM user message. */
export function formatSamplesForPrompt(samples: SampleFile[]): string {
  return samples
    .map((s) => `### ${s.path}\n<file path="${s.path}">\n${s.content}\n</file>`)
    .join('\n\n');
}
