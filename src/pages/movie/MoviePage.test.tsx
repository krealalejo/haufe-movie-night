import { screen, waitFor, within } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { ALIEN_DETAIL, LISTS, watchList } from '@/test/fixtures';
import { renderApp } from '@/test/render';

function mockMovie(extra: Parameters<typeof mockApi>[0] = {}, lists = LISTS) {
  return mockApi({
    'GET /api/movies/348': { body: ALIEN_DETAIL },
    'GET /api/lists': { body: lists },
    ...extra,
  });
}

describe('MoviePage', () => {
  it('shows the movie facts, synopsis, ratings and where to watch', async () => {
    mockMovie();
    const { container } = renderApp('/movies/348');

    expect(await screen.findByRole('heading', { level: 1, name: 'Alien' })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Alien · Movie Night'));
    expect(container.querySelector(`img[src="${ALIEN_DETAIL.posterUrl}"]`)).toHaveAttribute(
      'alt',
      '',
    );
    expect(screen.getByText('1979 · 1 h 57 min · Horror, Science Fiction')).toBeInTheDocument();
    expect(screen.getByText('In space no one can hear you scream.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Ratings for Alien' })).toHaveTextContent('IMDb');
    const watch = screen.getByRole('region', { name: 'Where to watch Alien in ES' });
    expect(within(watch).getByRole('region', { name: 'Stream for Alien' })).toHaveTextContent(
      'Disney Plus',
    );
    expect(within(watch).getByRole('region', { name: 'Rent for Alien' })).toHaveTextContent(
      'Apple TV',
    );
    await expectNoAxeViolations(container);
  });

  it('fills unknown facts with readable placeholders', async () => {
    mockApi({
      'GET /api/movies/348': {
        body: {
          ...ALIEN_DETAIL,
          posterUrl: null,
          year: null,
          runtime: null,
          genres: [],
          overview: '',
        },
      },
      'GET /api/lists': { body: LISTS },
    });
    const { container } = renderApp('/movies/348');

    await screen.findByRole('heading', { level: 1, name: 'Alien' });
    expect(screen.getByText('Year unknown · Runtime unknown')).toBeInTheDocument();
    expect(screen.getByText('No synopsis available.')).toBeInTheDocument();
    expect(container.querySelector('[data-tone]')).toHaveTextContent('A');
  });

  it('adds the movie to the chosen list with tags and a note', async () => {
    const { requests } = mockMovie({
      'POST /api/lists/list-2/items': {
        status: 201,
        body: watchList('list-2', 'Rewatch classics'),
      },
    });
    const { user, container } = renderApp('/movies/348?list=list-2');

    const form = await screen.findByRole('region', { name: 'Add Alien to a list' });
    expect(within(form).getByRole('combobox', { name: 'List' })).toHaveTextContent(
      'Rewatch classics',
    );
    await user.type(within(form).getByLabelText('Mood tags'), 'scary{Enter}');
    await user.type(within(form).getByLabelText('Note (optional)'), '  Sam loves it  ');
    await expectNoAxeViolations(container);
    await user.click(within(form).getByRole('button', { name: 'Add to list' }));

    expect(await screen.findByText('Added to Rewatch classics')).toBeInTheDocument();
    const post = requests.find((request) => request.method === 'POST');
    expect(post?.body).toEqual({ tmdbId: 348, tags: ['scary'], note: 'Sam loves it' });
    await waitFor(() => expect(within(form).getByLabelText('Note (optional)')).toHaveValue(''));
    expect(within(form).queryByRole('list', { name: 'Mood tags added' })).not.toBeInTheDocument();
  });

  it('lets the user pick another list', async () => {
    const { requests } = mockMovie({
      'POST /api/lists/list-2/items': {
        status: 201,
        body: watchList('list-2', 'Rewatch classics'),
      },
    });
    const { user } = renderApp('/movies/348');

    const trigger = await screen.findByRole('combobox', { name: 'List' });
    expect(trigger).toHaveTextContent('With Sam');
    await user.click(trigger);
    await user.click(await screen.findByRole('option', { name: 'Rewatch classics' }));
    await user.click(screen.getByRole('button', { name: 'Add to list' }));

    await screen.findByText('Added to Rewatch classics');
    expect(requests.find((request) => request.method === 'POST')?.url.pathname).toBe(
      '/api/lists/list-2/items',
    );
  });

  it('shows why the movie could not be added', async () => {
    mockMovie({
      'POST /api/lists/list-1/items': {
        status: 409,
        body: { error: 'This movie is already on the list' },
      },
    });
    const { user } = renderApp('/movies/348');

    await user.click(await screen.findByRole('button', { name: 'Add to list' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This movie is already on the list');
  });

  it('sends unexpected add failures to the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockMovie();
    const { api } = await import('@/api/endpoints');
    vi.spyOn(api, 'addListItem').mockRejectedValue(new Error('boom'));
    const { user } = renderApp('/movies/348');

    await user.click(await screen.findByRole('button', { name: 'Add to list' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
  });

  it('points to list creation when the user has no lists', async () => {
    mockMovie({}, []);
    renderApp('/movies/348');

    expect(await screen.findByText(/You don’t have any lists yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create a list' })).toHaveAttribute('href', '/lists');
    expect(screen.queryByRole('button', { name: 'Add to list' })).not.toBeInTheDocument();
  });

  it('shows not found for invalid ids and unknown movies', async () => {
    mockApi({
      'GET /api/movies/999': { status: 404, body: { error: 'Movie not found' } },
      'GET /api/lists': { body: LISTS },
    });
    renderApp('/movies/abc');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
  });

  it('shows the API message for unknown movies', async () => {
    mockApi({
      'GET /api/movies/999': { status: 404, body: { error: 'Movie not found' } },
      'GET /api/lists': { body: LISTS },
    });
    renderApp('/movies/999');
    expect(await screen.findByText('Movie not found')).toBeInTheDocument();
  });
});
