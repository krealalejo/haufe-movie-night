import { screen, waitFor } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { renderApp } from '@/test/render';

describe('NotFoundPage', () => {
  it('explains the address is unknown and links home', async () => {
    const { container } = renderApp('/missing/page');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to the start page' })).toHaveAttribute('href', '/');
    await waitFor(() => expect(document.title).toBe('Page not found · Movie Night'));
    await expectNoAxeViolations(container);
  });
});
