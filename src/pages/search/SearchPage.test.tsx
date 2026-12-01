import { screen, within, waitFor } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { ALIEN } from '@/test/fixtures';
import { renderApp } from '@/test/render';

describe('SearchPage', () => {
  it('invites a search before there is a query', async () => {
    const { container } = renderApp('/search');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Search movies' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Type a title to find a movie, its ratings and where to watch it.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Search' })).toHaveAttribute('aria-current', 'page');
    await expectNoAxeViolations(container);
  });

  it('searches and shows the results as cards', async () => {
    const { requests } = mockApi({
      'GET /api/movies/search': { body: [ALIEN, { ...ALIEN, tmdbId: 679, title: 'Aliens' }] },
    });
    const { user, router, container } = renderApp('/search');

    await user.type(await screen.findByLabelText('Movie title'), 'alien');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    const results = await screen.findByRole('region', { name: 'Results for “alien”' });
    expect(within(results).getAllByRole('listitem')).toHaveLength(2);
    expect(within(results).getByText('2 movies found')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?q=alien');
    expect(requests[0]?.url.searchParams.get('q')).toBe('alien');
    await waitFor(() => expect(document.title).toBe('Search: alien · Movie Night'));
    await expectNoAxeViolations(container);
  });

  it('keeps the chosen list on results and new searches', async () => {
    mockApi({ 'GET /api/movies/search': { body: [ALIEN] } });
    const { user, router } = renderApp('/search?q=alien&list=list-1');

    expect(await screen.findByText('1 movie found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Alien' })).toHaveAttribute(
      'href',
      '/movies/348?list=list-1',
    );

    const input = screen.getByLabelText('Movie title');
    await user.clear(input);
    await user.type(input, 'heat{Enter}');

    await screen.findByRole('region', { name: 'Results for “heat”' });
    expect(router.state.location.search).toBe('?q=heat&list=list-1');
  });

  it('says when nothing matches', async () => {
    mockApi({ 'GET /api/movies/search': { body: [] } });
    renderApp('/search?q=zzzz');

    expect(await screen.findByRole('heading', { name: 'No movies match' })).toBeInTheDocument();
    expect(screen.getByText('0 movies found')).toBeInTheDocument();
  });

  it('shows the API error with a retry', async () => {
    mockApi({
      'GET /api/movies/search': { status: 502, body: { error: 'TMDB is not responding' } },
    });
    renderApp('/search?q=alien');

    expect(await screen.findByRole('alert')).toHaveTextContent('TMDB is not responding');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
