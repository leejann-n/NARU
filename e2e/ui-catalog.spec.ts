import { test, expect, type Page } from '@playwright/test';
import { fontsReady, openPage, seedReadyUser } from './helpers';

// 카탈로그(/dev/ui) 스크린샷: 375×812, 라이트 · 다크 · 일본어. 결과는 e2e/shots/에 저장(Git 제외).
async function open(page: Page, theme: 'light' | 'dark', locale: 'ko' | 'ja') {
  await page.addInitScript(([th, lo]) => {
    localStorage.setItem('naru.theme', th!);
    localStorage.setItem('naru.locale', lo!);
  }, [theme, locale]);
  await openPage(page, '/dev/ui');
  await expect(page.getByRole('heading', { name: locale === 'ja' ? 'UIカタログ' : 'UI 카탈로그' })).toBeVisible();
  await fontsReady(page);
}

for (const [theme, locale] of [['light', 'ko'], ['dark', 'ko'], ['light', 'ja'], ['dark', 'ja']] as const) {
  test(`카탈로그 스크린샷 ${theme} ${locale}`, async ({ page }) => {
    // 앱 안의 ScrollView가 스크롤하므로, 키 큰 뷰포트로 카탈로그 전체를 한 장에 담는다.
    await page.setViewportSize({ width: 375, height: 5400 });
    await open(page, theme, locale);
    await page.screenshot({ path: `e2e/shots/catalog-${theme}-${locale}.png` });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.screenshot({ path: `e2e/shots/top-${theme}-${locale}.png` });
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`Sheet · Toast 열린 상태 스크린샷 ${theme}`, async ({ page }) => {
    await open(page, theme, 'ko');
    await page.getByTestId('toast-btn').scrollIntoViewIfNeeded();
    await page.getByTestId('toast-btn').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `e2e/shots/toast-${theme}.png` });
    await page.getByTestId('sheet-btn').click();
    await expect(page.getByRole('heading', { name: '공개 범위' })).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `e2e/shots/sheet-${theme}.png` });
  });
}

test('테마 · 언어를 바꾸고 다시 열어도 유지된다 (기기 저장)', async ({ page }) => {
  await openPage(page, '/dev/ui');
  await page.getByRole('tab', { name: '다크' }).click();
  await page.getByRole('tab', { name: '日本語' }).click();
  await page.reload();
  await fontsReady(page);
  await expect(page.getByRole('heading', { name: 'UIカタログ' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('naru.theme'))).toBe('dark');
  expect(await page.evaluate(() => localStorage.getItem('naru.locale'))).toBe('ja');
});

test('하단 탭 4개: 홈 · 학습 · 교류 · 마이', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/');
  for (const name of ['홈', '학습', '교류', '마이']) await expect(page.getByRole('tab', { name })).toBeVisible();
  await page.getByRole('tab', { name: '교류' }).click();
  await expect(page.getByRole('heading', { name: '교류' }).first()).toBeVisible();
});
