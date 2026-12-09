# NARU — 완성 체크리스트

> 각 줄은 최소 하나의 테스트로 증명되어야 체크할 수 있다. 테스트 파일 경로를 적는다.

## 기획서 20쪽 (원문)

| 영역 | 동작 | 확인 | 테스트 | ✅ |
|---|---|---|---|---|
| 홈 | 열면 이번 주 달력과 오늘 할 일이 보이고, 연속 학습 기준일엔 불꽃이 뜬다 | E2E | | ☐ |
| 가입 · 설정 | 연령 확인 · 생년월일 없이는 가입 불가(성별은 선택, 본인만), 언어 · 테마는 다시 켜도 유지 | Unit · E2E | | ☐ |
| 학습 | 답변은 연령대별로 보이고 고른 연령대 기준으로 평가, 출처(원어민 · AI 예시) 구분 | Unit · E2E | | ☐ |
| 오늘의 한 문장 | 공개 범위를 골라야 제출, 모국어인 사람만 평가, 두 방향 결과 전달 | Unit · E2E | | ☐ |
| 보상 | 같은 보상은 한 번만, 하루 토큰 50개 상한, 잔액 부족이면 아무것도 안 바뀜 | Unit · Integration | | ☐ |
| 교류 | 11번째 추천 카드는 가림, 4번째 신청은 토큰 5개 확인, 수락하면 매칭 성공, 수락 전 대화 불가 | Unit · E2E | | ☐ |
| 리그 | 월요일 0시(UTC+9) 시작, 동점은 같은 순위, 데모 점수는 국가 합계에서 제외 | Unit · E2E | | ☐ |
| 안전 · 개인정보 | 차단하면 추천 · 대기열 · 메시지 · 리그에서 서로 사라짐, 삭제하면 데이터 안 남음 | Unit | | ☐ |
| 품질 · 서버 | 글자 대비 4.5:1 이상, 같은 규칙을 서버 RLS · RPC로 | Unit · Integration | | ☐ |

## 추가 결정

| 영역 | 동작 | 확인 | 테스트 | ✅ |
|---|---|---|---|---|
| 로그인 | Google · Apple · 이메일로 가입/로그인, 이메일 인증 · 비밀번호 재설정 | Unit · E2E | | ☐ |
| 동의 | 필수 동의 없이 가입 불가, 음성 동의 없이 녹음 불가, 동의 이력 · 철회 | Unit · E2E | | ☐ |
| 미성년 보호 | 만 14세 미만 가입 불가, 미성년 ↔ 성인 사이 추천 · 신청 · 채팅 · 평가 · 리그 목록 · 프로필 전부 불가 | Unit · Integration · E2E | | ☐ |
| 중대 신고 | 불법 촬영물 · 성매매 유도 · 미성년 대상 성적 접근 신고 → 즉시 숨김 · 제한, 2명 이상 즉시 정지, 관리자 영구 정지 시 재가입 불가 | Unit · Integration · E2E | | ☐ |
| AI 표시 | AI 캐릭터 · AI 예시 · AI 교정 · AI 번역 · AI 초안이 모든 화면에서 배지와 함께 보임 | Unit · E2E | | ☐ |
| 디자인 | 모든 화면 라이트 · 다크 · 일본어 스크린샷 검수 통과, 스켈레톤 · 빈 상태 · 오류 상태 있음 | E2E | | ☐ |
| 알림 | 안 읽은 알림 점, 알림 목록 · 읽음 처리, 본인 것만 조회 (푸시 없음) | Unit · E2E | | ☐ |
| 둘러보기 | 읽기 전용, 서버 기록 0, 실제 사용자 0명, 쓰기 시 가입 유도 시트 | Unit · E2E | | ☐ |
| 이벤트 | `signup_completed` · `daily_recorded` · `mission_completed` · `evaluation_submitted` · `evaluation_received` 5종이 해당 RPC에서 실제로 기록됨 | Unit | | ☐ |

## 완료 명령 5개
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run test` (Unit ≥ 90, Integration ≥ 4 — 이 4개가 Q-03 서버 규칙 확인)
- [ ] `npm run export:web`
- [ ] `npm run e2e` (E2E ≥ 20)

## 보안 · 운영
- [ ] `.env*`, 음성 파일, 서비스 롤 키가 Git 이력에 없음
- [ ] Storage `recordings` · `evidence` 비공개, 서명 URL 10분
- [ ] RLS 꺼진 public 테이블 0개
- [ ] 모든 쓰기 RPC가 `naru_assert_active()`로 시작
- [ ] `grant_reward` · `naru_log_event` · `naru_notify` · `naru_recompute_cohorts` · `naru_rebuild_leagues`에 `anon` · `authenticated` EXECUTE 없음 (`has_function_privilege`로 확인)
- [ ] `ledger.target_id`가 `NOT NULL`이고 UNIQUE가 `NULLS NOT DISTINCT`, 클라이언트에서 `ledger` 직접 쓰기 0
- [ ] `demo_browse`는 `is_demo` 데이터만 반환 (실제 사용자 · 비공개 필드 0)
- [ ] 그룹 · 차단 판정이 `naru_can_interact` 하나로만

## 출시 전 수동 테스트 (실기기)
- [ ] iOS: Apple 로그인 · Google 로그인 · 마이크 권한 · 녹음/재생
- [ ] Android: Google 로그인 · 마이크 권한 · 녹음/재생
- [ ] 웹: Google · Apple OAuth 리디렉션, 녹음(크롬 · 사파리)
- [ ] 약관 · 개인정보처리방침 최종본(법률 검토) 반영, 공적 신고 창구 링크 확인
