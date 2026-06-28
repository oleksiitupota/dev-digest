import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { PrIntentRecord } from '@devdigest/shared';
import { getContext } from '../_shared/context.js';
import { IdParams } from '../_shared/schemas.js';
import { NotFoundError } from '../../platform/errors.js';
import { IntentService } from './service.js';
import { loadDiff } from '../reviews/diff-loader.js';
import * as pullRepo from '../reviews/repository/pull.repo.js';

/**
 * Intent layer — PR intent classifier (cheap model) + persistence.
 *   GET  /pulls/:id/intent            → cached intent (may be stale)
 *   POST /pulls/:id/intent/recompute  → force re-derive
 */
export default async function intentRoutes(appBase: FastifyInstance) {
  const app = appBase.withTypeProvider<ZodTypeProvider>();
  const { container } = app;
  const service = new IntentService(container, container.reviewRepo);

  app.get('/pulls/:id/intent', { schema: { params: IdParams } }, async (req): Promise<PrIntentRecord | null> => {
    const { workspaceId } = await getContext(container, req);
    const pull = await container.reviewRepo.getPull(workspaceId, req.params.id);
    if (!pull) throw new NotFoundError('Pull request not found');
    return service.getRecord(workspaceId, pull.id, pull.headSha);
  });

  app.post(
    '/pulls/:id/intent/recompute',
    { schema: { params: IdParams } },
    async (req): Promise<PrIntentRecord> => {
      const { workspaceId } = await getContext(container, req);
      const pull = await container.reviewRepo.getPull(workspaceId, req.params.id);
      if (!pull) throw new NotFoundError('Pull request not found');
      const repo = await pullRepo.getRepo(container.db, pull.repoId);
      if (!repo) throw new NotFoundError('Repo not found');
      const diff = await loadDiff(container, container.reviewRepo, workspaceId, pull, repo);
      return service.recompute(workspaceId, pull.id, diff);
    },
  );
}
