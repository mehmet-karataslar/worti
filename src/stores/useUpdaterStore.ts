import { AppState, type AppStateStatus } from 'react-native';
import { create } from 'zustand';
import {
  APP_VERSION,
  cancelBackgroundDownload,
  checkForUpdate,
  compareSemver,
  getBackgroundDownloadStatus,
  installCachedApk,
  startBackgroundUpdateDownload,
  subscribeToUpdateEvents,
  type DownloadProgress,
  type NativeUpdateEvent,
  type UpdateCheckResult,
} from '../core/updater';

export type UpdaterPhase =
  | 'idle'
  | 'checking'
  | 'up_to_date'
  | 'update_available'
  | 'downloading'
  | 'ready_to_install'
  | 'permission_needed'
  | 'installer_opened'
  | 'error';

interface UpdaterState {
  phase: UpdaterPhase;
  updateInfo: UpdateCheckResult | null;
  downloadProgress: DownloadProgress;
  downloadingVersion: string | null;
  error: string | null;

  initUpdater: () => void;
  applyNativeEvent: (ev: NativeUpdateEvent) => void;
  syncNativeStatus: () => Promise<void>;
  checkUpdate: () => Promise<void>;
  startDownload: () => Promise<void>;
  installReadyApk: () => Promise<void>;
  cancelDownload: () => Promise<void>;
  dismissPrompt: () => void;
}

let listenerBound = false;

function mapNativeEventToState(
  ev: NativeUpdateEvent,
  currentPhase: UpdaterPhase,
): Partial<UpdaterState> | null {
  if (ev.state === 'idle') {
    if (
      currentPhase === 'downloading' ||
      currentPhase === 'ready_to_install' ||
      currentPhase === 'permission_needed'
    ) {
      return {
        phase: 'idle',
        downloadProgress: { percent: 0, downloadedBytes: 0, totalBytes: 0 },
        downloadingVersion: null,
      };
    }
    return null;
  }

  if (ev.state === 'ready_to_install') {
    if (ev.version && compareSemver(ev.version, APP_VERSION) <= 0) {
      return null;
    }
    return {
      phase: 'ready_to_install',
      downloadProgress: {
        percent: 100,
        downloadedBytes: ev.downloadedBytes,
        totalBytes: ev.totalBytes,
      },
      downloadingVersion: ev.version || null,
      error: null,
    };
  }

  if (ev.state === 'downloading') {
    return {
      phase: 'downloading',
      downloadProgress: {
        percent: ev.percent,
        downloadedBytes: ev.downloadedBytes,
        totalBytes: ev.totalBytes,
      },
      downloadingVersion: ev.version || null,
      error: null,
    };
  }

  if (ev.state === 'permission_needed') {
    return {
      phase: 'permission_needed',
      downloadingVersion: ev.version || null,
      error: null,
    };
  }

  if (ev.state === 'installer_opened') {
    return {
      phase: 'installer_opened',
      downloadingVersion: ev.version || null,
      error: null,
    };
  }

  return {
    phase: 'error',
    error: ev.error || 'APK indirilirken bir hata oluştu.',
  };
}

export const useUpdaterStore = create<UpdaterState>((set, get) => ({
  phase: 'idle',
  updateInfo: null,
  downloadProgress: { percent: 0, downloadedBytes: 0, totalBytes: 0 },
  downloadingVersion: null,
  error: null,

  initUpdater: () => {
    if (listenerBound) return;
    listenerBound = true;

    subscribeToUpdateEvents((ev) => {
      get().applyNativeEvent(ev);
    });

    void get().syncNativeStatus();

    AppState?.addEventListener?.('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        void get().syncNativeStatus();
      }
    });
  },

  applyNativeEvent: (ev: NativeUpdateEvent) => {
    const patch = mapNativeEventToState(ev, get().phase);
    if (patch) {
      set(patch);
    }
  },

  syncNativeStatus: async () => {
    try {
      const ev = await getBackgroundDownloadStatus();
      get().applyNativeEvent(ev);
    } catch {
      // Ignore native status probe errors
    }
  },

  checkUpdate: async () => {
    const currentPhase = get().phase;
    if (currentPhase === 'checking' || currentPhase === 'downloading') return;
    set({ phase: 'checking', error: null });
    try {
      const result = await checkForUpdate(APP_VERSION);
      set({
        updateInfo: result,
        phase: result.status === 'update_available' ? 'update_available' : 'up_to_date',
      });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'GitHub sürüm kontrolü sırasında hata oluştu.',
        phase: 'error',
      });
    }
  },

  startDownload: async () => {
    const info = get().updateInfo;
    if (!info?.apkUrl) {
      set({
        error: 'İndirilecek APK bağlantısı bulunamadı.',
        phase: 'error',
      });
      return;
    }

    set({
      phase: 'downloading',
      downloadingVersion: info.latestVersion,
      downloadProgress: {
        percent: 0,
        downloadedBytes: 0,
        totalBytes: info.apkSizeBytes ?? 0,
      },
      error: null,
    });

    try {
      const result = await startBackgroundUpdateDownload(info.apkUrl, info.latestVersion);
      if (result === 'opened_browser') {
        set({ phase: 'installer_opened' });
      }
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'APK indirilirken veya kurulurken hata oluştu.',
        phase: 'error',
      });
    }
  },

  installReadyApk: async () => {
    set({ error: null });
    try {
      const outcome = await installCachedApk();
      if (outcome === 'permission_requested') {
        set({ phase: 'permission_needed' });
      } else {
        set({ phase: 'installer_opened' });
      }
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Kurulum başlatılamadı.',
        phase: 'error',
      });
    }
  },

  cancelDownload: async () => {
    try {
      await cancelBackgroundDownload();
      set({
        phase: 'idle',
        downloadProgress: { percent: 0, downloadedBytes: 0, totalBytes: 0 },
        downloadingVersion: null,
        error: null,
      });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'İndirme iptal edilemedi.',
        phase: 'error',
      });
    }
  },

  dismissPrompt: () => {
    set({ phase: 'idle', error: null });
  },
}));
