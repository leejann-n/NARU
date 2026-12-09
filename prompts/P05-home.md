# P5 — 홈 · 알림 (H-01 ~ H-03)

docs/screens/p01-cover-home.png, p09-home-league.png(왼쪽 둘), p13(일본어 · 다크 홈)과 DESIGN.md를 봐. 홈은 앱의 첫인상이다.

## 할 일
- 상단: "12월 9일 · 오늘의 한 문장"(KST, 언어별 날짜 형식), 토큰 알약(동전 아이콘 + 잔액), 알림 아이콘(**안 읽은 알림이 있으면 점** — H-03).
- 히어로: 오늘의 한 문장을 `display` 크기로, 아래 뜻 한 줄(`inkMuted`), "따라 말하기" 검정 알약(마이크 아이콘) → P6.
- H-01 연속 학습 카드: 🔥 연속 학습 · n일, `WeekStrip` 7칸(오늘 테두리 강조, 완료일 불꽃 원, 완벽한 하루는 진한 불꽃). 오늘 처음 충족하면 "첫 학습 완료!" 행이 불꽃 애니메이션과 함께 펼쳐짐 + success 햅틱.
- H-02 오늘 할 일 n/2: 오늘의 한 문장(따라 말하기) · 상황 학습(오늘 추천 미션 제목) — 완료 시 초록 체크로 바뀌는 모션.
- 카드 2열: 요즘 현지인은(오늘의 신조어 1개) · 추천 친구(친구 찾기).
- AI 캐릭터 가로 스크롤(아바타 원 + 이름 + 작은 AI 배지). 미성년 그룹은 미성년용 캐릭터만.
- **H-03 인앱 알림**: 알림 아이콘 → `app/notifications` 목록 화면(종류 7종 아이콘 + 한 줄 문구 + 시간, 안 읽음 점, 열면 읽음 처리, 스켈레톤 · 빈 상태 "새 알림이 없어요" · 오류 상태). `list_notifications` · `mark_notifications_read` RPC, 본인 것만. kind: `evaluation_received` · `thanked` · `helpful` · `friend_request` · `friend_accepted` · `moderation_notice` · `appeal_result`. **푸시 알림은 만들지 않는다.** 알림을 만드는 쪽은 각 RPC가 `naru_notify`로 처리(P06 · P09 · P11).
- 당겨서 새로고침, 스켈레톤, 오류 상태.

## 이월 항목 (P02에서 넘어옴)
- 7일 연속 보상 지급(H-02 · R1): 연속 일수가 7의 배수가 되는 날 토큰 +10 · XP +30, target_id `streak7:<연속 시작 KST 날짜>:<n>`. `submit_recording`(daily · mission) · `submit_mission_answer(learner)` 완료 시점에서 `grant_reward` 호출. 7 · 13 · 14일째 · 연속 끊김 뒤 재지급 Integration 테스트와 `STREAK_REWARD_INTERVAL_DAYS` 상수의 SQL 노출(`naru_const_*`).

## 테스트
- E2E (7): 홈 → 달력 7칸 · 할 일 2개 → (seed로) 1개 완료 → 불꽃 → 2개 완료 → 2/2 (이 흐름 안에서 H-03: seed 알림 1개 → 아이콘 점 → 목록 → 읽음 처리 → 점 사라짐)
- Unit: 안 읽은 수 · 점 표시, 본인 알림만 조회, payload에 비공개 필드 없음

## 완료 기준
완료 명령 5개 통과, H-01 ~ H-03 체크, 라이트 · 다크 · 일본어 스크린샷 + design-reviewer 검수(기획서 이미지와 나란히 비교).
