import { expect, type Page } from '@playwright/test';

/** 글꼴(Pretendard)이 모두 로드될 때까지 기다린다 — 로드 전 스크린샷 · 레이아웃 흔들림 방지. */
export async function fontsReady(page: Page): Promise<void> {
  await page.waitForFunction(() => document.fonts.size > 0, undefined, { timeout: 30_000 });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');
}

/** 이동 → 글꼴 로드까지 기다린다. */
export async function openPage(page: Page, path: string): Promise<void> {
  // 'load'는 큰 글꼴 파일까지 기다려 느리다 → DOM만 기다리고, 글꼴은 아래에서 따로 기다린다.
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await fontsReady(page);
}
