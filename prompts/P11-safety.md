# P11 — 안전 · 신고 · 제재 · 관리자 (S-01 ~ S-09)

docs/RULES.md 2장 · 11장 · 12장, docs/DECISIONS.md ADR-008 · 011 · 012를 다시 읽어. 새 화면 + **앱 전체를 가로지르는 점검** 단계.

## 할 일
- **S-01 신고 시트** (사용자 · 메시지 · 녹음 · 평가 · 답변 · 신조어 공통): 사유 목록 — 맨 위 중대 3개(불법 촬영물 · 성적 촬영물 유포/협박 / 성매매 · 조건만남 유도 / 미성년자 대상 성적 접근)를 굵게, 그 아래 나머지 6개 → 상세 입력(선택) → 보내기 → "신고가 접수됐어요. 이 사람은 이제 보이지 않아요"(자동 차단). 중대 사유 선택 시 공적 신고 창구 안내 행(국가별 링크 자리, EXT-07).
- **S-06** `submit_report` RPC: 등급 판정 → 중대 1건: 콘텐츠 hidden + 피신고자 restricted + evidence_holds 사본(메시지 원문, 녹음 파일은 `evidence` 버킷 복사) + **관리자는 `/admin` 대기열 배지로 알림**(푸시 · 인앱 알림 없음). 피신고자에게는 조치 결과에 따라 `moderation_notice` 알림(H-03). 서로 다른 신고자 2명 → suspended. 일반 3명/7일 → restricted. 허위 신고 남용 제한.
- **S-07** 제재 · 정지 화면: `restricted`는 상단 배너 + 막힌 행동 시 안내, `suspended` · `banned`는 전체 화면(사유 · 해제일 · 이의 제기 1회). 영구 정지 → `banned_identities` 등록, 재가입 차단.
- **S-08** 관리자 `/admin` (웹, `naru_is_admin`): 신고 대기열(중대 빨간 점 · 오래된 순), 상세(신고 내용 · 증거 · 피신고자 이력), 결정 버튼(기각 · 경고 · 7일 · 30일 · 영구), 메모, 이의 제기 처리. 모든 결정은 `moderation_actions` 기록. 이의 제기 처리 결과는 `appeal_result` 알림.
- **S-02 · S-03** 차단 · 차단 목록. 모든 RPC가 `naru_can_interact`를 쓰는지 grep 전수 점검 → 표로 보고.
- **S-04** 계정 삭제: 확인(닉네임 입력) → `delete-account` Edge Function: 음성 삭제 · 증거 보관 예외 처리 · auth 삭제(cascade). 삭제 후 해당 uid 행 0 검증.
- **S-05** AI · 데모 표시 전수 점검: `ai_generated` 데이터를 `<AiContent>` 없이 렌더링하는 곳이 있는지 grep + 타입 검사. 데모 계정 배지 누락 검사.
- **S-09** 미성년 보호 전수 점검: 추천 · 신청 · 채팅 · 평가 대기열 · 녹음 재생 · 리그 · 프로필 조회 · 커뮤니티에서 미성년 ↔ 성인이 만나는 경로가 0인지 확인하는 테스트 매트릭스 작성. `user_question` 미션(같은 그룹 한정) · A-09 둘러보기(실제 사용자 0명, 서버 쓰기 0) · 알림 payload(비공개 필드 0)도 매트릭스에 넣는다.
- 개인정보 점검: 생년월일 · 성별 · 그룹이 타인 응답에 포함되는 RPC/뷰가 없는지 반환 타입 검사.

## 이월 항목 (P02에서 넘어옴)
- 중대 신고 증거 음성을 `evidence` 버킷으로 실제 복사(현재 `evidence_holds.audio_copy_path`는 원본 경로이고 삭제는 `naru:evidence_hold`로만 막음) — 서비스 권한 필요. `evidence_holds` 1년 파기 cron 포함.
- `delete_my_account`(Edge Function `delete-account` 경유): Storage 음성 삭제 · 증거 사본 처리 · auth 사용자 삭제.
- 신고자 남용 제한 M4: 허위 신고 확정 3회 → 신고 기능 30일 제한(`submit_report`에서 검사, `REPORTER_RESTRICT_DAYS`).
- 평가 코멘트 · 신조어 신고 시 콘텐츠 숨김(현재 recording · message · answer만 숨김), 신고 snapshot에 answer · evaluation 포함.

## 테스트
- Unit: 중대 신고 자동 조치, 상태 전이, 차단 4곳, 미성년 매트릭스, 삭제 후 잔여 0, AI 배지 누락 없음
- E2E: (19) 중대 신고 → 제한 → 관리자 영구 정지 → 정지 화면 → 같은 이메일 재가입 불가 (20) 미성년 계정에 성인 추천 · 녹음 · 리그 항목 0

## 완료 기준
완료 명령 5개 통과, S-01~09 체크, 점검 표 3개(차단 · 미성년 · AI 표시) 보고, `/review` 실행.
