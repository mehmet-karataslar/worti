import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radii, Shadows, Spacing } from '../theme';
import { HivdaCharacter } from './character';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  accentColor?: string;
  showBack?: boolean;
  maxWidth?: number;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  /** Shows the child's little figure beside the title (she waves when the page opens). */
  companion?: boolean;
}

export function ScreenHeader({
  title,
  subtitle,
  accentColor = Colors.blue,
  showBack = true,
  maxWidth,
  onBack,
  rightSlot,
  companion = false,
}: ScreenHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/home');
    }
  };

  return (
    <View style={[styles.container, maxWidth ? { maxWidth, width: '100%', alignSelf: 'center' } : null]}>
      {showBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Zurück"
          onPress={handleBack}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </Pressable>
      ) : (
        <View style={styles.placeholder} />
      )}

      <View style={[styles.titleWrap, companion && styles.titleRow]}>
        {companion ? <HivdaCharacter variant="bust" size={46} mood="happy" /> : null}
        <View style={companion ? styles.titleTexts : styles.titleTextsCentered}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: accentColor }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.rightWrap}>{rightSlot ?? <View style={styles.placeholder} />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  pressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.85,
  },
  placeholder: {
    width: 44,
    height: 44,
  },
  titleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  titleTexts: {
    flexShrink: 1,
  },
  titleTextsCentered: {
    alignItems: 'center',
    maxWidth: '100%',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1,
  },
  rightWrap: {
    minWidth: 44,
    alignItems: 'flex-end',
  },
});
