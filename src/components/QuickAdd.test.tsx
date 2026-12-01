import { screen, waitFor } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { ALIEN, LISTS, fullList } from '@/test/fixtures';
import { renderApp } from '@/test/render';

const CATALOG = [{ genreId: 27, genre: 'Horror', movies: [ALIEN] }];

describe('QuickAdd', () => {
  it('adds a movie from a Browse card to the chosen list', async () => {
    const { requests } = mockApi({
      'GET /api/catalog': { body: CATALOG },
      'GET /api/lists': { body: LISTS },
      'POST /api/lists/list-1/items': { status: 201, body: fullList() },
    });
    const { user, container } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Add Alien to a list' }));
    const item = await screen.findByRole('menuitem', { name: 'With Sam' });
    await expectNoAxeViolations(container);
    await user.click(item);

    expect(await screen.findByText('Added Alien to With Sam')).toBeInTheDocument();
    const trigger = screen.getByRole('button', { name: 'Add Alien to a list' });
    expect(trigger.querySelector('[data-confirmed]')).not.toBeNull();
    await waitFor(() => expect(trigger.querySelector('[data-confirmed]')).toBeNull(), {
      timeout: 2500,
    });
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({
      tmdbId: 348,
      tags: [],
      note: '',
    });

    await user.click(screen.getByRole('button', { name: 'Add Alien to a list' }));
    expect(await screen.findByRole('menuitem', { name: /^With Sam\s*\(added\)$/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('adds from a Search card and reports API errors', async () => {
    mockApi({
      'GET /api/movies/search': { body: [ALIEN] },
      'GET /api/lists': { body: LISTS },
      'POST /api/lists/list-2/items': {
        status: 409,
        body: { error: 'This movie is already on the list' },
      },
    });
    const { user } = renderApp('/search?q=alien');

    await user.click(await screen.findByRole('button', { name: 'Add Alien to a list' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Rewatch classics' }));

    expect(await screen.findByText('Alien: This movie is already on the list')).toBeInTheDocument();
  });

  it('reports unexpected failures', async () => {
    mockApi({
      'GET /api/movies/search': { body: [ALIEN] },
      'GET /api/lists': { body: LISTS },
    });
    const { api } = await import('@/api/endpoints');
    vi.spyOn(api, 'addListItem').mockRejectedValue(new Error('boom'));
    const { user } = renderApp('/search?q=alien');

    await user.click(await screen.findByRole('button', { name: 'Add Alien to a list' }));
    await user.click(await screen.findByRole('menuitem', { name: 'With Sam' }));

    expect(
      await screen.findByText('Alien could not be added right now. Try again.'),
    ).toBeInTheDocument();
  });

  it('offers to create a list when there are none', async () => {
    mockApi({
      'GET /api/movies/search': { body: [ALIEN] },
      'GET /api/lists': { body: [] },
    });
    const { user } = renderApp('/search?q=alien');

    await user.click(await screen.findByRole('button', { name: 'Add Alien to a list' }));

    expect(await screen.findByRole('menuitem', { name: 'Create a list' })).toHaveAttribute(
      'href',
      '/lists',
    );
  });

  it('says when the lists cannot be loaded', async () => {
    mockApi({
      'GET /api/movies/search': { body: [ALIEN] },
      'GET /api/lists': { status: 500, body: { error: 'Server error' } },
    });
    const { user } = renderApp('/search?q=alien');

    await user.click(await screen.findByRole('button', { name: 'Add Alien to a list' }));

    await waitFor(() =>
      expect(
        screen.getByRole('menuitem', {
          name: 'Your lists could not be loaded. Close and try again.',
        }),
      ).toBeInTheDocument(),
    );
  });
});
