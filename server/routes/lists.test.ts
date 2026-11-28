import request from 'supertest';
import type { Express } from 'express';
import type { Session, WatchList } from '../../shared/types.js';
import { UpstreamError } from '../movies/fetchJson.js';
import { bearer, buildApp, fakeMovies, movieDetail, signUp } from '../test/app.js';
import { startTestDb, type TestDb } from '../test/mongo.js';

const catalog = [
  movieDetail(),
  movieDetail({ tmdbId: 694, title: 'The Shining', runtime: 146, tmdbRating: 8.4 }),
  movieDetail({ tmdbId: 120, title: 'Short Thriller', runtime: 88, tmdbRating: 6.1 }),
];

describe('lists routes', () => {
  let testDb: TestDb;
  let app: Express;
  let alex: Session;
  let sam: Session;

  beforeAll(async () => {
    testDb = await startTestDb();
    app = buildApp({ getDb: testDb.getDb, movies: fakeMovies(catalog) });
  });

  beforeEach(async () => {
    await testDb.reset();
    alex = await signUp(app, 'Alex');
    sam = await signUp(app, 'Sam');
  });

  afterAll(() => testDb.stop());

  async function createList(session = alex, name = 'With Sam'): Promise<WatchList> {
    const res = await request(app)
      .post('/api/lists')
      .set(...bearer(session))
      .send({ name });
    return res.body as WatchList;
  }

  async function addMovie(list: WatchList, tmdbId: number, tags: string[] = [], session = alex) {
    return request(app)
      .post(`/api/lists/${list.id}/items`)
      .set(...bearer(session))
      .send({ tmdbId, tags });
  }

  it('requires a member', async () => {
    expect((await request(app).get('/api/lists')).status).toBe(401);
  });

  it('creates a list owned by the creator', async () => {
    const res = await request(app)
      .post('/api/lists')
      .set(...bearer(alex))
      .send({ name: ' Rewatch classics ' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      name: 'Rewatch classics',
      members: [alex.member],
      items: [],
      inviteCode: expect.stringMatching(/^[\w-]{12}$/),
    });
  });

  it('validates the list name', async () => {
    const res = await request(app)
      .post('/api/lists')
      .set(...bearer(alex))
      .send({ name: '' });
    expect(res.status).toBe(400);
  });

  it('lists only the lists the member belongs to, with counts', async () => {
    const list = await createList();
    await createList(sam, 'Sam only');
    await addMovie(list, 603);
    await addMovie(list, 694);
    await request(app)
      .post(`/api/lists/${list.id}/items/603/watched`)
      .set(...bearer(alex))
      .send({});

    const res = await request(app)
      .get('/api/lists')
      .set(...bearer(alex));
    expect(res.body).toEqual([
      { id: list.id, name: 'With Sam', memberCount: 1, pendingCount: 1, watchedCount: 1 },
    ]);
  });

  it('hides lists from non-members', async () => {
    const list = await createList();
    const res = await request(app)
      .get(`/api/lists/${list.id}`)
      .set(...bearer(sam));
    expect(res.status).toBe(404);
  });

  it('previews and joins a list through its invite code', async () => {
    const list = await createList();
    const preview = await request(app).get(`/api/lists/invite/${list.inviteCode}`);
    expect(preview.body).toEqual({ name: 'With Sam', memberCount: 1 });

    const join = await request(app)
      .post('/api/lists/join')
      .set(...bearer(sam))
      .send({ inviteCode: list.inviteCode });
    expect(join.status).toBe(200);
    expect(join.body.members).toEqual([alex.member, sam.member]);

    const again = await request(app)
      .post('/api/lists/join')
      .set(...bearer(sam))
      .send({ inviteCode: list.inviteCode });
    expect(again.body.members).toHaveLength(2);

    const own = await request(app)
      .get(`/api/lists/${list.id}`)
      .set(...bearer(sam));
    expect(own.status).toBe(200);
  });

  it('rejects unknown or malformed invite codes', async () => {
    expect((await request(app).get('/api/lists/invite/abcdefghijkl')).status).toBe(404);
    expect((await request(app).get('/api/lists/invite/short')).status).toBe(400);
    const join = await request(app)
      .post('/api/lists/join')
      .set(...bearer(sam))
      .send({ inviteCode: 'abcdefghijkl' });
    expect(join.status).toBe(404);
    expect(join.body.error).toBe('This invite link is not valid');
  });

  it('adds a movie snapshot with tags, note and who added it', async () => {
    const list = await createList();
    const res = await request(app)
      .post(`/api/lists/${list.id}/items`)
      .set(...bearer(alex))
      .send({ tmdbId: 694, tags: ['Thriller', 'thriller'], note: 'Sam suggested it' });
    expect(res.status).toBe(201);
    expect(res.body.items[0]).toMatchObject({
      tmdbId: 694,
      title: 'The Shining',
      runtime: 146,
      tags: ['thriller'],
      note: 'Sam suggested it',
      addedBy: alex.member,
      watched: null,
    });
  });

  it('lets an invited friend add movies', async () => {
    const list = await createList();
    await request(app)
      .post('/api/lists/join')
      .set(...bearer(sam))
      .send({ inviteCode: list.inviteCode });
    const res = await addMovie(list, 603, [], sam);
    expect(res.status).toBe(201);
    expect(res.body.items[0].addedBy).toEqual(sam.member);
  });

  it('refuses duplicates, unknown lists and unknown movies', async () => {
    const list = await createList();
    await addMovie(list, 603);
    expect((await addMovie(list, 603)).status).toBe(409);
    expect((await addMovie({ ...list, id: 'nope' }, 603)).status).toBe(404);
    const missing = await addMovie(list, 999);
    expect(missing.status).toBe(404);
    expect(missing.body.error).toBe('Movie not found');
  });

  it('reports a 409 when the movie is added concurrently', async () => {
    const list = await createList();
    const racing = buildApp({
      getDb: testDb.getDb,
      movies: {
        ...fakeMovies(catalog),
        details: async (tmdbId) => {
          await testDb.db
            .collection('lists')
            .updateOne(
              { _id: list.id as never },
              { $push: { items: { tmdbId, addedAt: new Date() } as never } },
            );
          return movieDetail({ tmdbId });
        },
      },
    });
    const res = await request(racing)
      .post(`/api/lists/${list.id}/items`)
      .set(...bearer(alex))
      .send({ tmdbId: 603 });
    expect(res.status).toBe(409);
  });

  it('maps movie database outages to a 502 when adding', async () => {
    const list = await createList();
    const broken = buildApp({
      getDb: testDb.getDb,
      movies: {
        ...fakeMovies(catalog),
        details: async () => {
          throw new UpstreamError(500, 'TMDB');
        },
      },
    });
    const res = await request(broken)
      .post(`/api/lists/${list.id}/items`)
      .set(...bearer(alex))
      .send({ tmdbId: 603 });
    expect(res.status).toBe(502);
  });

  it('updates tags and note of an item', async () => {
    const list = await createList();
    await addMovie(list, 603);
    const res = await request(app)
      .patch(`/api/lists/${list.id}/items/603`)
      .set(...bearer(alex))
      .send({ tags: ['sci-fi'], note: 'office pick' });
    expect(res.status).toBe(200);
    expect(res.body.items[0]).toMatchObject({ tags: ['sci-fi'], note: 'office pick' });

    const onlyNote = await request(app)
      .patch(`/api/lists/${list.id}/items/603`)
      .set(...bearer(alex))
      .send({ note: 'changed' });
    expect(onlyNote.body.items[0]).toMatchObject({ tags: ['sci-fi'], note: 'changed' });
  });

  it('rejects empty updates and unknown items', async () => {
    const list = await createList();
    await addMovie(list, 603);
    const empty = await request(app)
      .patch(`/api/lists/${list.id}/items/603`)
      .set(...bearer(alex))
      .send({});
    expect(empty.status).toBe(400);
    const unknown = await request(app)
      .patch(`/api/lists/${list.id}/items/694`)
      .set(...bearer(alex))
      .send({ note: 'x' });
    expect(unknown.status).toBe(404);
  });

  it('removes an item', async () => {
    const list = await createList();
    await addMovie(list, 603);
    const res = await request(app)
      .delete(`/api/lists/${list.id}/items/603`)
      .set(...bearer(alex));
    expect(res.body.items).toEqual([]);
    const again = await request(app)
      .delete(`/api/lists/${list.id}/items/603`)
      .set(...bearer(alex));
    expect(again.status).toBe(404);
  });

  it('marks a movie watched with a rating and can undo it', async () => {
    const list = await createList();
    await addMovie(list, 603);
    const watched = await request(app)
      .post(`/api/lists/${list.id}/items/603/watched`)
      .set(...bearer(alex))
      .send({ rating: 5 });
    expect(watched.body.items[0].watched).toEqual({
      at: expect.any(String),
      by: alex.member,
      rating: 5,
    });

    const badRating = await request(app)
      .post(`/api/lists/${list.id}/items/603/watched`)
      .set(...bearer(alex))
      .send({ rating: 6 });
    expect(badRating.status).toBe(400);

    const undo = await request(app)
      .delete(`/api/lists/${list.id}/items/603/watched`)
      .set(...bearer(alex));
    expect(undo.body.items[0].watched).toBeNull();
  });

  it('marks watched without a body', async () => {
    const list = await createList();
    await addMovie(list, 603);
    const res = await request(app)
      .post(`/api/lists/${list.id}/items/603/watched`)
      .set(...bearer(alex));
    expect(res.body.items[0].watched.rating).toBeNull();
  });

  it('suggests tonight picks by mood and runtime', async () => {
    const list = await createList();
    await addMovie(list, 603, ['sci-fi']);
    await addMovie(list, 694, ['thriller']);
    await addMovie(list, 120, ['thriller']);

    const all = await request(app)
      .get(`/api/lists/${list.id}/tonight`)
      .set(...bearer(alex));
    expect(all.body.picks.map((i: { tmdbId: number }) => i.tmdbId)).toEqual([694, 603, 120]);

    const short = await request(app)
      .get(`/api/lists/${list.id}/tonight?tag=Thriller&maxRuntime=120`)
      .set(...bearer(alex));
    expect(short.body).toMatchObject({ candidates: 1, surprise: { tmdbId: 120 } });

    const bad = await request(app)
      .get(`/api/lists/${list.id}/tonight?maxRuntime=-3`)
      .set(...bearer(alex));
    expect(bad.status).toBe(400);

    const missing = await request(app)
      .get('/api/lists/nope/tonight')
      .set(...bearer(alex));
    expect(missing.status).toBe(404);
  });
});
