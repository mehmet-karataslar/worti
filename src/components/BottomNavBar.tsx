import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Radii, Shadows, Spacing } from '../theme';

export type NavTab = 'discover' | 'games' | 'atelier' | 'favorites';

interface BottomNavBarProps {
  activeTab: NavTab;
}

const TABS: Array<{
  key: NavTab;
  label: string;
  route: '/home' | '/games' | '/atelier' | '/favorites';
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  color: string;
}> = [
  {
    key: 'discover',
    label: 'Welt',
    route: '/home',
    icon: 'map-outline',
    activeIcon: 'map',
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
    key: 'atelier',
    label: 'Malen',
    route: '/atelier',
    icon: 'brush-outline',
    activeIcon: 'brush',
    color: Colors.purple,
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
                  router.replace(tab.route as never);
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
                size={28}
                color={isActive ? Colors.textOnColor : tab.color}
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
    maxWidth: 560,
    alignSelf: 'center',
    ...Shadows.card,
  },
  tabButton: {
    flex: 1,
    minHeight: 58,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    paddingHorizontal: 4,
    paddingVertical: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
});
