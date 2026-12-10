import { test, type Page } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// P12 디자인 검수용: 모든 주요 화면 × 라이트 · 다크 · 일본어(375×812). SHOTS=1 일 때만. 결과: e2e/shots/all/<화면>-<변형>.png
test.skip(!process.env.SHOTS, 'SHOTS=1 일 때만');
test.setTimeout(150_000);

const REQUIRED = ['terms', 'privacy', 'overseas_transfer', 'age14'];

async function setJa(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('naru.locale', 'ja');
    const raw = localStorage.getItem('naru.mock.db');
    if (!raw) return;
    const d = JSON.parse(raw);
    for (const p of Object.values(d.profiles ?? {})) (p as { ui_language: string }).ui_language = 'ja';
    localStorage.setItem('naru.mock.db', JSON.stringify(d));
  });
}

/** 로그인만 한 상태(프로필 · 동의 없음) 심기 */
async function seedBare(page: Page, withConsents: boolean) {
  await page.addInitScript(([consents, req]) => {
    if (localStorage.getItem('naru.mock.db')) return;
    localStorage.setItem('naru.mock.db', JSON.stringify({
      users: [{ id: 'u9', email: 'new@test.dev', password: 'Passw0rd1', verified: true, providers: ['email'] }],
      profiles: {}, consents: consents ? { u9: (req as string[]).map((kind) => ({ kind, version: 1, granted_at: '2026-12-01T00:00:00Z', withdrawn_at: null })) } : {}, sessionUserId: 'u9',
    }));
  }, [withConsents, REQUIRED] as const);
}

const VARIANTS = [
  { name: 'light', scheme: 'light' as const, ja: false },
  { name: 'dark', scheme: 'dark' as const, ja: false },
  { name: 'ja', scheme: 'light' as const, ja: true },
];

for (const v of VARIANTS) {
  test(`auth shots ${v.name}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme: v.scheme, reducedMotion: 'reduce' });
    const shot = async (page: Page, n: string) => { await page.waitForTimeout(400); await page.screenshot({ path: `e2e/shots/all/${n}-${v.name}.png` }); };
    // 로그인
    let page = await ctx.newPage();
    if (v.ja) await page.addInitScript(() => localStorage.setItem('naru.locale', 'ja'));
    await openPage(page, '/login');
    await shot(page, 'login');
    await page.close();
    // 동의
    page = await ctx.newPage();
    await seedBare(page, false);
    if (v.ja) await page.addInitScript(() => localStorage.setItem('naru.locale', 'ja'));
    await openPage(page, '/');
    await page.getByTestId('consent-all').waitFor();
    await shot(page, 'consent');
    await page.getByTestId('consent-all').click();
    await page.getByTestId('consent-next').click();
    await page.getByTestId('nickname-input').waitFor();
    await shot(page, 'signup');
    await ctx.close();
  });

  test(`app shots ${v.name}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme: v.scheme, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const shot = async (n: string, full = false) => { await page.waitForTimeout(500); await page.screenshot({ path: `e2e/shots/all/${n}-${v.name}.png`, fullPage: full }); };
    const step = async (name: string, fn: () => Promise<void>) => { try { await fn(); } catch (e) { console.log(`SHOT FAIL ${name} ${v.name}: ${String(e).slice(0, 120)}`); } };
    await seedReadyUser(page);
    if (v.ja) await setJa(page);
    await openPage(page, '/');
    await page.getByTestId('home-sentence').waitFor();
    await shot('home');
    await step('learn', async () => { await openPage(page, '/learn'); await page.getByTestId('mission-list').waitFor(); await shot('learn'); });
    await step('mission', async () => { await page.getByTestId('learn-today').click(); await page.getByTestId('screen-mission').waitFor(); await shot('mission'); });
    await step('slang', async () => { await openPage(page, '/slang'); await page.getByTestId('screen-slang').waitFor(); await shot('slang'); });
    await step('daily', async () => {
      await openPage(page, '/daily');
      await page.getByTestId('voice-agree').click();
      await page.getByTestId('record-button').waitFor();
      await shot('daily');
      await page.getByTestId('record-button').click();
      await page.waitForTimeout(1200);
      await page.getByTestId('record-button').click();
      await page.getByTestId('record-play').waitFor();
      await page.getByTestId('record-submit').click();
      await page.getByTestId('screen-results').waitFor();
      await page.getByTestId('rec-toggle').click();
      await page.getByTestId('eval-item').first().waitFor({ timeout: 20_000 });
      await shot('results');
    });
    await step('evaluate', async () => { await openPage(page, '/evaluate'); await page.getByTestId('eval-card').waitFor(); await shot('evaluate'); });
    await step('report', async () => { await page.getByTestId('eval-report').click(); await page.getByTestId('report-sheet').waitFor(); await page.getByTestId('reason-sex_solicitation').click(); await shot('report-sheet'); await page.keyboard.press('Escape'); });
    await step('league', async () => { await openPage(page, '/league'); await page.getByTestId('league-list').waitFor(); await page.waitForTimeout(800); await shot('league'); });
    await step('exchange', async () => { await openPage(page, '/exchange'); await page.getByTestId('rec-card').waitFor(); await shot('exchange'); });
    await step('chat', async () => {
      await page.getByTestId('ex-seg').getByRole('tab').nth(1).click();
      await page.getByTestId('incoming-list').waitFor();
      await page.getByTestId('accept-p-sakura').click();
      await page.getByTestId('match-modal').waitFor();
      await page.getByTestId('match-chat').click();
      await page.getByTestId('chat-input').fill('はじめまして！よろしくね');
      await page.getByTestId('chat-send').click();
      await page.getByTestId('msg-theirs').first().waitFor({ timeout: 15_000 });
      await shot('chat');
    });
    await step('ai', async () => {
      await openPage(page, '/ai/ai-kenta');
      await page.getByTestId('ai-intro').waitFor();
      await page.getByTestId('ai-input').fill('鬼滅の刃を見てるぜ！');
      await page.getByTestId('ai-send').click();
      await page.getByTestId('ai-correction-toggle').waitFor();
      await shot('ai-character');
    });
    await step('community', async () => { await openPage(page, '/exchange'); await page.getByTestId('ex-seg').getByRole('tab').nth(2).click(); await page.getByTestId('com-eval-count').waitFor(); await shot('community'); });
    await step('my', async () => { await openPage(page, '/my'); await page.getByTestId('screen-my').waitFor(); await shot('my'); });
    await step('settings', async () => { await openPage(page, '/settings'); await page.getByTestId('demo-tools').waitFor(); await shot('settings'); });
    // 정지 화면: 지우(데모 한국 성인)를 영구 정지 상태로
    await step('suspended', async () => {
      await page.getByTestId('demo-account-admin').click();
      await openPage(page, '/admin');
      await page.getByTestId('admin-queue').waitFor();
      await shot('admin');
      await page.getByTestId('admin-item').filter({ hasText: /지우|ジウ/ }).click();
      await shot('admin-detail');
      await page.getByTestId('decide-ban').click();
      await openPage(page, '/settings');
      await page.getByTestId('demo-account-kr_adult').click();
      await page.getByTestId('screen-suspended').waitFor();
      await shot('suspended');
    });
    await ctx.close();
  });
}
