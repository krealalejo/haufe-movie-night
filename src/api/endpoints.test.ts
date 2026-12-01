import { mockApi } from '@/test/fetchMock';
import { api } from './endpoints';

describe('api endpoints', () => {
  it.each([
    [
      'register',
      () => api.register('Ada', 'password123'),
      'POST',
      '/api/auth/register',
      { username: 'Ada', password: 'password123' },
    ],
    [
      'logIn',
      () => api.logIn('Ada', 'password123'),
      'POST',
      '/api/auth/login',
      { username: 'Ada', password: 'password123' },
    ],
    ['getMe', () => api.getMe(), 'GET', '/api/me', undefined],
    ['deleteMe', () => api.deleteMe(), 'DELETE', '/api/me', undefined],
    [
      'searchMovies',
      () => api.searchMovies('alien'),
      'GET',
      '/api/movies/search?q=alien',
      undefined,
    ],
    ['getMovie', () => api.getMovie(348), 'GET', '/api/movies/348', undefined],
    ['getCatalog', () => api.getCatalog(), 'GET', '/api/catalog', undefined],
    ['getLists', () => api.getLists(), 'GET', '/api/lists', undefined],
    ['createList', () => api.createList('Friday'), 'POST', '/api/lists', { name: 'Friday' }],
    ['getList', () => api.getList('l 1'), 'GET', '/api/lists/l%201', undefined],
    [
      'previewListInvite',
      () => api.previewListInvite('abc'),
      'GET',
      '/api/lists/invite/abc',
      undefined,
    ],
    ['joinList', () => api.joinList('abc'), 'POST', '/api/lists/join', { inviteCode: 'abc' }],
    ['getTonight', () => api.getTonight('l1'), 'GET', '/api/lists/l1/tonight', undefined],
    [
      'getTonight with filters',
      () => api.getTonight('l1', { tag: 'light', maxRuntime: 120 }),
      'GET',
      '/api/lists/l1/tonight?tag=light&maxRuntime=120',
      undefined,
    ],
    [
      'addListItem',
      () => api.addListItem('l1', { tmdbId: 348, tags: ['scary'], note: 'yes' }),
      'POST',
      '/api/lists/l1/items',
      { tmdbId: 348, tags: ['scary'], note: 'yes' },
    ],
    [
      'updateListItem',
      () => api.updateListItem('l1', 348, { note: 'later' }),
      'PATCH',
      '/api/lists/l1/items/348',
      { note: 'later' },
    ],
    [
      'removeListItem',
      () => api.removeListItem('l1', 348),
      'DELETE',
      '/api/lists/l1/items/348',
      undefined,
    ],
    [
      'markWatched',
      () => api.markWatched('l1', 348, 4),
      'POST',
      '/api/lists/l1/items/348/watched',
      { rating: 4 },
    ],
    [
      'unmarkWatched',
      () => api.unmarkWatched('l1', 348),
      'DELETE',
      '/api/lists/l1/items/348/watched',
      undefined,
    ],
    ['getGroups', () => api.getGroups(), 'GET', '/api/groups', undefined],
    ['createGroup', () => api.createGroup('Office'), 'POST', '/api/groups', { name: 'Office' }],
    ['getGroup', () => api.getGroup('g1'), 'GET', '/api/groups/g1', undefined],
    [
      'previewGroupInvite',
      () => api.previewGroupInvite('xyz'),
      'GET',
      '/api/groups/invite/xyz',
      undefined,
    ],
    ['joinGroup', () => api.joinGroup('xyz'), 'POST', '/api/groups/join', { inviteCode: 'xyz' }],
    ['getFeed', () => api.getFeed('g1'), 'GET', '/api/groups/g1/feed', undefined],
    [
      'getFeed older',
      () => api.getFeed('g1', '2026-12-01T00:00:00.000Z'),
      'GET',
      '/api/groups/g1/feed?before=2026-12-01T00%3A00%3A00.000Z',
      undefined,
    ],
    [
      'shareMovie',
      () => api.shareMovie({ tmdbId: 348, groupIds: ['g1'], comment: 'Great', rating: 5 }),
      'POST',
      '/api/shares',
      { tmdbId: 348, groupIds: ['g1'], comment: 'Great', rating: 5 },
    ],
  ] as const)('%s calls %s %s', async (_name, call, method, path, body) => {
    const pathname = path.split('?')[0]!;
    const { requests } = mockApi({ [`${method} ${pathname}`]: { body: {} } });

    await call();

    expect(requests[0]?.method).toBe(method);
    expect(`${requests[0]?.url.pathname}${requests[0]?.url.search}`).toBe(path);
    expect(requests[0]?.body).toEqual(body);
  });
});
