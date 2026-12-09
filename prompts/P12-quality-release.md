# P12 — 품질 · 디자인 검수 · E2E 20 · 배포

docs/CHECKLIST.md, docs/SPEC.md "E2E 20개 흐름", docs/DESIGN.md를 읽어.

## 할 일
1. 테스트: Unit ≥ 90, Integration ≥ 4(= Q-03 서버 규칙), E2E ≥ 20. SPEC의 20개 흐름과 1:1 매핑표를 `e2e/README.md`에.
2. **Q-04 디자인 최종 검수**: 모든 화면을 375×812 · 430×932 · 웹 1280 폭에서 라이트 · 다크 · 일본어로 스크린샷 → `design-reviewer`로 검수 → 수정. 확인 항목: 정렬 · 여백 리듬 · 타이포 위계 · 한 화면 한 주 버튼 · 스켈레톤/빈/오류 상태 · 모션 · 글자 잘림(일본어가 더 길다) · 다크 대비.
3. CHECKLIST.md 모든 줄에 테스트 경로 채우고 ✅.
4. 보안: Git 이력 비밀값 · 음성 없음, 버킷 비공개, RLS 0 누락, `naru_assert_active` 누락 0, AI 키가 클라이언트에 없음, 내부 전용 함수 5개(`grant_reward` · `naru_log_event` · `naru_notify` · `naru_recompute_cohorts` · `naru_rebuild_leagues`)에 `anon` · `authenticated` EXECUTE 없음, `ledger.target_id` NOT NULL.
4-1. **이벤트 점검**: 시드 계정으로 가입 · 녹음 · 미션 · 평가를 실제로 돌려 `events`에 5종(`signup_completed` · `daily_recorded` · `mission_completed` · `evaluation_submitted` · `evaluation_received`)이 각각 기록되는지 쿼리 결과로 보여 줘(개인정보 props 없음).
4-2. **알림 · 둘러보기 점검**: 알림 7종이 각 발생 지점에서 만들어지는지, 둘러보기(A-09)가 서버에 쓰지 않는지(`events` · `ledger` · `consents` 행 0).
5. 접근성: accessibilityLabel(ko/ja), 44pt, 글자 130%.
6. 성능: 홈 첫 화면 스켈레톤 즉시, 목록 가상화(FlashList 또는 FlatList 최적화), 이미지 · 폰트 프리로드.
7. 배포 준비:
   - 웹: `export:web` → 정적 호스팅(Vercel · Netlify · Cloudflare Pages 중 제안, 사용자 확인 후 진행), 환경변수 주입 방법
   - 앱: `eas.json`(development · preview · production), 앱 아이콘 · 스플래시(워드마크), 권한 문구(마이크) ko/ja
   - Supabase 클라우드 반영 절차(EXT-01) 문서화 — `db push`는 사용자가 직접
   - 데모 계정 일괄 삭제 스크립트(`scripts/purge-demo.sql`)
   - `README.md`: 로컬 실행 · 테스트 · 배포 · 관리자 지정 방법
8. 출시 전 수동 테스트 체크리스트(CHECKLIST.md 마지막 절) 출력.

## 완료 기준
- 완료 명령 5개 통과 출력 전체
- CHECKLIST ✅, PROGRESS 62개 체크
- 남은 외부 준비물(EXT-*) 목록과 현재 대체 상태
