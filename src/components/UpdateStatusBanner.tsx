import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUpdaterStore } from '../stores/useUpdaterStore';
import { Colors, Radii, Shadows, Spacing } from '../theme';

export function UpdateStatusBanner() {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const phase = useUpdaterStore((s) => s.phase);
  const progress = useUpdaterStore((s) => s.downloadProgress);
  const version = useUpdaterStore((s) => s.downloadingVersion);

  // Do not clutter Settings screen where full update card is already shown
  if (pathname?.startsWith('/settings')) {
    return null;
  }

  if (
    phase !== 'downloading' &&
    phase !== 'ready_to_install' &&
    phase !== 'permission_needed'
  ) {
    return null;
  }

  const isDownloading = phase === 'downloading';
  const isReady = phase === 'ready_to_install';
  const bgColor = isDownloading ? Colors.blue : isReady ? Colors.green : Colors.orange;
  const iconName = isDownloading
    ? 'cloud-download'
    : isReady
      ? 'checkmark-circle'
      : 'shield-checkmark';

  const label = isDownloading
    ? `Güncelleme${version ? ` v${version}` : ''} indiriliyor... %${progress.percent}`
    : isReady
      ? `Yeni sürüm${version ? ` v${version}` : ''} hazır • Veli alanından güncelleyin`
      : 'Kurulum izni gerekiyor • Dokun';

  // Installing is a parent's decision: the strip only leads to the parents' area,
  // where the update button lives. A tap on a child screen never opens the installer.
  const handlePress = () => {
    router.push('/settings?tab=app' as never);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { top: Math.max(insets.top + 6, 10) }]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.pill,
          { backgroundColor: bgColor },
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name={iconName} size={18} color="#FFFFFF" />
        <Text style={styles.text} numberOfLines={1}>
          {label}
        </Text>
        <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    alignItems: 'center',
    zIndex: 999,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    maxWidth: 440,
    ...Shadows.floating,
  },
  text: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
});
