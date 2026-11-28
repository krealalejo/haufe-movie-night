import request from 'supertest';
import type { Express } from 'express';
import type { Session } from '../../shared/types.js';

export async function signUp(app: Express, name = 'Alex'): Promise<Session> {
  const res = await request(app).post('/api/members').send({ name });
  return res.body as Session;
}

export function bearer(session: Session): [string, string] {
  return ['Authorization', `Bearer ${session.token}`];
}
