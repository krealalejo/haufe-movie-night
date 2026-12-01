import { screen, within } from '@testing-library/react';
import type { CatalogRow } from '../../../shared/types';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { renderApp } from '@/test/render';

const ROWS: CatalogRow[] = [
  {
    genreId: 28,
    genre: 'Action',
    movies: [
      {
        tmdbId: 603,
        title: 'The Matrix',
        year: 1999,
        posterUrl: 'https://image.tmdb.org/t/p/w342/matrix.jpg',
        overview: '',
        tmdbRating: 8.2,
      },
      { tmdbId: 1, title: 'Untitled', year: null, posterUrl: null, overview: '', tmdbRating: null },
    ],
  },
  {
    genreId: 878,
    genre: 'Science Fiction',
    movies: [
      {
        tmdbId: 348,
        title: 'Alien',
        year: 1979,
        posterUrl: null,
        overview: '',
        tmdbRating: 8.1,
      },
    ],
  },
];

function useTextSize(textSize: number) {
  localStorage.setItem('movie-night:display', JSON.stringify({ textSize, theme: 'light' }));
}

describe('CatalogPage', () => {
  it('shows a row of movies per genre with links to each movie', async () => {
    mockApi({ 'GET /api/catalog': { body: ROWS } });
    renderApp('/');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Browse movies' }),
    ).toBeInTheDocument();
    const action = screen.getByRole('region', { name: 'Action' });
    expect(within(action).getAllByRole('listitem')).toHaveLength(2);
    expect(within(action).getByRole('link', { name: 'The Matrix' })).toHaveAttribute(
      'href',
      '/movies/603',
    );
    expect(within(action).getAllByRole('article')[0]).toHaveTextContent(
      'TMDB rating 8.2 out of 10',
    );
    expect(within(action).getByText('Year unknown')).toBeInTheDocument();
    expect(within(action).getByText('No TMDB rating')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Science Fiction' })).getByRole('link', {
        name: 'Alien',
      }),
    ).toBeInTheDocument();
  });

  it('links every genre from the top of the page to its heading', async () => {
    mockApi({ 'GET /api/catalog': { body: ROWS } });
    renderApp('/');

    const genres = await screen.findByRole('navigation', { name: 'Genres' });
    const link = within(genres).getByRole('link', { name: 'Science Fiction' });
    expect(link).toHaveAttribute('href', '#genre-878');
    expect(screen.getByRole('heading', { level: 2, name: 'Science Fiction' })).toHaveAttribute(
      'id',
      'genre-878',
    );
  });

  it('scrolls a row with its Previous and Next buttons', async () => {
    const scrollBy = vi.fn();
    HTMLElement.prototype.scrollBy = scrollBy;
    mockApi({ 'GET /api/catalog': { body: ROWS } });
    const { user } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Next Action movies' }));
    await user.click(screen.getByRole('button', { name: 'Previous Action movies' }));

    expect(scrollBy).toHaveBeenCalledTimes(2);
    expect(scrollBy.mock.calls[0]?.[0].left).toBeGreaterThanOrEqual(0);
    expect(scrollBy.mock.calls[1]?.[0].left).toBeLessThanOrEqual(0);
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollBy');
  });

  it('wraps the rows into a grid without scroll buttons at large text sizes', async () => {
    useTextSize(150);
    mockApi({ 'GET /api/catalog': { body: ROWS } });
    renderApp('/');

    await screen.findByRole('heading', { level: 1, name: 'Browse movies' });
    expect(screen.queryByRole('button', { name: /Next .* movies/ })).not.toBeInTheDocument();
    const list = within(screen.getByRole('region', { name: 'Action' })).getByRole('list');
    expect(list).not.toHaveClass('md:overflow-x-auto');
    expect(screen.getByRole('link', { name: 'The Matrix' })).toBeInTheDocument();
  });

  it('says when there is nothing to browse', async () => {
    mockApi({ 'GET /api/catalog': { body: [] } });
    renderApp('/');

    expect(await screen.findByText('Nothing to browse right now')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Genres' })).not.toBeInTheDocument();
  });

  it('shows the API error when the movie database is down', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockApi({
      'GET /api/catalog': {
        status: 502,
        body: { error: 'The movie database is not answering right now. Try again shortly.' },
      },
    });
    renderApp('/');

    expect(
      await screen.findByText('The movie database is not answering right now. Try again shortly.'),
    ).toBeInTheDocument();
  });

  it.each([100, 200])('has no axe violations at %s%% text', async (textSize) => {
    useTextSize(textSize);
    mockApi({ 'GET /api/catalog': { body: ROWS } });
    const { container } = renderApp('/');
    await screen.findByRole('heading', { level: 1, name: 'Browse movies' });
    await expectNoAxeViolations(container);
  });
});
