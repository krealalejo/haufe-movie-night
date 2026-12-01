import { screen, within } from '@testing-library/react';
import { expectNoAxeViolations } from '@/test/axe';
import { mockApi } from '@/test/fetchMock';
import { renderApp } from '@/test/render';
import { sessionStore } from '@/session/store';

describe('AccountPage', () => {
  it('shows the member name', async () => {
    renderApp('/account');
    expect(await screen.findByText('Ada')).toBeInTheDocument();
  });

  it('forgets the member on this browser', async () => {
    const { user, router } = renderApp('/account');

    await user.click(await screen.findByRole('button', { name: 'Forget me on this browser' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Welcome to Movie Night' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/welcome');
    expect(sessionStore.get()).toBeNull();
    expect(await screen.findByText('This browser no longer remembers you.')).toBeInTheDocument();
  });

  it('deletes the account after an in-page confirmation', async () => {
    const { requests } = mockApi({ 'DELETE /api/me': { status: 204 } });
    const { user } = renderApp('/account');

    await user.click(await screen.findByRole('button', { name: 'Delete my account' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete your account?' });
    expect(dialog).toHaveTextContent('delete lists and groups where you are the only member');
    await expectNoAxeViolations(document.body);

    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete my account' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Welcome to Movie Night' }),
    ).toBeInTheDocument();
    expect(requests).toHaveLength(1);
    expect(requests[0]?.method).toBe('DELETE');
    expect(sessionStore.get()).toBeNull();
    expect(await screen.findByText('Your account was deleted.')).toBeInTheDocument();
  });

  it('keeps the account when the confirmation is cancelled', async () => {
    const { fetchMock } = mockApi();
    const { user } = renderApp('/account');

    await user.click(await screen.findByRole('button', { name: 'Delete my account' }));
    await user.click(await screen.findByRole('button', { name: 'Keep my account' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the API error when deletion fails', async () => {
    mockApi({ 'DELETE /api/me': { status: 500, body: { error: 'Something went wrong' } } });
    const { user } = renderApp('/account');

    await user.click(await screen.findByRole('button', { name: 'Delete my account' }));
    await user.click(await screen.findByRole('button', { name: 'Yes, delete my account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(sessionStore.get()).not.toBeNull();
  });

  it('sends the error page unexpected failures', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { api } = await import('@/api/endpoints');
    vi.spyOn(api, 'deleteMe').mockRejectedValue(new Error('boom'));
    const { user } = renderApp('/account');

    await user.click(await screen.findByRole('button', { name: 'Delete my account' }));
    await user.click(await screen.findByRole('button', { name: 'Yes, delete my account' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = renderApp('/account');
    await screen.findByRole('heading', { level: 1, name: 'Account' });
    await expectNoAxeViolations(container);
  });
});
