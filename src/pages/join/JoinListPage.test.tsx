import { screen, waitFor } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { fullList } from '@/test/fixtures';
import { renderApp, TEST_SESSION } from '@/test/render';

const CODE = 'abcdefghijkl';
const PREVIEW = `GET /api/lists/invite/${CODE}`;

describe('JoinListPage', () => {
  it('previews the list and joins it', async () => {
    const { requests } = mockApi({
      [PREVIEW]: { body: { name: 'With Sam', memberCount: 2 } },
      'POST /api/lists/join': { body: fullList() },
      'GET /api/lists/list-1': { body: fullList() },
    });
    const { user, router, container } = renderApp(`/join/list/${CODE}`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Join “With Sam”' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Join With Sam · Movie Night'));
    expect(screen.getByText(/shared watchlist with 2 members/)).toBeInTheDocument();
    await expectNoAxeViolations(container);

    await user.click(screen.getByRole('button', { name: 'Join the list' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'With Sam' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/list-1');
    expect(screen.getByText('You joined With Sam')).toBeInTheDocument();
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({
      inviteCode: CODE,
    });
  });

  it('says clearly when the invite is not valid', async () => {
    mockApi({ [PREVIEW]: { status: 404, body: { error: 'This invite link is not valid' } } });
    const { container } = renderApp(`/join/list/${CODE}`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Invite not valid' }),
    ).toBeInTheDocument();
    expect(screen.getByText('This invite link is not valid.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to my lists' })).toHaveAttribute('href', '/lists');
    expect(screen.queryByRole('button', { name: 'Join the list' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('treats a malformed code as not valid', async () => {
    mockApi({
      'GET /api/lists/invite/short': {
        status: 400,
        body: { error: 'This invite link is not valid' },
      },
    });
    renderApp('/join/list/short');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Invite not valid' }),
    ).toBeInTheDocument();
  });

  it('sends other preview failures to the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockApi({ [PREVIEW]: { status: 500, body: { error: 'Server down' } } });
    renderApp(`/join/list/${CODE}`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Server down')).toBeInTheDocument();
  });

  it('shows why joining failed', async () => {
    mockApi({
      [PREVIEW]: { body: { name: 'With Sam', memberCount: 2 } },
      'POST /api/lists/join': { status: 404, body: { error: 'This invite link is not valid' } },
    });
    const { user } = renderApp(`/join/list/${CODE}`);

    await user.click(await screen.findByRole('button', { name: 'Join the list' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This invite link is not valid');
  });

  it('sends unexpected join failures to the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockApi({ [PREVIEW]: { body: { name: 'With Sam', memberCount: 1 } } });
    const { api } = await import('@/api/endpoints');
    vi.spyOn(api, 'joinList').mockRejectedValue(new Error('boom'));
    const { user } = renderApp(`/join/list/${CODE}`);

    expect(await screen.findByText(/shared watchlist with 1 member\./)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Join the list' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
  });

  it('asks a new visitor to log in first, then returns to the invite', async () => {
    mockApi({
      'POST /api/auth/login': { body: TEST_SESSION },
      [PREVIEW]: { body: { name: 'With Sam', memberCount: 2 } },
    });
    const { user, router } = renderApp(`/join/list/${CODE}`, { session: null });

    expect(
      await screen.findByText(
        'Log in or create an account first, then you will join the invite you opened.',
      ),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText('Username'), 'Ada');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Join “With Sam”' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/join/list/${CODE}`);
  });
});
