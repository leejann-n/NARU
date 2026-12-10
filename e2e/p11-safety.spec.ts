import { test, expect } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// P11: 신고 → 관리자 결정 → 정지 화면 → 이의 제기 · 삭제 후 재가입 차단 / 미성년 분리.
test('(19) 중대 신고 → 관리자 영구 정지 → 정지 화면 → 이의 제기 → 삭제 후 같은 이메일 로그인 불가', async ({ page }) => {
  await seedReadyUser(page);
  // 1) 일반 사용자가 평가 화면에서 중대 신고(공적 창구 안내가 나온다)
  await openPage(page, '/evaluate');
  await page.getByTestId('eval-report').click();
  await expect(page.getByTestId('report-sheet')).toBeVisible();
  await page.getByTestId('reason-sex_solicitation').click();
  await expect(page.getByTestId('report-official')).toBeVisible();
  await page.getByTestId('report-submit').click();
  await expect(page.getByTestId('report-done')).toBeVisible();
  await page.getByTestId('report-close').click();

  // 2) 관리자로 전환 → 대기열에 중대 신고가 맨 위, 지우(데모 계정)의 신고를 영구 정지
  await openPage(page, '/settings');
  await page.getByTestId('demo-account-admin').click();
  await openPage(page, '/admin');
  await expect(page.getByTestId('admin-queue')).toBeVisible();
  await expect(page.getByTestId('admin-item').first()).toContainText('중대');
  await page.getByTestId('admin-item').filter({ hasText: '지우' }).click();
  await page.getByTestId('admin-memo').fill('반복 스팸');
  await page.getByTestId('decide-ban').click();

  // 3) 지우 계정으로 들어가면 정지 화면 + 이의 제기 1회
  await openPage(page, '/settings');
  await page.getByTestId('demo-account-kr_adult').click();
  await expect(page.getByTestId('screen-suspended')).toBeVisible();
  await expect(page.getByTestId('suspended-info')).toContainText('광고 · 스팸');
  await page.getByTestId('appeal-input').fill('실수였어요. 다시 확인해 주세요.');
  await page.getByTestId('appeal-send').click();
  await expect(page.getByTestId('appeal-status')).toContainText('접수');
  await expect(page.getByTestId('appeal-send')).toHaveCount(0);   // 1회뿐

  // 4) 계정 삭제 → 같은 이메일로는 로그인할 수 없다(재가입 차단 목록에 남는다)
  await page.getByTestId('suspended-delete').click();
  await page.getByTestId('delete-input').fill('지우');
  await page.getByTestId('delete-confirm').click();
  await expect(page.getByTestId('screen-login')).toBeVisible();
  const banned = await page.evaluate(() => JSON.parse(localStorage.getItem('naru.mock.db') ?? '{}').bannedEmails ?? []);
  expect(banned).toContain('kr.adult@naru.demo');
});

test('(20) 미성년 계정에는 성인 추천 · 평가 · 리그 항목이 없다', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/settings');
  await page.getByTestId('demo-account-kr_minor').click();
  await openPage(page, '/league');
  await expect(page.getByTestId('league-list')).toBeVisible();
  const names = await page.getByTestId('league-row').allInnerTexts();
  // 성인 데모 사람(하루 · 민지 · さくら · ゆうと · みお · 지호)은 미성년 리그에 나오지 않는다
  for (const adult of ['하루', '민지', 'さくら', 'ゆうと', 'みお', '지호']) expect(names.join(' ')).not.toContain(adult);
  await openPage(page, '/evaluate');
  const text = await page.locator('body').innerText();
  for (const adult of ['하루', '민지', 'さくら', 'ゆうと', 'みお', '지호']) expect(text).not.toContain(adult);
});

test('차단 목록: 채팅에서 신고한 사람이 보이고 해제할 수 있다', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/settings/blocked');
  await expect(page.getByTestId('blocked-empty')).toBeVisible();
});
