import type { Skill, SkillSource, SkillType } from '@devdigest/shared';
import type { SkillRow } from './repository.js';

/** Map a persisted skill row to the public `Skill` DTO. */
export function toSkillDto(row: SkillRow): Skill {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    type: row.type as SkillType,
    source: row.source as SkillSource,
    body: row.body,
    enabled: row.enabled,
    version: row.version,
    evidence_files: row.evidenceFiles ?? null,
  };
}

/** Derive a skill slug/name from the first markdown heading, else a fallback. */
export function nameFromMarkdown(body: string, fallback = 'imported-skill'): string {
  const match = body.match(/^#\s+(.+)$/m);
  if (!match) return fallback;
  const raw = match[1]?.trim().toLowerCase() ?? '';
  const slug = raw
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || fallback;
}

/** First paragraph or heading line for a short description. */
export function descriptionFromMarkdown(body: string): string {
  const lines = body.split('\n').map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    if (line.startsWith('#')) continue;
    return line.replace(/^[-*]\s+/, '').slice(0, 200);
  }
  return 'Imported skill';
}
