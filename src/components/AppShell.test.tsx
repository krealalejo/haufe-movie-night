import { screen, waitFor } from '@testing-library/react';
import { renderApp } from '@/test/render';

describe('AppShell', () => {
  it('renders the landmarks, skip link and marks the current page', async () => {
    renderApp('/account');

    await screen.findByRole('heading', { level: 1, name: 'Account' });
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main',
    );
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute('aria-current', 'page');
    await waitFor(() => expect(document.title).toBe('Account · Movie Night'));
  });

  it('sends the start page to search for now', async () => {
    const { router } = renderApp('/');
    await screen.findByRole('heading', { level: 1, name: 'Search movies' });
    expect(router.state.location.pathname).toBe('/search');
  });

  it('moves focus to the page heading after navigation', async () => {
    const { user } = renderApp('/nowhere');
    await screen.findByRole('heading', { level: 1, name: 'Page not found' });

    await user.click(screen.getByRole('link', { name: 'Account' }));

    const heading = await screen.findByRole('heading', { level: 1, name: 'Account' });
    await waitFor(() => expect(heading).toHaveFocus());
  });
});
