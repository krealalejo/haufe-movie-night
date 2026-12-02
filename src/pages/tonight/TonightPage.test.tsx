import { screen, waitFor, within } from '@testing-library/react';
import type { TonightPicks, WatchList } from '../../../shared/types';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi, type RecordedRequest } from '@/test/fetchMock';
import { ALIEN_DETAIL, fullList, HEAT, LISTS, listItem, watchList } from '@/test/fixtures';
import { allowMotion } from '@/test/motion';
import { renderApp } from '@/test/render';

const ALIEN_ITEM = listItem();
const ARRIVAL = listItem({
  tmdbId: 329865,
  title: 'Arrival',
  year: 2016,
  runtime: 116,
  tmdbRating: 7.6,
  tags: ['slow'],
  note: '',
});
const LIST: WatchList = { ...fullList(), items: [ALIEN_ITEM, ARRIVAL, HEAT] };
const PICKS: TonightPicks = { picks: [ALIEN_ITEM, ARRIVAL], surprise: ARRIVAL, candidates: 2 };
const ARRIVAL_DETAIL = {
  ...ALIEN_DETAIL,
  tmdbId: 329865,
  title: 'Arrival',
  ratings: [{ source: 'IMDb', value: '7.9/10' }],
  providers: [],
};

function mockTonight(extra: Parameters<typeof mockApi>[0] = {}) {
  return mockApi({
    'GET /api/lists': { body: LISTS },
    'GET /api/lists/list-1': { body: LIST },
    'GET /api/lists/list-1/tonight': { body: PICKS },
    'GET /api/movies/348': { body: ALIEN_DETAIL },
    'GET /api/movies/329865': { body: ARRIVAL_DETAIL },
    ...extra,
  });
}

function tonightQueries(requests: RecordedRequest[]) {
  return requests
    .filter((request) => request.url.pathname.endsWith('/tonight'))
    .map((request) => Object.fromEntries(request.url.searchParams));
}

describe('TonightPage', () => {
  it('picks from the first list with every rating and where to watch', async () => {
    const { requests } = mockTonight();
    const { container } = renderApp('/tonight');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'What to watch tonight' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Tonight · Movie Night'));
    expect(screen.getByRole('link', { name: 'Tonight' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('combobox', { name: 'List' })).toHaveTextContent('With Sam');
    expect(tonightQueries(requests)).toEqual([{}]);

    const picks = screen.getByRole('region', { name: 'Tonight’s picks' });
    expect(within(picks).getByRole('status')).toHaveTextContent(
      '2 movies match. Here are the top 2, by TMDB rating.',
    );
    const cards = within(picks).getAllByRole('article');
    expect(cards).toHaveLength(2);
    const [alien, arrival] = cards as [HTMLElement, HTMLElement];
    expect(within(alien).getByRole('heading', { level: 3, name: 'Alien' })).toBeInTheDocument();
    expect(alien).toHaveTextContent('1979 · 1 h 57 min · Horror');
    expect(within(alien).getByRole('region', { name: 'Ratings for Alien' })).toHaveTextContent(
      'Rotten Tomatoes93%',
    );
    const watch = within(alien).getByRole('region', { name: 'Where to watch in ES for Alien' });
    expect(within(watch).getByRole('region', { name: 'Stream for Alien' })).toBeInTheDocument();
    expect(watch).toHaveTextContent('Disney Plus');
    expect(arrival).toHaveTextContent('Not available to stream, rent or buy in ES right now.');
    await expectNoAxeViolations(container);
  });

  it('offers the moods of movies still to watch and every runtime', async () => {
    mockTonight();
    renderApp('/tonight');

    const mood = await screen.findByRole('group', { name: 'Mood' });
    expect(
      within(mood)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Any mood', 'scary', 'slow']);
    expect(within(mood).getByRole('button', { name: 'Any mood' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const length = screen.getByRole('group', { name: 'Maximum length' });
    expect(within(length).getAllByRole('button')).toHaveLength(4);
    expect(within(length).getByRole('button', { name: 'Any length' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('filters by mood and maximum length', async () => {
    const { requests } = mockTonight();
    const { user, router, container } = renderApp('/tonight');

    const mood = await screen.findByRole('group', { name: 'Mood' });
    await user.click(within(mood).getByRole('button', { name: 'scary' }));
    expect(within(mood).getByRole('button', { name: 'scary' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(
      within(screen.getByRole('group', { name: 'Maximum length' })).getByRole('button', {
        name: 'Up to 2 h',
      }),
    );
    await expectNoAxeViolations(container);
    await user.click(screen.getByRole('button', { name: 'Show picks' }));

    await waitFor(() =>
      expect(router.state.location.search).toBe('?list=list-1&tag=scary&runtime=120'),
    );
    await waitFor(() =>
      expect(tonightQueries(requests).at(-1)).toEqual({ tag: 'scary', maxRuntime: '120' }),
    );
  });

  it('goes back to any mood when the chosen mood is pressed again', async () => {
    mockTonight();
    const { user, router } = renderApp('/tonight?tag=scary');

    const mood = await screen.findByRole('group', { name: 'Mood' });
    await user.click(within(mood).getByRole('button', { name: 'scary' }));
    await user.click(screen.getByRole('button', { name: 'Show picks' }));

    await waitFor(() => expect(router.state.location.search).toContain('tag=any'));
  });

  it('reads the list and filters from the address and ignores unknown values', async () => {
    const other = { ...watchList('list-2', 'Rewatch classics'), items: [ALIEN_ITEM] };
    const { requests } = mockTonight({
      'GET /api/lists/list-2': { body: other },
      'GET /api/lists/list-2/tonight': { body: PICKS },
    });
    renderApp('/tonight?list=list-2&tag=scary&runtime=90');

    expect(await screen.findByRole('combobox', { name: 'List' })).toHaveTextContent(
      'Rewatch classics',
    );
    expect(tonightQueries(requests)).toEqual([{ tag: 'scary', maxRuntime: '90' }]);
  });

  it('ignores moods and lengths it does not know', async () => {
    const { requests } = mockTonight();
    renderApp('/tonight?list=nope&tag=unknown&runtime=7');

    await screen.findByRole('region', { name: 'Tonight’s picks' });
    expect(requests.some((request) => request.url.pathname === '/api/lists/list-1')).toBe(true);
    expect(tonightQueries(requests)).toEqual([{}]);
  });

  it('asks to show picks before listing the moods of another list', async () => {
    mockTonight();
    const { user } = renderApp('/tonight');

    await user.click(await screen.findByRole('combobox', { name: 'List' }));
    await user.click(await screen.findByRole('option', { name: 'Rewatch classics' }));

    expect(
      await screen.findByText('Show picks to see the moods used in this list.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Mood' })).not.toBeInTheDocument();
  });

  it('says clearly when nothing matches', async () => {
    mockTonight({
      'GET /api/lists/list-1/tonight': { body: { picks: [], surprise: null, candidates: 0 } },
    });
    const { container } = renderApp('/tonight');

    expect(
      await screen.findByRole('heading', { name: 'Nothing matches tonight' }),
    ).toBeInTheDocument();
    expect(screen.getByText('No movies match.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add more movies to this list' })).toHaveAttribute(
      'href',
      '/search?list=list-1',
    );
    expect(screen.queryByRole('button', { name: 'Surprise me' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('counts a single match', async () => {
    mockTonight({
      'GET /api/lists/list-1/tonight': {
        body: { picks: [ALIEN_ITEM], surprise: ALIEN_ITEM, candidates: 1 },
      },
    });
    renderApp('/tonight');

    expect(await screen.findByText('1 movie matches.')).toBeInTheDocument();
  });

  it('still shows a pick when its ratings cannot be loaded', async () => {
    mockTonight({ 'GET /api/movies/348': { status: 502, body: { error: 'TMDB is down' } } });
    renderApp('/tonight');

    const picks = await screen.findByRole('region', { name: 'Tonight’s picks' });
    const [alien] = within(picks).getAllByRole('article') as [HTMLElement];
    expect(alien).toHaveTextContent(
      'Ratings and where to watch could not be loaded right now. Open the movie page to try again.',
    );
  });

  it('shows a pick with unknown facts and no poster', async () => {
    const bare = listItem({ posterUrl: null, year: null, runtime: null, genres: [] });
    mockTonight({
      'GET /api/lists/list-1/tonight': { body: { picks: [bare], surprise: null, candidates: 1 } },
    });
    renderApp('/tonight');

    expect(await screen.findByText('Year and runtime unknown')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Can’t decide?' })).not.toBeInTheDocument();
  });

  it('reveals a surprise pick and draws again', async () => {
    let draws = 0;
    const { requests } = mockTonight({
      'GET /api/lists/list-1/tonight': () => {
        draws += 1;
        return { body: draws === 1 ? PICKS : { ...PICKS, surprise: ALIEN_ITEM } };
      },
    });
    const { user, container } = renderApp('/tonight?tag=scary&runtime=120');

    const surprise = await screen.findByRole('region', { name: 'Can’t decide?' });
    expect(within(surprise).queryByRole('article')).not.toBeInTheDocument();
    await user.click(within(surprise).getByRole('button', { name: 'Surprise me' }));

    expect(within(surprise).getByRole('heading', { name: 'Arrival' })).toBeInTheDocument();
    expect(within(surprise).getByText('Surprise pick: Arrival')).toBeInTheDocument();
    await expectNoAxeViolations(container);

    const loaded = requests.length;
    await user.click(within(surprise).getByRole('button', { name: 'Surprise me again' }));

    expect(await within(surprise).findByText('Surprise pick: Alien')).toBeInTheDocument();
    expect(within(surprise).getByRole('heading', { name: 'Alien' })).toBeInTheDocument();
    expect(
      requests.slice(loaded).map((request) => `${request.method} ${request.url.pathname}`),
    ).toEqual(['GET /api/lists/list-1/tonight', 'GET /api/movies/348']);
    expect(tonightQueries(requests)).toEqual([
      { tag: 'scary', maxRuntime: '120' },
      { tag: 'scary', maxRuntime: '120' },
    ]);
  });

  it('shuffles the candidates before landing on the surprise pick', async () => {
    allowMotion();
    mockTonight();
    const { user } = renderApp('/tonight');

    const surprise = await screen.findByRole('region', { name: 'Can’t decide?' });
    await user.click(within(surprise).getByRole('button', { name: 'Surprise me' }));

    expect(within(surprise).getByText('Shuffling…')).toBeInTheDocument();
    expect(within(surprise).getByRole('button', { name: 'Surprise me again' })).toBeDisabled();
    expect(within(surprise).queryByText('Surprise pick: Arrival')).not.toBeInTheDocument();

    expect(
      await within(surprise).findByText('Surprise pick: Arrival', undefined, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(within(surprise).queryByText('Shuffling…')).not.toBeInTheDocument();
    expect(within(surprise).getByRole('heading', { name: 'Arrival' })).toBeInTheDocument();
  });

  it('points to list creation when there are no lists', async () => {
    mockApi({ 'GET /api/lists': { body: [] } });
    const { container } = renderApp('/tonight');

    expect(await screen.findByRole('heading', { name: 'No lists yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create a list' })).toHaveAttribute('href', '/lists');
    await expectNoAxeViolations(container);
  });
});
