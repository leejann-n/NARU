import { test, expect } from '@playwright/test';

test('웹에서 NARU가 보인다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('NARU')).toBeVisible();
});
