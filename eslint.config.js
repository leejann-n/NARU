const expoConfig = require('eslint-config-expo/flat');

const HEX = '^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$';

module.exports = [
  { ignores: ['dist/**', '.expo/**', 'node_modules/**', 'supabase/functions/**', 'playwright-report/**', 'test-results/**'] },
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
    files: ['app/league*/**', 'app/league*', 'src/features/league/**', 'src/ui/GradientHeader*'],
    rules: { 'no-restricted-imports': 'off' },
  },
];
