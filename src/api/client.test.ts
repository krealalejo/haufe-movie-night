import { mockApi } from '@/test/fetchMock';
import { TEST_SESSION } from '@/test/session';
import { sessionStore } from '@/session/store';
import { ApiError, NETWORK_ERROR_MESSAGE, request } from './client';

describe('request', () => {
  it('sends the bearer token and JSON body and parses the response', async () => {
    sessionStore.set(TEST_SESSION);
    const { requests } = mockApi({ 'POST /api/lists': { status: 201, body: { id: 'l1' } } });

    await expect(request('/lists', { method: 'POST', body: { name: 'Friday' } })).resolves.toEqual({
      id: 'l1',
    });

    expect(requests[0]?.headers).toMatchObject({
      Authorization: 'Bearer token-123',
      'Content-Type': 'application/json',
    });
    expect(requests[0]?.body).toEqual({ name: 'Friday' });
  });

  it('omits the token without a session and skips empty query values', async () => {
    const { requests } = mockApi({ 'GET /api/movies/search': { body: [] } });

    await request('/movies/search', { query: { q: 'alien', tag: undefined, empty: '' } });

    expect(requests[0]?.headers.Authorization).toBeUndefined();
    expect(requests[0]?.url.search).toBe('?q=alien');
  });

  it('returns undefined for 204 responses', async () => {
    mockApi({ 'DELETE /api/me': { status: 204 } });
    await expect(request('/me', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('throws an ApiError with the API message', async () => {
    mockApi({ 'GET /api/lists/x': { status: 404, body: { error: 'List not found' } } });
    await expect(request('/lists/x')).rejects.toEqual(new ApiError(404, 'List not found'));
  });

  it('falls back to a generic message when the body has no error', async () => {
    mockApi({ 'GET /api/a': { status: 500, body: {} }, 'GET /api/b': { status: 502 } });
    await expect(request('/a')).rejects.toThrow('Something went wrong (500). Try again.');
    await expect(request('/b')).rejects.toThrow('Something went wrong (502). Try again.');
  });

  it('clears the session when the token is rejected', async () => {
    sessionStore.set(TEST_SESSION);
    mockApi({ 'GET /api/me': { status: 401, body: { error: 'Unknown member token' } } });

    await expect(request('/me')).rejects.toMatchObject({ status: 401 });
    expect(sessionStore.get()).toBeNull();
  });

  it('turns network failures into a readable ApiError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(request('/me')).rejects.toEqual(new ApiError(0, NETWORK_ERROR_MESSAGE));
  });

  it('rethrows aborts untouched', async () => {
    const controller = new AbortController();
    controller.abort();
    const abort = new DOMException('Aborted', 'AbortError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abort));
    await expect(request('/me', { signal: controller.signal })).rejects.toBe(abort);
  });
});
