import { screen, waitFor, within } from '@testing-library/react';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi, type MockResponse } from '@/test/fetchMock';
import { LISTS, feedPage, group, share, watchList } from '@/test/fixtures';
import { renderApp } from '@/test/render';
import { FEED_PAGE_SIZE, groupAction, groupFeedLoader } from './GroupPage';

const FEED = 'GET /api/groups/group-1/feed';

function mockGroup(
  overrides: Record<string, MockResponse | ((r: { url: URL }) => MockResponse)> = {},
) {
  return mockApi({
    'GET /api/groups/group-1': { body: group() },
    [FEED]: { body: [share()] },
    'GET /api/lists': { body: LISTS },
    ...overrides,
  });
}

function shareCard(title: string) {
  return screen.getByRole('link', { name: title }).closest('article') as HTMLElement;
}

describe('GroupPage', () => {
  it('shows the feed, the members and the invite link', async () => {
    mockGroup();
    const { container } = renderApp('/groups/group-1');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Office film club' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Office film club · Movie Night'));
    const feed = screen.getByRole('region', { name: 'Shared movies' });
    expect(within(feed).getAllByRole('article')).toHaveLength(1);
    const card = within(shareCard('Alien'));
    expect(card.getByRole('link', { name: 'Alien' })).toHaveAttribute('href', '/movies/348');
    expect(card.getByText('1979')).toBeInTheDocument();
    expect(card.getByText('Shared by Sam on 29 November 2026, 5 stars.')).toBeInTheDocument();
    expect(card.getByText('“Still terrifying”')).toBeInTheDocument();
    expect(card.getByRole('combobox', { name: 'My list' })).toHaveTextContent('With Sam');

    const members = within(screen.getByRole('region', { name: 'Members' }));
    expect(members.getByText('Ada (you)')).toBeInTheDocument();
    expect(members.getByText('Sam')).toBeInTheDocument();
    expect(members.getByLabelText('Invite link')).toHaveValue(
      `${window.location.origin}/join/group/mnopqrstuvwx`,
    );
    expect(screen.queryByRole('button', { name: 'Load older' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Groups' })).toHaveAttribute('aria-current', 'page');
    await expectNoAxeViolations(container);
  });

  it('shows shares without a year, rating or comment', async () => {
    mockGroup({ [FEED]: { body: feedPage(1) } });
    renderApp('/groups/group-1');

    await screen.findByRole('link', { name: 'Movie 0' });
    const card = within(shareCard('Movie 0'));
    expect(card.getByText('Year unknown')).toBeInTheDocument();
    expect(card.getByText('Shared by Sam on 30 November 2026.')).toBeInTheDocument();
  });

  it('explains how to share when the feed is empty', async () => {
    mockGroup({ [FEED]: { body: [] } });
    const { container } = renderApp('/groups/group-1');

    expect(await screen.findByRole('heading', { name: 'Nothing shared yet' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Shared movies' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('loads older shares and moves focus to the first new one', async () => {
    const first = feedPage(FEED_PAGE_SIZE);
    const older = feedPage(5, FEED_PAGE_SIZE);
    const { requests } = mockGroup({
      [FEED]: ({ url }) => ({ body: url.searchParams.has('before') ? older : first }),
    });
    const { user, container } = renderApp('/groups/group-1');

    await user.click(await screen.findByRole('button', { name: 'Load older' }));

    expect(await screen.findByText('That is everything shared in this group.')).toBeInTheDocument();
    const feed = within(screen.getByRole('region', { name: 'Shared movies' }));
    const firstNew = feed.getByRole('link', { name: `Movie ${FEED_PAGE_SIZE}` });
    await waitFor(() => expect(firstNew).toHaveFocus());
    expect(feed.getAllByRole('article')).toHaveLength(FEED_PAGE_SIZE + 5);
    expect(screen.queryByRole('button', { name: 'Load older' })).not.toBeInTheDocument();
    const olderRequest = requests.find((request) => request.url.searchParams.has('before'));
    expect(olderRequest?.url.searchParams.get('before')).toBe(first.at(-1)?.sharedAt);
    await expectNoAxeViolations(container);
  });

  it('keeps offering older shares while pages are full', async () => {
    mockGroup({
      [FEED]: ({ url }) => ({
        body: url.searchParams.has('before')
          ? feedPage(FEED_PAGE_SIZE, FEED_PAGE_SIZE)
          : feedPage(FEED_PAGE_SIZE),
      }),
    });
    const { user } = renderApp('/groups/group-1');

    await user.click(await screen.findByRole('button', { name: 'Load older' }));

    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(FEED_PAGE_SIZE * 2));
    expect(screen.getByRole('button', { name: 'Load older' })).toBeEnabled();
  });

  it('moves focus to the feed heading when no older shares are left', async () => {
    mockGroup({
      [FEED]: ({ url }) => ({
        body: url.searchParams.has('before') ? [] : feedPage(FEED_PAGE_SIZE),
      }),
    });
    const { user } = renderApp('/groups/group-1');

    await user.click(await screen.findByRole('button', { name: 'Load older' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 2, name: 'Shared movies' })).toHaveFocus(),
    );
    expect(screen.getByText('That is everything shared in this group.')).toBeInTheDocument();
  });

  it('shows why older shares could not be loaded and lets the user retry', async () => {
    mockGroup({
      [FEED]: ({ url }) =>
        url.searchParams.has('before')
          ? { status: 500, body: { error: 'Server down' } }
          : { body: feedPage(FEED_PAGE_SIZE) },
    });
    const { user } = renderApp('/groups/group-1');

    await user.click(await screen.findByRole('button', { name: 'Load older' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Server down');
    expect(screen.getByRole('button', { name: 'Load older' })).toBeEnabled();
  });

  it('adds a shared movie to my first list', async () => {
    const { requests } = mockGroup({
      'POST /api/lists/list-1/items': { status: 201, body: watchList('list-1', 'With Sam') },
    });
    const { user } = renderApp('/groups/group-1');

    await user.click(await screen.findByRole('button', { name: 'Add to my list: Alien' }));

    expect(await screen.findByText('Added Alien to With Sam')).toBeInTheDocument();
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({ tmdbId: 348 });
    expect(requests.map((request) => `${request.method} ${request.url.pathname}`)).toEqual([
      'GET /api/groups/group-1',
      'GET /api/groups/group-1/feed',
      'GET /api/lists',
      'POST /api/lists/list-1/items',
    ]);
  });

  it('adds a shared movie to another list', async () => {
    const { requests } = mockGroup({
      'POST /api/lists/list-2/items': {
        status: 201,
        body: watchList('list-2', 'Rewatch classics'),
      },
    });
    const { user } = renderApp('/groups/group-1');

    await user.click(await screen.findByRole('combobox', { name: 'My list' }));
    await user.click(await screen.findByRole('option', { name: 'Rewatch classics' }));
    await user.click(screen.getByRole('button', { name: 'Add to my list: Alien' }));

    expect(await screen.findByText('Added Alien to Rewatch classics')).toBeInTheDocument();
    expect(requests.find((request) => request.method === 'POST')?.url.pathname).toBe(
      '/api/lists/list-2/items',
    );
  });

  it('shows on the item when the movie is already on the list', async () => {
    mockGroup({
      'POST /api/lists/list-1/items': {
        status: 409,
        body: { error: 'This movie is already on the list' },
      },
    });
    const { user } = renderApp('/groups/group-1');

    await user.click(await screen.findByRole('button', { name: 'Add to my list: Alien' }));

    expect(await within(shareCard('Alien')).findByRole('alert')).toHaveTextContent(
      'This movie is already on the list',
    );
  });

  it('points to the Lists page when I have no lists', async () => {
    mockGroup({ 'GET /api/lists': { body: [] } });
    renderApp('/groups/group-1');

    const card = within(await screen.findByRole('article'));
    expect(card.getByRole('link', { name: 'Create a list' })).toHaveAttribute('href', '/lists');
    expect(card.queryByRole('button', { name: /Add to my list/ })).not.toBeInTheDocument();
  });

  it('sends a missing group to the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockGroup({ 'GET /api/groups/group-1': { status: 404, body: { error: 'Group not found' } } });
    renderApp('/groups/group-1');

    expect(await screen.findByText('Group not found')).toBeInTheDocument();
  });
});

function actionArgs(fields: Record<string, string>): ActionFunctionArgs {
  const body = new FormData();
  Object.entries(fields).forEach(([key, value]) => body.set(key, value));
  return {
    request: new Request('http://localhost/groups/group-1', { method: 'POST', body }),
    params: { id: 'group-1' },
    context: {},
  } as unknown as ActionFunctionArgs;
}

describe('groupAction', () => {
  it('rejects an unknown movie', async () => {
    await expect(groupAction(actionArgs({ tmdbId: 'x', listId: 'list-1' }))).rejects.toMatchObject({
      status: 400,
    });
  });

  it('asks for a list', async () => {
    await expect(groupAction(actionArgs({ tmdbId: '348' }))).resolves.toEqual({
      error: 'Choose a list.',
    });
  });

  it('rethrows unexpected failures', async () => {
    const { api } = await import('@/api/endpoints');
    vi.spyOn(api, 'addListItem').mockRejectedValue(new Error('boom'));
    await expect(groupAction(actionArgs({ tmdbId: '348', listId: 'list-1' }))).rejects.toThrow(
      'boom',
    );
  });
});

describe('groupFeedLoader', () => {
  it('rethrows unexpected failures', async () => {
    const { api } = await import('@/api/endpoints');
    vi.spyOn(api, 'getFeed').mockRejectedValue(new Error('boom'));
    const args = {
      request: new Request('http://localhost/groups/group-1/feed'),
      params: { id: 'group-1' },
    } as unknown as LoaderFunctionArgs;
    await expect(groupFeedLoader(args)).rejects.toThrow('boom');
  });
});
