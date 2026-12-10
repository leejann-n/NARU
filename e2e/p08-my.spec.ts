import { test, expect } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// P08: 마이 — 프로필 · 통계 · 토큰 내역 · 저장한 표현.
test('(14) 마이: 통계 3칸 · 토큰 안내 문구 · 내역 탭 · 저장한 표현 개수', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/my');
  await expect(page.getByTestId('screen-my')).toBeVisible();
  await expect(page.getByTestId('stat-streak')).toBeVisible();
  await expect(page.getByTestId('stat-done')).toBeVisible();
  await expect(page.getByTestId('stat-help')).toBeVisible();
  await page.getByTestId('acc-tokens').click();
  await expect(page.getByTestId('token-note')).toContainText('현금화');
  await expect(page.getByTestId('ledger-list')).toContainText('+10 TOKEN');   // 가입 선물
  await page.getByRole('tab', { name: 'XP' }).click();
  await expect(page.getByText('아직 내역이 없어요')).toBeVisible();
  await page.getByTestId('acc-saved').click();
  await page.getByTestId('my-saved').click();
  await expect(page.getByTestId('saved-empty')).toBeVisible();
});
