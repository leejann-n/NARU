// 테스트 계정으로 둘러보기 (A-09, C8): 기기 안에서만 도는 읽기 전용 세션. 서버에 아무것도 기록하지 않는다.

export const DEMO_WRITE_ACTIONS = [
  'record', 'evaluate', 'friend_request', 'message', 'save', 'report', 'answer', 'thank', 'block', 'ai_chat',
] as const;
export const DEMO_READ_ACTIONS = ['browse', 'view', 'listen_demo'] as const;

export type DemoWriteAction = (typeof DEMO_WRITE_ACTIONS)[number];
export type DemoAction = DemoWriteAction | (typeof DEMO_READ_ACTIONS)[number];

export function isDemoWriteAction(action: DemoAction): action is DemoWriteAction {
  return (DEMO_WRITE_ACTIONS as readonly string[]).includes(action);
}

/** 쓰기 동작은 실행하지 않고 가입 유도 시트만 띄운다. 알 수 없는 동작도 쓰기로 간주한다(안전 쪽). */
export function handleDemoAction(action: DemoAction): { execute: boolean; signupPrompt: boolean } {
  const isRead = (DEMO_READ_ACTIONS as readonly string[]).includes(action);
  return isRead ? { execute: true, signupPrompt: false } : { execute: false, signupPrompt: true };
}
