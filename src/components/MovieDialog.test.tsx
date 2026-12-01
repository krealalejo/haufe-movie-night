import { screen, waitFor, within } from '@testing-library/react';
import { onlyMovieParamChanged } from '@/components/MovieLink';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { ALIEN, ALIEN_DETAIL, LISTS, fullList, watchList } from '@/test/fixtures';
import { renderApp } from '@/test/render';

function mockSearch(extra: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    'GET /api/movies/search': { body: [ALIEN] },
    'GET /api/movies/348': { body: ALIEN_DETAIL },
    'GET /api/lists': { body: LISTS },
    ...extra,
  });
}

describe('MovieDialog', () => {
  it('opens a movie over the current page and closes back to it with Escape', async () => {
    const { requests } = mockSearch();
    const { user, router, container } = renderApp('/search?q=alien');

    const link = await screen.findByRole('link', { name: 'Alien' });
    expect(link).toHaveAttribute('href', '/movies/348');
    await user.click(link);

    const dialog = await screen.findByRole('dialog', { name: 'Alien' });
    expect(router.state.location.pathname).toBe('/search');
    expect(router.state.location.search).toBe('?q=alien&movie=348');
    expect(within(dialog).getByText('1979 · 1 h 57 min · Horror, Science Fiction')).toBeVisible();
    expect(within(dialog).getByRole('region', { name: 'Ratings for Alien' })).toBeVisible();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Search movies', hidden: true }),
    ).toBeInTheDocument();
    expect(
      requests.filter((request) => request.url.pathname === '/api/movies/search'),
    ).toHaveLength(1);
    await expectNoAxeViolations(container);

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.search).toBe('?q=alien');
    expect(
      requests.filter((request) => request.url.pathname === '/api/movies/search'),
    ).toHaveLength(1);
  });

  it('closes with the close button and with the browser back button', async () => {
    mockSearch();
    const { user, router } = renderApp('/search?q=alien');

    await user.click(await screen.findByRole('link', { name: 'Alien' }));
    const dialog = await screen.findByRole('dialog', { name: 'Alien' });
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.search).toBe('?q=alien');

    await user.click(screen.getByRole('link', { name: 'Alien' }));
    await screen.findByRole('dialog', { name: 'Alien' });
    await router.navigate(-1);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('opens from a shared link and closes without leaving the page', async () => {
    mockSearch();
    const { user, router } = renderApp('/search?q=alien&movie=348');

    const dialog = await screen.findByRole('dialog', { name: 'Alien' });
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.pathname).toBe('/search');
    expect(router.state.location.search).toBe('?q=alien');
  });

  it('adds the movie from the dialog to the list the page was opened from', async () => {
    const { requests } = mockApi({
      'GET /api/lists/list-1': { body: fullList() },
      'GET /api/movies/348': { body: ALIEN_DETAIL },
      'GET /api/lists': { body: LISTS },
      'POST /api/lists/list-2/items': {
        status: 201,
        body: { ...watchList('list-2', 'Rewatch classics'), items: fullList().items },
      },
    });
    const { user } = renderApp('/lists/list-1');

    await user.click(await screen.findByRole('link', { name: 'Alien' }));
    const dialog = await screen.findByRole('dialog', { name: 'Alien' });
    const form = within(dialog).getByRole('region', { name: 'Add Alien to a list' });
    expect(within(form).getByRole('combobox', { name: 'List' })).toHaveTextContent('With Sam');
    await user.click(within(form).getByRole('combobox', { name: 'List' }));
    await user.click(await screen.findByRole('option', { name: 'Rewatch classics' }));
    await user.click(within(form).getByRole('button', { name: 'Add to list' }));

    expect(await screen.findByText('Added Alien to Rewatch classics')).toBeInTheDocument();
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({
      tmdbId: 348,
      tags: [],
      note: '',
    });
  });

  it('shows an error with a retry when the movie cannot be loaded', async () => {
    let attempts = 0;
    mockSearch({
      'GET /api/movies/348': () => {
        attempts += 1;
        return attempts === 1
          ? { status: 502, body: { error: 'The movie database is not answering' } }
          : { body: ALIEN_DETAIL };
      },
    });
    const { user } = renderApp('/search?q=alien&movie=348');

    const dialog = await screen.findByRole('dialog', { name: 'Movie not loaded' });
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'The movie database is not answering',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('dialog', { name: 'Alien' })).toBeInTheDocument();
  });

  it('keeps the full page for modified clicks', async () => {
    mockSearch();
    const { router } = renderApp('/search?q=alien');

    const link = await screen.findByRole('link', { name: 'Alien' });
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }));

    expect(router.state.location.search).toBe('?q=alien');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('onlyMovieParamChanged', () => {
  const url = (path: string) => new URL(path, 'http://localhost');

  it('is true when only the movie params change', () => {
    expect(onlyMovieParamChanged(url('/search?q=a'), url('/search?q=a&movie=1'))).toBe(true);
    expect(onlyMovieParamChanged(url('/lists/1?movie=1&movieList=1'), url('/lists/1'))).toBe(true);
  });

  it('is false for other changes and for no change', () => {
    expect(onlyMovieParamChanged(url('/search?q=a'), url('/search?q=b&movie=1'))).toBe(false);
    expect(onlyMovieParamChanged(url('/search?q=a'), url('/lists?movie=1'))).toBe(false);
    expect(onlyMovieParamChanged(url('/search?q=a'), url('/search?q=a'))).toBe(false);
  });
});
