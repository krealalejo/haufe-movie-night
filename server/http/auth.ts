import type { RequestHandler, Response } from 'express';
import type { Member } from '../../shared/types.js';
import type { DbProvider } from '../db/mongo.js';
import { findMemberByToken } from '../members/repository.js';
import { HttpError } from './errors.js';

export function requireMember(getDb: DbProvider): RequestHandler {
  return async (req, res, next) => {
    const header = req.get('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new HttpError(401, 'Missing member token');
    }
    const member = await findMemberByToken(await getDb(), token);
    if (!member) {
      throw new HttpError(401, 'Unknown member token');
    }
    res.locals.member = member;
    next();
  };
}

export function currentMember(res: Response): Member {
  return res.locals.member as Member;
}
