import { test, expect } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// P07: 학습 — 미션 · 선택지 · 직접 쓰기 · 말로 답하기 · 원어민 답변 · AI 예시 · 신조어 · 저장한 표현.

test('(11) 학습 탭 → 상황별 카테고리 → 미션 → 표현 고르기 → 연령대 변경 → AI 예시 배지', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/learn');
  await expect(page.getByTestId('screen-learn')).toBeVisible();
  await page.getByRole('tab', { name: '상황별' }).click();
  await page.getByTestId('cat-cafe').click();
  await expect(page.getByTestId('mission-list').getByText('카페에서 음료 주문하기')).toBeVisible();
  await page.getByTestId('cat-all').click();
  await page.getByTestId('mission-m-cafe').click();
  await expect(page.getByTestId('mission-title')).toBeVisible();

  // 자연스러운 표현을 고르면 "자연스러워요"
  await page.getByTestId('choice-natural').click();
  await expect(page.getByTestId('choice-result')).toContainText('자연스러워요');
  await page.getByTestId('choice-awkward').click();
  await expect(page.getByTestId('choice-result')).toContainText('어색해요');

  // 원어민 답변: 연령대 칩 → 카드, 작성자 프로필은 눌리지 않는다. AI 예시는 "AI 예시" 배지로만
  await expect(page.getByTestId('answer-card').first()).toBeVisible();
  await page.getByTestId('band-30s').click();
  await expect(page.getByTestId('answer-card').first()).toBeVisible();
  await page.getByTestId('ai-toggle').click();
  await expect(page.getByTestId('ai-example')).toContainText('AI 예시');
  await page.getByTestId('answer-thank').first().click();
  await expect(page.getByTestId('answer-thank').first()).toBeDisabled();
});

test('(12) 직접 쓰기 → 미션 완료(홈 할 일 체크), 말로 답하기 → 동의 → 녹음 → 평가 대기', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/mission/m-cafe');
  await page.getByTestId('toggle-write').click();
  await page.getByTestId('write-input').fill('アイスラテをください。');
  await page.getByTestId('write-submit').click();
  await expect(page.getByTestId('mission-done')).toBeVisible();

  await page.getByTestId('toggle-speak').click();
  await page.getByTestId('speak-agree').click();
  await page.getByTestId('speak-record').click();
  await page.waitForTimeout(1500);
  await page.getByTestId('speak-record').click();
  await expect(page.getByTestId('speak-submit')).toBeVisible();
  await page.getByTestId('speak-submit').click();
  await expect(page.getByTestId('screen-results')).toBeVisible();
  await page.getByTestId('rec-toggle').click();
  await expect(page.getByTestId('rec-status')).toContainText('평가 대기 중');
});

test('(13) 신조어: 탭 전환 · 저장 · 저장한 표현에 나타남, 모국어 사용자만 "맞아요"', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/slang');
  await expect(page.getByTestId('slang-s1')).toBeVisible();   // 기본: 일본어 신조어(한국어 사용자)
  await expect(page.getByTestId('slang-s1')).toContainText('원어민 확인됨');
  await expect(page.getByTestId('slang-s2')).toContainText('AI 초안');
  await expect(page.getByTestId('slang-confirm-s1')).toHaveCount(0);   // 일본어 신조어는 한국어 사용자가 확인할 수 없다
  await page.getByTestId('slang-save-s1').click();
  await page.getByRole('tab', { name: '한국어' }).click();
  await expect(page.getByTestId('slang-confirm-s5')).toBeVisible();
  await page.getByTestId('slang-confirm-s5').click();
  await expect(page.getByTestId('slang-s5')).toContainText('2/3명 확인');
  await page.getByTestId('slang-confirm-s8').click();
  await expect(page.getByTestId('slang-s8')).toContainText('원어민 확인됨');   // 3명째 → 승격
  await page.goto('/saved');
  await expect(page.getByTestId('saved-slang')).toContainText('エモい');
});

test('(13b) 미성년 계정은 성인 지향 미션이 목록에 나오지 않는다', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/settings');
  await page.getByTestId('demo-account-kr_minor').click();
  await page.goto('/learn');
  await page.getByRole('tab', { name: '상황별' }).click();
  await page.getByTestId('cat-friends').click();
  await expect(page.getByTestId('mission-m-toast')).toHaveCount(0);
  await expect(page.getByTestId('mission-m-meetagain')).toBeVisible();
});
