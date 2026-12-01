import type { Response } from 'express';
import type { Db } from 'mongodb';
import { collections } from '../db/collections.js';
import { HttpError } from './errors.js';

export interface AttemptLimit {
  key: string;
  max: number;
  windowMs: number;
}

export async function assertWithinLimits(
  db: Db,
  res: Response,
  limits: AttemptLimit[],
  now = new Date(),
): Promise<void> {
  const docs = await collections
    .authAttempts(db)
    .find({ _id: { $in: limits.map((limit) => limit.key) }, expiresAt: { $gt: now } })
    .toArray();
  const blockedUntil = docs
    .filter((doc) => doc.count >= (limits.find((limit) => limit.key === doc._id)?.max ?? Infinity))
    .reduce<number>((latest, doc) => Math.max(latest, doc.expiresAt.getTime()), 0);
  if (blockedUntil === 0) {
    return;
  }
  const seconds = Math.ceil((blockedUntil - now.getTime()) / 1000);
  const minutes = Math.ceil(seconds / 60);
  res.set('Retry-After', String(seconds));
  throw new HttpError(
    429,
    `Too many attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
  );
}

export async function countAttempt(
  db: Db,
  limits: AttemptLimit[],
  now = new Date(),
): Promise<void> {
  const attempts = collections.authAttempts(db);
  await Promise.all(
    limits.map((limit) => {
      const active = { $gt: ['$expiresAt', now] };
      return attempts.updateOne(
        { _id: limit.key },
        [
          {
            $set: {
              count: { $cond: [active, { $add: ['$count', 1] }, 1] },
              expiresAt: {
                $cond: [active, '$expiresAt', new Date(now.getTime() + limit.windowMs)],
              },
            },
          },
        ],
        { upsert: true },
      );
    }),
  );
}

export async function clearAttempts(db: Db, keys: string[]): Promise<void> {
  await collections.authAttempts(db).deleteMany({ _id: { $in: keys } });
}
