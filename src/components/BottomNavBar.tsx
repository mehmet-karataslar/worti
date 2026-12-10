import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Radii, Shadows, Spacing } from '../theme';

export type NavTab = 'discover' | 'games' | 'favorites';

interface BottomNavBarProps {
  activeTab: NavTab;
}

const TABS: Array<{
  key: NavTab;
  label: string;
  route: '/home' | '/games' | '/favorites';
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  color: string;
}> = [
  {
    key: 'discover',
    label: 'Entdecken',
    route: '/home',
    icon: 'compass-outline',
    activeIcon: 'compass',
    color: Colors.blue,
  },
  {
    key: 'games',
    label: 'Spielen',
    route: '/games',
    icon: 'game-controller-outline',
    activeIcon: 'game-controller',
    color: Colors.orange,
  },
  {
    key: 'favorites',
    label: 'Favoriten',
    route: '/favorites',
    icon: 'heart-outline',
    activeIcon: 'heart',
    color: Colors.pink,
  },
];

export function BottomNavBar({ activeTab }: BottomNavBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.bar}>
        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
              onPress={() => {
                if (!isActive) {
                  router.replace(tab.route);
                }
              }}
              style={({ pressed }) => [
                styles.tabButton,
                isActive && { backgroundColor: tab.color },
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name={isActive ? tab.activeIcon : tab.icon}
                size={22}
                color={isActive ? Colors.textOnColor : Colors.textSecondary}
              />
              <Text
                style={[
                  styles.label,
                  { color: isActive ? Colors.textOnColor : Colors.textSecondary },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: 5,
    gap: 6,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    ...Shadows.card,
  },
  tabButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
});
