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
  type DownloadWaitReason,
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
  /** A version check is running (possibly while a package is downloading or waiting). */
  checking: boolean;
  updateInfo: UpdateCheckResult | null;
  downloadProgress: DownloadProgress;
  /** Version being downloaded, or of the package that is waiting to be installed. */
  downloadingVersion: string | null;
  /** Set while a download is waiting (no network, queued…) instead of moving. */
  waitReason: DownloadWaitReason | null;
  error: string | null;
  /** When GitHub was last asked successfully. */
  lastCheckedAt: number | null;

  initUpdater: () => void;
  applyNativeEvent: (ev: NativeUpdateEvent) => void;
  syncNativeStatus: () => Promise<void>;
  checkUpdate: (options?: { silent?: boolean }) => Promise<void>;
  startDownload: () => Promise<void>;
  installReadyApk: () => Promise<void>;
  cancelDownload: () => Promise<void>;
  dismissPrompt: () => void;
}

/** What the single update button should offer right now. */
export type UpdateAction =
  | { kind: 'checking' }
  | { kind: 'downloading'; version: string | null }
  /** The package is on the device: one tap installs it. */
  | { kind: 'install'; version: string | null }
  /** A newer version exists but is not downloaded yet. */
  | { kind: 'download'; version: string; sizeBytes: number | null }
  | { kind: 'up_to_date' }
  /** Nothing is known yet (never checked, or the last check failed). */
  | { kind: 'check' };

type ActionInput = Pick<UpdaterState, 'phase' | 'checking' | 'updateInfo' | 'downloadingVersion'>;

const PACKAGE_WAITING: readonly UpdaterPhase[] = [
  'ready_to_install',
  'permission_needed',
  'installer_opened',
];

/**
 * Download finished → "install"; download running → progress; newer version
 * known but not on the device → "download". A package that is older than the
 * newest release is not offered for install; the newest one is downloaded instead.
 */
export function resolveUpdateAction(state: ActionInput, appVersion: string = APP_VERSION): UpdateAction {
  const info = state.updateInfo;
  const downloadable =
    info && info.apkUrl && compareSemver(info.latestVersion, appVersion) > 0 ? info : null;

  if (state.phase === 'downloading') {
    return { kind: 'downloading', version: state.downloadingVersion };
  }

  if (PACKAGE_WAITING.includes(state.phase)) {
    const ready = state.downloadingVersion;
    const outdated = Boolean(
      ready && downloadable && compareSemver(downloadable.latestVersion, ready) > 0,
    );
    if (!outdated) return { kind: 'install', version: ready };
  }

  if (state.checking || state.phase === 'checking') return { kind: 'checking' };
  if (downloadable) {
    return {
      kind: 'download',
      version: downloadable.latestVersion,
      sizeBytes: downloadable.apkSizeBytes,
    };
  }
  if (info) return { kind: 'up_to_date' };
  return { kind: 'check' };
}

let listenerBound = false;

function mapNativeEventToState(
  ev: NativeUpdateEvent,
  currentPhase: UpdaterPhase,
): Partial<UpdaterState> | null {
  if (ev.state === 'idle') {
    if (currentPhase === 'downloading' || PACKAGE_WAITING.includes(currentPhase)) {
      return {
        phase: 'idle',
        downloadProgress: { percent: 0, downloadedBytes: 0, totalBytes: 0 },
        downloadingVersion: null,
        waitReason: null,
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
      waitReason: null,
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
      waitReason: ev.detail ?? null,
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
    waitReason: null,
    error: ev.error || 'APK indirilirken bir hata oluştu.',
  };
}

export const useUpdaterStore = create<UpdaterState>((set, get) => ({
  phase: 'idle',
  checking: false,
  updateInfo: null,
  downloadProgress: { percent: 0, downloadedBytes: 0, totalBytes: 0 },
  downloadingVersion: null,
  waitReason: null,
  error: null,
  lastCheckedAt: null,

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

  checkUpdate: async (options) => {
    const before = get();
    if (before.checking || before.phase === 'checking') return;
    // A running download or a waiting package keeps its place on screen; the
    // check only refreshes what is known about the newest release.
    const keepPhase = before.phase === 'downloading' || PACKAGE_WAITING.includes(before.phase);
    set(keepPhase ? { checking: true } : { checking: true, phase: 'checking', error: null });
    try {
      const result = await checkForUpdate(APP_VERSION);
      const now = get();
      const stillBusy = now.phase === 'downloading' || PACKAGE_WAITING.includes(now.phase);
      set({
        checking: false,
        updateInfo: result,
        lastCheckedAt: Date.now(),
        ...(stillBusy
          ? {}
          : { phase: result.status === 'update_available' ? 'update_available' : 'up_to_date' }),
      });
    } catch (err) {
      const now = get();
      if (now.phase !== 'checking') {
        set({ checking: false });
        return;
      }
      // An automatic check that fails (no internet) stays quiet.
      set(
        options?.silent
          ? { checking: false, phase: 'idle' }
          : {
              checking: false,
              phase: 'error',
              error:
                err instanceof Error
                  ? err.message
                  : 'GitHub sürüm kontrolü sırasında hata oluştu.',
            },
      );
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
    if (get().phase === 'downloading') return;

    set({
      phase: 'downloading',
      downloadingVersion: info.latestVersion,
      downloadProgress: {
        percent: 0,
        downloadedBytes: 0,
        totalBytes: info.apkSizeBytes ?? 0,
      },
      waitReason: 'starting',
      error: null,
    });

    try {
      const result = await startBackgroundUpdateDownload(info.apkUrl, info.latestVersion);
      if (result === 'opened_browser') {
        // Web preview: the browser handles the file, nothing to track here.
        set({ phase: 'update_available', waitReason: null });
      } else if (result === 'ready_to_install') {
        await get().syncNativeStatus();
      }
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'APK indirilirken hata oluştu.',
        phase: 'error',
        waitReason: null,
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
      const info = get().updateInfo;
      set({
        phase: info ? (info.status === 'update_available' ? 'update_available' : 'up_to_date') : 'idle',
        downloadProgress: { percent: 0, downloadedBytes: 0, totalBytes: 0 },
        downloadingVersion: null,
        waitReason: null,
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
