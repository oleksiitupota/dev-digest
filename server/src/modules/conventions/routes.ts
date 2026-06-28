import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { getContext } from '../_shared/context.js';
import { IdParams } from '../_shared/schemas.js';
import { NotFoundError } from '../../platform/errors.js';
import { ConventionsService } from './service.js';

const RepoParams = z.object({ id: z.string().uuid() });
const ConventionParams = z.object({
  repoId: z.string().uuid(),
  conventionId: z.string().uuid(),
});

const UpdateConventionBody = z.object({
  category: z.string().nullish(),
  rule: z.string().min(1).optional(),
  evidence_snippet: z.string().optional(),
  accepted: z.boolean().optional(),
});

/**
 * Conventions extractor (L02).
 *   POST   /repos/:id/conventions/extract
 *   GET    /repos/:id/conventions
 *   PATCH  /repos/:repoId/conventions/:conventionId
 */
export default async function conventionsRoutes(appBase: FastifyInstance) {
  const app = appBase.withTypeProvider<ZodTypeProvider>();
  const service = new ConventionsService(app.container);

  app.post(
    '/repos/:id/conventions/extract',
    { schema: { params: RepoParams } },
    async (req) => {
      const { workspaceId } = await getContext(app.container, req);
      return service.extract(workspaceId, req.params.id);
    },
  );

  app.get(
    '/repos/:id/conventions',
    { schema: { params: RepoParams } },
    async (req) => {
      const { workspaceId } = await getContext(app.container, req);
      const candidates = await service.list(workspaceId, req.params.id);
      return { candidates };
    },
  );

  app.patch(
    '/repos/:repoId/conventions/:conventionId',
    { schema: { params: ConventionParams, body: UpdateConventionBody } },
    async (req) => {
      const { workspaceId } = await getContext(app.container, req);
      const updated = await service.update(workspaceId, req.params.conventionId, req.body);
      if (!updated) throw new NotFoundError('Convention not found');
      return updated;
    },
  );
}
