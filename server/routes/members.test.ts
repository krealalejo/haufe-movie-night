import request from 'supertest';
import { createApp } from '../app.js';
import { bearer, signUp } from '../test/app.js';
import { startTestDb, type TestDb } from '../test/mongo.js';

describe('members routes', () => {
  let testDb: TestDb;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    testDb = await startTestDb();
    app = createApp({ getDb: testDb.getDb });
  });

  afterEach(() => testDb.reset());
  afterAll(() => testDb.stop());

  it('creates a member and returns a session token', async () => {
    const res = await request(app).post('/api/members').send({ name: '  Sam  ' });
    expect(res.status).toBe(201);
    expect(res.body.member).toEqual({ id: expect.any(String), name: 'Sam' });
    expect(res.body.token).toMatch(/^[\w-]{40,}$/);
  });

  it('stores only a hash of the token', async () => {
    const session = await signUp(app);
    const doc = await testDb.db.collection('members').findOne({ _id: session.member.id as never });
    expect(doc?.tokenHash).toBeDefined();
    expect(JSON.stringify(doc)).not.toContain(session.token);
  });

  it('validates the display name', async () => {
    const empty = await request(app).post('/api/members').send({ name: '   ' });
    expect(empty.status).toBe(400);
    const long = await request(app)
      .post('/api/members')
      .send({ name: 'x'.repeat(41) });
    expect(long.status).toBe(400);
  });

  it('returns the current member for a valid token', async () => {
    const session = await signUp(app, 'Jo');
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
