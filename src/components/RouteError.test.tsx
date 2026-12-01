import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { ApiError } from '@/api/client';
import { expectNoAxeViolations } from '@/test/axe';
import { RouteError } from './RouteError';

function renderWithLoader(loader: () => unknown) {
  const router = createMemoryRouter(
    [
      {
        path: '/thing',
        loader,
        element: <p>Loaded</p>,
        errorElement: (
          <main>
            <RouteError />
          </main>
        ),
      },
      { path: '/welcome', element: <p>Welcome screen</p> },
    ],
    { initialEntries: ['/thing'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('RouteError', () => {
  it('shows the API message with a retry that reloads the data', async () => {
    const loader = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(502, 'TMDB is not responding'))
      .mockResolvedValue(null);
    renderWithLoader(loader);

    expect(await screen.findByRole('alert')).toHaveTextContent('TMDB is not responding');
    await expectNoAxeViolations();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Loaded')).toBeInTheDocument();
  });

  it('uses a generic message for unknown errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderWithLoader(() => {
      throw new Error('boom');
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The page could not be loaded. Try again in a moment.',
    );
  });

  it('shows the not found page for 404s', async () => {
    renderWithLoader(() => {
      throw new ApiError(404, 'List not found');
    });
    expect(await screen.findByText('List not found')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });

  it('shows the not found page for router 404 responses', async () => {
    renderWithLoader(() => {
      throw new Response('Not found', { status: 404 });
    });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
  });

  it('sends rejected sessions to the welcome screen', async () => {
    const router = renderWithLoader(() => {
      throw new ApiError(401, 'Unknown member token');
    });
    expect(await screen.findByText('Welcome screen')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?next=%2Fthing');
  });
});
