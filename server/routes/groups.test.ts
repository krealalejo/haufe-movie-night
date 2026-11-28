import request from 'supertest';
import type { Express } from 'express';
import type { Group, Session, Share } from '../../shared/types.js';
import { FEED_PAGE_SIZE } from '../groups/repository.js';
import { bearer, buildApp, fakeMovies, movieDetail, signUp } from '../test/app.js';
import { startTestDb, type TestDb } from '../test/mongo.js';

describe('groups routes', () => {
  let testDb: TestDb;
  let app: Express;
  let alex: Session;
  let sam: Session;

  beforeAll(async () => {
    testDb = await startTestDb();
    app = buildApp({
      getDb: testDb.getDb,
      movies: fakeMovies([movieDetail(), movieDetail({ tmdbId: 8363, title: 'Superbad' })]),
    });
  });

  beforeEach(async () => {
    await testDb.reset();
    alex = await signUp(app, 'Alex');
    sam = await signUp(app, 'Sam');
  });

  afterAll(() => testDb.stop());

  async function createGroup(name: string, session = alex): Promise<Group> {
    const res = await request(app)
      .post('/api/groups')
      .set(...bearer(session))
      .send({ name });
    return res.body as Group;
  }

  function share(body: object, session = alex) {
    return request(app)
      .post('/api/shares')
      .set(...bearer(session))
      .send(body);
  }

  it('requires a member', async () => {
    expect((await request(app).get('/api/groups')).status).toBe(401);
    expect((await request(app).post('/api/shares').send({})).status).toBe(401);
  });

  it('creates groups and lists the member groups', async () => {
    const office = await createGroup('Office');
    await createGroup('Not mine', sam);
    expect(office).toMatchObject({ name: 'Office', members: [alex.member] });
    const res = await request(app)
      .get('/api/groups')
      .set(...bearer(alex));
    expect(res.body).toEqual([{ id: office.id, name: 'Office', memberCount: 1 }]);
  });

  it('validates the group name', async () => {
    const res = await request(app)
      .post('/api/groups')
      .set(...bearer(alex))
      .send({ name: ' ' });
    expect(res.status).toBe(400);
  });

  it('previews and joins through an invite code', async () => {
    const office = await createGroup('Office');
    const preview = await request(app).get(`/api/groups/invite/${office.inviteCode}`);
    expect(preview.body).toEqual({ name: 'Office', memberCount: 1 });
    const join = await request(app)
      .post('/api/groups/join')
      .set(...bearer(sam))
      .send({ inviteCode: office.inviteCode });
    expect(join.body.members).toEqual([alex.member, sam.member]);
    const detail = await request(app)
      .get(`/api/groups/${office.id}`)
      .set(...bearer(sam));
    expect(detail.status).toBe(200);
  });

  it('rejects unknown invites and hides groups from non-members', async () => {
    const office = await createGroup('Office');
    expect((await request(app).get('/api/groups/invite/abcdefghijkl')).status).toBe(404);
    const join = await request(app)
      .post('/api/groups/join')
      .set(...bearer(sam))
      .send({ inviteCode: 'abcdefghijkl' });
    expect(join.status).toBe(404);
    const detail = await request(app)
      .get(`/api/groups/${office.id}`)
      .set(...bearer(sam));
    expect(detail.status).toBe(404);
    const feed = await request(app)
      .get(`/api/groups/${office.id}/feed`)
      .set(...bearer(sam));
    expect(feed.status).toBe(404);
  });

  it('shares a movie to several groups and shows it in each feed', async () => {
    const office = await createGroup('Office');
    const school = await createGroup('High school');
    const res = await share({
      tmdbId: 603,
      groupIds: [office.id, school.id, office.id],
      comment: 'Peak sci-fi',
      rating: 5,
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveLength(2);

    const feed = await request(app)
      .get(`/api/groups/${office.id}/feed`)
      .set(...bearer(alex));
    expect(feed.body).toEqual([
      {
        id: expect.any(String),
        groupId: office.id,
        tmdbId: 603,
        title: 'The Matrix',
        year: 1999,
        posterUrl: expect.any(String),
        comment: 'Peak sci-fi',
        rating: 5,
        sharedBy: alex.member,
        sharedAt: expect.any(String),
      },
    ]);
  });

  it('refuses to share to groups the member does not belong to', async () => {
    const samsGroup = await createGroup('Sam only', sam);
    const res = await share({ tmdbId: 603, groupIds: [samsGroup.id] });
    expect(res.status).toBe(404);
    expect((await share({ tmdbId: 603, groupIds: [] })).status).toBe(400);
  });

  it('maps unknown movies to 404 when sharing', async () => {
    const office = await createGroup('Office');
    expect((await share({ tmdbId: 1, groupIds: [office.id] })).status).toBe(404);
  });

  it('pages the feed newest first', async () => {
    const office = await createGroup('Office');
    const total = FEED_PAGE_SIZE + 2;
    const base = Date.parse('2026-01-01T00:00:00.000Z');
    await testDb.db.collection('shares').insertMany(
      Array.from({ length: total }, (_, index) => ({
        _id: `s${index}` as never,
        groupId: office.id,
        tmdbId: 603,
        title: 'The Matrix',
        year: 1999,
        posterUrl: null,
        comment: '',
        rating: null,
        sharedBy: alex.member,
        sharedAt: new Date(base + index * 1000),
      })),
    );
    const first = await request(app)
      .get(`/api/groups/${office.id}/feed`)
      .set(...bearer(alex));
    const page = first.body as Share[];
    expect(page).toHaveLength(FEED_PAGE_SIZE);
    expect(page[0]?.id).toBe(`s${total - 1}`);

    const last = page[page.length - 1]!;
    const second = await request(app)
      .get(`/api/groups/${office.id}/feed?before=${encodeURIComponent(last.sharedAt)}`)
      .set(...bearer(alex));
    expect((second.body as Share[]).map((item) => item.id)).toEqual(['s1', 's0']);
  });
});
