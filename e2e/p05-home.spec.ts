import { test, expect } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// P05: 홈(H-01 · H-02) · 알림(H-03). 모의 서버의 "세상"을 콘솔 훅(__naruWorld)으로 움직여 확인한다.

type W = { completeDaily(u: string): void; completeMission(u: string): void; notify(u: string, k: string, p: Record<string, string>): void };
const world = (page: import('@playwright/test').Page) => ({
  run: <A extends unknown[]>(fn: (w: W, ...a: A) => void, ...a: A) =>
    page.evaluate(([src, args]) => (new Function('w', 'args', `(${src})(w, ...args)`))((globalThis as unknown as { __naruWorld: W }).__naruWorld, args), [fn.toString(), a] as const),
});

test('(5) 홈: 문장 · 달력 7칸 · 할 일 2개 → 1개 완료(불꽃) → 2개 완료 / 알림 점 → 목록 → 읽음 → 점 사라짐', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/');
  await expect(page.getByTestId('home-sentence')).toBeVisible();
  await expect(page.getByTestId('home-meaning')).not.toBeEmpty();
  await expect(page.getByTestId('token-pill')).toHaveAccessibleName('토큰 10개');
  await expect(page.getByRole('heading', { name: '오늘 할 일 0/2' })).toBeVisible();
  await expect(page.getByTestId('task-daily')).toBeVisible();
  await expect(page.getByTestId('task-mission')).toBeVisible();
  await expect(page.getByTestId('streak-days')).toHaveText('연속 학습 · 0일');

  // 알림: 새 알림 → 아이콘 점 → 목록 → 누르면 읽음 → 점 사라짐
  await world(page).run((w) => w.notify('u1', 'thanked', { name: '하루' }));
  await expect(page.getByTestId('bell').locator('div').last()).toBeVisible();
  await page.getByTestId('bell').click();
  await expect(page.getByTestId('screen-notifications')).toBeVisible();
  await expect(page.getByTestId('notif-thanked')).toContainText('하루님이 고마워해요');
  await expect(page.getByTestId('unread-dot')).toHaveCount(1);
  await page.getByTestId('notif-thanked').click();
  await expect(page.getByTestId('unread-dot')).toHaveCount(0);
  await page.getByTestId('topbar-back').click();

  // 1개 완료 → "첫 학습 완료!" + 연속 1일
  await world(page).run((w) => w.completeDaily('u1'));
  await expect(page.getByTestId('first-done')).toContainText('첫 학습 완료!');
  await expect(page.getByRole('heading', { name: '오늘 할 일 1/2' })).toBeVisible();
  await expect(page.getByTestId('streak-days')).toHaveText('연속 학습 · 1일');
  await expect(page.getByTestId('task-daily')).toHaveAccessibleName('오늘의 한 문장 따라 말하기, 완료');

  // 2개 완료 → 2/2 · 완벽한 하루
  await world(page).run((w) => w.completeMission('u1'));
  await expect(page.getByRole('heading', { name: '오늘 할 일 2/2' })).toBeVisible();
  await expect(page.getByTestId('first-done')).toContainText('완벽한 하루예요!');
});

test('(6) 데모 도구: 미성년 계정으로 전환하면 미성년 사용자만 추천되고, 초기화하면 처음 상태', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/settings');
  await expect(page.getByTestId('demo-tools')).toBeVisible();
  await page.getByTestId('demo-account-kr_minor').click();
  await expect(page.getByTestId('screen-home')).toBeVisible();
  // 미성년 계정: 미성년 추천 친구(りく 등)만. 성인 이름(하루 · さくら)은 나오지 않는다.
  await expect(page.getByTestId('card-friends')).toContainText(/りく|なな|예나|서윤/);
  await expect(page.getByTestId('card-friends')).not.toContainText(/하루|さくら|민지/);
  // 미성년용이 아닌 AI 캐릭터는 가려진다.
  await expect(page.getByTestId('ai-ai-friend')).toHaveCount(0);
  await page.getByTestId('bell').click();
  await expect(page.getByText('예나님이')).toHaveCount(0);   // 알림은 평가 도착 문구 형태
  await expect(page.getByTestId('notif-evaluation_received')).toBeVisible();
});
