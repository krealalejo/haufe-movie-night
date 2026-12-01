import { screen, waitFor } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { renderApp, TEST_SESSION } from '@/test/render';
import { sessionStore } from './store';

describe('WelcomePage', () => {
  it('sends visitors without a session to the welcome screen and back where they were going', async () => {
    const { requests } = mockApi({ 'POST /api/members': { status: 201, body: TEST_SESSION } });
    const { router, user } = renderApp('/account', { session: null });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Welcome to Movie Night' }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?next=%2Faccount');
    await waitFor(() => expect(document.title).toBe('Welcome · Movie Night'));
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Your display name'), '  Ada  ');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Account' })).toBeInTheDocument();
    expect(requests[0]?.body).toEqual({ name: 'Ada' });
    expect(sessionStore.get()).toEqual(TEST_SESSION);
  });

  it('mentions the invite when one is waiting', async () => {
    renderApp('/welcome?next=%2Fjoin%2Flist%2Fabc', { session: null });
    expect(
      await screen.findByText('Choose a name first, then you will join the invite you opened.'),
    ).toBeInTheDocument();
  });

  it('asks for a name before calling the API', async () => {
    const { fetchMock } = mockApi();
    const { user } = renderApp('/welcome', { session: null });

    await user.click(await screen.findByRole('button', { name: 'Continue' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a display name to continue.');
    expect(screen.getByLabelText('Your display name')).toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the API error message', async () => {
    mockApi({
      'POST /api/members': { status: 400, body: { error: 'Name must be 40 characters or fewer' } },
    });
    const { user } = renderApp('/welcome', { session: null });

    await user.type(await screen.findByLabelText('Your display name'), 'Ada');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Name must be 40 characters or fewer',
    );
  });

  it('rethrows unexpected errors to the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { api } = await import('@/api/endpoints');
    vi.spyOn(api, 'createMember').mockRejectedValue(new Error('boom'));
    const { user } = renderApp('/welcome', { session: null });

    await user.type(await screen.findByLabelText('Your display name'), 'Ada');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
  });

  it('skips the welcome screen for members', async () => {
    renderApp('/welcome?next=%2Faccount');
    expect(await screen.findByRole('heading', { level: 1, name: 'Account' })).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = renderApp('/welcome', { session: null });
    await screen.findByRole('heading', { level: 1 });
    await expectNoAxeViolations(container);
  });
});
