# P6 — 오늘의 한 문장 (D-01 ~ D-05) · 핵심 경험

docs/screens/p07-daily-sentence.png, RULES.md 3장(동의) · 6장(평가)을 봐. 앱에서 가장 중요한 화면이다 — 녹음하는 순간이 즐거워야 한다.

## 할 일
- **음성 동의 게이트**: 첫 녹음 진입 시 음성 동의 화면 — 4줄 요약(어디에 저장 · 누가 듣는지 · 언제 지워지는지 · AI 학습에 쓰지 않음) + "동의하고 녹음하기" / "나중에". 동의 없으면 녹음 화면 진입 불가(설정에서 철회 시 다시 잠김).
- **D-01** 문장: 상단 "오늘의 한 문장", 문장 `display`, "뜻 ⌄" 펼치기(뜻 + 쓰임 메모), 예시 음성 있으면 듣기.
- **D-02** 녹음: 중앙 `RecordButton`(72px) — 누르면 파형 + 남은 시간 링, medium 햅틱. 0.5초 미만은 "조금 더 길게 말해 주세요". 30초 자동 종료. 녹음 후: ▶ 듣기 · 2.2s · 다시 녹음. 마이크 권한 거부 → 설정 열기 안내. `expo-audio`, 웹 포함 확인.
- **D-03** 공개 범위: 세그먼트(평가자에게만[기본] / 모든 학습자에게 공개) + ⓘ 시트("평가자에게만: 평가해 주는 원어민만 들어요" 등) → "평가 요청" 검정 알약. 업로드 `{uid}/{id}.m4a` → `submit_recording`(source=daily일 때 XP 10은 `grant_reward`, target_id=recording_id, 이벤트 `daily_recorded`). 성공 시 "원어민에게 보냈어요" 토스트.
- **D-04** 평가 화면(커뮤니티 "평가할 녹음"에서 진입): 국기 · 닉네임 · 수준, 문장, 듣기, 4항목 `ScoreSelector`, 잘한 점 · 개선할 점(선택, 200자, 예시 placeholder), "평가 보내기" → 체크 애니메이션 + "평가를 보냈어요. 고마워요!" + success 햅틱 → 다음 녹음으로. 하단 "신고".
- **D-05** 결과(녹음자): 내 녹음 리스트(문장 · 평균 점수 · 상태 "평가 대기 중 / n명 평가"), 펼치면 ▶ 듣기 · 공개 범위 표시 · 항목별 `ScoreBars` · 평가자 코멘트(국기 · 닉네임 · 수준) · "도움이 됐어요" · "감사해요" · 음성 삭제(danger, 확인 시트).
- 재생은 `get_audio_url` 서명 URL로만.
- 알림(H-03, `naru_notify`): 녹음자에게 `evaluation_received` "평가가 도착했어요", 평가자에게 `thanked` "○○님이 고마워해요" · `helpful`. `submit_evaluation`은 이벤트 `evaluation_submitted`(평가자) · `evaluation_received`(녹음자)도 기록. 평가 보상은 `grant_reward`, target_id=recording_id.

## 이월 항목 (P02에서 넘어옴)
- 녹음 삭제를 Edge Function `delete-recording`으로 이동: 서비스 권한으로 Storage 파일까지 지우고 DB 행 삭제와 함께 처리(현재 `delete_recording` RPC는 DB 행만 지우고 경로를 돌려줌 — Supabase가 SQL에서 storage.objects 삭제를 막기 때문). 증거 보존(`naru:evidence_hold`) 규칙은 유지. Edge Function은 3개 제한(DATA_MODEL)에 이 함수를 추가하고 ADR로 남긴다.
- `recordings` 버킷 업로드 정책에 "활성 계정 AND 유효한 음성 동의" 판정 추가(정지 · 철회 계정의 고아 파일 방지). 판정 함수는 하나로 만들고 `submit_recording`과 공유.
- 오늘의 한 문장 녹음 XP를 하루 1회로 제한할지(리그 XP 무제한 누적 방지)와 `source_id`가 오늘 문장인지 검증 — ADR로 결정.

## 테스트
- Unit: 음성 동의 없으면 녹음 불가, 공개 범위 없이 제출 불가, 다른 언어 · 본인 · 차단 · 다른 그룹 평가 불가, 녹음당 3명, 평균, 이벤트 · 알림 기록. **Unit 누적 ≥ 88.**
- E2E: (8) 첫 녹음 → 음성 동의 → 녹음 → 공개 범위 → 요청 (9) 다른 데모 계정으로 평가 → 결과 · 도움이 됐어요 (10) 음성 삭제

## 완료 기준
완료 명령 5개 통과, D-01~05 체크, 화면 스크린샷 + design-reviewer 검수. 테스트 오디오는 fake device/코드 생성 — 음성 파일 커밋 금지.
