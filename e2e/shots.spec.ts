import { test, type Page } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// 디자인 검수용 스크린샷(375×812). 평소 e2e에서는 건너뛰고 SHOTS=1 로만 찍는다. 결과: test-results/shots/
test.skip(!process.env.SHOTS, 'SHOTS=1 일 때만');

async function setJa(page: Page) {
  await page.addInitScript(() => {
    const raw = localStorage.getItem('naru.mock.db');
    if (!raw) return;
    const d = JSON.parse(raw);
    d.profiles.u1.ui_language = 'ja';
    localStorage.setItem('naru.mock.db', JSON.stringify(d));
  });
}

for (const variant of [
  { name: 'light', scheme: 'light' as const, ja: false },
  { name: 'dark', scheme: 'dark' as const, ja: false },
  { name: 'ja', scheme: 'light' as const, ja: true },
]) {
  test(`shots ${variant.name}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme: variant.scheme, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const shot = (n: string) => page.screenshot({ path: `test-results/shots/${n}-${variant.name}.png` });
    await seedReadyUser(page);
    if (variant.ja) await setJa(page);
    await openPage(page, '/');
    await page.getByTestId('home-sentence').waitFor();
    await page.evaluate(() => {
      const w = (globalThis as unknown as { __naruWorld: { completeDaily(u: string): void; notify(u: string, k: string, p: object): void } }).__naruWorld;
      w.completeDaily('u1');
      w.notify('u1', 'thanked', { name: '하루' });
    });
    await page.waitForTimeout(400);
    await shot('home');
    await page.goto('/notifications');
    await page.getByTestId('notif-list').waitFor();
    await shot('notifications');
    await page.goto('/daily');
    await page.getByTestId('voice-consent').waitFor();
    await shot('daily-consent');
    await page.getByTestId('voice-agree').click();
    await page.getByTestId('record-button').waitFor();
    await shot('daily-ready');
    await page.getByTestId('record-button').click();
    await page.waitForTimeout(1500);
    await shot('daily-recording');
    await page.getByTestId('record-button').click();
    await page.getByTestId('record-play').waitFor();
    await shot('daily-recorded');
    await page.getByTestId('record-submit').click();
    await page.getByTestId('screen-results').waitFor();
    await page.getByTestId('rec-toggle').click();
    await page.getByTestId('eval-item').first().waitFor({ timeout: 20_000 });
    await page.waitForTimeout(700);
    await shot('results');
    await page.goto('/evaluate');
    await page.getByTestId('eval-card').waitFor();
    await shot('evaluate');
    await page.goto('/settings');
    await page.getByTestId('demo-tools').waitFor();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await shot('settings');
    await ctx.close();
  });
}
