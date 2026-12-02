import { expect, test } from '@playwright/test';

test('shows the not found page for an unknown address', async ({ page }) => {
  await page.goto('/this-page-does-not-exist');

  await expect(page).toHaveTitle('Page not found · Movie Night');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await expect(page.getByRole('link', { name: 'Go to the start page' })).toHaveAttribute(
    'href',
    '/',
  );
});
