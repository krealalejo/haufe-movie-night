import { screen, waitFor, within } from '@testing-library/react';
import type { WatchList } from '../../../shared/types';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { fullList, GROUPS, HEAT, listItem, share, watchList } from '@/test/fixtures';
import { renderApp, TEST_SESSION } from '@/test/render';

const ITEM = '/api/lists/list-1/items/348';

function mockList(extra: Parameters<typeof mockApi>[0] = {}, list: WatchList = fullList()) {
  return mockApi({ 'GET /api/lists/list-1': { body: list }, ...extra });
}

async function findCard(title: string) {
  const link = await screen.findByRole('link', { name: title });
  const card = link.closest('article');
  if (!card) {
    throw new Error(`No card for ${title}`);
  }
  return within(card);
}

describe('ListPage', () => {
  it('shows pending and watched movies, members and the invite link', async () => {
    mockList();
    const { container } = renderApp('/lists/list-1');

    expect(await screen.findByRole('heading', { level: 1, name: 'With Sam' })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('With Sam · Movie Night'));
    expect(screen.getByRole('link', { name: 'Add a movie' })).toHaveAttribute(
      'href',
      '/search?list=list-1',
    );
    expect(screen.getByRole('link', { name: 'Pick for tonight' })).toHaveAttribute(
      'href',
      '/tonight?list=list-1',
    );

    const pending = screen.getByRole('region', { name: 'To watch (1 movie)' });
    expect(within(pending).getByRole('link', { name: 'Alien' })).toHaveAttribute(
      'href',
      '/movies/348?list=list-1',
    );
    expect(pending).toHaveTextContent('1979 · 1 h 57 min · TMDB 8.2/10');
    expect(pending).toHaveTextContent('“Sam loves it”');
    expect(pending).toHaveTextContent('Added by Sam');
    expect(within(pending).getByRole('list', { name: 'Tags' })).toHaveTextContent('scary');

    const watched = screen.getByRole('region', { name: 'Watched (1 movie)' });
    expect(watched).toHaveTextContent('1995 · 2 h 50 min');
    expect(watched).toHaveTextContent('Watched on 28 November 2026 by Ada, 4 stars.');

    const members = screen.getByRole('region', { name: 'Members' });
    expect(members).toHaveTextContent('Ada (you)');
    expect(members).toHaveTextContent('Sam');
    expect(within(members).getByLabelText('Invite link')).toHaveValue(
      `${window.location.origin}/join/list/abcdefghijkl`,
    );
    await expectNoAxeViolations(container);
  });

  it('explains an empty list', async () => {
    mockList({}, watchList('list-1', 'With Sam'));
    const { container } = renderApp('/lists/list-1');

    expect(await screen.findByRole('heading', { name: 'No movies yet' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Filter by mood' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('offers a pick for tonight only while movies are left to watch', async () => {
    mockList({}, { ...fullList(), items: [HEAT] });
    renderApp('/lists/list-1');

    expect(await screen.findByRole('link', { name: 'Add a movie' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Pick for tonight' })).not.toBeInTheDocument();
  });

  it('filters movies by mood tag', async () => {
    mockList();
    const { user, router } = renderApp('/lists/list-1');

    const filter = await screen.findByRole('navigation', { name: 'Filter by mood' });
    expect(
      within(filter)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['All moods', 'crime', 'long', 'scary']);
    expect(within(filter).getByRole('link', { name: 'All moods' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    await user.click(within(filter).getByRole('link', { name: 'crime' }));

    await waitFor(() => expect(router.state.location.search).toBe('?tag=crime'));
    expect(await screen.findByRole('region', { name: 'To watch (0 movies)' })).toHaveTextContent(
      'Nothing left to watch tagged “crime”.',
    );
    expect(screen.getByRole('region', { name: 'Watched (1 movie)' })).toHaveTextContent('Heat');
    expect(within(filter).getByRole('link', { name: 'crime' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('ignores a filter for a tag the list does not use', async () => {
    mockList();
    renderApp('/lists/list-1?tag=nope');

    expect(await screen.findByRole('region', { name: 'To watch (1 movie)' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All moods' })).toHaveAttribute('aria-current', 'true');
  });

  it('copies the invite link', async () => {
    mockList();
    const { user } = renderApp('/lists/list-1');

    await user.click(await screen.findByRole('button', { name: 'Copy link' }));

    expect(await screen.findByText('Invite link copied')).toBeInTheDocument();
    await expect(navigator.clipboard.readText()).resolves.toBe(
      `${window.location.origin}/join/list/abcdefghijkl`,
    );
  });

  it('says when the invite link could not be copied', async () => {
    mockList();
    const { user } = renderApp('/lists/list-1');
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));

    await user.click(await screen.findByRole('button', { name: 'Copy link' }));

    expect(
      await screen.findByText('Could not copy the link. Select it and copy it yourself.'),
    ).toBeInTheDocument();
  });

  it('edits the tags and note of a movie', async () => {
    const { requests } = mockList({ [`PATCH ${ITEM}`]: { body: fullList() } });
    const { user, container } = renderApp('/lists/list-1');

    const card = await findCard('Alien');
    await user.click(card.getByRole('button', { name: 'Edit tags and note: Alien' }));
    await waitFor(() => expect(card.getByLabelText('Mood tags')).toHaveFocus());
    await user.click(card.getByRole('button', { name: 'Remove tag scary' }));
    await user.type(card.getByLabelText('Mood tags'), 'space{Enter}');
    await user.clear(card.getByLabelText('Note (optional)'));
    await user.type(card.getByLabelText('Note (optional)'), ' Friday ');
    await expectNoAxeViolations(container);
    await user.click(card.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Saved changes to Alien')).toBeInTheDocument();
    expect(requests.find((request) => request.method === 'PATCH')?.body).toEqual({
      tags: ['space'],
      note: 'Friday',
    });
    await waitFor(() =>
      expect(card.getByRole('button', { name: 'Edit tags and note: Alien' })).toHaveFocus(),
    );
  });

  it('cancels editing without saving', async () => {
    const { requests } = mockList();
    const { user } = renderApp('/lists/list-1');

    const card = await findCard('Alien');
    await user.click(card.getByRole('button', { name: 'Edit tags and note: Alien' }));
    await user.click(card.getByRole('button', { name: 'Cancel' }));

    expect(card.queryByLabelText('Note (optional)')).not.toBeInTheDocument();
    expect(requests.every((request) => request.method === 'GET')).toBe(true);
  });

  it('marks a movie as watched with a rating', async () => {
    const watchedList = {
      ...fullList(),
      items: [
        listItem({
          watched: { at: '2026-12-01T20:00:00.000Z', by: TEST_SESSION.member, rating: 5 },
        }),
        HEAT,
      ],
    };
    let current = fullList();
    const { requests } = mockApi({
      'GET /api/lists/list-1': () => ({ body: current }),
      [`POST ${ITEM}/watched`]: () => {
        current = watchedList;
        return { body: watchedList };
      },
    });
    const { user, container } = renderApp('/lists/list-1');

    const card = await findCard('Alien');
    await user.click(card.getByRole('button', { name: 'Mark as watched: Alien' }));
    const rating = card.getByRole('radiogroup', { name: 'How was Alien?' });
    expect(within(rating).queryByRole('radio', { checked: true })).not.toBeInTheDocument();
    expect(card.getByText('No rating')).toBeInTheDocument();
    await user.click(within(rating).getByRole('radio', { name: '5 stars' }));
    expect(within(rating).getByRole('radio', { name: '5 stars' })).toBeChecked();
    await expectNoAxeViolations(container);
    await user.click(card.getByRole('button', { name: 'Mark as watched' }));

    expect(await screen.findByText('Alien marked as watched')).toBeInTheDocument();
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({ rating: 5 });
    expect(await screen.findByRole('region', { name: 'Watched (2 movies)' })).toHaveTextContent(
      'Watched on 1 December 2026 by Ada, 5 stars.',
    );
  });

  it('marks a movie as watched without a rating', async () => {
    const { requests } = mockList({ [`POST ${ITEM}/watched`]: { body: fullList() } });
    const { user } = renderApp('/lists/list-1');

    const card = await findCard('Alien');
    await user.click(card.getByRole('button', { name: 'Mark as watched: Alien' }));
    await user.click(card.getByRole('radio', { name: '3 stars' }));
    await user.click(card.getByRole('button', { name: 'Clear rating' }));
    expect(card.getByRole('radio', { name: '1 star' })).toHaveFocus();
    expect(card.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
    await user.click(card.getByRole('button', { name: 'Mark as watched' }));

    await screen.findByText('Alien marked as watched');
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({ rating: null });
  });

  it('moves a watched movie back to watch', async () => {
    const { requests } = mockList({
      'DELETE /api/lists/list-1/items/949/watched': { body: fullList() },
    });
    const { user } = renderApp('/lists/list-1');

    const card = await findCard('Heat');
    await user.click(card.getByRole('button', { name: 'Mark as not watched: Heat' }));

    expect(await screen.findByText('Heat moved back to watch')).toBeInTheDocument();
    expect(requests.some((request) => request.method === 'DELETE')).toBe(true);
  });

  it('removes a movie after confirming', async () => {
    const { requests } = mockList({ [`DELETE ${ITEM}`]: { body: fullList() } });
    const { user } = renderApp('/lists/list-1');

    const card = await findCard('Alien');
    await user.click(card.getByRole('button', { name: 'Remove: Alien' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Remove Alien?' });
    await user.click(within(dialog).getByRole('button', { name: 'Keep it' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(requests.some((request) => request.method === 'DELETE')).toBe(false);

    await user.click(card.getByRole('button', { name: 'Remove: Alien' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Yes, remove it',
      }),
    );

    expect(await screen.findByText('Alien removed from the list')).toBeInTheDocument();
    expect(requests.find((request) => request.method === 'DELETE')?.url.pathname).toBe(ITEM);
  });

  it('shows why a movie action failed on its card', async () => {
    mockList({ [`DELETE ${ITEM}`]: { status: 404, body: { error: 'Movie not on this list' } } });
    const { user } = renderApp('/lists/list-1');

    const card = await findCard('Alien');
    await user.click(card.getByRole('button', { name: 'Remove: Alien' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Yes, remove it',
      }),
    );

    expect(await card.findByRole('alert')).toHaveTextContent('Movie not on this list');
  });

  it('sends unexpected action failures to the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockList();
    const { api } = await import('@/api/endpoints');
    vi.spyOn(api, 'unmarkWatched').mockRejectedValue(new Error('boom'));
    const { user } = renderApp('/lists/list-1');

    const card = await findCard('Heat');
    await user.click(card.getByRole('button', { name: 'Mark as not watched: Heat' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
  });

  it('shows not found for lists the user cannot see', async () => {
    mockApi({ 'GET /api/lists/nope': { status: 404, body: { error: 'List not found' } } });
    renderApp('/lists/nope');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(screen.getByText('List not found')).toBeInTheDocument();
  });
});

describe('Share dialog', () => {
  async function openShare(extra: Parameters<typeof mockApi>[0] = {}) {
    const mock = mockList({ 'GET /api/groups': { body: GROUPS }, ...extra });
    const view = renderApp('/lists/list-1');
    const card = await findCard('Heat');
    await view.user.click(card.getByRole('button', { name: 'Share to groups: Heat' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Share Heat' }));
    await dialog.findByRole('group', { name: 'Groups' });
    return { ...mock, ...view, dialog };
  }

  it('is offered only for watched movies', async () => {
    mockList();
    renderApp('/lists/list-1');

    const alien = await findCard('Alien');
    expect(alien.queryByRole('button', { name: /Share to groups/ })).not.toBeInTheDocument();
  });

  it('shares a watched movie to the chosen groups with a comment and rating', async () => {
    const { dialog, user, requests } = await openShare({
      'POST /api/shares': { status: 201, body: [share()] },
    });

    expect(dialog.getByRole('checkbox', { name: 'Office film club' })).not.toBeChecked();
    expect(dialog.getByRole('radio', { name: '4 stars' })).toBeChecked();
    await expectNoAxeViolations(document.body);

    await user.click(dialog.getByRole('checkbox', { name: 'Office film club' }));
    await user.click(dialog.getByRole('checkbox', { name: 'Family' }));
    await user.type(dialog.getByLabelText('Comment (optional)'), ' Loved it ');
    expect(dialog.getByText('10/280 characters')).toBeInTheDocument();
    await user.click(dialog.getByRole('radio', { name: '5 stars' }));
    await user.click(dialog.getByRole('button', { name: 'Share' }));

    expect(await screen.findByText('Shared Heat with 2 groups')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({
      tmdbId: 949,
      groupIds: ['group-1', 'group-2'],
      comment: 'Loved it',
      rating: 5,
    });
    expect(requests.map((request) => `${request.method} ${request.url.pathname}`)).toEqual([
      'GET /api/lists/list-1',
      'GET /api/groups',
      'POST /api/shares',
    ]);
  });

  it('picks the only group by default', async () => {
    const { dialog } = await openShare({ 'GET /api/groups': { body: [GROUPS[0]] } });

    expect(dialog.getByRole('checkbox', { name: 'Office film club' })).toBeChecked();
  });

  it('asks for at least one group', async () => {
    const { dialog, user, requests } = await openShare();

    await user.click(dialog.getByRole('button', { name: 'Share' }));

    expect(await dialog.findByRole('alert')).toHaveTextContent('Pick at least one group.');
    expect(requests.some((request) => request.method === 'POST')).toBe(false);
  });

  it('shows why the share failed and keeps the dialog open', async () => {
    const { dialog, user } = await openShare({
      'POST /api/shares': { status: 404, body: { error: 'Group not found' } },
    });

    await user.click(dialog.getByRole('checkbox', { name: 'Family' }));
    await user.click(dialog.getByRole('button', { name: 'Share' }));

    expect(await dialog.findByRole('alert')).toHaveTextContent('Group not found');
    expect(screen.getByRole('dialog', { name: 'Share Heat' })).toBeInTheDocument();
  });

  it('closes without sharing and returns focus to the button', async () => {
    const { dialog, user } = await openShare();

    await user.click(dialog.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Share to groups: Heat' })).toHaveFocus();
  });

  it('points to the Groups page when I am in no group', async () => {
    mockList({ 'GET /api/groups': { body: [] } });
    const { user } = renderApp('/lists/list-1');

    await user.click(
      (await findCard('Heat')).getByRole('button', { name: 'Share to groups: Heat' }),
    );

    const dialog = within(await screen.findByRole('dialog', { name: 'Share Heat' }));
    expect(await dialog.findByRole('link', { name: 'Create or join a group' })).toHaveAttribute(
      'href',
      '/groups',
    );
    expect(dialog.queryByRole('button', { name: 'Share' })).not.toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
