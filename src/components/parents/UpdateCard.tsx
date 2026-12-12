import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  APP_VERSION,
  CURRENT_RELEASE_NOTES,
  GITHUB_OWNER,
  GITHUB_REPO,
  type DownloadWaitReason,
} from '../../core/updater';
import { resolveUpdateAction, useUpdaterStore } from '../../stores/useUpdaterStore';
import { Colors, Radii } from '../../theme';
import { parentStyles } from './parentStyles';

const WAIT_TEXT: Record<DownloadWaitReason, string> = {
  starting: 'İndirme başlatılıyor…',
  waiting_network: 'İnternet bağlantısı bekleniyor. Bağlantı gelince kaldığı yerden devam eder.',
  waiting_wifi: 'Wi-Fi bağlantısı bekleniyor.',
  retrying: 'Bağlantı kesildi, yeniden deneniyor…',
  paused: 'İndirme duraklatıldı, birazdan devam edecek.',
};

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatClock(at: number): string {
  const d = new Date(at);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * One card, one button: "İndir" while the new version is not on the device,
 * a progress bar while it downloads, "Güncelle" once it is ready.
 * The download belongs to the system, so leaving this screen never stops it.
 */
export function UpdateCard() {
  const phase = useUpdaterStore((s) => s.phase);
  const checking = useUpdaterStore((s) => s.checking);
  const updateInfo = useUpdaterStore((s) => s.updateInfo);
  const progress = useUpdaterStore((s) => s.downloadProgress);
  const downloadingVersion = useUpdaterStore((s) => s.downloadingVersion);
  const waitReason = useUpdaterStore((s) => s.waitReason);
  const error = useUpdaterStore((s) => s.error);
  const lastCheckedAt = useUpdaterStore((s) => s.lastCheckedAt);
  const checkUpdate = useUpdaterStore((s) => s.checkUpdate);
  const startDownload = useUpdaterStore((s) => s.startDownload);
  const installReadyApk = useUpdaterStore((s) => s.installReadyApk);
  const cancelDownload = useUpdaterStore((s) => s.cancelDownload);

  const action = resolveUpdateAction({ phase, checking, updateInfo, downloadingVersion });
  const showsNewVersion = action.kind === 'download' || action.kind === 'downloading' || action.kind === 'install';
  const notes =
    showsNewVersion && updateInfo && updateInfo.releaseNotes.length > 0
      ? updateInfo.releaseNotes
      : CURRENT_RELEASE_NOTES;
  const notesVersion =
    showsNewVersion && updateInfo && updateInfo.releaseNotes.length > 0
      ? updateInfo.latestVersion
      : APP_VERSION;
  const percent = Math.max(0, Math.min(100, progress.percent));

  return (
    <View style={parentStyles.card}>
      <View style={styles.headerRow}>
        <View style={styles.flex}>
          <Text style={parentStyles.rowTitle}>Worti sürümü</Text>
          <Text style={parentStyles.rowSub}>
            Kaynak: github.com/{GITHUB_OWNER}/{GITHUB_REPO}
          </Text>
        </View>
        <View style={styles.versionBadge}>
          <Text style={styles.versionBadgeText}>v{APP_VERSION}</Text>
        </View>
      </View>

      {action.kind === 'check' && (
        <>
          <Text style={parentStyles.muted}>
            Yeni sürüm olup olmadığını görmek için internet bağlantısı gerekir.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void checkUpdate()}
            style={({ pressed }) => [parentStyles.primaryBtn, pressed && parentStyles.pressed]}
          >
            <Ionicons name="refresh" size={20} color={Colors.textOnColor} />
            <Text style={parentStyles.primaryBtnText}>Güncellemeleri kontrol et</Text>
          </Pressable>
        </>
      )}

      {action.kind === 'checking' && (
        <View style={[styles.statusBox, styles.neutralBox]}>
          <ActivityIndicator size="small" color={Colors.blue} />
          <Text style={styles.statusText}>Yeni sürüm kontrol ediliyor…</Text>
        </View>
      )}

      {action.kind === 'up_to_date' && (
        <>
          <View style={[styles.statusBox, styles.goodBox]}>
            <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
            <View style={styles.flex}>
              <Text style={styles.statusText}>Uygulama güncel</Text>
              {lastCheckedAt ? (
                <Text style={parentStyles.rowSub}>Son kontrol: {formatClock(lastCheckedAt)}</Text>
              ) : null}
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => void checkUpdate()}
            style={({ pressed }) => [parentStyles.secondaryBtn, pressed && parentStyles.pressed]}
          >
            <Ionicons name="refresh" size={18} color={Colors.textPrimary} />
            <Text style={parentStyles.secondaryBtnText}>Yeniden kontrol et</Text>
          </Pressable>
        </>
      )}

      {action.kind === 'download' && (
        <>
          <View style={[styles.statusBox, styles.newBox]}>
            <Ionicons name="sparkles" size={22} color={Colors.orange} />
            <View style={styles.flex}>
              <Text style={styles.statusText}>Yeni sürüm var: v{action.version}</Text>
              <Text style={parentStyles.rowSub}>
                {action.sizeBytes ? `İndirme boyutu ${formatMb(action.sizeBytes)} · ` : ''}
                Henüz indirilmedi
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Sürüm ${action.version} indir`}
            onPress={() => void startDownload()}
            style={({ pressed }) => [parentStyles.primaryBtn, pressed && parentStyles.pressed]}
          >
            <Ionicons name="download" size={20} color={Colors.textOnColor} />
            <Text style={parentStyles.primaryBtnText}>İndir</Text>
          </Pressable>
          <Text style={parentStyles.muted}>
            İndirme arka planda sürer: bu sayfadan çıkabilir, uygulamayı kullanmaya devam edebilir
            ya da başka bir uygulamaya geçebilirsiniz. Bitince burada “Güncelle” butonu görünür.
          </Text>
        </>
      )}

      {action.kind === 'downloading' && (
        <>
          <View style={styles.downloadHead}>
            <Text style={styles.statusText}>
              {action.version ? `v${action.version} indiriliyor` : 'İndiriliyor'}
            </Text>
            <Text style={styles.percentText}>%{percent}</Text>
          </View>
          <View
            style={styles.progressTrack}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: percent }}
          >
            <View style={[styles.progressFill, { width: `${Math.max(3, percent)}%` }]} />
          </View>
          <Text style={parentStyles.muted}>
            {progress.totalBytes > 0
              ? `${formatMb(progress.downloadedBytes)} / ${formatMb(progress.totalBytes)}`
              : 'Boyut hesaplanıyor…'}
          </Text>
          {waitReason ? (
            <View style={[styles.statusBox, styles.newBox]}>
              <Ionicons name="time-outline" size={20} color={Colors.orange} />
              <Text style={[parentStyles.muted, styles.flex]}>{WAIT_TEXT[waitReason]}</Text>
            </View>
          ) : null}
          <Text style={parentStyles.muted}>
            Sayfadan ya da uygulamadan çıksanız da indirme arka planda devam eder. Durumu telefonun
            bildirim çubuğundan da izleyebilirsiniz.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void cancelDownload()}
            style={({ pressed }) => [parentStyles.secondaryBtn, pressed && parentStyles.pressed]}
          >
            <Ionicons name="close" size={18} color={Colors.textPrimary} />
            <Text style={parentStyles.secondaryBtnText}>İndirmeyi iptal et</Text>
          </Pressable>
        </>
      )}

      {action.kind === 'install' && (
        <>
          <View style={[styles.statusBox, styles.goodBox]}>
            <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
            <View style={styles.flex}>
              <Text style={styles.statusText}>
                {action.version ? `v${action.version} indirildi` : 'Yeni sürüm indirildi'}
              </Text>
              <Text style={parentStyles.rowSub}>Kurulmaya hazır, cihazda bekliyor.</Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Güncelle"
            onPress={() => void installReadyApk()}
            style={({ pressed }) => [
              parentStyles.primaryBtn,
              styles.installBtn,
              pressed && parentStyles.pressed,
            ]}
          >
            <Ionicons name="arrow-up-circle" size={22} color={Colors.textOnColor} />
            <Text style={parentStyles.primaryBtnText}>Güncelle</Text>
          </Pressable>
          {phase === 'permission_needed' ? (
            <Text style={parentStyles.muted}>
              Açılan ekranda Worti için “Bu kaynaktan yüklemeye izin ver” seçeneğini açın, geri
              dönün ve yeniden “Güncelle”ye dokunun. Bu izin yalnızca Worti’nin kendi
              güncellemesini kurabilmesi içindir.
            </Text>
          ) : phase === 'installer_opened' ? (
            <Text style={parentStyles.muted}>
              Kurulum ekranı açıldı. Onayladığınızda Worti yeni sürümle yeniden açılır;
              vazgeçtiyseniz “Güncelle”ye yeniden dokunabilirsiniz.
            </Text>
          ) : (
            <Text style={parentStyles.muted}>
              Kurulum birkaç saniye sürer. Çocuğunuzun ilerlemesi, favorileri ve boyamaları
              korunur.
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() => void cancelDownload()}
            style={({ pressed }) => [parentStyles.secondaryBtn, pressed && parentStyles.pressed]}
          >
            <Ionicons name="trash-outline" size={18} color={Colors.textPrimary} />
            <Text style={parentStyles.secondaryBtnText}>İndirilen paketi sil</Text>
          </Pressable>
        </>
      )}

      {phase === 'error' && error ? (
        <View style={[styles.statusBox, styles.errorBox]}>
          <Ionicons name="alert-circle" size={20} color={Colors.heart} />
          <Text style={[styles.errorText, styles.flex]}>{error}</Text>
        </View>
      ) : null}

      <View style={parentStyles.divider} />

      <View style={styles.notes}>
        <Text style={styles.notesHeader}>
          {notesVersion === APP_VERSION ? 'Bu sürümdeki yenilikler' : 'Yeni sürümdeki yenilikler'}{' '}
          (v{notesVersion})
        </Text>
        {notes.map((note, idx) => (
          <View key={idx} style={styles.noteRow}>
            <View style={styles.noteBullet} />
            <Text style={styles.noteText}>{note}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  versionBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radii.pill,
    backgroundColor: '#EDF4FB',
  },
  versionBadgeText: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radii.md,
  },
  neutralBox: { backgroundColor: Colors.surfaceMuted },
  goodBox: { backgroundColor: Colors.successSoft },
  newBox: { backgroundColor: Colors.warningSoft },
  errorBox: { backgroundColor: Colors.heartSoft },
  statusText: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  errorText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  installBtn: {
    backgroundColor: Colors.success,
  },
  downloadHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  percentText: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  progressTrack: {
    height: 14,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.pill,
    backgroundColor: Colors.blue,
  },
  notes: { gap: 8 },
  notesHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  noteRow: {
    flexDirection: 'row',
    gap: 8,
  },
  noteBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
    backgroundColor: Colors.blue,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
  },
});
