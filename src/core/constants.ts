// 모든 숫자 · 열거값의 단일 원천 (docs/RULES.md). 값을 바꾸면 RULES.md → 여기 → SQL → tests/cases 순서로 함께 바꾼다.

// ── 1. 시간 ─────────────────────────────────────────────
export const TIMEZONE_OFFSET_HOURS = 9; // UTC+9
export const WEEK_START_ISO_DAY = 1; // 월요일

// ── 2. 가입 · 연령 · 그룹 ───────────────────────────────
export const COUNTRIES = ['KR', 'JP'] as const;
export const LANGUAGES = ['ko', 'ja'] as const;
export const COHORTS = ['minor', 'adult'] as const;
export const MIN_SIGNUP_AGE = 14;
/** 성인 기준: 국적과 관계없이 만 19세 (ADR-018 — 국적 선택으로 성인 그룹에 들어가는 우회 차단) */
export const ADULT_AGE = 19;
export const AGE_BANDS = ['teens', '20s', '30s', '40plus'] as const;
export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 12;
// 초기 금칙어(욕설 · 사칭 · 운영자 사칭). SQL은 naru_const_banned_nicknames()로 같은 목록을 쓴다. 소문자로 적는다.
export const NICKNAME_BANNED_WORDS = [
  '시발', '씨발', '병신', '개새끼', '운영자', '관리자', '운영진', '나루공식',
  'fuck', 'shit', 'admin', 'administrator', 'moderator', 'official',
  '運営', '管理者', '公式', '死ね', 'ばか',
] as const;
export const LEVELS = ['beginner', 'elementary_intermediate', 'intermediate_plus'] as const;
export const ACCOUNT_STATUSES = ['active', 'restricted', 'suspended', 'banned'] as const;
/** canInteract를 통과하는 계정 상태 (C7) */
export const ACTIVE_STATUSES = ['active', 'restricted'] as const;
/** restricted가 막히는 행동 — 각 RPC가 따로 거부 (M1) */
export const RESTRICTED_BLOCKED_ACTIONS = ['message', 'friend_request', 'recording_publish', 'evaluation'] as const;

// ── 3. 동의 ─────────────────────────────────────────────
export const REQUIRED_SIGNUP_CONSENTS = ['terms', 'privacy', 'overseas_transfer', 'age14'] as const;
export const OPTIONAL_SIGNUP_CONSENTS = ['marketing'] as const;
export const VOICE_CONSENT = 'voice' as const;
export const CONSENT_TYPES = [...REQUIRED_SIGNUP_CONSENTS, VOICE_CONSENT, ...OPTIONAL_SIGNUP_CONSENTS] as const;

// ── 4. 로그인 ───────────────────────────────────────────
export const PASSWORD_MIN = 8;

// ── 5. 토큰 · XP · RP ───────────────────────────────────
export const CURRENCIES = ['token', 'xp', 'rp'] as const;
export const TOKEN_SIGNUP_BONUS = 10;
export const TOKEN_REWARD_VOICE_EVAL = 5;
export const TOKEN_REWARD_NATIVE_ANSWER = 3;
export const TOKEN_REWARD_THANKED = 1;
export const STREAK_REWARD_INTERVAL_DAYS = 7;
export const TOKEN_REWARD_STREAK_7 = 10;
export const DAILY_TOKEN_EARN_CAP = 50;
export const TOKEN_COST_MORE_RECOMMENDATIONS = 5;
export const MORE_RECOMMENDATIONS_COUNT = 5;
export const TOKEN_COST_FRIEND_REQUEST = 5;
export const FREE_RECOMMENDATIONS_PER_DAY = 10;
export const FREE_FRIEND_REQUESTS_PER_DAY = 3;

export const XP = {
  daily_recording: 10,
  mission_complete: 10,
  mission_spoken_bonus: 5,
  voice_evaluation: 15,
  native_answer: 10,
  streak_7: 30,
} as const;
export const DAILY_XP_EVAL_LIMIT = 20;

export const RP = {
  thanked: 1,
  helpful: 2,
  report_confirmed_penalty: -10,
} as const;

// ── 6. 오늘의 한 문장 · 음성 평가 ───────────────────────
export const EVAL_CRITERIA = ['pronunciation', 'intonation', 'speed', 'naturalness'] as const;
export const EVAL_SCORE_MIN = 1;
export const EVAL_SCORE_MAX = 5;
export const EVAL_COMMENT_MAX = 200;
export const VISIBILITIES = ['evaluators_only', 'all_learners'] as const;
export const DEFAULT_VISIBILITY = 'evaluators_only' as const;
export const RECORDING_MIN_SECONDS = 0.5;
export const RECORDING_MAX_SECONDS = 30;
export const MAX_EVALUATORS_PER_RECORDING = 3;
export const SIGNED_URL_TTL_SECONDS = 10 * 60;

// ── 7. 학습 ─────────────────────────────────────────────
export const ANSWER_BANDS = [...AGE_BANDS, 'common'] as const;
export const ANSWER_SOURCES = ['native', 'ai_example'] as const;
export const SLANG_STATUSES = ['checking', 'native_verified'] as const;
export const SLANG_VERIFY_THRESHOLD = 3;
export const AI_EXAMPLE_COLLAPSE_NATIVE_COUNT = 3;
export const MISSION_ORIGINS = ['curated', 'user_question'] as const;

// ── 9. 교류 · 10. 리그 ──────────────────────────────────
export const FRIEND_REQUEST_EXPIRE_DAYS = 7;
export const LEAGUE_SIZE = 30;
export const OVERALL_RANKING_SIZE = 100;

// ── 11. 안전 · 신고 · 제재 ──────────────────────────────
export const SEVERITIES = ['critical', 'high', 'normal', 'low'] as const;
export const REPORT_REASONS = {
  illegal_filming: 'critical',
  sex_solicitation: 'critical',
  minor_sexual: 'critical',
  sexual_harassment: 'high',
  harassment: 'normal',
  external_contact: 'normal',
  impersonation: 'normal',
  spam: 'low',
  other: 'low',
} as const;
export const CRITICAL_SUSPEND_REPORTERS = 2; // M2
export const NORMAL_RESTRICT_REPORTERS = 3; // M3
export const NORMAL_RESTRICT_WINDOW_DAYS = 7; // M3
export const FALSE_REPORT_LIMIT = 3; // M4
export const REPORTER_RESTRICT_DAYS = 30; // M4
export const ADMIN_DECISIONS = ['dismiss', 'warn', 'suspend_7d', 'suspend_30d', 'ban'] as const;
export const SUSPEND_DAYS = { suspend_7d: 7, suspend_30d: 30 } as const;
export const APPEAL_MAX_CHARS = 500;

// ── 12. AI ──────────────────────────────────────────────
export const AI_SOURCES = ['character', 'example', 'correction', 'translation', 'slang_draft'] as const;
export const AI_BADGES = ['ai_character', 'ai_example', 'ai_correction', 'ai_translation', 'ai_draft'] as const;
export const AI_DAILY_LIMIT = 60;
export const AI_CHAT_RETENTION_DAYS = 30;
/** AI가 나올 수 있는 화면(허용 목록). 목록에 없는 화면 — 평가 · 추천 · 리그 · 새 화면 — 은 모두 거부한다(AI2). */
export const AI_ALLOWED_SURFACES = ['chat_practice', 'mission_example', 'chat_translation', 'slang_draft'] as const;
export const AI_MODEL = 'claude-haiku-5-5';

// ── 13. 품질 (대비) ─────────────────────────────────────
export const CONTRAST_TEXT_MIN = 4.5;
export const CONTRAST_LARGE_TEXT_MIN = 3;
export const CONTRAST_NON_TEXT_MIN = 3;

// ── 14. 알림 · 이벤트 ───────────────────────────────────
export const NOTIFICATION_KINDS = [
  'evaluation_received', 'thanked', 'helpful', 'friend_request', 'friend_accepted', 'moderation_notice', 'appeal_result',
] as const;
/** payload에 넣으면 안 되는 비공개 키 (N4) */
/** 키는 소문자 + 영숫자만 남기고 비교한다(birth_date = birthDate = birthdate). */
export const NOTIFICATION_FORBIDDEN_KEYS = [
  'age', 'ageband', 'birthdate', 'birthday', 'birthyear', 'dob', 'dateofbirth', 'gender', 'sex',
  'cohort', 'viewercohort', 'group', 'isminor', 'minor', 'adult',
] as const;
export const EVENT_NAMES = [
  'signup_completed', 'daily_recorded', 'mission_completed', 'evaluation_submitted', 'evaluation_received',
] as const;
