# NARU — 열린 질문

> 기획서의 열린 질문과 개발 중 생길 질문은 **모두 결정해서** `RULES.md` · `DECISIONS.md`에 반영했다.
> 남은 것은 코드 밖에서 사람이 준비해야 하는 것뿐이다. Claude Code는 이 항목 때문에 멈추지 말고, 자리(환경변수 · 설정 파일 · TODO)를 만들어 두고 진행한다.

## 결정 완료 (기록용)

| 주제 | 결정 | 위치 |
|---|---|---|
| 토큰 수치 | 가입 +10 · 평가 +5 · 원어민 답변 +3 · 감사 +1 · 7일 연속 +10 · 더 보기 −5 · 신청 −5 · 일 상한 50 | RULES 5 |
| XP · RP | XP = 배운 만큼(= 리그 점수), RP = 도운 만큼(신뢰 배지) | RULES 5, ADR-013 |
| 리그 점수표 · 그룹 | 주간 XP, 30명, 같은 cohort 안 친구 먼저 | RULES 10 |
| 미성년자 | 만 14세 이상 가입, 미성년/성인 그룹 완전 분리 | RULES 2, ADR-007·008 |
| 로그인 | Google · Apple · 이메일 | RULES 4, ADR-010 |
| 동의 | 가입 필수 4 + 선택 1, 첫 녹음 전 음성 동의 | RULES 3, ADR-009 |
| 신고 · 제재 | 9개 사유, 중대 3종 즉시 조치 | RULES 11, ADR-012 |
| AI | Claude API(`claude-haiku-5-5`), Edge Function, 표시 5종 | RULES 12, ADR-011 |
| 연속 학습 기준 | 할 일 1개 이상 | RULES 8 |
| 평가 코멘트 | 선택, 200자 | RULES 6 |
| 평가 항목 | 4항목, 배열 상수(추가 쉽게) | RULES 6 |
| 리그 비표시 | 목록 · 국가 합계 모두 제외 | RULES 10 |
| 기능색 | flame · success · danger · token (아이콘만) | DESIGN 2 |
| 글꼴 | Pretendard + Pretendard JP | DESIGN 3 |
| 오디오 | m4a, 0.5~30초 | RULES 6 |
| 데모 계정 | `is_demo`, 출시 전 일괄 삭제 스크립트 | P12 |
| 수익화 | 이번 범위 밖 | PRD |

## 사람이 준비할 것 (코드 밖)

| ID | 무엇 | 언제까지 | 없을 때 Claude Code가 할 일 |
|---|---|---|---|
| EXT-01 | Supabase 클라우드 프로젝트 (리전: 서울 `ap-northeast-2` 권장) | P12 배포 전 | 로컬 `supabase start`로만 진행 |
| EXT-02 | Google OAuth 클라이언트 ID (웹 · iOS · Android) | P04 실기기 테스트 전 | 모의 공급자 + `.env.example`에 키 이름 |
| EXT-03 | Apple Developer 계정 · Sign in with Apple 설정 | P04 실기기 테스트 전 | 동일 |
| EXT-04 | Claude API 키 (Edge Function 비밀값) | P09 | `AiProvider` mock(대본 응답)으로 진행 |
| EXT-05 | 이용약관 · 개인정보처리방침 · 국외 이전 고지 최종 문구 (법률 검토) | 공개 전 | 초안을 `legal/`에 작성, "초안" 표시 |
| EXT-06 | 관리자 계정 지정 | P11 | seed에 테스트 관리자 1명 |
| EXT-07 | 공적 신고 창구 링크 최종 확인 (한국 · 일본) | 공개 전 | 링크 자리 + TODO |
| EXT-08 | 이메일 발송 도메인 (인증 메일) | 공개 전 | Supabase 기본 메일 사용 |
| EXT-09 | 오늘의 한 문장 원어민 예시 음성 (선택) | 언제든 | 버튼 숨김 |
