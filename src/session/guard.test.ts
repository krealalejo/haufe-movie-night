import { screen, waitFor } from '@testing-library/react';
import { mockApi } from '@/test/fetchMock';
import { renderApp } from '@/test/render';
import { TEST_SESSION } from '@/test/session';
import { authUrl, requireSession, safeNext } from './guard';
import { sessionStore } from './store';

type GuardArgs = Parameters<typeof requireSession>;

const args = (url: string) =>
  ({ request: new Request(url), params: {}, context: {} }) as unknown as GuardArgs[0];

const next = vi.fn() as unknown as GuardArgs[1];

describe('safeNext', () => {
  it.each([
    ['/lists/1', '/lists/1'],
    ['/join/list/abc?x=1', '/join/list/abc?x=1'],
    [null, '/'],
    ['', '/'],
    ['https://evil.test', '/'],
    ['//evil.test', '/'],
    ['/\\evil.test', '/'],
    ['/login?next=/x', '/'],
    ['/register?next=/x', '/'],
  ])('maps %s to %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });
});

describe('authUrl', () => {
  it('keeps the destination unless it is the start page', () => {
    expect(authUrl('/login', '/join/list/abc')).toBe('/login?next=%2Fjoin%2Flist%2Fabc');
    expect(authUrl('/register', '/')).toBe('/register');
    expect(authUrl('/login', null)).toBe('/login');
  });
});

describe('requireSession', () => {
  it('redirects to the login screen with the destination', () => {
    let thrown: unknown;
    try {
      void requireSession(args('http://localhost/account?tab=1'), next);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Response);
    expect((thrown as Response).headers.get('Location')).toBe('/login?next=%2Faccount%3Ftab%3D1');
  });

  it('lets members through', () => {
    sessionStore.set(TEST_SESSION);
    expect(requireSession(args('http://localhost/account'), next)).toBeUndefined();
  });

  it('redirects before a member page loads its data', async () => {
    const { requests } = mockApi();
    const { router } = renderApp('/lists', { session: null });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Log in to Movie Night' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.search).toBe('?next=%2Flists'));
    expect(requests).toEqual([]);
  });
});
