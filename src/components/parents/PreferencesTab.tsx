import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { DEFAULT_CHILD_NAME, normalizeChildName } from '../../features/companion';
import { useAppStore } from '../../stores/useAppStore';
import { Colors, Radii } from '../../theme';
import { parentStyles } from './parentStyles';

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: ReadonlyArray<{ label: string; value: T }>;
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={String(opt.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.value)}
            style={[styles.segBtn, active && styles.segBtnActive]}
          >
            <Text style={[styles.segText, active && styles.segTextActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Everything a parent can adjust about how Worti talks and plays. */
export function PreferencesTab() {
  const settings = useAppStore((s) => s.settings);
  const germanVoice = useAppStore((s) => s.germanDeviceVoiceAvailable);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const [nameDraft, setNameDraft] = useState(() => normalizeChildName(settings.childName));

  useEffect(() => {
    setNameDraft(normalizeChildName(settings.childName));
  }, [settings.childName]);

  return (
    <>
      <Text style={parentStyles.sectionTitle}>Çocuk profili</Text>
      <View style={parentStyles.card}>
        <View style={styles.block}>
          <Text style={parentStyles.rowTitle}>Çocuğun adı</Text>
          <Text style={parentStyles.rowSub}>
            Worti ve sesli rehber; karşılama, övgü ve boyama sonundaki tebriklerde bu ismi Almanca
            söyler.
          </Text>
          <View style={styles.nameRow}>
            <Ionicons name="person-circle" size={26} color={Colors.pink} />
            <TextInput
              value={nameDraft}
              onChangeText={(text) => {
                setNameDraft(text);
                void updateSettings({ childName: text.trim() || DEFAULT_CHILD_NAME });
              }}
              placeholder={DEFAULT_CHILD_NAME}
              placeholderTextColor={Colors.textMuted}
              style={styles.nameInput}
              autoCapitalize="words"
              returnKeyType="done"
              accessibilityLabel="Çocuğun adı"
            />
          </View>
        </View>
      </View>

      <Text style={parentStyles.sectionTitle}>Öğrenme ve ses</Text>
      <View style={parentStyles.card}>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={parentStyles.rowTitle}>Türkçe karşılığı göster</Text>
            <Text style={parentStyles.rowSub}>
              Almanca kelimenin altında Türkçesi küçük yazıyla görünür. Sesler her zaman Almancadır.
            </Text>
          </View>
          <Switch
            value={settings.showTurkishSubtitle}
            onValueChange={(v) => void updateSettings({ showTurkishSubtitle: v })}
            trackColor={{ true: Colors.blue, false: Colors.border }}
          />
        </View>

        <View style={parentStyles.divider} />

        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={parentStyles.rowTitle}>Doğa seslerini otomatik çal</Text>
            <Text style={parentStyles.rowSub}>
              Kelimeden sonra hayvanın ya da nesnenin gerçek sesi de çalınır.
            </Text>
          </View>
          <Switch
            value={settings.autoPlayNaturalSound}
            onValueChange={(v) => void updateSettings({ autoPlayNaturalSound: v })}
            trackColor={{ true: Colors.orange, false: Colors.border }}
          />
        </View>

        <View style={parentStyles.divider} />

        <View style={styles.block}>
          <Text style={parentStyles.rowTitle}>Konuşma sesi</Text>
          <Text style={parentStyles.rowSub}>
            {germanVoice === true
              ? 'Cihazda Almanca ses bulundu. “Cihazın sesi” seçiliyken kelimeler ve rehberin cümleleri bu sesle okunur; ses çalışmazsa Worti kendi kayıtlı sesine geçer.'
              : 'Cihazda Almanca ses bulunamadı; Worti kendiliğinden kayıtlı sesini kullanır.'}
          </Text>
          <Segmented
            options={[
              { label: 'Cihazın sesi', value: 'device' as const },
              { label: 'Worti’nin kayıtlı sesi', value: 'bundled' as const },
            ]}
            value={settings.speechEngine}
            onChange={(v) => void updateSettings({ speechEngine: v })}
          />
        </View>

        <View style={parentStyles.divider} />

        <View style={styles.block}>
          <Text style={parentStyles.rowTitle}>Konuşma hızı</Text>
          <Segmented
            options={[
              { label: 'Yavaş', value: 0.85 as const },
              { label: 'Normal', value: 1.0 as const },
            ]}
            value={settings.audioSpeed}
            onChange={(v) => void updateSettings({ audioSpeed: v })}
          />
        </View>

        <View style={parentStyles.divider} />

        <View style={styles.block}>
          <Text style={parentStyles.rowTitle}>Klasik oyunlarda seçenek sayısı</Text>
          <Text style={parentStyles.rowSub}>
            Daha az seçenek daha kolaydır. Yeni oyunlar zorluğu çocuğa göre kendiliğinden ayarlar.
          </Text>
          <Segmented
            options={[
              { label: '2 fotoğraf', value: 2 as const },
              { label: '3 fotoğraf', value: 3 as const },
              { label: '4 fotoğraf', value: 4 as const },
            ]}
            value={settings.gameChoices}
            onChange={(v) => void updateSettings({ gameChoices: v })}
          />
        </View>
      </View>

      <Text style={parentStyles.sectionTitle}>Çocuğa uygunluk</Text>
      <View style={parentStyles.card}>
        {[
          'Yanlış cevapta ceza, süre baskısı ya da kaybetme yoktur.',
          'Yaklaşık 20 dakika oynayınca Worti nazikçe mola önerir; hiçbir şey kilitlenmez.',
          'Reklam, satın alma ve dış bağlantı yoktur; ses kaydı yapılmaz.',
          'İlerleme, boyamalar ve bu rapor yalnızca bu cihazda saklanır.',
        ].map((line) => (
          <View key={line} style={styles.pointRow}>
            <Ionicons name="shield-checkmark" size={18} color={Colors.success} />
            <Text style={[parentStyles.muted, styles.flex]}>{line}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  block: { gap: 10 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceMuted,
  },
  nameInput: {
    flex: 1,
    minHeight: 46,
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  segmented: {
    flexDirection: 'row',
    gap: 8,
  },
  segBtn: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segBtnActive: {
    backgroundColor: Colors.blue,
    borderColor: Colors.blue,
  },
  segText: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    color: Colors.textPrimary,
  },
  segTextActive: {
    color: Colors.textOnColor,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
});
