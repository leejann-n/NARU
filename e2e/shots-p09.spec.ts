import { test, type Page } from '@playwright/test';
import { openPage, seedReadyUser } from './helpers';

// P09 디자인 검수용 스크린샷(375×812). SHOTS=1 일 때만. 결과: test-results/shots/p09-*.png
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

for (const v of [
  { name: 'light', scheme: 'light' as const, ja: false },
  { name: 'dark', scheme: 'dark' as const, ja: false },
  { name: 'ja', scheme: 'light' as const, ja: true },
]) {
  test(`p09 shots ${v.name}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme: v.scheme, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const shot = (n: string) => page.screenshot({ path: `test-results/shots/p09-${n}-${v.name}.png` });
    await seedReadyUser(page);
    if (v.ja) await setJa(page);
    await openPage(page, '/exchange');
    await page.getByTestId('rec-card').waitFor();
    await shot('rec');
    await page.getByTestId('rec-why-toggle').click();
    await shot('rec-why');
    for (let i = 0; i < 10; i++) await page.getByTestId('rec-skip').click();
    await page.getByTestId('rec-locked').waitFor();
    await shot('locked');
    await page.getByRole('button', { name: /5/ }).last().click();
    await page.getByTestId('rec-unlock-ok').waitFor();
    await page.waitForTimeout(500);
    await shot('unlock-sheet');
    await page.keyboard.press('Escape');
    await page.goto('/exchange');
    await page.getByTestId('ex-seg').getByRole('tab').nth(1).click();
    await page.getByTestId('incoming-list').waitFor();
    await shot('friends');
    await page.getByTestId('accept-p-sakura').click();
    await page.getByTestId('match-modal').waitFor();
    await page.waitForTimeout(500);
    await shot('match');
    await page.getByTestId('match-chat').click();
    await page.getByTestId('chat-input').fill('はじめまして！よろしくね');
    await page.getByTestId('chat-send').click();
    await page.getByTestId('msg-theirs').first().waitFor({ timeout: 15_000 });
    await page.getByTestId('msg-translate').first().click();
    await page.waitForTimeout(700);
    await shot('chat');
    await page.goto('/ai/ai-kenta');
    await page.getByTestId('ai-intro').waitFor();
    await shot('ai-intro');
    await page.getByTestId('ai-input').fill('鬼滅の刃を見てるぜ！');
    await page.getByTestId('ai-send').click();
    await page.getByTestId('ai-correction-toggle').waitFor();
    await page.getByTestId('ai-translate').click();
    await page.getByTestId('ai-correction-toggle').click();
    await page.waitForTimeout(300);
    await shot('ai-chat');
    await page.goto('/exchange');
    await page.getByTestId('ex-seg').getByRole('tab').nth(2).click();
    await page.getByTestId('com-eval-count').waitFor();
    await shot('community');
  });
}
