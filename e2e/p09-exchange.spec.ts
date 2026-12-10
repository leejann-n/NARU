import { test, expect, type Page } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// P09: 교류 — 추천 · 신청 · 친구 · 채팅 · 연락처 안전 · AI 캐릭터 · 커뮤니티.
type Win = { __naruSocial: { social: () => { requests: { from: string; to: string; status: string }[] } }; __naruWorld: { userState: (u: string) => { tokens: number } } };
const pendingTarget = (page: Page) => page.evaluate(() => (globalThis as unknown as Win).__naruSocial.social().requests.find((r) => r.from === 'u1' && r.status === 'pending')?.to ?? '');
const tokens = (page: Page) => page.evaluate(() => (globalThis as unknown as Win).__naruWorld.userState('u1').tokens);

test('(P09-1) 추천 10명 → 11번째는 가림 → 토큰으로 5명 더 보기, 추천 이유에 나이 · 성별 없음', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/exchange');
  await expect(page.getByTestId('screen-exchange')).toBeVisible();
  const card = page.getByTestId('rec-card');
  await expect(card).toContainText('오늘 1/10');
  await expect(card).toContainText('오늘 무료 신청 3번 남음');
  await page.getByTestId('rec-why-toggle').click();
  await expect(page.getByTestId('rec-why')).toContainText('내가 알려줄 수 있어요');
  await expect(page.getByTestId('rec-why')).not.toContainText(/나이|성별|외모|살/);

  for (let i = 0; i < 10; i++) {
    await expect(page.getByTestId('rec-card')).toContainText(`오늘 ${i + 1}/10`);
    await page.getByTestId('rec-skip').click();
  }
  await expect(page.getByTestId('rec-locked')).toContainText('오늘 무료 10명을 다 봤어요');
  await expect(page.getByTestId('rec-card')).toHaveCount(0);
  await expect(page.getByTestId('rec-tokens')).toContainText('내 토큰 10');

  await page.getByRole('button', { name: '토큰 5개로 5명 더 보기' }).click();
  await page.getByTestId('rec-unlock-ok').click();
  await expect(page.getByTestId('rec-card')).toContainText('오늘 11/15');
  expect(await tokens(page)).toBe(5);
});

test('(P09-2) 신청 → 수락 전에는 채팅 불가 → 데모 수락 → 매칭 모달 → 대화하기 → 답장', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/exchange');
  await page.getByTestId('rec-accept').click();
  await expect(page.getByText('님에게 신청을 보냈어요')).toBeVisible();
  const target = await pendingTarget(page);
  expect(target).not.toBe('');

  // 수락 전: 입력창이 없고 안내만 보인다
  await page.goto(`/chat/${target}`);
  await expect(page.getByTestId('chat-readonly')).toContainText('친구가 된 뒤에');
  await expect(page.getByTestId('chat-input')).toHaveCount(0);

  // 데모 상대가 잠시 뒤 수락 → 어느 화면에서든 매칭 모달
  await expect(page.getByTestId('match-modal')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('match-modal')).toContainText('님과 친구가 됐어요');
  await page.getByTestId('match-chat').click();
  await expect(page.getByTestId('screen-chat')).toBeVisible();
  await expect(page.getByTestId('chat-input')).toBeVisible();   // 친구가 된 뒤라 입력 가능
  await page.getByTestId('chat-input').fill('안녕하세요! 반가워요');
  await page.getByTestId('chat-send').click();
  await expect(page.getByTestId('msg-mine').last()).toContainText('안녕하세요! 반가워요');
  await expect(page.getByTestId('msg-theirs').first()).toBeVisible({ timeout: 15_000 });   // 데모 친구의 답장

  // 해석 보기: AI 번역 배지
  await page.getByTestId('msg-translate').last().click();
  await expect(page.getByText('AI 번역')).toBeVisible();
});

test('(P09-3) 연락처: 성인은 경고 후 선택, 미성년은 전송 차단', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/exchange');
  await page.getByRole('tab', { name: '내 친구' }).click();
  await page.getByTestId('friend-list').locator('[data-testid^="friend-"]').first().click();
  await expect(page.getByTestId('screen-chat')).toBeVisible();

  // 성인: 경고 시트 → 수정하기(보내지 않음) → 다시 보내기 → 그래도 보내기
  await page.getByTestId('chat-input').fill('카톡 아이디 naru_123');
  await page.getByTestId('chat-send').click();
  await expect(page.getByTestId('chat-warn')).toContainText('NARU가 지켜 드릴 수 없어요');
  await page.getByTestId('chat-warn-edit').click();
  await expect(page.getByTestId('chat-input')).toHaveValue('카톡 아이디 naru_123');
  await expect(page.getByTestId('msg-mine')).toHaveCount(0);   // 보내지 않았다(입력창 값만 남음)
  await page.getByTestId('chat-send').click();
  await page.getByTestId('chat-warn-send').click();
  await expect(page.getByTestId('msg-mine').last()).toContainText('카톡 아이디 naru_123');

  // 미성년: 같은 문장을 보낼 수 없다
  await page.goto('/settings');
  await page.getByTestId('demo-account-kr_minor').click();
  await page.goto('/exchange');
  await page.getByRole('tab', { name: '내 친구' }).click();
  await page.getByTestId('friend-list').locator('[data-testid^="friend-"]').first().click();
  await page.getByTestId('chat-input').fill('공일공 일이삼사 오육칠팔');
  await page.getByTestId('chat-send').click();
  await expect(page.getByTestId('chat-error')).toContainText('연락처나 링크는 보낼 수 없어요');
  await expect(page.getByTestId('chat-warn')).toHaveCount(0);
  await expect(page.getByTestId('msg-mine')).toHaveCount(0);
  await page.getByTestId('chat-input').fill('오늘 뭐 했어요?');
  await page.getByTestId('chat-send').click();
  await expect(page.getByTestId('msg-mine').last()).toContainText('오늘 뭐 했어요?');
});

test('(P09-4) AI 캐릭터: 배지 · 첫 안내 · AI 번역 · AI 교정 · 원어민에게 물어보기 → 같은 그룹 원어민 답변', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/exchange');
  await page.getByRole('tab', { name: '내 친구' }).click();
  await page.getByTestId('aichar-ai-kenta').click();
  await expect(page.getByTestId('screen-ai-chat')).toBeVisible();
  await expect(page.getByTestId('ai-intro')).toContainText('AI와 대화하고 있어요. 실제 사람이 아니에요');
  await expect(page.getByTestId('screen-ai-chat').getByLabel('AI 캐릭터', { exact: true }).first()).toBeVisible();   // 헤더 배지

  await page.getByTestId('ai-input').fill('鬼滅の刃を見てるぜ！');
  await page.getByTestId('ai-send').click();
  await expect(page.getByTestId('ai-msg-ai')).toContainText('AI 캐릭터');   // 말풍선에도 배지
  await expect(page.getByTestId('ai-usage')).toContainText('1/60');
  await page.getByTestId('ai-translate').click();
  await expect(page.getByText('AI 번역')).toBeVisible();

  await page.getByTestId('ai-correction-toggle').click();
  await expect(page.getByTestId('ai-correction')).toContainText('AI 교정');
  await expect(page.getByTestId('ai-correction')).toContainText('鬼滅の刃を見てるよ！');
  await page.getByTestId('ai-add').click();
  await expect(page.getByTestId('ai-add')).toContainText('추가됨');
  await page.getByTestId('ai-ask').click();
  await expect(page.getByText('같은 그룹의 원어민에게만 보여요')).toBeVisible();

  // 저장한 표현에 AI 교정 배지로 남는다
  await page.goto('/saved');
  await expect(page.getByTestId('saved-phrase')).toContainText('AI 교정');

  // 커뮤니티: 내 질문 + 데모 원어민 답변(같은 그룹)
  await page.goto('/exchange');
  await page.getByRole('tab', { name: '커뮤니티' }).click();
  await page.getByTestId('com-my-question').click();
  await expect(page.getByTestId('q-answer').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('q-answer').first()).toContainText('데모');
});

test('(P09-5) 커뮤니티: 평가할 녹음 개수 · 답변이 필요한 상황 더 보기 · 요즘 현지인은', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/exchange');
  await page.getByRole('tab', { name: '커뮤니티' }).click();
  await expect(page.getByTestId('com-eval-count')).toBeVisible();
  await expect(page.getByTestId('com-need')).toHaveCount(3);
  await page.getByTestId('com-more').click();
  expect(await page.getByTestId('com-need').count()).toBeGreaterThan(3);
  await page.getByTestId('com-trend').click();
  await expect(page).toHaveURL(/slang/);
});
