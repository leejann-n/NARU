import { test, expect, type Page } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// P06: 오늘의 한 문장 — 음성 동의 → 녹음 → 공개 범위 → 평가 요청 → 데모 평가 도착 → 결과 · 삭제 / 평가하기. 가짜 마이크(--use-fake-device-for-media-stream) 사용.

async function recordAndSubmit(page: Page, visibility?: 'all') {
  await page.getByTestId('record-button').click();
  await page.waitForTimeout(1500);
  await page.getByTestId('record-button').click();
  await expect(page.getByTestId('record-play')).toBeVisible();
  if (visibility === 'all') await page.getByRole('tab', { name: '모든 학습자에게 공개' }).click();
  await page.getByTestId('record-submit').click();
  await expect(page.getByTestId('screen-results')).toBeVisible();
}

test('(8) 첫 녹음 → 음성 동의 → 녹음 → 공개 범위 → 평가 요청 → 데모 평가 도착(알림) · 결과', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/daily');
  await expect(page.getByTestId('daily-sentence')).toBeVisible();
  // 동의 없이는 녹음 버튼이 없다.
  await expect(page.getByTestId('record-button')).toHaveCount(0);
  await expect(page.getByTestId('voice-consent')).toBeVisible();
  await page.getByTestId('voice-agree').click();
  await expect(page.getByTestId('record-button')).toBeVisible();

  // 공개 범위 설명 시트
  await recordAndSubmit(page, 'all');
  await expect(page.getByText('원어민에게 보냈어요')).toBeVisible();
  await page.getByTestId('rec-toggle').click();
  await expect(page.getByTestId('rec-visibility')).toContainText('모든 학습자에게 공개');
  await expect(page.getByTestId('rec-status')).toContainText('평가 대기 중');
  // 몇 초 뒤 데모 원어민의 평가가 도착한다 → "데모" 배지
  await expect(page.getByTestId('eval-item').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('eval-item').first().getByText('데모', { exact: true })).toBeVisible();
  await expect(page.getByTestId('rec-status')).toContainText('평균');
  await page.getByTestId('eval-helpful').first().click();
  await expect(page.getByTestId('eval-helpful').first()).toBeDisabled();
});

test('(9) 평가하기: 4항목 점수 → 평가 보내기 → 고마워요 → 토큰 +5, 점수 없이는 못 보낸다', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/evaluate');
  await expect(page.getByTestId('eval-card')).toBeVisible();
  await page.getByTestId('eval-submit').click();
  await expect(page.getByTestId('eval-need')).toBeVisible();
  for (const k of ['발음', '억양', '속도', '자연스러움']) await page.getByRole('radio', { name: `${k} 4점 선택` }).click();
  await page.getByTestId('eval-good').fill('억양이 자연스러웠어요');
  await page.getByTestId('eval-submit').click();
  await expect(page.getByText('평가를 보냈어요. 고마워요!')).toBeVisible();
  const tokens = await page.evaluate(() => (globalThis as unknown as { __naruWorld: { userState(u: string): { tokens: number } } }).__naruWorld.userState('u1').tokens);
  expect(tokens).toBe(15);
});

test('(10) 음성 삭제: 확인 시트 → 삭제, 음성 동의 철회 시 내 녹음이 모두 지워진다', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/daily');
  await page.getByTestId('voice-agree').click();
  await recordAndSubmit(page);
  await page.getByTestId('rec-toggle').click();
  await page.getByTestId('rec-delete').click();
  await expect(page.getByTestId('delete-sheet')).toBeVisible();
  await page.getByTestId('delete-confirm').click();
  await expect(page.getByTestId('results-empty')).toBeVisible();
});

test('(10b) 음성 동의를 철회하면 녹음 화면이 다시 잠기고 내 녹음이 모두 지워진다', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/daily');
  await page.getByTestId('voice-agree').click();
  await recordAndSubmit(page);
  await page.goto('/settings/privacy');
  await page.getByTestId('voice-withdraw').click();
  const confirm = page.getByTestId('withdraw-confirm');
  if (await confirm.count()) await confirm.click();
  await expect(page.getByTestId('voice-withdraw')).toHaveCount(0);
  await page.goto('/daily/results');
  await expect(page.getByTestId('results-empty')).toBeVisible();
  await page.goto('/daily');
  await expect(page.getByTestId('voice-consent')).toBeVisible();
  await expect(page.getByTestId('record-button')).toHaveCount(0);
});
