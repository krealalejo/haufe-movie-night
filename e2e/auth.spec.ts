import { expect, test } from '@playwright/test';

test.describe('auth pages', () => {
  test('shows the login form', async ({ page }) => {
    await page.goto('/login');

    await expect(page).toHaveTitle('Log in · Movie Night');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Log in to Movie Night');
    await expect(page.getByLabel('Username')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });

  test('shows field errors when the login form is sent empty', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: 'Log in' }).click();

    await expect(page.getByText('Enter your username.')).toBeVisible();
    await expect(page.getByText('Enter your password.')).toBeVisible();
    await expect(page.getByLabel('Username')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Username')).toBeFocused();
  });

  test('switches between log in and register', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('link', { name: 'Create an account' }).click();

    await expect(page).toHaveURL('/register');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Create your Movie Night account',
    );

    await page.getByRole('link', { name: 'Log in', exact: true }).click();

    await expect(page).toHaveURL('/login');
  });

  test('sends visitors without a session to log in and keeps where they were going', async ({
    page,
  }) => {
    await page.goto('/lists');

    await expect(page).toHaveURL('/login?next=%2Flists');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Log in to Movie Night');
  });
});
