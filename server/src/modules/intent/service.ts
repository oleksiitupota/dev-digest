import type { Container } from '../../platform/container.js';
import type {
  Intent,
  IssueMeta,
  PrIntentRecord,
  Provider,
  RepoRef,
  UnifiedDiff,
} from '@devdigest/shared';
import { Intent as IntentSchema } from '@devdigest/shared';
import { renderPrompt } from '../../platform/prompts.js';
import { resolveFeatureModel } from '../settings/feature-models.js';
import type { ReviewRepository, PullRow } from '../reviews/repository.js';
import * as pullRepo from '../reviews/repository/pull.repo.js';
import {
  buildIntentUserPrompt,
  extractEmbeddedSpec,
  extractReferenceLinks,
  formatFileHunkHeaders,
} from './helpers.js';
import type { RunLogger } from '../../platform/run-logger.js';

export class IntentService {
  constructor(
    private container: Container,
    private reviewRepo: ReviewRepository,
  ) {}

  /** Load persisted intent; `stale` when head moved since last classification. */
  async getRecord(workspaceId: string, prId: string, headSha: string): Promise<PrIntentRecord | null> {
    const pull = await this.reviewRepo.getPull(workspaceId, prId);
    if (!pull) return null;
    const stored = await pullRepo.getStoredIntent(this.container.db, prId);
    if (!stored) return null;
    return this.toRecord(prId, headSha, stored.intent, stored.headSha, stored.computedAt);
  }

  /**
   * Return cached intent when fresh for `headSha`, else classify via the cheap
   * model, persist, and return. Used as shared pre-work before agent reviews.
   */
  async ensureIntent(
    workspaceId: string,
    pull: PullRow,
    repo: RepoRef & { id: string },
    diff: UnifiedDiff,
    opts: { force?: boolean; runLog?: RunLogger } = {},
  ): Promise<Intent> {
    if (!opts.force) {
      const stored = await pullRepo.getStoredIntent(this.container.db, pull.id);
      if (stored && stored.headSha === pull.headSha) {
        opts.runLog?.info('PR intent loaded from cache (head unchanged)');
        return stored.intent;
      }
    }
    return this.derive(workspaceId, pull, repo, diff, opts.runLog);
  }

  /** Force recompute (API button) and return the fresh record. */
  async recompute(
    workspaceId: string,
    prId: string,
    diff: UnifiedDiff,
  ): Promise<PrIntentRecord> {
    const pull = await this.reviewRepo.getPull(workspaceId, prId);
    if (!pull) throw new Error('Pull request not found');
    const repo = await pullRepo.getRepo(this.container.db, pull.repoId);
    if (!repo) throw new Error('Repo not found');
    const intent = await this.derive(workspaceId, pull, repo, diff);
    return this.toRecord(prId, pull.headSha, intent, pull.headSha, new Date())!;
  }

  private async derive(
    workspaceId: string,
    pull: PullRow,
    repo: RepoRef,
    diff: UnifiedDiff,
    runLog?: RunLogger,
  ): Promise<Intent> {
    const fileHeaders = formatFileHunkHeaders(diff);
    runLog?.info(
      `Intent input: title + body + ${diff.files.length} file header(s) — no patch bodies`,
    );

    const linkedIssue = await this.resolveLinkedIssue(repo, pull.body ?? '');
    const embeddedSpec = extractEmbeddedSpec(pull.body);
    const referenceLinks = extractReferenceLinks(pull.body);
    const fm = await resolveFeatureModel(this.container, workspaceId, 'review_intent');
    const llm = await this.container.llm(fm.provider as Provider);

    const system = await renderPrompt('intent.system.md', {});
    const user = buildIntentUserPrompt({
      title: pull.title,
      body: pull.body,
      linkedIssue,
      embeddedSpec,
      referenceLinks,
      fileHeaders,
    });

    runLog?.info('Intent prompt assembly', {
      sections: {
        pr_body: Boolean(pull.body?.trim()),
        linked_issue: Boolean(linkedIssue),
        embedded_plan_spec: Boolean(embeddedSpec),
        reference_links: referenceLinks.length,
        file_headers: diff.files.length,
        patch_bodies: false,
      },
      user_chars: user.length,
    });

    runLog?.tool(`Intent classifier call (${fm.provider}/${fm.model})`, {
      feature: 'review_intent',
      files: diff.files.length,
      input_chars: user.length,
    });

    const result = await llm.completeStructured({
      model: fm.model,
      schema: IntentSchema,
      schemaName: 'Intent',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      temperature: 0,
    });

    runLog?.tool(
      `Intent classifier done — ${result.tokensIn} in / ${result.tokensOut} out` +
        (result.costUsd != null ? ` ($${result.costUsd.toFixed(4)})` : ''),
      {
        model: result.model,
        tokens_in: result.tokensIn,
        tokens_out: result.tokensOut,
        cost_usd: result.costUsd,
      },
    );

    const intent = IntentSchema.parse(result.data);

    await pullRepo.upsertIntent(this.container.db, pull.id, intent, {
      headSha: pull.headSha,
    });
    runLog?.result('PR intent saved');
    return intent;
  }

  private async resolveLinkedIssue(
    repo: RepoRef,
    body: string,
  ): Promise<IssueMeta | undefined> {
    const m = body.match(/(?:closes|fixes|resolves)?\s*#(\d+)/i);
    if (!m?.[1]) return undefined;
    try {
      const gh = await this.container.github();
      const issue = await gh.getIssue(repo, Number(m[1]));
      return issue;
    } catch {
      return undefined;
    }
  }

  private toRecord(
    prId: string,
    currentHeadSha: string,
    intent: Intent,
    storedHeadSha: string | null,
    computedAt: Date | null,
  ): PrIntentRecord {
    return {
      pr_id: prId,
      intent: intent.intent,
      in_scope: intent.in_scope,
      out_of_scope: intent.out_of_scope,
      risk_areas: intent.risk_areas ?? [],
      head_sha: storedHeadSha,
      computed_at: computedAt?.toISOString() ?? null,
      stale: storedHeadSha != null && storedHeadSha !== currentHeadSha,
    };
  }
}
