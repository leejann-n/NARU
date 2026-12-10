import { test, expect, type Page } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// P06: 오늘의 한 문장 — 음성 동의 → 녹음 → 공개 범위 → 평가 요청 → 데모 평가 도착 → 결과 · 삭제 / 평가하기. 가짜 마이크(--use-fake-device-for-media-stream) 사용.

async function recordAndSubmit(page: Page, visibility?: 'all') {
  await page.getByTestId('record-button').click();
  await page.waitForTimeout(1500);
  await page.getByTestId('record-button').click();
  await expect(page.getByTestId('record-play')).toBeVisible();
  if (visibility === 'all') await page.getByRole('tab', { name: '모든 학습자' }).click();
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
  await expect(page.getByTestId('rec-visibility')).toContainText('모든 학습자');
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

test('(10b) 음성 동의 철회 → "녹음도 모두 삭제"를 고르면 녹음 화면이 다시 잠기고 내 녹음이 모두 지워진다', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/daily');
  await page.getByTestId('voice-agree').click();
  await recordAndSubmit(page);
  await page.goto('/settings/privacy');
  await page.getByTestId('voice-withdraw').click();
  await expect(page.getByTestId('withdraw-sheet')).toBeVisible();
  await page.getByTestId('withdraw-delete').click();
  await expect(page.getByTestId('voice-withdraw')).toHaveCount(0);
  await page.goto('/daily/results');
  await expect(page.getByTestId('results-empty')).toBeVisible();
  await page.goto('/daily');
  await expect(page.getByTestId('voice-consent')).toBeVisible();
  await expect(page.getByTestId('record-button')).toHaveCount(0);
});

test('(10c) 음성 동의 철회 → "비공개로 전환"을 고르면 녹음은 남고 비공개 표시, 새 평가는 오지 않는다', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/daily');
  await page.getByTestId('voice-agree').click();
  await recordAndSubmit(page);
  await page.goto('/settings/privacy');
  await page.getByTestId('voice-withdraw').click();
  await page.getByTestId('withdraw-keep').click();
  await expect(page.getByTestId('voice-withdraw')).toHaveCount(0);
  await page.goto('/daily/results');
  await page.getByTestId('rec-toggle').click();
  await expect(page.getByTestId('rec-visibility')).toContainText('비공개 · 나만 들을 수 있어요');
  await page.waitForTimeout(8000);   // 예정돼 있던 데모 평가는 취소되어 도착하지 않는다
  await expect(page.getByTestId('eval-item')).toHaveCount(0);
  await expect(page.getByTestId('rec-status')).toContainText('평가 대기 중');
});

test('(10d) 새로고침 뒤에도 내 녹음을 다시 들을 수 있다 (모의 모드 IndexedDB)', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/daily');
  await page.getByTestId('voice-agree').click();
  await recordAndSubmit(page);
  await page.goto('/daily/results');   // 새 탭 메모리
  await page.getByTestId('rec-toggle').click();
  const clips = await page.evaluate(
    () => new Promise<number>((resolve) => {
      const r = indexedDB.open('naru-mock-audio', 1);
      r.onsuccess = () => {
        const q = r.result.transaction('clips').objectStore('clips').count();
        q.onsuccess = () => resolve(q.result);
      };
    }),
  );
  expect(clips).toBeGreaterThan(0);
  await page.getByTestId('rec-play').click();
  await page.waitForTimeout(600);
  await expect(page.getByText('이 기기에서는 다시 들을 수 없어요.')).toHaveCount(0);
});
