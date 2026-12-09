# P0 — 환경 세팅 (완료 명령 5개 골격)

CLAUDE.md와 docs/ 전체를 먼저 읽어. 이번 단계는 기능 없이 "빈 앱이 완료 명령 5개를 통과하는 상태"를 만든다.

## 할 일
1. 현재 폴더에 Expo 앱(TypeScript, expo-router, 빈 템플릿)을 만든다. docs/, prompts/, .claude/, CLAUDE.md는 그대로 둔다.
2. tsconfig `strict: true`, 경로 별칭 `@/` → `src/`.
3. 의존성: react-native-reanimated, react-native-gesture-handler, expo-haptics, expo-font, expo-audio, expo-secure-store, expo-localization, lucide-react-native, @supabase/supabase-js, zod. 개발: tsx, playwright, eslint, pg.
4. 폴더 골격 (CLAUDE.md 3장).
5. package.json 스크립트:
   - `typecheck` = `tsc --noEmit`
   - `lint` = ESLint (expo + typescript). 커스텀 규칙: `src/ui/tokens.ts` 밖의 hex 색 금지, `GradientHeader`는 `app/league*` · `src/features/league` 밖 import 금지
   - `test` = `node --import tsx --test "tests/**/*.test.ts"`, `test:unit`, `test:integration` 분리
   - `export:web` = `npx expo export --platform web`
   - `e2e` = Playwright (웹 export 결과를 정적 서버로, 375×812 기본 뷰포트, `--use-fake-device-for-media-stream`)
6. `supabase init`, `.env.example`은 이미 있음 — 키 이름 맞는지 확인.
7. `src/lib/time.ts` — UTC+9 `kstDate(now)`, `kstWeekStart(now)`, `ageOn(birthDate, now)` + Unit 4개 (자정 경계, 일 23:59:59 → 월 00:00, UTC 15:00 = KST 00:00, 생일 당일 만 나이).
8. Playwright 스모크 1개: 웹에서 "NARU"가 보인다.
9. `.gitignore` 확인 (음성 · env · supabase temp), `git init`, 첫 커밋.

## 환경 주의
- npm · pip에서 SSL 인증서 오류가 나면 회사/백신 프록시 인증서 문제일 가능성이 높다 → `npm config set cafile <인증서>` 방법을 안내하고, `strict-ssl false` 같은 보안 끄기는 하지 마.
- 버전 충돌 시 다른 프레임워크로 바꾸지 말고 보고.

## 완료 기준
- 완료 명령 5개 통과 출력.
- docs/PROGRESS.md P0 체크 + 로그.
