import { and, eq } from 'drizzle-orm';
import type { Container } from '../../platform/container.js';
import type { Skill, SkillSource, SkillType } from '@devdigest/shared';
import { ExternalServiceError, ValidationError } from '../../platform/errors.js';
import * as t from '../../db/schema.js';
import { SkillsRepository } from './repository.js';
import { descriptionFromMarkdown, nameFromMarkdown, toSkillDto } from './helpers.js';

const MAX_IMPORT_BYTES = 256 * 1024;
const FETCH_TIMEOUT_MS = 15_000;

export interface CreateSkillInput {
  name: string;
  description: string;
  type: SkillType;
  source?: SkillSource;
  body: string;
  enabled?: boolean;
  evidence_files?: string[];
}

export interface UpdateSkillInput {
  name?: string;
  description?: string;
  type?: SkillType;
  body?: string;
  enabled?: boolean;
  evidence_files?: string[];
}

export interface ImportFileInput {
  name?: string;
  body: string;
  type?: SkillType;
}

export interface ImportUrlInput {
  url: string;
  name?: string;
  type?: SkillType;
}

export interface FromConventionsInput {
  repo_id: string;
  convention_ids?: string[];
  name?: string;
  description?: string;
  enabled?: boolean;
}

export class SkillsService {
  private repo: SkillsRepository;

  constructor(private container: Container) {
    this.repo = new SkillsRepository(container.db);
  }

  async list(workspaceId: string): Promise<Skill[]> {
    const rows = await this.repo.list(workspaceId);
    return rows.map(toSkillDto);
  }

  async get(workspaceId: string, id: string): Promise<Skill | undefined> {
    const row = await this.repo.getById(workspaceId, id);
    return row ? toSkillDto(row) : undefined;
  }

  async create(workspaceId: string, input: CreateSkillInput): Promise<Skill> {
    const row = await this.repo.insert({
      workspaceId,
      name: input.name,
      description: input.description,
      type: input.type,
      source: input.source ?? 'manual',
      body: input.body,
      enabled: input.enabled,
      evidenceFiles: input.evidence_files,
    });
    return toSkillDto(row);
  }

  async update(
    workspaceId: string,
    id: string,
    patch: UpdateSkillInput,
  ): Promise<Skill | undefined> {
    const row = await this.repo.update(workspaceId, id, {
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      ...(patch.type !== undefined ? { type: patch.type } : {}),
      ...(patch.body !== undefined ? { body: patch.body } : {}),
      ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
      ...(patch.evidence_files !== undefined ? { evidenceFiles: patch.evidence_files } : {}),
    });
    return row ? toSkillDto(row) : undefined;
  }

  async delete(workspaceId: string, id: string): Promise<boolean> {
    return this.repo.deleteById(workspaceId, id);
  }

  async importFromFile(workspaceId: string, input: ImportFileInput): Promise<Skill> {
    const body = input.body.trim();
    if (!body) throw new ValidationError('Skill body is required');
    if (body.length > MAX_IMPORT_BYTES) {
      throw new ValidationError('Skill body exceeds the maximum import size');
    }
    const name = input.name?.trim() || nameFromMarkdown(body);
    return this.create(workspaceId, {
      name,
      description: descriptionFromMarkdown(body),
      type: input.type ?? 'custom',
      source: 'manual',
      body,
      enabled: true,
    });
  }

  async importFromUrl(workspaceId: string, input: ImportUrlInput): Promise<Skill> {
    const url = input.url.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      throw new ValidationError('URL must start with http:// or https://');
    }
    const body = await this.fetchUrlText(url);
    const name = input.name?.trim() || nameFromMarkdown(body);
    return this.create(workspaceId, {
      name,
      description: descriptionFromMarkdown(body),
      type: input.type ?? 'custom',
      source: 'imported_url',
      body,
      enabled: false,
    });
  }

  /** Bundle accepted conventions into one extracted convention skill. */
  async createFromConventions(
    workspaceId: string,
    input: FromConventionsInput,
  ): Promise<Skill> {
    const conventions = await this.container.db
      .select()
      .from(t.conventions)
      .where(
        and(
          eq(t.conventions.workspaceId, workspaceId),
          eq(t.conventions.repoId, input.repo_id),
          eq(t.conventions.accepted, true),
        ),
      );

    let selected = conventions;
    if (input.convention_ids && input.convention_ids.length > 0) {
      const idSet = new Set(input.convention_ids);
      selected = conventions.filter((c) => idSet.has(c.id));
    }
    if (selected.length === 0) {
      throw new ValidationError('No accepted conventions to bundle');
    }

    const [repoRow] = await this.container.db
      .select()
      .from(t.repos)
      .where(and(eq(t.repos.workspaceId, workspaceId), eq(t.repos.id, input.repo_id)));
    const repoSlug = repoRow?.name ?? 'repo';

    const sections = selected.map((c) => {
      const slug = (c.category ?? c.rule)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
      const lines =
        c.evidenceStartLine != null
          ? `${c.evidencePath}:${c.evidenceStartLine}${
              c.evidenceEndLine != null && c.evidenceEndLine !== c.evidenceStartLine
                ? `-${c.evidenceEndLine}`
                : ''
            }`
          : (c.evidencePath ?? '');
      return [
        `## ${slug || 'rule'}`,
        c.rule,
        lines ? `Evidence: ${lines}` : '',
        c.evidenceSnippet ? `\n${c.evidenceSnippet}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    });

    const body = [
      `# ${input.name ?? `${repoSlug}-conventions`}`,
      '',
      'Flag violations of these house rules during review. Cite the specific file:line.',
      '',
      ...sections,
    ].join('\n');

    const evidenceFiles = [
      ...new Set(selected.map((c) => c.evidencePath).filter((p): p is string => !!p)),
    ];

    return this.create(workspaceId, {
      name: input.name ?? `${repoSlug}-conventions`,
      description:
        input.description ??
        `${selected.length} house convention(s) extracted from ${repoSlug}`,
      type: 'convention',
      source: 'extracted',
      body,
      enabled: input.enabled ?? true,
      evidence_files: evidenceFiles,
    });
  }

  private async fetchUrlText(url: string): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'user-agent': 'DevDigest/1.0 (+skill-import)' },
      });
      if (!res.ok) {
        throw new ExternalServiceError(`Failed to fetch URL (${res.status})`);
      }
      const text = await res.text();
      if (text.length > MAX_IMPORT_BYTES) {
        throw new ValidationError('Fetched skill exceeds the maximum import size');
      }
      return text.trim();
    } catch (err) {
      if (err instanceof ValidationError || err instanceof ExternalServiceError) throw err;
      throw new ExternalServiceError('Failed to fetch skill URL', err);
    } finally {
      clearTimeout(timer);
    }
  }
}
