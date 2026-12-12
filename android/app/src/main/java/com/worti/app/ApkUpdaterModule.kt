package com.worti.app

import android.app.DownloadManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.database.Cursor
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.io.FileInputStream
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.ScheduledFuture
import java.util.concurrent.TimeUnit

class ApkUpdaterModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  companion object {
    private const val PREFS_NAME = "worti_updater_prefs"
    private const val KEY_ACTIVE_DOWNLOAD_ID = "active_download_id"
    private const val KEY_ACTIVE_VERSION = "active_version"
    private const val KEY_READY_VERSION = "ready_version"
    private const val APK_FILE_NAME = "worti-update.apk"
    private const val EVENT_NAME = "WortiUpdateEvent"
  }

  private val prefs by lazy {
    reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
  }

  private val pollerLock = Any()
  private var scheduler: ScheduledExecutorService? = null
  private var pollFuture: ScheduledFuture<*>? = null
  private var receiverRegistered = false

  private val downloadReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
      if (intent?.action != DownloadManager.ACTION_DOWNLOAD_COMPLETE) return
      val completedId = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L)
      val activeId = prefs.getLong(KEY_ACTIVE_DOWNLOAD_ID, -1L)
      if (completedId != -1L && completedId == activeId) {
        inspectActiveDownload()
      }
    }
  }

  override fun getName(): String = "ApkUpdater"

  override fun initialize() {
    super.initialize()
    try {
      if (!receiverRegistered) {
        val filter = IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE)
        ContextCompat.registerReceiver(
          reactApplicationContext,
          downloadReceiver,
          filter,
          ContextCompat.RECEIVER_EXPORTED
        )
        receiverRegistered = true
      }
    } catch (_: Exception) {
      // Ignore duplicate registration edge cases
    }

    val activeId = prefs.getLong(KEY_ACTIVE_DOWNLOAD_ID, -1L)
    if (activeId != -1L) {
      startPolling()
    }
  }

  override fun invalidate() {
    stopPolling()
    synchronized(pollerLock) {
      scheduler?.shutdownNow()
      scheduler = null
    }
    if (receiverRegistered) {
      try {
        reactApplicationContext.unregisterReceiver(downloadReceiver)
      } catch (_: Exception) {
        // Already unregistered
      }
      receiverRegistered = false
    }
    super.invalidate()
  }

  private fun getDownloadManager(): DownloadManager =
    reactApplicationContext.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager

  private fun targetApkFile(): File {
    val extDir = reactApplicationContext.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
    if (extDir != null) {
      if (!extDir.exists()) extDir.mkdirs()
      return File(extDir, APK_FILE_NAME)
    }
    val fallbackDir = File(reactApplicationContext.cacheDir, "updates")
    if (!fallbackDir.exists()) fallbackDir.mkdirs()
    return File(fallbackDir, APK_FILE_NAME)
  }

  private fun buildStatusMap(
    state: String,
    percent: Int = 0,
    downloadedBytes: Long = 0L,
    totalBytes: Long = 0L,
    version: String = "",
    error: String? = null,
    detail: String? = null
  ): WritableMap = Arguments.createMap().apply {
    putString("state", state)
    putInt("percent", percent)
    putDouble("downloadedBytes", downloadedBytes.toDouble())
    putDouble("totalBytes", totalBytes.toDouble())
    putString("version", version)
    if (error != null) {
      putString("error", error)
    }
    if (detail != null) {
      putString("detail", detail)
    }
  }

  /** The poller runs twice a second; only tell JS when something actually changed. */
  @Volatile
  private var lastEmittedKey: String = ""

  private fun emitEvent(
    state: String,
    percent: Int = 0,
    downloadedBytes: Long = 0L,
    totalBytes: Long = 0L,
    version: String = "",
    error: String? = null,
    detail: String? = null
  ) {
    if (!reactApplicationContext.hasActiveReactInstance()) return
    val key = "$state|$percent|$downloadedBytes|$totalBytes|$version|$error|$detail"
    if (key == lastEmittedKey) return
    lastEmittedKey = key
    val map = buildStatusMap(state, percent, downloadedBytes, totalBytes, version, error, detail)
    reactApplicationContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(EVENT_NAME, map)
  }

  private fun isValidApkFile(file: File): Boolean {
    if (!file.exists() || file.length() < 100L * 1024L) {
      return false
    }
    return try {
      val magic = ByteArray(4)
      FileInputStream(file).use { fis ->
        val read = fis.read(magic)
        read >= 4 &&
          magic[0] == 0x50.toByte() &&
          magic[1] == 0x4B.toByte() &&
          magic[2] == 0x03.toByte() &&
          magic[3] == 0x04.toByte()
      }
    } catch (_: Exception) {
      false
    }
  }

  /** True when the archive is a readable APK of this very app (not some other package). */
  private fun isOwnPackageApk(file: File): Boolean {
    return try {
      val info = reactApplicationContext.packageManager.getPackageArchiveInfo(file.absolutePath, 0)
      info != null && info.packageName == reactApplicationContext.packageName
    } catch (_: Exception) {
      false
    }
  }

  private fun versionParts(version: String): List<Int> =
    version.trim().removePrefix("v").removePrefix("V").substringBefore('-')
      .split('.').map { it.toIntOrNull() ?: 0 }

  /** Negative when a < b, zero when equal, positive when a > b. */
  private fun compareVersions(a: String, b: String): Int {
    val pa = versionParts(a)
    val pb = versionParts(b)
    for (i in 0 until 3) {
      val diff = (pa.getOrElse(i) { 0 }) - (pb.getOrElse(i) { 0 })
      if (diff != 0) return diff
    }
    return 0
  }

  private fun pausedDetail(reason: Int): String = when (reason) {
    DownloadManager.PAUSED_WAITING_FOR_NETWORK -> "waiting_network"
    DownloadManager.PAUSED_QUEUED_FOR_WIFI -> "waiting_wifi"
    DownloadManager.PAUSED_WAITING_TO_RETRY -> "retrying"
    else -> "paused"
  }

  private fun validateApkFileOrThrow(file: File) {
    if (!file.exists() || file.length() < 100L * 1024L) {
      throw IllegalStateException("İndirilen APK dosyası geçersiz veya eksik.")
    }
    if (!isValidApkFile(file)) {
      throw IllegalStateException("İndirilen dosya geçerli bir Android APK paketi değil.")
    }
  }

  private fun launchInstallerInternal(apkFile: File): String {
    validateApkFileOrThrow(apkFile)
    val context = reactApplicationContext
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
      !context.packageManager.canRequestPackageInstalls()
    ) {
      val permIntent = Intent(
        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
        Uri.parse("package:${context.packageName}")
      ).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(permIntent)
      return "permission_requested"
    }

    val authority = "${BuildConfig.APPLICATION_ID}.updater.fileprovider"
    val contentUri = FileProvider.getUriForFile(context, authority, apkFile)
    val installIntent = Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(contentUri, "application/vnd.android.package-archive")
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    context.startActivity(installIntent)
    return "installer_opened"
  }

  private fun mapDownloadFailureReason(reason: Int): String = when (reason) {
    DownloadManager.ERROR_INSUFFICIENT_SPACE -> "Cihazda yeterli depolama alanı yok."
    DownloadManager.ERROR_FILE_ALREADY_EXISTS -> "Güncelleme dosyası zaten mevcut."
    DownloadManager.ERROR_TOO_MANY_REDIRECTS -> "Çok fazla yönlendirme nedeniyle APK indirilemedi."
    DownloadManager.ERROR_CANNOT_RESUME -> "İndirme devam ettirilemedi."
    404 -> "APK dosyası GitHub üzerinde bulunamadı (HTTP 404)."
    in 400..599 -> "Sunucu hatası nedeniyle APK indirilemedi (HTTP $reason)."
    else -> "APK indirilemedi (Hata kodu: $reason)."
  }

  private fun clearActiveDownloadPrefs() {
    prefs.edit()
      .remove(KEY_ACTIVE_DOWNLOAD_ID)
      .remove(KEY_ACTIVE_VERSION)
      .apply()
  }

  private fun startPolling() {
    synchronized(pollerLock) {
      if (scheduler == null || scheduler?.isShutdown == true) {
        scheduler = Executors.newSingleThreadScheduledExecutor()
      }
      if (pollFuture != null && pollFuture?.isDone == false) return
      pollFuture = scheduler?.scheduleAtFixedRate(
        {
          try {
            inspectActiveDownload()
          } catch (_: Exception) {
            // Keep poller resilient
          }
        },
        0L,
        500L,
        TimeUnit.MILLISECONDS
      )
    }
  }

  private fun stopPolling() {
    synchronized(pollerLock) {
      pollFuture?.cancel(false)
      pollFuture = null
    }
  }

  private data class Snapshot(
    val state: String,
    val percent: Int = 0,
    val downloadedBytes: Long = 0L,
    val totalBytes: Long = 0L,
    val version: String = "",
    val error: String? = null,
    val detail: String? = null
  )

  private fun queryDownloadRow(downloadId: Long): Cursor? {
    val query = DownloadManager.Query().setFilterById(downloadId)
    return getDownloadManager().query(query)
  }

  /**
   * Single source of truth for the download state. A finished download is never
   * installed automatically: it waits as "ready_to_install" until a parent taps
   * the update button, however long that takes and across app restarts.
   */
  @Synchronized
  private fun inspectActiveDownload(): Snapshot {
    val activeId = prefs.getLong(KEY_ACTIVE_DOWNLOAD_ID, -1L)
    val activeVersion = prefs.getString(KEY_ACTIVE_VERSION, "") ?: ""

    if (activeId == -1L) {
      stopPolling()
      val readyVersion = prefs.getString(KEY_READY_VERSION, "") ?: ""
      val apkFile = targetApkFile()
      if (readyVersion.isNotEmpty() && compareVersions(readyVersion, BuildConfig.VERSION_NAME) <= 0) {
        // That update is already installed; the package is no longer needed.
        prefs.edit().remove(KEY_READY_VERSION).apply()
        if (apkFile.exists()) apkFile.delete()
        return Snapshot("idle")
      }
      if (isValidApkFile(apkFile) && readyVersion.isNotEmpty()) {
        return Snapshot(
          state = "ready_to_install",
          percent = 100,
          downloadedBytes = apkFile.length(),
          totalBytes = apkFile.length(),
          version = readyVersion
        )
      }
      return Snapshot("idle")
    }

    var cursor: Cursor? = null
    try {
      cursor = queryDownloadRow(activeId)
      if (cursor == null || !cursor.moveToFirst()) {
        clearActiveDownloadPrefs()
        stopPolling()
        emitEvent("idle")
        return Snapshot("idle")
      }

      val statusIdx = cursor.getColumnIndex(DownloadManager.COLUMN_STATUS)
      val reasonIdx = cursor.getColumnIndex(DownloadManager.COLUMN_REASON)
      val dlIdx = cursor.getColumnIndex(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)
      val totalIdx = cursor.getColumnIndex(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)

      val status = if (statusIdx >= 0) cursor.getInt(statusIdx) else DownloadManager.STATUS_FAILED
      val reason = if (reasonIdx >= 0) cursor.getInt(reasonIdx) else 0
      val downloaded = if (dlIdx >= 0) cursor.getLong(dlIdx).coerceAtLeast(0L) else 0L
      val total = if (totalIdx >= 0) cursor.getLong(totalIdx) else -1L
      val percent = if (total > 0L) ((downloaded * 100L) / total).toInt().coerceIn(0, 100) else 0

      when (status) {
        DownloadManager.STATUS_PENDING,
        DownloadManager.STATUS_RUNNING,
        DownloadManager.STATUS_PAUSED -> {
          val detail = when (status) {
            DownloadManager.STATUS_PAUSED -> pausedDetail(reason)
            DownloadManager.STATUS_PENDING -> "starting"
            else -> null
          }
          val knownTotal = if (total > 0L) total else 0L
          emitEvent("downloading", percent, downloaded, knownTotal, activeVersion, null, detail)
          return Snapshot("downloading", percent, downloaded, knownTotal, activeVersion, null, detail)
        }

        DownloadManager.STATUS_SUCCESSFUL -> {
          stopPolling()
          clearActiveDownloadPrefs()
          val file = targetApkFile()
          if (!isValidApkFile(file) || !isOwnPackageApk(file)) {
            if (file.exists()) file.delete()
            val err = "İndirilen APK dosyası geçersiz veya bozuk. Lütfen yeniden indirin."
            emitEvent("error", 0, 0L, 0L, activeVersion, err)
            return Snapshot("error", version = activeVersion, error = err)
          }

          prefs.edit().putString(KEY_READY_VERSION, activeVersion).apply()
          val size = file.length()
          emitEvent("ready_to_install", 100, size, size, activeVersion)
          return Snapshot("ready_to_install", 100, size, size, activeVersion)
        }

        else -> {
          stopPolling()
          clearActiveDownloadPrefs()
          val err = mapDownloadFailureReason(reason)
          emitEvent("error", 0, downloaded, if (total > 0L) total else 0L, activeVersion, err)
          return Snapshot("error", 0, downloaded, if (total > 0L) total else 0L, activeVersion, err)
        }
      }
    } finally {
      cursor?.close()
    }
  }

  /**
   * The system download service posts its own notices, and on some phones it
   * alerts with sound again and again while the bar moves. A silent request
   * posts nothing at all: the progress is shown inside Worti instead (the strip
   * on every screen and the card in the parents' area).
   */
  private fun buildRequest(apkUrl: String, version: String, silent: Boolean): DownloadManager.Request {
    val titleVersion = if (version.isNotBlank()) " (v$version)" else ""
    return DownloadManager.Request(Uri.parse(apkUrl)).apply {
      setTitle("Worti Güncellemesi$titleVersion")
      setDescription("Arka planda indiriliyor. Bitince Worti ayarlarından kurabilirsiniz.")
      setNotificationVisibility(
        if (silent) DownloadManager.Request.VISIBILITY_HIDDEN
        else DownloadManager.Request.VISIBILITY_VISIBLE
      )
      setMimeType("application/vnd.android.package-archive")
      addRequestHeader("User-Agent", "Worti-Android-Updater/1.0")
      setAllowedOverMetered(true)
      setAllowedOverRoaming(true)

      val extDir = reactApplicationContext.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
      if (extDir != null) {
        setDestinationInExternalFilesDir(
          reactApplicationContext,
          Environment.DIRECTORY_DOWNLOADS,
          APK_FILE_NAME
        )
      } else {
        setDestinationUri(Uri.fromFile(targetApkFile()))
      }
    }
  }

  @ReactMethod
  fun startBackgroundDownload(apkUrl: String, version: String, promise: Promise) {
    try {
      val existingId = prefs.getLong(KEY_ACTIVE_DOWNLOAD_ID, -1L)
      if (existingId != -1L) {
        val snap = inspectActiveDownload()
        if (snap.state == "downloading") {
          startPolling()
          promise.resolve("downloading")
          return
        }
        if (snap.state == "ready_to_install" && (version.isBlank() || snap.version == version)) {
          promise.resolve("ready_to_install")
          return
        }
      }

      val targetFile = targetApkFile()
      val readyVersion = prefs.getString(KEY_READY_VERSION, "") ?: ""
      if (version.isNotBlank() && readyVersion == version && isValidApkFile(targetFile)) {
        // Already downloaded earlier: nothing to fetch again.
        val size = targetFile.length()
        emitEvent("ready_to_install", 100, size, size, version)
        promise.resolve("ready_to_install")
        return
      }
      if (targetFile.exists()) {
        targetFile.delete()
      }
      prefs.edit().remove(KEY_READY_VERSION).apply()

      val downloadId = try {
        getDownloadManager().enqueue(buildRequest(apkUrl, version, silent = true))
      } catch (_: SecurityException) {
        // A device that refuses silent downloads still gets the update,
        // with the system's own download notice.
        getDownloadManager().enqueue(buildRequest(apkUrl, version, silent = false))
      }
      prefs.edit()
        .putLong(KEY_ACTIVE_DOWNLOAD_ID, downloadId)
        .putString(KEY_ACTIVE_VERSION, version)
        .apply()

      emitEvent("downloading", 0, 0L, 0L, version)
      startPolling()
      promise.resolve("downloading")
    } catch (e: Exception) {
      promise.reject("UPDATE_FAILED", e.message ?: "Arka plan indirmesi başlatılamadı.", e)
    }
  }

  @ReactMethod
  fun getDownloadStatus(promise: Promise) {
    try {
      val snap = inspectActiveDownload()
      promise.resolve(
        buildStatusMap(
          snap.state,
          snap.percent,
          snap.downloadedBytes,
          snap.totalBytes,
          snap.version,
          snap.error,
          snap.detail
        )
      )
    } catch (e: Exception) {
      promise.reject("STATUS_FAILED", e.message ?: "İndirme durumu alınamadı.", e)
    }
  }

  @ReactMethod
  fun cancelDownload(promise: Promise) {
    try {
      val activeId = prefs.getLong(KEY_ACTIVE_DOWNLOAD_ID, -1L)
      if (activeId != -1L) {
        getDownloadManager().remove(activeId)
      }
      stopPolling()
      clearActiveDownloadPrefs()
      prefs.edit().remove(KEY_READY_VERSION).apply()
      val leftover = targetApkFile()
      if (leftover.exists()) leftover.delete()
      emitEvent("idle")
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("CANCEL_FAILED", e.message ?: "İndirme iptal edilemedi.", e)
    }
  }

  @ReactMethod
  fun installCachedApk(promise: Promise) {
    try {
      val file = targetApkFile()
      val outcome = launchInstallerInternal(file)
      val version = prefs.getString(KEY_READY_VERSION, "") ?: ""
      val nextState = if (outcome == "permission_requested") "permission_needed" else "installer_opened"
      emitEvent(nextState, 100, file.length(), file.length(), version)
      promise.resolve(outcome)
    } catch (e: Exception) {
      promise.reject("INSTALL_FAILED", e.message ?: "Kurulum başlatılamadı.", e)
    }
  }

  @ReactMethod
  fun downloadAndInstall(apkUrl: String, promise: Promise) {
    startBackgroundDownload(apkUrl, "", promise)
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Required for NativeEventEmitter compatibility
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required for NativeEventEmitter compatibility
  }
}
