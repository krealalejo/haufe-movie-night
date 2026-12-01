import { screen, waitFor, within } from '@testing-library/react';
import { mockApi } from '@/test/fetchMock';
import { LISTS } from '@/test/fixtures';
import { allowMotion } from '@/test/motion';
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

  it('gives every main navigation item an icon hidden from screen readers', async () => {
    renderApp('/account');
    await screen.findByRole('heading', { level: 1, name: 'Account' });

    const nav = screen.getByRole('navigation', { name: 'Main' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Browse',
      'Lists',
      'Tonight',
      'Search',
      'Groups',
      'Account',
    ]);
    links.forEach((link) => {
      expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });
  });

  it('animates the page in and leaves it fully visible', async () => {
    allowMotion();
    const { user } = renderApp('/nowhere');
    await screen.findByRole('heading', { level: 1, name: 'Page not found' });

    await user.click(screen.getByRole('link', { name: 'Account' }));

    const heading = await screen.findByRole('heading', { level: 1, name: 'Account' });
    await waitFor(() => expect(heading).toHaveFocus());
    const page = screen.getByRole('main').firstElementChild as HTMLElement;
    await waitFor(() => expect(page.style.opacity).toBe(''), { timeout: 2000 });
  });

  it('moves focus to the page heading after navigation', async () => {
    const { user } = renderApp('/nowhere');
    await screen.findByRole('heading', { level: 1, name: 'Page not found' });

    await user.click(screen.getByRole('link', { name: 'Account' }));

    const heading = await screen.findByRole('heading', { level: 1, name: 'Account' });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(heading).toHaveClass('focus-visible:outline-none');
  });
});
