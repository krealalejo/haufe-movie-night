import { Router, type Response } from 'express';
import { z } from 'zod';
import type { DbProvider } from '../db/mongo.js';
import type { ListDoc } from '../db/collections.js';
import { currentMember, requireMember } from '../http/auth.js';
import { HttpError } from '../http/errors.js';
import { listName, inviteCodeSchema } from '../http/schemas.js';
import { pickTonight } from '../lists/picker.js';
import { listsRepository, toListSummary, toWatchList } from '../lists/repository.js';
import { tagsSchema } from '../lists/tags.js';
import type { MovieService } from '../movies/service.js';
import { UpstreamError } from '../movies/fetchJson.js';

const listParams = z.object({ listId: z.string().min(1) });
const itemParams = listParams.extend({ tmdbId: z.coerce.number().int().positive() });
const note = z.string().trim().max(280, 'Notes must be 280 characters or fewer');
const createListBody = z.object({ name: listName });
const joinBody = z.object({ inviteCode: inviteCodeSchema });
const addItemBody = z.object({
  tmdbId: z.number().int().positive(),
  tags: tagsSchema.default([]),
  note: note.default(''),
});
const updateItemBody = z
  .object({ tags: tagsSchema.optional(), note: note.optional() })
  .refine((body) => body.tags !== undefined || body.note !== undefined, 'Nothing to update');
const watchedBody = z.object({ rating: z.number().int().min(1).max(5).nullable().default(null) });
const tonightQuery = z.object({
  tag: z.string().trim().toLowerCase().min(1).optional(),
  maxRuntime: z.coerce.number().int().positive().max(600).optional(),
});

function sendList(res: Response, doc: ListDoc | null, notFoundMessage = 'List not found') {
  if (!doc) {
    throw new HttpError(404, notFoundMessage);
  }
  res.json(toWatchList(doc));
}

export function listsRouter(getDb: DbProvider, movies: MovieService): Router {
  const router = Router();
  const repo = async () => listsRepository(await getDb());

  router.get('/lists/invite/:inviteCode', async (req, res) => {
    const { inviteCode } = joinBody.parse(req.params);
    const preview = await (await repo()).preview(inviteCode);
    if (!preview) {
      throw new HttpError(404, 'This invite link is not valid');
    }
    res.json(preview);
  });

  router.use('/lists', requireMember(getDb));

  router.get('/lists', async (_req, res) => {
    const docs = await (await repo()).listForMember(currentMember(res));
    res.json(docs.map(toListSummary));
  });

  router.post('/lists', async (req, res) => {
    const { name } = createListBody.parse(req.body);
    const doc = await (await repo()).create(name, currentMember(res));
    res.status(201).json(toWatchList(doc));
  });

  router.post('/lists/join', async (req, res) => {
    const { inviteCode } = joinBody.parse(req.body);
    const doc = await (await repo()).join(inviteCode, currentMember(res));
    sendList(res, doc, 'This invite link is not valid');
  });

  router.get('/lists/:listId', async (req, res) => {
    const { listId } = listParams.parse(req.params);
    sendList(res, await (await repo()).findForMember(listId, currentMember(res)));
  });

  router.get('/lists/:listId/tonight', async (req, res) => {
    const { listId } = listParams.parse(req.params);
    const filters = tonightQuery.parse(req.query);
    const doc = await (await repo()).findForMember(listId, currentMember(res));
    if (!doc) {
      throw new HttpError(404, 'List not found');
    }
    res.json(pickTonight(toWatchList(doc).items, filters));
  });

  router.post('/lists/:listId/items', async (req, res) => {
    const { listId } = listParams.parse(req.params);
    const body = addItemBody.parse(req.body);
    const lists = await repo();
    const member = currentMember(res);
    const existing = await lists.findForMember(listId, member);
    if (!existing) {
      throw new HttpError(404, 'List not found');
    }
    if (existing.items.some((item) => item.tmdbId === body.tmdbId)) {
      throw new HttpError(409, 'This movie is already on the list');
    }
    const movie = await movies.details(body.tmdbId).catch((error: unknown) => {
      if (error instanceof UpstreamError && error.status === 404) {
        throw new HttpError(404, 'Movie not found');
      }
      throw new HttpError(502, 'The movie database is not answering right now. Try again shortly.');
    });
    const doc = await lists.addItem(listId, member, { movie, tags: body.tags, note: body.note });
    if (!doc) {
      throw new HttpError(409, 'This movie is already on the list');
    }
    res.status(201).json(toWatchList(doc));
  });

  router.patch('/lists/:listId/items/:tmdbId', async (req, res) => {
    const { listId, tmdbId } = itemParams.parse(req.params);
    const body = updateItemBody.parse(req.body);
    const changes = Object.fromEntries(
      Object.entries(body).filter(([, value]) => value !== undefined),
    );
    const doc = await (await repo()).updateItem(listId, currentMember(res), tmdbId, changes);
    sendList(res, doc, 'Movie not found on this list');
  });

  router.delete('/lists/:listId/items/:tmdbId', async (req, res) => {
    const { listId, tmdbId } = itemParams.parse(req.params);
    const doc = await (await repo()).removeItem(listId, currentMember(res), tmdbId);
    sendList(res, doc, 'Movie not found on this list');
  });

  router.post('/lists/:listId/items/:tmdbId/watched', async (req, res) => {
    const { listId, tmdbId } = itemParams.parse(req.params);
    const { rating } = watchedBody.parse(req.body ?? {});
    const doc = await (await repo()).markWatched(listId, currentMember(res), tmdbId, rating);
    sendList(res, doc, 'Movie not found on this list');
  });

  router.delete('/lists/:listId/items/:tmdbId/watched', async (req, res) => {
    const { listId, tmdbId } = itemParams.parse(req.params);
    const doc = await (await repo()).unmarkWatched(listId, currentMember(res), tmdbId);
    sendList(res, doc, 'Movie not found on this list');
  });

  return router;
}
