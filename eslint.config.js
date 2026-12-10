const expoConfig = require('eslint-config-expo/flat');

const KANA_HANGUL = '[가-힣ぁ-ヿ一-鿿]';
const HEX = '^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$';

module.exports = [
  { ignores: ['dist/**', 'dist-e2e/**','dist-demo/**','.expo/**', 'node_modules/**', 'supabase/functions/**', 'playwright-report/**', 'test-results/**'] },
  ...expoConfig,
  {
    // 색은 src/ui/tokens.ts에만 둔다.
    files: ['**/*.{ts,tsx,js,jsx}'],
    ignores: ['src/ui/tokens.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: `Literal[value=/${HEX}/]`,
          message: '색 hex 하드코딩 금지 — src/ui/tokens.ts의 토큰을 쓴다.',
        },
        {
          selector: `TemplateElement[value.raw=/${HEX}/]`,
          message: '색 hex 하드코딩 금지 — src/ui/tokens.ts의 토큰을 쓴다.',
        },
        // 모든 UI 문자열은 i18n 키(ko · ja 둘 다).
        {
          selector: `JSXText[value=/${KANA_HANGUL}/]`,
          message: 'UI 문자열 하드코딩 금지 — src/i18n의 키를 t()로 쓴다.',
        },
        {
          selector: `JSXAttribute > Literal[value=/${KANA_HANGUL}/]`,
          message: 'UI 문자열 하드코딩 금지 — src/i18n의 키를 t()로 쓴다.',
        },
      ],
      // 그라데이션은 리그에만.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/GradientHeader', '**/GradientHeader/*'],
              message: 'GradientHeader는 app/league* · src/features/league 안에서만 import한다.',
            },
          ],
        },
      ],
    },
  },
  {
    // 토큰 값 자체를 검증하는 테스트는 기대값 hex를 직접 쓴다.
    files: ['tests/unit/tokens-contrast.test.ts'],
    rules: { 'no-restricted-syntax': ['error', { selector: `JSXText[value=/${KANA_HANGUL}/]`, message: 'UI 문자열 하드코딩 금지' }] },
  },
  {
    files: ['app/league*/**', 'app/league*', 'app/dev/**', 'src/features/league/**', 'src/ui/GradientHeader*'],
    rules: { 'no-restricted-imports': 'off' },
  },
];
