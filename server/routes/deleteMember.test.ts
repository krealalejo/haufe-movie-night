import request from 'supertest';
import type { Express } from 'express';
import type { Group, Session, WatchList } from '../../shared/types.js';
import { bearer, buildApp, fakeMovies, movieDetail, signUp } from '../test/app.js';
import { startTestDb, type TestDb } from '../test/mongo.js';

describe('DELETE /api/me', () => {
  let testDb: TestDb;
  let app: Express;
  let alex: Session;
  let sam: Session;

  beforeAll(async () => {
    testDb = await startTestDb();
    app = buildApp({
      getDb: testDb.getDb,
      movies: fakeMovies([movieDetail(), movieDetail({ tmdbId: 694, title: 'The Shining' })]),
    });
  });

  beforeEach(async () => {
    await testDb.reset();
    alex = await signUp(app, 'Alex');
    sam = await signUp(app, 'Sam');
  });

  afterAll(() => testDb.stop());

  async function post<T>(session: Session, path: string, body: object): Promise<T> {
    const res = await request(app)
      .post(path)
      .set(...bearer(session))
      .send(body);
    return res.body as T;
  }

  function deleteMe(session: Session) {
    return request(app)
      .delete('/api/me')
      .set(...bearer(session));
  }

  const count = (name: string, filter: object = {}) =>
    testDb.db.collection(name).countDocuments(filter);

  it('requires a member', async () => {
    expect((await request(app).delete('/api/me')).status).toBe(401);
  });

  it('deletes the member so the token stops working', async () => {
    const res = await deleteMe(alex);
    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    const me = await request(app)
      .get('/api/me')
      .set(...bearer(alex));
    expect(me.status).toBe(401);
    expect(await count('members')).toBe(1);
  });

  it('removes lists and groups left without members, with their shares', async () => {
    const list = await post<WatchList>(alex, '/api/lists', { name: 'Solo list' });
    await post(alex, `/api/lists/${list.id}/items`, { tmdbId: 603 });
    const group = await post<Group>(alex, '/api/groups', { name: 'Solo group' });
    await post(alex, '/api/shares', { tmdbId: 603, groupIds: [group.id] });

    await deleteMe(alex);

    expect(await count('lists')).toBe(0);
    expect(await count('groups')).toBe(0);
    expect(await count('shares')).toBe(0);
  });

  it('keeps shared lists and groups for the remaining members', async () => {
    const list = await post<WatchList>(alex, '/api/lists', { name: 'Shared list' });
    await post(sam, '/api/lists/join', { inviteCode: list.inviteCode });
    await post(alex, `/api/lists/${list.id}/items`, { tmdbId: 603 });
    await post(sam, `/api/lists/${list.id}/items`, { tmdbId: 694 });

    const group = await post<Group>(alex, '/api/groups', { name: 'Office' });
    await post(sam, '/api/groups/join', { inviteCode: group.inviteCode });
    await post(alex, '/api/shares', { tmdbId: 603, groupIds: [group.id] });
    await post(sam, '/api/shares', { tmdbId: 694, groupIds: [group.id] });

    await deleteMe(alex);

    const remaining = await request(app)
      .get(`/api/lists/${list.id}`)
      .set(...bearer(sam));
    expect(remaining.body.members).toEqual([sam.member]);
    expect(
      remaining.body.items.map((item: { addedBy: { name: string } }) => item.addedBy.name),
    ).toEqual(['Alex', 'Sam']);

    const feed = await request(app)
      .get(`/api/groups/${group.id}/feed`)
      .set(...bearer(sam));
    expect(feed.body).toHaveLength(1);
    expect(feed.body[0].sharedBy).toEqual(sam.member);

    const groupRes = await request(app)
      .get(`/api/groups/${group.id}`)
      .set(...bearer(sam));
    expect(groupRes.body.members).toEqual([sam.member]);
  });

  it('leaves other members data untouched', async () => {
    const samsList = await post<WatchList>(sam, '/api/lists', { name: 'Sam only' });
    const samsGroup = await post<Group>(sam, '/api/groups', { name: 'Sam group' });
    await post(sam, '/api/shares', { tmdbId: 603, groupIds: [samsGroup.id] });

    await deleteMe(alex);

    expect(await count('lists', { _id: samsList.id })).toBe(1);
    expect(await count('groups', { _id: samsGroup.id })).toBe(1);
    expect(await count('shares')).toBe(1);
  });
});
