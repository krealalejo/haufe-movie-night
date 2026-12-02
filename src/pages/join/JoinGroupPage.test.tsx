import { screen, waitFor } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { LISTS, group } from '@/test/fixtures';
import { renderApp, TEST_SESSION } from '@/test/render';

const CODE = 'mnopqrstuvwx';
const PREVIEW = `GET /api/groups/invite/${CODE}`;

describe('JoinGroupPage', () => {
  it('previews the group and joins it', async () => {
    const { requests } = mockApi({
      [PREVIEW]: { body: { name: 'Office film club', memberCount: 3 } },
      'POST /api/groups/join': { body: group() },
      'GET /api/groups/group-1': { body: group() },
      'GET /api/groups/group-1/feed': { body: [] },
      'GET /api/lists': { body: LISTS },
    });
    const { user, router, container } = renderApp(`/join/group/${CODE}`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Join “Office film club”' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Join Office film club · Movie Night'));
    expect(screen.getByText(/invited to a group with 3 members/)).toBeInTheDocument();
    await expectNoAxeViolations(container);

    await user.click(screen.getByRole('button', { name: 'Join the group' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Office film club' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/groups/group-1');
    expect(screen.getByText('You joined Office film club')).toBeInTheDocument();
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({
      inviteCode: CODE,
    });
  });

  it('says clearly when the invite is not valid', async () => {
    mockApi({ [PREVIEW]: { status: 404, body: { error: 'This invite link is not valid' } } });
    const { container } = renderApp(`/join/group/${CODE}`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Invite not valid' }),
    ).toBeInTheDocument();
    expect(screen.getByText('This invite link is not valid.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to my groups' })).toHaveAttribute(
      'href',
      '/groups',
    );
    expect(screen.queryByRole('button', { name: 'Join the group' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('shows why joining failed', async () => {
    mockApi({
      [PREVIEW]: { body: { name: 'Office film club', memberCount: 1 } },
      'POST /api/groups/join': { status: 404, body: { error: 'This invite link is not valid' } },
    });
    const { user } = renderApp(`/join/group/${CODE}`);

    expect(await screen.findByText(/invited to a group with 1 member\./)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Join the group' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This invite link is not valid');
  });

  it('lets a new visitor register first, then returns to the invite', async () => {
    mockApi({
      'POST /api/auth/register': { status: 201, body: TEST_SESSION },
      [PREVIEW]: { body: { name: 'Office film club', memberCount: 3 } },
    });
    const { user, router } = renderApp(`/join/group/${CODE}`, { session: null });

    await user.click(await screen.findByRole('link', { name: 'Create an account' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Create your Movie Night account' }),
    ).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Username' }), 'Ada');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Join “Office film club”' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/join/group/${CODE}`);
  });
});
