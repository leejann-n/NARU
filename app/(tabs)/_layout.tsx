import { Tabs } from 'expo-router';
import { BookOpen, House, User, Users, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { TKey } from '@/i18n';
import { haptics } from '@/lib/haptics';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { icon } from '@/ui/tokens';

const TABS: { name: string; key: TKey; Icon: LucideIcon }[] = [
  { name: 'index', key: 'tabs.home', Icon: House },
  { name: 'learn', key: 'tabs.learn', Icon: BookOpen },
  { name: 'exchange', key: 'tabs.exchange', Icon: Users },
  { name: 'my', key: 'tabs.my', Icon: User },
];

/** 하단 탭 4개: 아이콘 + 라벨, 선택 시 굵게(라벨 800 · 아이콘 선 두껍게). */
export default function TabsLayout() {
  const { c, t } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenListeners={{ tabPress: () => haptics.selection() }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.ink,
        tabBarInactiveTintColor: c.inkMuted,
        tabBarStyle: { backgroundColor: c.paper, borderTopColor: c.line, borderTopWidth: 1, height: 60 + insets.bottom, paddingTop: 6 },
        sceneStyle: { backgroundColor: c.paper },
      }}
    >
      {TABS.map(({ name, key, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: t(key),
            tabBarAccessibilityLabel: t(key),
            tabBarIcon: ({ color, focused }) => <Icon size={icon.size + 2} strokeWidth={focused ? 2.4 : icon.stroke} color={color} />,
            tabBarLabel: ({ focused }) => (
              <Text variant="caption" color={focused ? 'ink' : 'inkMuted'} weight={focused ? 800 : 600} accessibilityElementsHidden>
                {t(key)}
              </Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
