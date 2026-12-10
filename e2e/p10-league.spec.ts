import { test, expect } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// P10: 리그 — 순위 · 국가 합계 · 데모 배지 · 활동하면 점수 변동.
test('(18) 리그: 순위 · 국가 합계 · 데모 배지 · 통합 탭 · 점수 안내', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/league');
  await expect(page.getByTestId('screen-league')).toBeVisible();
  await expect(page.getByTestId('league-row-me')).toBeVisible();
  await expect(page.getByTestId('league-row-me')).toContainText('(나)');
  await expect(page.getByTestId('league-demo-note')).toContainText('데모');   // 전원 데모 → 헤더 아래 한 줄 (ADR-024)
  await expect(page.getByTestId('league-pill')).toContainText('위');
  await expect(page.getByTestId('country-card')).toContainText('한국');
  await expect(page.getByTestId('country-card')).toContainText('데모 데이터');
  await page.getByRole('tab', { name: '통합' }).click();
  await expect(page.getByTestId('league-pill')).toContainText('누적');
  await page.getByTestId('league-how').click();
  await expect(page.getByTestId('league-how-body')).toContainText('+10점');
  // 리그 목록의 행은 눌리지 않는다(프로필 열람 없음)
  await expect(page.getByTestId('league-list').getByRole('button')).toHaveCount(0);
});

test('(18) 리그: 비표시를 켜면 내 행에 "나만 보임", 홈에서 리그로 들어온다', async ({ page }) => {
  await seedReadyUser(page);
  await page.addInitScript(() => {
    const db = JSON.parse(localStorage.getItem('naru.mock.db') ?? '{}');
    if (db.profiles?.u1) db.profiles.u1.hide_from_league = true;
    localStorage.setItem('naru.mock.db', JSON.stringify(db));
  });
  await openPage(page, '/');
  await page.getByTestId('home-league').click();
  await expect(page.getByTestId('screen-league')).toBeVisible();
  await expect(page.getByTestId('league-row-me')).toContainText('나만 보임');
});
