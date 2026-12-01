import { Router } from 'express';
import { z } from 'zod';
import type { DbProvider } from '../db/mongo.js';
import { currentMember, requireMember } from '../http/auth.js';
import { displayName } from '../http/schemas.js';
import { createMember, deleteMember } from '../members/repository.js';

const createMemberBody = z.object({ name: displayName });

export function membersRouter(getDb: DbProvider): Router {
  const router = Router();

  router.post('/members', async (req, res) => {
    const { name } = createMemberBody.parse(req.body);
    const session = await createMember(await getDb(), name);
    res.status(201).json(session);
  });

  router.get('/me', requireMember(getDb), (_req, res) => {
    res.json(currentMember(res));
  });

  router.delete('/me', requireMember(getDb), async (_req, res) => {
    await deleteMember(await getDb(), currentMember(res));
    res.status(204).end();
  });

  return router;
}
