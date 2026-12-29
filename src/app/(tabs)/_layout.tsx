import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { ColorValue } from 'react-native';

import { Icon } from '@/components/ui/icon';
import type { IconName } from '@/components/ui/icon';

const icon = (name: IconName) => {
  const TabIcon = ({ color, size }: { color: ColorValue; size: number }) => (
    <Icon name={name} color={color} size={size} />
  );
  return TabIcon;
};

const SEARCH = icon('search');
const SHIELD = icon('shield');
const TROPHY = icon('trophy');
const CALENDAR = icon('calendar');
const SLIDERS = icon('sliders');

const TabsLayout = () => {
  const { t } = useTranslation();
  return (
    // Each tab draws its own large title, so the navigator's header is off.
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: SEARCH }} />
      <Tabs.Screen name="champions" options={{ title: t('tabs.champions'), tabBarIcon: SHIELD }} />
      <Tabs.Screen name="ladder" options={{ title: t('tabs.ladder'), tabBarIcon: TROPHY }} />
      <Tabs.Screen name="clash" options={{ title: t('tabs.clash'), tabBarIcon: CALENDAR }} />
      <Tabs.Screen name="settings" options={{ title: t('tabs.settings'), tabBarIcon: SLIDERS }} />
    </Tabs>
  );
};

export default TabsLayout;
