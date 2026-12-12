import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getContentStats } from '../../core/content/repository';
import { COLORING_TEMPLATES } from '../../features/atelier/templates';
import { Colors, Radii } from '../../theme';
import { GAME_TYPES } from '../../types';
import { parentStyles } from './parentStyles';
import { UpdateCard } from './UpdateCard';

interface AppTabProps {
  onOpenLicenses: () => void;
  onResetProgress: () => void;
}

/** App upkeep: the updater, what is inside the offline package, and the reset. */
export function AppTab({ onOpenLicenses, onResetProgress }: AppTabProps) {
  const stats = useMemo(() => getContentStats(), []);
  const rows: Array<[string, number]> = [
    ['Konu (kelime modülü)', stats.categoryCount],
    ['Almanca kelime', stats.wordCount],
    ['Gerçek doğa sesi', stats.naturalSoundCount],
    ['Oyun', GAME_TYPES.length],
    ['Boyama sayfası', COLORING_TEMPLATES.length],
    ['Denetlenmiş medya lisansı', stats.licenseCount],
  ];

  return (
    <>
      <Text style={parentStyles.sectionTitle}>Uygulama güncelleme</Text>
      <UpdateCard />

      <Text style={parentStyles.sectionTitle}>Çevrimdışı içerik paketi</Text>
      <View style={parentStyles.card}>
        <Text style={parentStyles.muted}>
          Tüm içerik uygulamanın içindedir; oynamak için internet gerekmez.
        </Text>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.infoRow}>
            <Text style={styles.infoLabel}>{label}</Text>
            <Text style={styles.infoValue}>{value}</Text>
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={onOpenLicenses}
          style={({ pressed }) => [parentStyles.secondaryBtn, pressed && parentStyles.pressed]}
        >
          <Ionicons name="document-text-outline" size={18} color={Colors.textPrimary} />
          <Text style={parentStyles.secondaryBtnText}>Açık lisanslar ve görsel kaynakları</Text>
        </Pressable>
      </View>

      <Text style={parentStyles.sectionTitle}>Verileri sıfırla</Text>
      <View style={parentStyles.card}>
        <Text style={parentStyles.muted}>
          Favoriler, dinlenen kelimeler, oyun sonuçları ve süre kayıtları silinir. Galerideki
          boyamalar ve ayarlar korunur.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onResetProgress}
          style={({ pressed }) => [styles.resetBtn, pressed && parentStyles.pressed]}
        >
          <Ionicons name="trash-outline" size={18} color={Colors.heart} />
          <Text style={styles.resetBtnText}>Öğrenme ilerlemesini sıfırla</Text>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    paddingVertical: 12,
    borderRadius: Radii.md,
    backgroundColor: Colors.heartSoft,
    borderWidth: 1,
    borderColor: Colors.pink,
  },
  resetBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.heart,
  },
});
