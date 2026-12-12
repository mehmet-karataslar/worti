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
import java.util.concurrent.atomic.AtomicLong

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
  private val lastHandledCompleteId = AtomicLong(-1L)

  private val downloadReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
      if (intent?.action != DownloadManager.ACTION_DOWNLOAD_COMPLETE) return
      val completedId = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L)
      val activeId = prefs.getLong(KEY_ACTIVE_DOWNLOAD_ID, -1L)
      if (completedId != -1L && completedId == activeId) {
        inspectActiveDownload(triggerAutoInstallOnSuccess = true)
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
    error: String? = null
  ): WritableMap = Arguments.createMap().apply {
    putString("state", state)
    putInt("percent", percent)
    putDouble("downloadedBytes", downloadedBytes.toDouble())
    putDouble("totalBytes", totalBytes.toDouble())
    putString("version", version)
    if (error != null) {
      putString("error", error)
    }
  }

  private fun emitEvent(
    state: String,
    percent: Int = 0,
    downloadedBytes: Long = 0L,
    totalBytes: Long = 0L,
    version: String = "",
    error: String? = null
  ) {
    if (!reactApplicationContext.hasActiveReactInstance()) return
    val map = buildStatusMap(state, percent, downloadedBytes, totalBytes, version, error)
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
            inspectActiveDownload(triggerAutoInstallOnSuccess = true)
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
    val error: String? = null
  )

  private fun queryDownloadRow(downloadId: Long): Cursor? {
    val query = DownloadManager.Query().setFilterById(downloadId)
    return getDownloadManager().query(query)
  }

  private fun inspectActiveDownload(triggerAutoInstallOnSuccess: Boolean): Snapshot {
    val activeId = prefs.getLong(KEY_ACTIVE_DOWNLOAD_ID, -1L)
    val activeVersion = prefs.getString(KEY_ACTIVE_VERSION, "") ?: ""

    if (activeId == -1L) {
      stopPolling()
      val readyVersion = prefs.getString(KEY_READY_VERSION, "") ?: ""
      val apkFile = targetApkFile()
      if (readyVersion.isNotEmpty() && readyVersion == BuildConfig.VERSION_NAME) {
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
          emitEvent("downloading", percent, downloaded, if (total > 0L) total else 0L, activeVersion)
          return Snapshot("downloading", percent, downloaded, if (total > 0L) total else 0L, activeVersion)
        }

        DownloadManager.STATUS_SUCCESSFUL -> {
          stopPolling()
          if (lastHandledCompleteId.getAndSet(activeId) == activeId) {
            val file = targetApkFile()
            return Snapshot("ready_to_install", 100, file.length(), file.length(), activeVersion)
          }

          clearActiveDownloadPrefs()
          val file = targetApkFile()
          if (!isValidApkFile(file)) {
            if (file.exists()) file.delete()
            val err = "İndirilen APK dosyası geçersiz veya bozuk."
            emitEvent("error", 0, 0L, 0L, activeVersion, err)
            return Snapshot("error", version = activeVersion, error = err)
          }

          prefs.edit().putString(KEY_READY_VERSION, activeVersion).apply()
          val size = file.length()

          if (triggerAutoInstallOnSuccess && reactApplicationContext.currentActivity != null) {
            return try {
              val outcome = launchInstallerInternal(file)
              val nextState = if (outcome == "permission_requested") "permission_needed" else "installer_opened"
              emitEvent(nextState, 100, size, size, activeVersion)
              Snapshot(nextState, 100, size, size, activeVersion)
            } catch (e: Exception) {
              val err = e.message ?: "Kurulum başlatılamadı."
              emitEvent("error", 100, size, size, activeVersion, err)
              Snapshot("error", 100, size, size, activeVersion, err)
            }
          }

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

  @ReactMethod
  fun startBackgroundDownload(apkUrl: String, version: String, promise: Promise) {
    try {
      val existingId = prefs.getLong(KEY_ACTIVE_DOWNLOAD_ID, -1L)
      if (existingId != -1L) {
        val snap = inspectActiveDownload(triggerAutoInstallOnSuccess = false)
        if (snap.state == "downloading") {
          startPolling()
          promise.resolve("downloading")
          return
        }
      }

      val targetFile = targetApkFile()
      if (targetFile.exists()) {
        targetFile.delete()
      }
      prefs.edit().remove(KEY_READY_VERSION).apply()
      lastHandledCompleteId.set(-1L)

      val titleVersion = if (version.isNotBlank()) " (v$version)" else ""
      val request = DownloadManager.Request(Uri.parse(apkUrl)).apply {
        setTitle("Worti Güncellemesi$titleVersion")
        setDescription("Arka planda indiriliyor...")
        setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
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
          setDestinationUri(Uri.fromFile(targetFile))
        }
      }

      val downloadId = getDownloadManager().enqueue(request)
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
      val snap = inspectActiveDownload(triggerAutoInstallOnSuccess = false)
      promise.resolve(
        buildStatusMap(
          snap.state,
          snap.percent,
          snap.downloadedBytes,
          snap.totalBytes,
          snap.version,
          snap.error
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
