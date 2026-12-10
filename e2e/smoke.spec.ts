import { test, expect } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

test('웹에서 앱이 열리고 홈 탭이 보인다', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/');
  await expect(page.getByTestId('home-sentence')).toBeVisible();
  await expect(page.getByRole('tab', { name: '홈' })).toBeVisible();
});
