/* eslint-disable @typescript-eslint/no-require-imports -- Metro 자산은 require로만 가져온다 */
// 서브셋 글꼴 파일 (웹: woff2).
// ko: KS X 1001 한글 2,350자 + 영문 · 숫자 · 기호 / ja: 가나 + JIS X 0208 한자 + 영문 · 숫자 · 기호 + 한글 2,350자.
// 범위 밖 글자는 시스템 글꼴로 대체된다.
import type { UiLocale } from './tokens';

export const FONT_FILES: Record<UiLocale, Record<string, number>> = {
  ko: {
    'Pretendard-Regular': require('../../assets/fonts/web/Pretendard-Regular.woff2'),
    'Pretendard-Medium': require('../../assets/fonts/web/Pretendard-Medium.woff2'),
    'Pretendard-SemiBold': require('../../assets/fonts/web/Pretendard-SemiBold.woff2'),
    'Pretendard-Bold': require('../../assets/fonts/web/Pretendard-Bold.woff2'),
    'Pretendard-ExtraBold': require('../../assets/fonts/web/Pretendard-ExtraBold.woff2'),
  },
  ja: {
    'PretendardJP-Regular': require('../../assets/fonts/web/PretendardJP-Regular.woff2'),
    'PretendardJP-Medium': require('../../assets/fonts/web/PretendardJP-Medium.woff2'),
    'PretendardJP-SemiBold': require('../../assets/fonts/web/PretendardJP-SemiBold.woff2'),
    'PretendardJP-Bold': require('../../assets/fonts/web/PretendardJP-Bold.woff2'),
    'PretendardJP-ExtraBold': require('../../assets/fonts/web/PretendardJP-ExtraBold.woff2'),
  },
};
