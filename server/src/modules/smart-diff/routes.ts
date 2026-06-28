import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { SmartDiff } from '@devdigest/shared';
import { getContext } from '../_shared/context.js';
import { IdParams } from '../_shared/schemas.js';
import { NotFoundError } from '../../platform/errors.js';
import { buildSmartDiff } from './service.js';

/**
 * Smart Diff — deterministic PR file layout by role (core / wiring / boilerplate).
 *   GET /pulls/:id/smart-diff → grouped files + finding line overlay from latest review
 *
 * No LLM call: reads persisted pr_files + latest review findings only.
 */
export default async function smartDiffRoutes(appBase: FastifyInstance) {
  const app = appBase.withTypeProvider<ZodTypeProvider>();
  const { container } = app;

  app.get('/pulls/:id/smart-diff', { schema: { params: IdParams } }, async (req): Promise<SmartDiff> => {
    const { workspaceId } = await getContext(container, req);
    const pull = await container.reviewRepo.getPull(workspaceId, req.params.id);
    if (!pull) throw new NotFoundError('Pull request not found');
    return buildSmartDiff(container.db, pull.id);
  });
}
