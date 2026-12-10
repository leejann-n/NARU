// 서브셋 글꼴 파일 (앱: ttf).
// ko: KS X 1001 한글 2,350자 + 영문 · 숫자 · 기호 / ja: 가나 + JIS X 0208 한자 + 영문 · 숫자 · 기호 + 한글 2,350자.
// 범위 밖 글자는 시스템 글꼴로 대체된다.
import type { UiLocale } from './tokens';

export const FONT_FILES: Record<UiLocale, Record<string, number>> = {
  ko: {
    'Pretendard-Regular': require('../../assets/fonts/Pretendard-Regular.ttf'),
    'Pretendard-Medium': require('../../assets/fonts/Pretendard-Medium.ttf'),
    'Pretendard-SemiBold': require('../../assets/fonts/Pretendard-SemiBold.ttf'),
    'Pretendard-Bold': require('../../assets/fonts/Pretendard-Bold.ttf'),
    'Pretendard-ExtraBold': require('../../assets/fonts/Pretendard-ExtraBold.ttf'),
  },
  ja: {
    'PretendardJP-Regular': require('../../assets/fonts/PretendardJP-Regular.ttf'),
    'PretendardJP-Medium': require('../../assets/fonts/PretendardJP-Medium.ttf'),
    'PretendardJP-SemiBold': require('../../assets/fonts/PretendardJP-SemiBold.ttf'),
    'PretendardJP-Bold': require('../../assets/fonts/PretendardJP-Bold.ttf'),
    'PretendardJP-ExtraBold': require('../../assets/fonts/PretendardJP-ExtraBold.ttf'),
  },
};
