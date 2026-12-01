import { Router, type Request } from 'express';
import { z } from 'zod';
import type { DbProvider } from '../db/mongo.js';
import {
  assertWithinLimits,
  clearAttempts,
  countAttempt,
  type AttemptLimit,
} from '../http/attempts.js';
import { currentMember, requireMember } from '../http/auth.js';
import { HttpError } from '../http/errors.js';
import { password, username } from '../http/schemas.js';
import { deleteMember, logInMember, registerMember, usernameKey } from '../members/repository.js';

const credentials = z.object({ username, password });
const loginBody = z.object({
  username: z.string().trim().min(1, 'Username is required').max(30),
  password: z.string().min(1, 'Password is required').max(128),
});

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

function clientIp(req: Request): string {
  return req.ip ?? 'unknown';
}

function loginLimits(req: Request, name: string): [AttemptLimit, AttemptLimit] {
  const ip = clientIp(req);
  return [
    { key: `login:${ip}:${usernameKey(name)}`, max: 5, windowMs: FIFTEEN_MINUTES },
    { key: `login:${ip}`, max: 30, windowMs: FIFTEEN_MINUTES },
  ];
}

export function membersRouter(getDb: DbProvider): Router {
  const router = Router();

  router.post('/auth/register', async (req, res) => {
    const body = credentials.parse(req.body);
    const db = await getDb();
    const limits = [{ key: `register:${clientIp(req)}`, max: 10, windowMs: ONE_HOUR }];
    await assertWithinLimits(db, res, limits);
    await countAttempt(db, limits);
    const session = await registerMember(db, body.username, body.password);
    if (!session) {
      throw new HttpError(409, 'That username is taken');
    }
    res.status(201).json(session);
  });

  router.post('/auth/login', async (req, res) => {
    const body = loginBody.parse(req.body);
    const db = await getDb();
    const limits = loginLimits(req, body.username);
    await assertWithinLimits(db, res, limits);
    const session = await logInMember(db, body.username, body.password);
    if (!session) {
      await countAttempt(db, limits);
      throw new HttpError(401, 'Wrong username or password');
    }
    await clearAttempts(db, [limits[0].key]);
    res.json(session);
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
