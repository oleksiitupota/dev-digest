import type { Container } from '../../platform/container.js';
import type { ConventionExtractResult, Provider } from '@devdigest/shared';
import { ValidationError } from '../../platform/errors.js';
import { renderPrompt } from '../../platform/prompts.js';
import { resolveFeatureModel } from '../settings/feature-models.js';
import { RepoRepository } from '../repos/repository.js';
import { ConventionsRepository } from './repository.js';
import { toConventionDto } from './helpers.js';
import {
  collectConventionSamples,
  formatSamplesForPrompt,
} from './sample-selection.js';
import { groundConventionCandidates } from './grounding.js';
import { ConventionExtractionSchema } from './schemas.js';

export interface UpdateConventionInput {
  category?: string | null;
  rule?: string;
  evidence_snippet?: string;
  accepted?: boolean;
}

export class ConventionsService {
  private repo: ConventionsRepository;
  private repos: RepoRepository;

  constructor(private container: Container) {
    this.repo = new ConventionsRepository(container.db);
    this.repos = new RepoRepository(container.db);
  }

  async list(workspaceId: string, repoId: string): Promise<ConventionExtractResult['candidates']> {
    const rows = await this.repo.listByRepo(workspaceId, repoId);
    return rows.map(toConventionDto);
  }

  async extract(workspaceId: string, repoId: string): Promise<ConventionExtractResult> {
    const repo = await this.repos.getById(workspaceId, repoId);
    if (!repo) throw new ValidationError('Repository not found');
    if (!repo.clonePath) throw new ValidationError('Repository is not cloned yet');

    const samples = await collectConventionSamples(this.container, repo);
    if (samples.length === 0) {
      return { candidates: [], sample_file_count: 0, dropped_count: 0 };
    }

    const fm = await resolveFeatureModel(this.container, workspaceId, 'conventions');
    const llm = await this.container.llm(fm.provider as Provider);

    const system = await renderPrompt('conventions.system.md', {});
    const user = [
      `Repository: ${repo.fullName}`,
      `Sample files (${samples.length}):`,
      formatSamplesForPrompt(samples),
    ].join('\n\n');

    const result = await llm.completeStructured({
      model: fm.model,
      schema: ConventionExtractionSchema,
      schemaName: 'ConventionExtraction',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    });

    const grounding = await groundConventionCandidates(
      repo.clonePath,
      result.data.candidates,
    );

    const rows = await this.repo.replaceForRepo(
      workspaceId,
      repoId,
      grounding.kept.map((c) => ({
        workspaceId,
        repoId,
        category: c.category,
        rule: c.rule,
        evidencePath: c.evidence_path,
        evidenceStartLine: c.evidence_start_line,
        evidenceEndLine: c.evidence_end_line ?? null,
        evidenceSnippet: c.evidence_snippet,
        confidence: c.confidence,
        accepted: false,
      })),
    );

    return {
      candidates: rows.map(toConventionDto),
      sample_file_count: samples.length,
      dropped_count: grounding.dropped.length,
    };
  }

  async update(
    workspaceId: string,
    id: string,
    patch: UpdateConventionInput,
  ): Promise<ConventionExtractResult['candidates'][number] | undefined> {
    const row = await this.repo.update(workspaceId, id, {
      ...(patch.category !== undefined ? { category: patch.category } : {}),
      ...(patch.rule !== undefined ? { rule: patch.rule } : {}),
      ...(patch.evidence_snippet !== undefined ? { evidenceSnippet: patch.evidence_snippet } : {}),
      ...(patch.accepted !== undefined ? { accepted: patch.accepted } : {}),
    });
    return row ? toConventionDto(row) : undefined;
  }
}
