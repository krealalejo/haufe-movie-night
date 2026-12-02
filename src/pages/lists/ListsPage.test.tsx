import { screen, waitFor, within } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { LISTS, watchList } from '@/test/fixtures';
import { renderApp } from '@/test/render';

describe('ListsPage', () => {
  it('shows my lists with their counts', async () => {
    mockApi({ 'GET /api/lists': { body: LISTS } });
    const { container } = renderApp('/lists');

    expect(await screen.findByRole('heading', { level: 1, name: 'My lists' })).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('My lists · Movie Night'));
    const items = within(screen.getByRole('region', { name: 'Your lists' })).getAllByRole(
      'article',
    );
    expect(items).toHaveLength(2);
    const [first, second] = items as [HTMLElement, HTMLElement];
    expect(within(first).getByRole('link', { name: 'With Sam' })).toHaveAttribute(
      'href',
      '/lists/list-1',
    );
    expect(within(first).getByRole('list', { name: 'Counts' })).toHaveTextContent(
      '3 to watch1 watched2 members',
    );
    expect(first).toHaveTextContent('2 members');
    expect(second).toHaveTextContent('0 to watch4 watched');
    expect(second).toHaveTextContent('1 member');
    expect(screen.getByRole('link', { name: 'Lists' })).toHaveAttribute('aria-current', 'page');
    await expectNoAxeViolations(container);
  });

  it('explains what to do when there are no lists', async () => {
    mockApi({ 'GET /api/lists': { body: [] } });
    const { container } = renderApp('/lists');

    expect(await screen.findByRole('heading', { name: 'No lists yet' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Your lists' })).not.toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('creates a list and opens it', async () => {
    const created = watchList('list-3', 'Rainy Sundays');
    const { requests } = mockApi({
      'GET /api/lists': { body: LISTS },
      'POST /api/lists': { status: 201, body: created },
      'GET /api/lists/list-3': { body: created },
    });
    const { user, router } = renderApp('/lists');

    await user.type(await screen.findByLabelText('List name'), '  Rainy Sundays ');
    await user.click(screen.getByRole('button', { name: 'Create list' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Rainy Sundays' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/lists/list-3');
    expect(screen.getByText('Created Rainy Sundays')).toBeInTheDocument();
    expect(requests.find((request) => request.method === 'POST')?.body).toEqual({
      name: 'Rainy Sundays',
    });
  });

  it('asks for a name before creating', async () => {
    const { requests } = mockApi({ 'GET /api/lists': { body: LISTS } });
    const { user } = renderApp('/lists');

    await user.click(await screen.findByRole('button', { name: 'Create list' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a name for the list.');
    expect(screen.getByLabelText('List name')).toHaveAttribute('aria-invalid', 'true');
    expect(requests.some((request) => request.method === 'POST')).toBe(false);
  });

  it('shows why the list could not be created', async () => {
    mockApi({
      'GET /api/lists': { body: LISTS },
      'POST /api/lists': { status: 400, body: { error: 'Name must be 60 characters or fewer' } },
    });
    const { user } = renderApp('/lists');

    await user.type(await screen.findByLabelText('List name'), 'Too long');
    await user.click(screen.getByRole('button', { name: 'Create list' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Name must be 60 characters or fewer',
    );
  });

  it('sends unexpected create failures to the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockApi({ 'GET /api/lists': { body: LISTS } });
    const { api } = await import('@/api/endpoints');
    vi.spyOn(api, 'createList').mockRejectedValue(new Error('boom'));
    const { user } = renderApp('/lists');

    await user.type(await screen.findByLabelText('List name'), 'Boom');
    await user.click(screen.getByRole('button', { name: 'Create list' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
  });
});
