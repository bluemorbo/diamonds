import { expect, test } from '@playwright/test';

test('loads the game', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Diamonds' })).toBeVisible();
});
