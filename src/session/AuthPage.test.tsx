import { screen, waitFor } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { renderApp, TEST_SESSION } from '@/test/render';
import { registerProblems } from './AuthPage';
import { sessionStore } from './store';

describe('LoginPage', () => {
  it('sends visitors without a session to log in and back where they were going', async () => {
    const { requests } = mockApi({ 'POST /api/auth/login': { body: TEST_SESSION } });
    const { router, user } = renderApp('/account', { session: null });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Log in to Movie Night' }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?next=%2Faccount');
    await waitFor(() => expect(document.title).toBe('Log in · Movie Night'));
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Username'), '  Ada  ');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Account' })).toBeInTheDocument();
    expect(requests[0]?.body).toEqual({ username: 'Ada', password: 'password123' });
    expect(sessionStore.get()).toEqual(TEST_SESSION);
  });

  it('asks for both fields before calling the API and focuses the first one', async () => {
    const { fetchMock } = mockApi();
    const { user } = renderApp('/login', { session: null });

    await user.click(await screen.findByRole('button', { name: 'Log in' }));

    const username = screen.getByLabelText('Username');
    await waitFor(() => expect(username).toHaveFocus());
    expect(username).toHaveAttribute('aria-invalid', 'true');
    expect(username).toHaveAccessibleDescription('Enter your username.');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('focuses the password when only the password is missing', async () => {
    const { user } = renderApp('/login', { session: null });

    await user.type(await screen.findByLabelText('Username'), 'Ada');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() => expect(screen.getByLabelText('Password')).toHaveFocus());
  });

  it.each([
    [401, 'Wrong username or password'],
    [429, 'Too many attempts. Try again in 15 minutes.'],
  ])('shows the API message for a %s', async (status, error) => {
    mockApi({ 'POST /api/auth/login': { status, body: { error } } });
    const { user } = renderApp('/login', { session: null });

    await user.type(await screen.findByLabelText('Username'), 'Ada');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(error);
    expect(sessionStore.get()).toBeNull();
  });

  it('rethrows unexpected errors to the error page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { api } = await import('@/api/endpoints');
    vi.spyOn(api, 'logIn').mockRejectedValue(new Error('boom'));
    const { user } = renderApp('/login', { session: null });

    await user.type(await screen.findByLabelText('Username'), 'Ada');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
  });

  it('skips the page for members', async () => {
    renderApp('/login?next=%2Faccount');
    expect(await screen.findByRole('heading', { level: 1, name: 'Account' })).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = renderApp('/login', { session: null });
    await screen.findByRole('heading', { level: 1 });
    await expectNoAxeViolations(container);
  });
});

describe('RegisterPage', () => {
  it('creates an account and keeps the destination when switching pages', async () => {
    const { requests } = mockApi({
      'POST /api/auth/register': { status: 201, body: TEST_SESSION },
    });
    const { router, user } = renderApp('/login?next=%2Faccount', { session: null });

    await user.click(await screen.findByRole('link', { name: 'Create an account' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Create your Movie Night account' }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?next=%2Faccount');
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login?next=%2Faccount',
    );

    await user.type(screen.getByLabelText('Username'), 'Ada');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Account' })).toBeInTheDocument();
    expect(requests[0]?.body).toEqual({ username: 'Ada', password: 'password123' });
  });

  it('explains the rules and shows field problems before calling the API', async () => {
    const { fetchMock } = mockApi();
    const { user } = renderApp('/register', { session: null });

    await user.type(await screen.findByLabelText('Username'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Password'), 'short');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    const username = screen.getByLabelText('Username');
    await waitFor(() => expect(username).toHaveFocus());
    expect(username).toHaveAccessibleDescription(
      expect.stringContaining('Use only letters, numbers, dots, dashes and underscores.'),
    );
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'At least 8 characters. Use 8 to 128 characters.',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('focuses the username when it is taken', async () => {
    mockApi({
      'POST /api/auth/register': { status: 409, body: { error: 'That username is taken' } },
    });
    const { user } = renderApp('/register', { session: null });

    await user.type(await screen.findByLabelText('Username'), 'Ada');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('That username is taken');
    await waitFor(() => expect(screen.getByLabelText('Username')).toHaveFocus());
  });

  it('has no axe violations', async () => {
    const { container } = renderApp('/register', { session: null });
    await screen.findByRole('heading', { level: 1 });
    await expectNoAxeViolations(container);
  });
});

describe('registerProblems', () => {
  const lengthProblem = 'Use 8 to 128 characters.';

  it.each([
    ['ab', 'password123', { username: 'Use 3 to 30 characters.' }],
    ['x'.repeat(31), 'password123', { username: 'Use 3 to 30 characters.' }],
    ['José_1.a-b', 'password123', {}],
    ['Ada', 'x'.repeat(129), { password: lengthProblem }],
  ])('checks %s', (username, password, expected) => {
    expect(registerProblems(username, password)).toEqual(expected);
  });
});
