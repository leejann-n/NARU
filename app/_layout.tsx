import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppFrame } from '@/ui/AppFrame';
import { ToastProvider } from '@/ui/Toast';
import { ThemeProvider, useTheme } from '@/ui/theme';

function Shell() {
  const { c, name } = useTheme();
  return (
    <AppFrame>
      <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper }, animation: 'fade' }} />
    </AppFrame>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </ThemeProvider>
  );
}
