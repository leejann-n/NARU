import { Redirect } from 'expo-router';

// 로그인 · 가입 흐름은 P4에서 연결한다. 그 전까지는 탭으로 보낸다.
export default function Index() {
  return <Redirect href="/(tabs)" />;
}
