import { test, expect } from '@playwright/test';

test('웹에서 앱이 열리고 홈 탭이 보인다', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '홈' }).first()).toBeVisible();
});
