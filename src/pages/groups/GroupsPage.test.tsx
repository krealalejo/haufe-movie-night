import { screen, waitFor, within } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { GROUPS, group } from '@/test/fixtures';
import { renderApp } from '@/test/render';

describe('GroupsPage', () => {
  it('shows my groups with their member counts', async () => {
    mockApi({ 'GET /api/groups': { body: GROUPS } });
    const { container } = renderApp('/groups');

    expect(await screen.findByRole('heading', { level: 1, name: 'My groups' })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('My groups · Movie Night'));
    const items = within(screen.getByRole('region', { name: 'Your groups' })).getAllByRole(
      'listitem',
    );
    expect(items).toHaveLength(2);
    const [first, second] = items as [HTMLElement, HTMLElement];
    expect(within(first).getByRole('link', { name: 'Office film club' })).toHaveAttribute(
      'href',
      '/groups/group-1',
    );
    expect(first).toHaveTextContent('3 members');
    expect(second).toHaveTextContent('1 member');
    expect(screen.getByRole('link', { name: 'Groups' })).toHaveAttribute('aria-current', 'page');
    await expectNoAxeViolations(container);
  });

  it('explains groups when there are none', async () => {
    mockApi({ 'GET /api/groups': { body: [] } });
    const { container } = renderApp('/groups');

    expect(await screen.findByRole('heading', { name: 'No groups yet' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Your groups' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('creates a group and opens it', async () => {
    const created = group('group-3', 'Family');
    const { requests } = mockApi({
      'GET /api/groups': { body: GROUPS },
      'POST /api/groups': { status: 201, body: created },
      'GET /api/groups/group-3': { body: created },
      'GET /api/groups/group-3/feed': { body: [] },
      'GET /api/lists': { body: [] },
    });
    const { user, router } = renderApp('/groups');

    await user.type(await screen.findByLabelText('Group name'), ' Family ');
    await user.click(screen.getByRole('button', { name: 'Create group' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Family' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/groups/group-3');
    expect(screen.getByText('Created Family')).toBeInTheDocument();
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({
      name: 'Family',
    });
  });

  it('asks for a name before creating', async () => {
    const { requests } = mockApi({ 'GET /api/groups': { body: GROUPS } });
    const { user } = renderApp('/groups');

    await user.click(await screen.findByRole('button', { name: 'Create group' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a name for the group.');
    expect(requests.some((request) => request.method === 'POST')).toBe(false);
  });
});
