import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blend, contrastRatio, leagueGradientCheck, meetsLargeText, meetsNonText, meetsText } from '../../src/core/contrast';
import { dark, light, palettes, shared, textStyles, brandStyles, fontFamily, FONT_WEIGHTS, resolveTheme, space, radius } from '../../src/ui/tokens';

const THEMES = [['라이트', light], ['다크', dark]] as const;

test('Q-01 대비 계산: 검정/흰색 21:1, 같은 색 1:1', () => {
  assert.equal(Math.round(contrastRatio('#000000', '#FFFFFF')), 21);
  assert.equal(contrastRatio(shared.leagueFrom, shared.leagueFrom), 1);
});

for (const [name, p] of THEMES) {
  for (const bgName of ['paper', 'surface', 'surfaceSunken'] as const) {
    for (const t of ['ink', 'inkMuted', 'successText', 'dangerText'] as const) {
      test(`Q-01 ${name} ${t} on ${bgName} ≥ 4.5:1`, () => {
        const r = contrastRatio(p[t], p[bgName]);
        assert.equal(meetsText(p[t], p[bgName]), true, `${r.toFixed(2)}`);
      });
    }
  }
  test(`Q-01 ${name} 주 버튼 글자는 알약 위에서 4.5:1`, () => {
    assert.equal(meetsText(p.primaryFg, p.primaryBg), true);
  });
  for (const bgName of ['paper', 'surface', 'line'] as const) {
    for (const t of ['success', 'danger', 'flame', 'token', 'ai'] as const) {
      test(`Q-01 ${name} 글자 아닌 요소 ${t} on ${bgName} ≥ 3:1`, () => {
        const r = contrastRatio(p[t], p[bgName]);
        assert.equal(meetsNonText(p[t], p[bgName]), true, `${r.toFixed(2)}`);
      });
    }
  }
}

test('Q-01 accept 위 흰 아이콘 ≥ 3:1 (3.27)', () => {
  const r = contrastRatio(shared.white, shared.accept);
  assert.equal(meetsNonText(shared.white, shared.accept), true);
  assert.ok(Math.abs(r - 3.27) < 0.05, `${r}`);
});

test('Q-01 리그 그라데이션 양 끝: 큰 점수(800) 흰 글자 3:1, 작은 글자는 leaguePill 위 4.5:1', () => {
  const r = leagueGradientCheck(shared.leagueFrom, shared.leagueTo, shared.white, shared.leaguePillBase);
  assert.equal(r.largeTextOk, true, JSON.stringify(r));
  assert.equal(r.smallTextOnPillOk, true, JSON.stringify(r));
  assert.equal(textStyles.display.weight, 800);
  for (const end of [shared.leagueFrom, shared.leagueTo]) assert.equal(meetsLargeText(shared.white, end), true);
});

test('Q-01 leaguePill 토큰은 #1C1C1C 24%와 일치', () => {
  assert.equal(shared.leaguePill, 'rgba(28,28,28,0.24)');
  assert.equal(shared.leaguePillAlpha, 0.24);
  assert.equal(shared.leaguePillBase, light.ink);
});

test('Q-01 다크 inkMuted는 모든 면에서 여유 있게 확보 (확정값 #A8A49C)', () => {
  assert.equal(dark.inkMuted, '#A8A49C');
  for (const bg of [dark.paper, dark.surface, dark.surfaceSunken]) assert.ok(contrastRatio(dark.inkMuted, bg) >= 6, bg);
});

test('Q-01 대비가 모자라면 실패로 판정한다 (연한 회색 글자)', () => {
  assert.equal(meetsText('#AAAAAA', '#FFFFFF'), false);
});

test('토큰: surfaceSunken은 line을 surface 위에 50%로 얹은 값', () => {
  for (const p of [light, dark]) assert.equal(blend(p.line, p.surface, 0.5), p.surfaceSunken);
});

test('토큰: 6색 기본값은 기획서 고정값', () => {
  assert.deepEqual([light.paper, light.ink, light.inkMuted, light.line, shared.leagueFrom, shared.leagueTo],
    ['#F7F4ED', '#1C1C1C', '#5F5F5F', '#E6E2D8', '#494FDF', '#C44AC0']);
  assert.deepEqual(Object.keys(palettes), ['light', 'dark']);
});

test('토큰: 브랜드 워드마크는 7단계 밖, 48~56px', () => {
  assert.ok(brandStyles.wordmark.size >= 48 && brandStyles.wordmark.size <= 56);
  assert.ok(!('wordmark' in textStyles));
});

test('토큰: 본문 타이포 7단계 크기/행간/굵기', () => {
  assert.deepEqual(Object.keys(textStyles), ['display', 'title1', 'title2', 'body', 'callout', 'caption', 'micro']);
  assert.deepEqual([textStyles.display.size, textStyles.display.lineHeight, textStyles.display.weight], [34, 40, 800]);
  assert.deepEqual([textStyles.body.size, textStyles.body.lineHeight, textStyles.body.weight], [16, 24, 400]);
  assert.equal(textStyles.micro.tracking, 0.02);
});

test('토큰: 폰트 이름은 굵기 5종 × 한국어/일본어', () => {
  assert.deepEqual(FONT_WEIGHTS, [400, 500, 600, 700, 800]);
  assert.equal(fontFamily('ko', 400), 'Pretendard-Regular');
  assert.equal(fontFamily('ko', 800), 'Pretendard-ExtraBold');
  assert.equal(fontFamily('ja', 600), 'PretendardJP-SemiBold');
});

test('토큰: 간격은 4pt 그리드, 모서리 값', () => {
  for (const v of Object.values(space)) assert.equal(v % 4, 0);
  assert.deepEqual(radius, { pill: 999, card: 20, sheet: 28, input: 14 });
});

test('테마 해석: system은 기기 설정을 따르고, 명시 선택은 그대로', () => {
  assert.equal(resolveTheme('system', 'dark'), 'dark');
  assert.equal(resolveTheme('system', null), 'light');
  assert.equal(resolveTheme('light', 'dark'), 'light');
  assert.equal(resolveTheme('dark', 'light'), 'dark');
});

for (const [name, p] of THEMES) {
  test(`Q-01 ${name} 불꽃색 원 위 체크(primaryFg) ≥ 3:1`, () => {
    assert.equal(meetsNonText(p.primaryFg, p.flame), true, contrastRatio(p.primaryFg, p.flame).toFixed(2));
  });
}
