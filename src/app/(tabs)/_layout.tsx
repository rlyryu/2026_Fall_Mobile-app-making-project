import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { useTheme } from 'react-native-paper';

import { Border, Spacing, Type, Weight } from '@/constants/theme';
import { TABS } from '@/constants/tabs';

export default function TabsLayout() {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        // Minimal chrome: flat header on paper, hairline above a text-only tab bar (active = bold ink).
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        headerStyle: { backgroundColor: theme.colors.background },
        headerTitleStyle: {
          color: theme.colors.onSurface,
          fontSize: Type.display.size,
          fontWeight: Type.display.weight,
          letterSpacing: Type.display.tracking,
        },
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          borderTopColor: theme.colors.outlineVariant,
          borderTopWidth: Border.width,
          elevation: 0,
        },
        tabBarIconStyle: { display: 'none' },
        tabBarItemStyle: { justifyContent: 'center', paddingVertical: Spacing.sm + Spacing.xs },
        tabBarActiveTintColor: theme.colors.onSurface,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
      }}>
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.titleKey),
            headerShown: tab.header,
            tabBarLabel: ({ focused, color, children }) => (
              <Text
                style={{
                  color,
                  fontSize: Type.label.size,
                  lineHeight: Type.label.line,
                  letterSpacing: Type.label.tracking,
                  fontWeight: focused ? Weight.bold : Weight.medium,
                }}>
                {children}
              </Text>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
