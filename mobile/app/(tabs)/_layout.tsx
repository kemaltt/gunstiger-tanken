import { Tabs } from 'expo-router';
import { Heart, Map, Search, SlidersHorizontal } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/contexts/Settings';

const TABS = [
  { name: 'index', label: 'tabs.home', Icon: Search },
  { name: 'two', label: 'tabs.stations', Icon: Map },
  { name: 'favorites', label: 'tabs.favorites', Icon: Heart },
  { name: 'settings', label: 'tabs.settings', Icon: SlidersHorizontal },
];

export default function TabLayout() {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.tabFg,
        tabBarInactiveTintColor: theme.sub,
        tabBarStyle: { backgroundColor: theme.panel, borderTopColor: theme.line, paddingTop: 5 },
        // The font of the dark theme is wider.
        tabBarLabelStyle: { fontFamily: theme.fonts[700], fontSize: theme.dark ? 12 : 13 },
        tabBarAllowFontScaling: false,
      }}>
      {TABS.map(({ name, label, Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title: t(label),
            tabBarIcon: ({ color }) => <Icon size={24} color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
