import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../src/components';
import { getAllLicenses, getContentStats } from '../../src/core/content/repository';
import {
  APP_VERSION,
  CURRENT_RELEASE_NOTES,
  GITHUB_OWNER,
  GITHUB_REPO,
} from '../../src/core/updater';
import { DEFAULT_CHILD_NAME, normalizeChildName } from '../../src/features/companion';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { useAppStore } from '../../src/stores/useAppStore';
import { useUpdaterStore } from '../../src/stores/useUpdaterStore';
import { Colors, Radii, Shadows, Spacing } from '../../src/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const layout = useResponsiveLayout();
  const settings = useAppStore((s) => s.settings);
  const germanDeviceVoiceAvailable = useAppStore((s) => s.germanDeviceVoiceAvailable);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const resetProgress = useAppStore((s) => s.resetProgress);

  const stats = useMemo(() => getContentStats(), []);
  const licenses = useMemo(() => getAllLicenses(), []);
  const [licensesModalOpen, setLicensesModalOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(() => normalizeChildName(settings.childName));

  useEffect(() => {
    setNameDraft(normalizeChildName(settings.childName));
  }, [settings.childName]);

  const updatePhase = useUpdaterStore((s) => s.phase);
  const updateInfo = useUpdaterStore((s) => s.updateInfo);
  const downloadProgress = useUpdaterStore((s) => s.downloadProgress);
  const downloadingVersion = useUpdaterStore((s) => s.downloadingVersion);
  const updateError = useUpdaterStore((s) => s.error);
  const syncNativeStatus = useUpdaterStore((s) => s.syncNativeStatus);
  const checkUpdate = useUpdaterStore((s) => s.checkUpdate);
  const startDownload = useUpdaterStore((s) => s.startDownload);
  const installReadyApk = useUpdaterStore((s) => s.installReadyApk);
  const cancelDownload = useUpdaterStore((s) => s.cancelDownload);
  const dismissPrompt = useUpdaterStore((s) => s.dismissPrompt);

  useEffect(() => {
    void syncNativeStatus();
  }, [syncNativeStatus]);

  const handleNameChange = (text: string) => {
    setNameDraft(text);
    void updateSettings({ childName: text.trim() || DEFAULT_CHILD_NAME });
  };

  const formatMb = (bytes: number): string => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  const displayedNotes =
    updateInfo && updateInfo.releaseNotes.length > 0
      ? updateInfo.releaseNotes
      : CURRENT_RELEASE_NOTES;
  const displayedNotesVersion =
    updateInfo && updateInfo.status === 'update_available'
      ? updateInfo.latestVersion
      : APP_VERSION;

  const shellWidth = layout.isMobile ? '100%' : 780;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader
        title="Eltern & Einstellungen"
        accentColor={Colors.purple}
        maxWidth={layout.isMobile ? undefined : 780}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { maxWidth: shellWidth, paddingHorizontal: layout.horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/progress')}
          style={({ pressed }) => [styles.progressBanner, pressed && styles.pressed]}
        >
          <View style={styles.progressLeft}>
            <Ionicons name="bar-chart" size={26} color={Colors.textOnColor} />
            <View>
              <Text style={styles.progressTitle}>Lernfortschritt ansehen</Text>
              <Text style={styles.progressSub}>
                Entdeckte Wörter, Spiele & Lieblingswörter
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={24} color={Colors.textOnColor} />
        </Pressable>

        <Text style={styles.sectionTitle}>Çocuk Profili</Text>
        <View style={styles.card}>
          <View style={styles.optionBlock}>
            <Text style={styles.rowTitle}>Çocuğun Adı</Text>
            <Text style={styles.rowSub}>
              Worti maskotu karşılama, özlem, övgü ve tebrik mesajlarında bu ismi Almanca söyler.
            </Text>
            <View style={styles.profileInputRow}>
              <Ionicons name="person-circle" size={26} color={Colors.pink} />
              <TextInput
                value={nameDraft}
                onChangeText={handleNameChange}
                placeholder="Hivda"
                placeholderTextColor={Colors.textSecondary}
                style={styles.nameInput}
                autoCapitalize="words"
                returnKeyType="done"
              />
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Lernen & Audio</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>Türkische Übersetzung anzeigen</Text>
              <Text style={styles.rowSub}>
                Zeigt unter dem deutschen Wort den türkischen Namen für Eltern.
              </Text>
            </View>
            <Switch
              value={settings.showTurkishSubtitle}
              onValueChange={(v) => void updateSettings({ showTurkishSubtitle: v })}
              trackColor={{ true: Colors.blue, false: Colors.border }}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>Naturgeräusche automatisch abspielen</Text>
              <Text style={styles.rowSub}>
                Spielt nach dem Wort auch Tier- oder Objektgeräusche ab.
              </Text>
            </View>
            <Switch
              value={settings.autoPlayNaturalSound}
              onValueChange={(v) => void updateSettings({ autoPlayNaturalSound: v })}
              trackColor={{ true: Colors.orange, false: Colors.border }}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.optionBlock}>
            <Text style={styles.rowTitle}>Sprachausgabe (Wörter)</Text>
            <Text style={styles.rowSub}>
              {germanDeviceVoiceAvailable === true
                ? 'Deutsche Systemstimme erkannt. Bei fehlender Offline-Stimme nutzt Worti automatisch das integrierte Audiopaket.'
                : 'Keine deutsche Systemstimme erkannt – automatischer Offline-Fallback auf die Worti-Stimme ist aktiv.'}
            </Text>
            <View style={styles.segmented}>
              {[
                { label: 'Gerät (Lokal TTS)', val: 'device' as const },
                { label: 'Offline-Stimme', val: 'bundled' as const },
              ].map((opt) => {
                const active = settings.speechEngine === opt.val;
                return (
                  <Pressable
                    key={opt.val}
                    onPress={() => void updateSettings({ speechEngine: opt.val })}
                    style={[styles.segBtn, active && styles.segBtnActive]}
                  >
                    <Text style={[styles.segText, active && styles.segTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.optionBlock}>
            <Text style={styles.rowTitle}>Sprechgeschwindigkeit</Text>
            <View style={styles.segmented}>
              {[
                { label: 'Langsam (0.85x)', val: 0.85 as const },
                { label: 'Normal (1.0x)', val: 1.0 as const },
              ].map((opt) => {
                const active = settings.audioSpeed === opt.val;
                return (
                  <Pressable
                    key={opt.val}
                    onPress={() => void updateSettings({ audioSpeed: opt.val })}
                    style={[styles.segBtn, active && styles.segBtnActive]}
                  >
                    <Text style={[styles.segText, active && styles.segTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.optionBlock}>
            <Text style={styles.rowTitle}>Auswahlkarten in Spielen</Text>
            <View style={styles.segmented}>
              {([2, 3, 4] as const).map((cnt) => {
                const active = settings.gameChoices === cnt;
                return (
                  <Pressable
                    key={cnt}
                    onPress={() => void updateSettings({ gameChoices: cnt })}
                    style={[styles.segBtn, active && styles.segBtnActive]}
                  >
                    <Text style={[styles.segText, active && styles.segTextActive]}>
                      {cnt} Fotos
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Uygulama Güncelleme</Text>
        <View style={styles.card}>
          <View style={styles.updateHeaderRow}>
            <View style={styles.updateTitleBlock}>
              <Text style={styles.rowTitle}>Otomatik GitHub Güncellemesi</Text>
              <Text style={styles.rowSub}>
                Kaynak: {GITHUB_OWNER}/{GITHUB_REPO}
              </Text>
            </View>
            <View style={styles.versionBadge}>
              <Text style={styles.versionBadgeText}>v{APP_VERSION}</Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Güncelle ve güncellemeleri kontrol et"
            disabled={updatePhase === 'checking' || updatePhase === 'downloading'}
            onPress={() => void checkUpdate()}
            style={({ pressed }) => [
              styles.updateCheckBtn,
              (updatePhase === 'checking' || updatePhase === 'downloading') && styles.btnDisabled,
              pressed && styles.pressed,
            ]}
          >
            {updatePhase === 'checking' ? (
              <ActivityIndicator size="small" color={Colors.textOnColor} />
            ) : (
              <Ionicons name="cloud-download-outline" size={20} color={Colors.textOnColor} />
            )}
            <Text style={styles.updateCheckBtnText}>
              {updatePhase === 'checking'
                ? 'Kontrol ediliyor...'
                : 'Güncelle / Güncellemeleri Kontrol Et'}
            </Text>
          </Pressable>

          {updatePhase === 'up_to_date' && (
            <View style={styles.upToDateBanner}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
              <Text style={styles.upToDateText}>
                Uygulamanız güncel (v{APP_VERSION})
              </Text>
            </View>
          )}

          {updatePhase === 'update_available' && updateInfo && (
            <View style={styles.updateAvailableBox}>
              <View style={styles.updateAvailableHeader}>
                <Ionicons name="sparkles" size={18} color={Colors.orange} />
                <Text style={styles.updateAvailableTitle}>
                  Yeni sürüm bulundu: v{updateInfo.currentVersion} → v{updateInfo.latestVersion}
                </Text>
              </View>
              {updateInfo.apkSizeBytes ? (
                <Text style={styles.updateMetaText}>
                  Paket boyutu: {formatMb(updateInfo.apkSizeBytes)}
                </Text>
              ) : null}
              <Text style={styles.updateConfirmAsk}>
                Yeni sürüm arka planda indirilip kurulsun mu?
              </Text>
              <View style={styles.updateConfirmRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void startDownload()}
                  style={({ pressed }) => [styles.installNowBtn, pressed && styles.pressed]}
                >
                  <Ionicons name="download" size={18} color={Colors.textOnColor} />
                  <Text style={styles.installNowText}>İndir ve Kur</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={dismissPrompt}
                  style={({ pressed }) => [styles.cancelUpdateBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.cancelUpdateText}>Vazgeç</Text>
                </Pressable>
              </View>
            </View>
          )}

          {updatePhase === 'downloading' && (
            <View style={styles.downloadingBox}>
              <View style={styles.downloadStatusRow}>
                <Text style={styles.downloadingTitle}>
                  İndiriliyor{downloadingVersion ? ` (v${downloadingVersion})` : ''}... %
                  {downloadProgress.percent}
                </Text>
                {downloadProgress.totalBytes > 0 ? (
                  <Text style={styles.downloadingMeta}>
                    {formatMb(downloadProgress.downloadedBytes)} /{' '}
                    {formatMb(downloadProgress.totalBytes)}
                  </Text>
                ) : null}
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.max(4, Math.min(100, downloadProgress.percent))}%` },
                  ]}
                />
              </View>
              <View style={styles.downloadFooterRow}>
                <Text style={styles.downloadBgHint}>
                  Sayfadan çıksanız bile indirme arka planda devam eder.
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void cancelDownload()}
                  style={({ pressed }) => [styles.cancelDlBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.cancelDlText}>İptal Et</Text>
                </Pressable>
              </View>
            </View>
          )}

          {updatePhase === 'ready_to_install' && (
            <View style={styles.readyInstallBox}>
              <View style={styles.updateAvailableHeader}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
                <Text style={styles.readyInstallTitle}>
                  İndirme tamamlandı{downloadingVersion ? ` (v${downloadingVersion})` : ''}!
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => void installReadyApk()}
                style={({ pressed }) => [styles.installNowBtn, pressed && styles.pressed]}
              >
                <Ionicons name="construct" size={18} color={Colors.textOnColor} />
                <Text style={styles.installNowText}>Kurulumu Başlat</Text>
              </Pressable>
            </View>
          )}

          {updatePhase === 'permission_needed' && (
            <View style={styles.permissionBox}>
              <Text style={styles.permissionText}>
                Lütfen açılan ekranda &quot;Bu kaynaktan izin ver&quot; seçeneğini açın ve ardından
                &quot;Kurulumu Başlat&quot; butonuna dokunun.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => void installReadyApk()}
                style={({ pressed }) => [styles.installNowBtn, pressed && styles.pressed]}
              >
                <Ionicons name="construct" size={18} color={Colors.textOnColor} />
                <Text style={styles.installNowText}>Kurulumu Başlat</Text>
              </Pressable>
            </View>
          )}

          {updatePhase === 'installer_opened' && (
            <View style={styles.upToDateBanner}>
              <Ionicons name="checkmark-circle" size={20} color={Colors.success} />
              <Text style={styles.upToDateText}>
                Kurulum ekranı açıldı. Onayladıktan sonra yeni sürüme geçilecek.
              </Text>
            </View>
          )}

          {updatePhase === 'error' && updateError && (
            <View style={styles.updateErrorBox}>
              <Ionicons name="alert-circle" size={18} color={Colors.heart} />
              <Text style={styles.updateErrorText}>{updateError}</Text>
            </View>
          )}

          <View style={styles.divider} />

          <View style={styles.notesSection}>
            <Text style={styles.notesHeader}>Sürüm Notları (v{displayedNotesVersion})</Text>
            {displayedNotes.map((note, idx) => (
              <View key={idx} style={styles.noteRow}>
                <View style={styles.noteBullet} />
                <Text style={styles.noteText}>{note}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.sectionTitle}>Offline-Inhaltspaket</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Lernmodule</Text>
            <Text style={styles.infoValue}>{stats.categoryCount}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Deutsche Wörter</Text>
            <Text style={styles.infoValue}>{stats.wordCount}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Echte Naturgeräusche</Text>
            <Text style={styles.infoValue}>{stats.naturalSoundCount}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Fotopaare für Spiel 3</Text>
            <Text style={styles.infoValue}>{stats.altPhotoCount}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Geprüfte Medienlizenzen</Text>
            <Text style={styles.infoValue}>{stats.licenseCount}</Text>
          </View>

          <Pressable
            onPress={() => setLicensesModalOpen(true)}
            style={({ pressed }) => [styles.licenseBtn, pressed && styles.pressed]}
          >
            <Ionicons name="document-text-outline" size={20} color={Colors.blue} />
            <Text style={styles.licenseBtnText}>Offene Lizenzen & Bildnachweise</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => setConfirmResetOpen(true)}
          style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
        >
          <Ionicons name="trash-outline" size={20} color={Colors.heart} />
          <Text style={styles.resetBtnText}>Lernfortschritt zurücksetzen</Text>
        </Pressable>
      </ScrollView>

      {/* Open Licenses Modal */}
      <Modal
        visible={licensesModalOpen}
        animationType="slide"
        onRequestClose={() => setLicensesModalOpen(false)}
      >
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <ScreenHeader
            title="Medienlizenzen"
            subtitle={`${licenses.length} Einträge`}
            maxWidth={layout.isMobile ? undefined : 780}
            onBack={() => setLicensesModalOpen(false)}
          />
          <FlatList
            data={licenses}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[
              styles.licenseList,
              { maxWidth: shellWidth, width: '100%', alignSelf: 'center' },
            ]}
            renderItem={({ item }) => (
              <View style={styles.licenseItem}>
                <Text style={styles.licTitle}>{item.title}</Text>
                <Text style={styles.licMeta}>
                  {item.license} • {item.author}
                </Text>
                <Text style={styles.licUrl} numberOfLines={1}>
                  {item.sourceUrl}
                </Text>
              </View>
            )}
          />
        </SafeAreaView>
      </Modal>

      {/* Reset Confirmation Modal */}
      <Modal
        visible={confirmResetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmResetOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>Fortschritt löschen?</Text>
            <Text style={styles.confirmBody}>
              Alle Favoriten, gehörten Wörter und Spielergebnisse auf diesem Gerät werden gelöscht.
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                onPress={() => setConfirmResetOpen(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>Abbrechen</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  void resetProgress();
                  setConfirmResetOpen(false);
                }}
                style={styles.dangerBtn}
              >
                <Text style={styles.dangerText}>Zurücksetzen</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    width: '100%',
    alignSelf: 'center',
    paddingVertical: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  progressBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.purple,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    ...Shadows.card,
  },
  progressLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textOnColor,
  },
  progressSub: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: Spacing.xs,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowTextWrap: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  rowSub: {
    marginTop: 2,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  optionBlock: {
    gap: 10,
  },
  segmented: {
    flexDirection: 'row',
    gap: 8,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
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
    color: Colors.textPrimary,
  },
  segTextActive: {
    color: Colors.textOnColor,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  licenseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radii.md,
    backgroundColor: '#EDF4FB',
    marginTop: 4,
  },
  licenseBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.blue,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: Radii.lg,
    backgroundColor: Colors.heartSoft,
    borderWidth: 1,
    borderColor: Colors.pink,
    marginTop: Spacing.xs,
  },
  resetBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.heart,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  licenseList: {
    padding: Spacing.md,
    gap: 10,
  },
  licenseItem: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  licTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  licMeta: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.blue,
  },
  licUrl: {
    marginTop: 2,
    fontSize: 11,
    color: Colors.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    ...Shadows.floating,
  },
  confirmTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  confirmBody: {
    marginTop: 8,
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: Spacing.lg,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceMuted,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  dangerBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Radii.md,
    backgroundColor: Colors.heart,
  },
  dangerText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textOnColor,
  },
  updateHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  updateTitleBlock: {
    flex: 1,
  },
  versionBadge: {
    backgroundColor: '#F3EEFA',
    borderColor: Colors.purple,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  versionBadgeText: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.purple,
  },
  updateCheckBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: Radii.md,
    backgroundColor: Colors.blue,
    ...Shadows.card,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  updateCheckBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textOnColor,
  },
  upToDateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.successSoft,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.success,
  },
  upToDateText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: Colors.success,
  },
  updateAvailableBox: {
    backgroundColor: Colors.warningSoft,
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1.5,
    borderColor: Colors.orange,
    gap: 8,
  },
  updateAvailableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  updateAvailableTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  updateMetaText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  updateConfirmAsk: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  updateConfirmRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  installNowBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.green,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: Radii.md,
    ...Shadows.card,
  },
  installNowText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textOnColor,
  },
  cancelUpdateBtn: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelUpdateText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  downloadingBox: {
    backgroundColor: '#EDF4FB',
    borderRadius: Radii.md,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.blue,
  },
  downloadStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  downloadingTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.blue,
  },
  downloadingMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.blue,
    borderRadius: 5,
  },
  permissionBox: {
    backgroundColor: Colors.warningSoft,
    borderRadius: Radii.md,
    padding: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.orange,
  },
  permissionText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 19,
  },
  updateErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.heartSoft,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.pink,
  },
  updateErrorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.heart,
  },
  profileInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  nameInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
    paddingVertical: 2,
  },
  downloadFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
  },
  downloadBgHint: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  cancelDlBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelDlText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.heart,
  },
  readyInstallBox: {
    backgroundColor: Colors.successSoft,
    borderRadius: Radii.md,
    padding: 12,
    gap: 10,
    borderWidth: 1.5,
    borderColor: Colors.success,
  },
  readyInstallTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '900',
    color: Colors.success,
  },
  notesSection: {
    gap: 6,
  },
  notesHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  noteBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.purple,
    marginTop: 6,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    lineHeight: 18,
  },
});
