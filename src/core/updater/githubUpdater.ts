import { DeviceEventEmitter, NativeModules, Platform } from 'react-native';

export const APP_VERSION = '1.0.5';
export const GITHUB_OWNER = 'mehmet-karataslar';
export const GITHUB_REPO = 'worti';
export const GITHUB_RELEASES_LATEST_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
export const GITHUB_VERSION_JSON_URL = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main/version.json`;

export const CURRENT_RELEASE_NOTES: string[] = [
  'Güncelleme artık arka planda iniyor: ekrandan ya da uygulamadan çıksanız da devam eder; İndir, ilerleme çubuğu ve Güncelle düğmesi tek kartta',
  'Yeni Veli Alanı: günlük ve haftalık oynama süresi, en sevilen oyun ve dünya, hangi aşamada olduğu, beceriler ve birlikte tekrar edilecek kelimeler',
  'Harf ve sayı yazma düzeltildi: harfin tamamı çizilmeden tamamlanmış sayılmaz; yol gibi dolan harf, başlangıç yıldızı ve nasıl yazıldığını gösteren el',
  'Okuma bilmeyen çocuklar için: Worti yazmadan önce Almanca anlatır, yazılan harf ve sayılar yıldız kazanır, düğmeler büyüdü',
];

export type UpdateStatus = 'up_to_date' | 'update_available';

export interface UpdateCheckResult {
  status: UpdateStatus;
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string[];
  apkUrl: string | null;
  apkSizeBytes: number | null;
  publishedAt: string | null;
  source: 'github_release' | 'version_json';
}

export interface DownloadProgress {
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
}

export type InstallOutcome = 'installer_opened' | 'permission_requested' | 'opened_browser';

export type NativeUpdateState =
  | 'idle'
  | 'downloading'
  | 'ready_to_install'
  | 'permission_needed'
  | 'installer_opened'
  | 'error';

/** Why a running download is not making progress right now. */
export type DownloadWaitReason =
  | 'starting'
  | 'waiting_network'
  | 'waiting_wifi'
  | 'retrying'
  | 'paused';

export interface NativeUpdateEvent {
  state: NativeUpdateState;
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  version: string;
  error?: string;
  detail?: DownloadWaitReason;
}

interface GitHubAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  name?: string;
  body?: string;
  published_at?: string;
  assets?: GitHubAsset[];
}

interface VersionJsonResponse {
  version?: string;
  apkUrl?: string;
  releaseDate?: string;
  notes?: string[];
}

interface NativeApkUpdaterInterface {
  startBackgroundDownload?: (apkUrl: string, version: string) => Promise<string>;
  getDownloadStatus?: () => Promise<Partial<NativeUpdateEvent>>;
  cancelDownload?: () => Promise<boolean>;
  downloadAndInstall: (apkUrl: string) => Promise<'installer_opened' | 'permission_requested'>;
  installCachedApk: () => Promise<'installer_opened' | 'permission_requested'>;
}

function getNativeUpdater(): NativeApkUpdaterInterface | null {
  const mod = NativeModules?.ApkUpdater as NativeApkUpdaterInterface | undefined;
  return mod ?? null;
}

const WAIT_REASONS: DownloadWaitReason[] = [
  'starting',
  'waiting_network',
  'waiting_wifi',
  'retrying',
  'paused',
];

function normalizeNativeEvent(payload?: Partial<NativeUpdateEvent>): NativeUpdateEvent {
  const rawState = payload?.state;
  const validStates: NativeUpdateState[] = [
    'idle',
    'downloading',
    'ready_to_install',
    'permission_needed',
    'installer_opened',
    'error',
  ];
  const state: NativeUpdateState =
    rawState && validStates.includes(rawState) ? rawState : 'idle';
  return {
    state,
    percent: Number(payload?.percent ?? 0),
    downloadedBytes: Number(payload?.downloadedBytes ?? 0),
    totalBytes: Number(payload?.totalBytes ?? 0),
    version: typeof payload?.version === 'string' ? payload.version : '',
    error: typeof payload?.error === 'string' ? payload.error : undefined,
    detail: WAIT_REASONS.includes(payload?.detail as DownloadWaitReason)
      ? (payload?.detail as DownloadWaitReason)
      : undefined,
  };
}

function parseSemverParts(version: string): [number, number, number] {
  const cleaned = version.trim().replace(/^v/i, '').split('-')[0] ?? '0.0.0';
  const parts = cleaned.split('.').map((p) => {
    const num = Number.parseInt(p, 10);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  });
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

export function compareSemver(a: string, b: string): number {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

function parseReleaseNotes(body: string | undefined, fallbackName?: string): string[] {
  if (!body || !body.trim()) {
    return fallbackName?.trim() ? [fallbackName.trim()] : [];
  }
  const lines = body
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-*•]\s*/, '').trim())
    .filter((line) => line.length > 0);
  return lines.length > 0 ? lines : CURRENT_RELEASE_NOTES;
}

export async function checkForUpdate(
  currentVersion: string = APP_VERSION,
): Promise<UpdateCheckResult> {
  // 1. Try GitHub Releases latest API first
  try {
    const resp = await fetch(GITHUB_RELEASES_LATEST_URL, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
    });
    if (resp.ok) {
      const release = (await resp.json()) as GitHubReleaseResponse;
      const assets = Array.isArray(release.assets) ? release.assets : [];
      const apkAsset = assets.find(
        (a) =>
          typeof a.name === 'string' &&
          a.name.toLowerCase().endsWith('.apk') &&
          typeof a.browser_download_url === 'string',
      );
      if (release.tag_name && apkAsset?.browser_download_url) {
        const latestVersion = release.tag_name.trim().replace(/^v/i, '');
        const hasUpdate = compareSemver(latestVersion, currentVersion) > 0;
        return {
          status: hasUpdate ? 'update_available' : 'up_to_date',
          currentVersion,
          latestVersion,
          releaseNotes: parseReleaseNotes(release.body, release.name),
          apkUrl: apkAsset.browser_download_url,
          apkSizeBytes: typeof apkAsset.size === 'number' ? apkAsset.size : null,
          publishedAt: release.published_at ?? null,
          source: 'github_release',
        };
      }
    }
  } catch {
    // Fall through to version.json manifest
  }

  // 2. Fallback to raw version.json manifest on main branch
  const manifestResp = await fetch(`${GITHUB_VERSION_JSON_URL}?t=${Date.now()}`);
  if (!manifestResp.ok) {
    throw new Error(`GitHub güncelleme bilgisi alınamadı (HTTP ${manifestResp.status}).`);
  }
  const manifest = (await manifestResp.json()) as VersionJsonResponse;
  const latestVersion = (manifest.version ?? currentVersion).trim().replace(/^v/i, '');
  const hasUpdate = compareSemver(latestVersion, currentVersion) > 0;
  const notes =
    Array.isArray(manifest.notes) && manifest.notes.length > 0
      ? manifest.notes
      : CURRENT_RELEASE_NOTES;

  return {
    status: hasUpdate ? 'update_available' : 'up_to_date',
    currentVersion,
    latestVersion,
    releaseNotes: notes,
    apkUrl: manifest.apkUrl ?? null,
    apkSizeBytes: null,
    publishedAt: manifest.releaseDate ?? null,
    source: 'version_json',
  };
}

export async function startBackgroundUpdateDownload(
  apkUrl: string,
  version: string = '',
): Promise<'downloading' | 'ready_to_install' | 'opened_browser'> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.open(apkUrl, '_blank', 'noopener,noreferrer');
    }
    return 'opened_browser';
  }

  const nativeUpdater = getNativeUpdater();
  if (!nativeUpdater) {
    throw new Error('Bu cihazda yerel APK güncelleyici modülü bulunamadı.');
  }
  if (nativeUpdater.startBackgroundDownload) {
    // The system download service owns the transfer, so it keeps running when
    // the screen changes or the app goes to the background.
    const outcome = await nativeUpdater.startBackgroundDownload(apkUrl, version);
    return outcome === 'ready_to_install' ? 'ready_to_install' : 'downloading';
  }
  await nativeUpdater.downloadAndInstall(apkUrl);
  return 'downloading';
}

export async function getBackgroundDownloadStatus(): Promise<NativeUpdateEvent> {
  if (Platform.OS === 'web') {
    return normalizeNativeEvent({ state: 'idle' });
  }
  const nativeUpdater = getNativeUpdater();
  if (!nativeUpdater?.getDownloadStatus) {
    return normalizeNativeEvent({ state: 'idle' });
  }
  const raw = await nativeUpdater.getDownloadStatus();
  return normalizeNativeEvent(raw);
}

export async function cancelBackgroundDownload(): Promise<void> {
  if (Platform.OS === 'web') return;
  const nativeUpdater = getNativeUpdater();
  if (nativeUpdater?.cancelDownload) {
    await nativeUpdater.cancelDownload();
  }
}

export function subscribeToUpdateEvents(
  listener: (event: NativeUpdateEvent) => void,
): () => void {
  if (Platform.OS === 'web') {
    return () => {};
  }
  const sub = DeviceEventEmitter.addListener(
    'WortiUpdateEvent',
    (payload: Partial<NativeUpdateEvent>) => {
      listener(normalizeNativeEvent(payload));
    },
  );
  return () => sub.remove();
}

export async function downloadAndInstallUpdate(
  apkUrl: string,
  onProgress?: (progress: DownloadProgress) => void,
): Promise<InstallOutcome> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.open(apkUrl, '_blank', 'noopener,noreferrer');
    }
    return 'opened_browser';
  }

  const nativeUpdater = getNativeUpdater();
  if (!nativeUpdater) {
    throw new Error('Bu cihazda yerel APK güncelleyici modülü bulunamadı.');
  }

  const unsub = subscribeToUpdateEvents((ev) => {
    if (onProgress && ev.state === 'downloading') {
      onProgress({
        percent: ev.percent,
        downloadedBytes: ev.downloadedBytes,
        totalBytes: ev.totalBytes,
      });
    }
  });

  try {
    if (nativeUpdater.startBackgroundDownload) {
      await nativeUpdater.startBackgroundDownload(apkUrl, '');
      return 'installer_opened';
    }
    return await nativeUpdater.downloadAndInstall(apkUrl);
  } finally {
    unsub();
  }
}

export async function installCachedApk(): Promise<InstallOutcome> {
  const nativeUpdater = getNativeUpdater();
  if (!nativeUpdater) {
    throw new Error('Bu cihazda yerel APK güncelleyici modülü bulunamadı.');
  }
  return nativeUpdater.installCachedApk();
}
