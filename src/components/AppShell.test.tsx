import { screen, waitFor } from '@testing-library/react';
import { mockApi } from '@/test/fetchMock';
import { LISTS } from '@/test/fixtures';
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

  it('starts on the catalogue and keeps Lists for the lists pages', async () => {
    mockApi({ 'GET /api/catalog': { body: [] }, 'GET /api/lists': { body: LISTS } });
    const { user } = renderApp('/');
    await screen.findByRole('heading', { level: 1, name: 'Browse movies' });
    expect(screen.getByRole('link', { name: 'Browse' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Lists' })).not.toHaveAttribute('aria-current');

    await user.click(screen.getByRole('link', { name: 'Lists' }));

    await screen.findByRole('heading', { level: 1, name: 'My lists' });
    expect(screen.getByRole('link', { name: 'Lists' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Browse' })).not.toHaveAttribute('aria-current');
  });

  it('moves focus to the page heading after navigation', async () => {
    const { user } = renderApp('/nowhere');
    await screen.findByRole('heading', { level: 1, name: 'Page not found' });

    await user.click(screen.getByRole('link', { name: 'Account' }));

    const heading = await screen.findByRole('heading', { level: 1, name: 'Account' });
    await waitFor(() => expect(heading).toHaveFocus());
  });
});
