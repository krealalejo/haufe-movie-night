import request from 'supertest';
import type { Express } from 'express';
import { bearer, buildApp, signUp } from '../test/app.js';
import { startTestDb, type TestDb } from '../test/mongo.js';

describe('members routes', () => {
  let testDb: TestDb;
  let app: Express;

  beforeAll(async () => {
    testDb = await startTestDb();
    app = buildApp({ getDb: testDb.getDb });
  });

  afterEach(() => testDb.reset());
  afterAll(() => testDb.stop());

  function register(username: string, password = 'password123', ip?: string) {
    const req = request(app).post('/api/auth/register');
    if (ip) {
      req.set('X-Forwarded-For', ip);
    }
    return req.send({ username, password });
  }

  function logIn(username: string, password: string, ip?: string) {
    const req = request(app).post('/api/auth/login');
    if (ip) {
      req.set('X-Forwarded-For', ip);
    }
    return req.send({ username, password });
  }

  describe('POST /api/auth/register', () => {
    it('creates a member and returns a session token', async () => {
      const res = await register('  Sam  ');
      expect(res.status).toBe(201);
      expect(res.body.member).toEqual({ id: expect.any(String), name: 'Sam' });
      expect(res.body.token).toMatch(/^[\w-]{40,}$/);
    });

    it('stores only hashes of the token and the password', async () => {
      const session = await signUp(app);
      const doc = await testDb.db
        .collection('members')
        .findOne({ _id: session.member.id as never });
      expect(doc?.tokenHash).toBeDefined();
      expect(doc?.passwordHash).toBeDefined();
      expect(doc?.usernameKey).toBe('alex');
      expect(JSON.stringify(doc)).not.toContain(session.token);
      expect(JSON.stringify(doc)).not.toContain('password123');
    });

    it('refuses a username already taken, ignoring case', async () => {
      await register('Sam');
      const res = await register('sAM');
      expect(res.status).toBe(409);
      expect(res.body.error).toBe('That username is taken');
    });

    it('validates the username and the password', async () => {
      const short = await register('ab');
      expect(short.status).toBe(400);
      const long = await register('x'.repeat(31));
      expect(long.status).toBe(400);
      const spaces = await register('Sam Smith');
      expect(spaces.body.issues[0].message).toBe(
        'Use only letters, numbers, dots, dashes and underscores',
      );
      const weak = await register('Sam', 'short');
      expect(weak.body.issues[0].message).toBe('Password must be at least 8 characters');
    });

    it('allows 10 registrations per IP an hour', async () => {
      for (let n = 0; n < 10; n += 1) {
        expect((await register(`user${n}`, 'password123', '203.0.113.1')).status).toBe(201);
      }
      const blocked = await register('user10', 'password123', '203.0.113.1');
      expect(blocked.status).toBe(429);
      expect(blocked.headers['retry-after']).toMatch(/^\d+$/);
      expect((await register('user10', 'password123', '203.0.113.2')).status).toBe(201);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with any letter case and replaces the previous token', async () => {
      const first = await signUp(app, 'Joe');
      const res = await logIn('joe', 'password123');
      expect(res.status).toBe(200);
      expect(res.body.member).toEqual(first.member);
      expect(res.body.token).not.toBe(first.token);
      const old = await request(app)
        .get('/api/me')
        .set(...bearer(first));
      expect(old.status).toBe(401);
      const current = await request(app)
        .get('/api/me')
        .set(...bearer(res.body));
      expect(current.status).toBe(200);
    });

    it('gives the same answer for a wrong password and an unknown user', async () => {
      await signUp(app, 'Joe');
      const wrong = await logIn('Joe', 'not-the-password');
      const unknown = await logIn('Nobody', 'password123');
      expect(wrong.status).toBe(401);
      expect(unknown.status).toBe(401);
      expect(wrong.body).toEqual({ error: 'Wrong username or password' });
      expect(unknown.body).toEqual(wrong.body);
    });

    it('refuses members created before passwords', async () => {
      await testDb.db.collection('members').insertOne({
        _id: 'legacy' as never,
        name: 'Old',
        usernameKey: 'old',
        tokenHash: 'x',
        createdAt: new Date(),
      });
      expect((await logIn('Old', 'password123')).status).toBe(401);
    });

    it('requires both fields', async () => {
      const res = await logIn('', '');
      expect(res.status).toBe(400);
    });

    it('blocks a username from one IP after 5 failures', async () => {
      await signUp(app, 'Joe');
      for (let n = 0; n < 5; n += 1) {
        expect((await logIn('Joe', 'wrong-password', '203.0.113.1')).status).toBe(401);
      }
      const blocked = await logIn('joe', 'password123', '203.0.113.1');
      expect(blocked.status).toBe(429);
      expect(blocked.body.error).toBe('Too many attempts. Try again in 15 minutes.');
      expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(890);
      expect((await logIn('Joe', 'password123', '203.0.113.2')).status).toBe(200);
    });

    it('clears the failures for that username after a successful login', async () => {
      await signUp(app, 'Joe');
      for (let n = 0; n < 4; n += 1) {
        await logIn('Joe', 'wrong-password', '203.0.113.1');
      }
      expect((await logIn('Joe', 'password123', '203.0.113.1')).status).toBe(200);
      for (let n = 0; n < 4; n += 1) {
        expect((await logIn('Joe', 'wrong-password', '203.0.113.1')).status).toBe(401);
      }
    });

    it('blocks an IP after 30 failures across usernames', async () => {
      for (let n = 0; n < 30; n += 1) {
        await logIn(`user${n}`, 'wrong-password', '203.0.113.1');
      }
      const blocked = await logIn('someone-else', 'wrong-password', '203.0.113.1');
      expect(blocked.status).toBe(429);
    });
  });

  it('returns the current member for a valid token', async () => {
    const session = await signUp(app, 'Joe');
    const res = await request(app)
      .get('/api/me')
      .set(...bearer(session));
    expect(res.status).toBe(200);
    expect(res.body).toEqual(session.member);
  });

  it('rejects missing and unknown tokens', async () => {
    const missing = await request(app).get('/api/me');
    expect(missing.status).toBe(401);
    expect(missing.body.error).toBe('Missing member token');
    const wrongScheme = await request(app).get('/api/me').set('Authorization', 'Basic abc');
    expect(wrongScheme.status).toBe(401);
    const unknown = await request(app).get('/api/me').set('Authorization', 'Bearer nope');
    expect(unknown.status).toBe(401);
    expect(unknown.body.error).toBe('Unknown member token');
  });
});
