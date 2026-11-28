import { Router } from 'express';
import { z } from 'zod';
import type { DbProvider } from '../db/mongo.js';
import { groupsRepository, toGroup, toGroupSummary } from '../groups/repository.js';
import { currentMember, requireMember } from '../http/auth.js';
import { HttpError } from '../http/errors.js';
import { inviteCodeSchema, listName } from '../http/schemas.js';
import type { MovieService } from '../movies/service.js';
import { toHttpError } from '../movies/upstream.js';

const groupParams = z.object({ groupId: z.string().min(1) });
const inviteBody = z.object({ inviteCode: inviteCodeSchema });
const createGroupBody = z.object({ name: listName });
const feedQuery = z.object({ before: z.coerce.date().optional() });
const shareBody = z.object({
  tmdbId: z.number().int().positive(),
  groupIds: z
    .array(z.string().min(1))
    .min(1, 'Pick at least one group')
    .max(20)
    .transform((ids) => [...new Set(ids)]),
  comment: z.string().trim().max(280, 'Comments must be 280 characters or fewer').default(''),
  rating: z.number().int().min(1).max(5).nullable().default(null),
});

export function groupsRouter(getDb: DbProvider, movies: MovieService): Router {
  const router = Router();
  const repo = async () => groupsRepository(await getDb());

  router.get('/groups/invite/:inviteCode', async (req, res) => {
    const { inviteCode } = inviteBody.parse(req.params);
    const preview = await (await repo()).preview(inviteCode);
    if (!preview) {
      throw new HttpError(404, 'This invite link is not valid');
    }
    res.json(preview);
  });

  router.use(['/groups', '/shares'], requireMember(getDb));

  router.get('/groups', async (_req, res) => {
    const docs = await (await repo()).listForMember(currentMember(res));
    res.json(docs.map(toGroupSummary));
  });

  router.post('/groups', async (req, res) => {
    const { name } = createGroupBody.parse(req.body);
    const doc = await (await repo()).create(name, currentMember(res));
    res.status(201).json(toGroup(doc));
  });

  router.post('/groups/join', async (req, res) => {
    const { inviteCode } = inviteBody.parse(req.body);
    const doc = await (await repo()).join(inviteCode, currentMember(res));
    if (!doc) {
      throw new HttpError(404, 'This invite link is not valid');
    }
    res.json(toGroup(doc));
  });

  router.get('/groups/:groupId', async (req, res) => {
    const { groupId } = groupParams.parse(req.params);
    const groups = await repo();
    const doc = await groups.findForMember(groupId, currentMember(res));
    if (!doc) {
      throw new HttpError(404, 'Group not found');
    }
    res.json(toGroup(doc));
  });

  router.get('/groups/:groupId/feed', async (req, res) => {
    const { groupId } = groupParams.parse(req.params);
    const { before } = feedQuery.parse(req.query);
    const groups = await repo();
    if (!(await groups.findForMember(groupId, currentMember(res)))) {
      throw new HttpError(404, 'Group not found');
    }
    res.json(await groups.feed(groupId, before));
  });

  router.post('/shares', async (req, res) => {
    const body = shareBody.parse(req.body);
    const groups = await repo();
    const member = currentMember(res);
    if ((await groups.countForMember(body.groupIds, member)) !== body.groupIds.length) {
      throw new HttpError(404, 'Group not found');
    }
    const movie = await movies.details(body.tmdbId).catch(toHttpError);
    const shares = await groups.share(body.groupIds, member, {
      movie,
      comment: body.comment,
      rating: body.rating,
    });
    res.status(201).json(shares);
  });

  return router;
}
