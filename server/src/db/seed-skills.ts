import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'url';
import type { SkillSource, SkillType } from '@devdigest/shared';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const SKILLS_DIR = join(REPO_ROOT, 'docs/homework-skills');

function loadSkillBody(name: string): string {
  return readFileSync(join(SKILLS_DIR, `${name}.md`), 'utf8').trim();
}

export interface SeedSkillDef {
  name: string;
  description: string;
  type: SkillType;
  source: SkillSource;
  body: string;
  enabled: boolean;
}

/** API Contract Reviewer homework skills — bodies live in docs/homework-skills/*.md */
export const API_CONTRACT_SKILLS: SeedSkillDef[] = [
  {
    name: 'breaking-change',
    description: 'Detect removals/renames of public API fields and routes.',
    type: 'custom',
    source: 'manual',
    body: loadSkillBody('breaking-change'),
    enabled: true,
  },
  {
    name: 'response-schema',
    description: 'Flag response DTO shape, type, and nullability changes.',
    type: 'custom',
    source: 'manual',
    body: loadSkillBody('response-schema'),
    enabled: true,
  },
  {
    name: 'semver-discipline',
    description: 'Breaking contract changes need a major-version signal.',
    type: 'custom',
    source: 'manual',
    body: loadSkillBody('semver-discipline'),
    enabled: true,
  },
  {
    name: 'deprecation-policy',
    description: 'Deprecate before removing public fields and routes.',
    type: 'custom',
    source: 'manual',
    body: loadSkillBody('deprecation-policy'),
    enabled: true,
  },
];

export const API_CONTRACT_AGENT_NAME = 'API Contract Reviewer';
