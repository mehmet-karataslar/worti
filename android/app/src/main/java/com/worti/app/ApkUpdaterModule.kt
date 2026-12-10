package com.worti.app

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.BufferedInputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

class ApkUpdaterModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "ApkUpdater"

  private fun emitProgress(percent: Int, downloadedBytes: Long, totalBytes: Long) {
    if (!reactApplicationContext.hasActiveReactInstance()) return
    val params = Arguments.createMap().apply {
      putInt("percent", percent)
      putDouble("downloadedBytes", downloadedBytes.toDouble())
      putDouble("totalBytes", totalBytes.toDouble())
    }
    reactApplicationContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("WortiUpdateProgress", params)
  }

  private fun cachedApkFile(): File {
    val updatesDir = File(reactApplicationContext.cacheDir, "updates")
    if (!updatesDir.exists()) {
      updatesDir.mkdirs()
    }
    return File(updatesDir, "worti-update.apk")
  }

  private fun openConnectionFollowingRedirects(rawUrl: String): HttpURLConnection {
    var currentUrl = rawUrl
    var redirects = 0
    while (redirects <= 8) {
      val conn = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
        instanceFollowRedirects = false
        connectTimeout = 20000
        readTimeout = 30000
        setRequestProperty("User-Agent", "Worti-Android-Updater/1.0")
        setRequestProperty("Accept", "application/vnd.android.package-archive, application/octet-stream, */*")
      }
      val code = conn.responseCode
      if (code == HttpURLConnection.HTTP_MOVED_PERM ||
        code == HttpURLConnection.HTTP_MOVED_TEMP ||
        code == HttpURLConnection.HTTP_SEE_OTHER ||
        code == 307 ||
        code == 308
      ) {
        val location = conn.getHeaderField("Location")
          ?: throw IllegalStateException("Yönlendirme adresi boş döndü (HTTP $code).")
        val resolved = URL(URL(currentUrl), location).toString()
        conn.disconnect()
        currentUrl = resolved
        redirects += 1
        continue
      }
      return conn
    }
    throw IllegalStateException("Çok fazla yönlendirme nedeniyle APK indirilemedi.")
  }

  private fun validateApkFile(file: File) {
    if (!file.exists() || file.length() < 100L * 1024L) {
      throw IllegalStateException("İndirilen APK dosyası geçersiz veya eksik.")
    }
    val magic = ByteArray(4)
    FileInputStream(file).use { fis ->
      val read = fis.read(magic)
      if (read < 4 ||
        magic[0] != 0x50.toByte() ||
        magic[1] != 0x4B.toByte() ||
        magic[2] != 0x03.toByte() ||
        magic[3] != 0x04.toByte()
      ) {
        throw IllegalStateException("İndirilen dosya geçerli bir Android APK paketi değil.")
      }
    }
  }

  private fun launchInstaller(apkFile: File, promise: Promise) {
    validateApkFile(apkFile)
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
      promise.resolve("permission_requested")
      return
    }

    val authority = "${BuildConfig.APPLICATION_ID}.updater.fileprovider"
    val contentUri = FileProvider.getUriForFile(context, authority, apkFile)
    val installIntent = Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(contentUri, "application/vnd.android.package-archive")
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    context.startActivity(installIntent)
    promise.resolve("installer_opened")
  }

  @ReactMethod
  fun downloadAndInstall(apkUrl: String, promise: Promise) {
    Thread {
      var conn: HttpURLConnection? = null
      try {
        val targetFile = cachedApkFile()
        if (targetFile.exists()) {
          targetFile.delete()
        }
        val tmpFile = File(targetFile.parentFile, "worti-update.apk.part")
        if (tmpFile.exists()) {
          tmpFile.delete()
        }

        conn = openConnectionFollowingRedirects(apkUrl)
        val status = conn.responseCode
        if (status !in 200..299) {
          throw IllegalStateException("APK indirilemedi (HTTP $status).")
        }

        val totalBytes = conn.contentLengthLong
        var downloaded = 0L
        var lastPercent = -1
        var lastEmitTime = 0L

        BufferedInputStream(conn.inputStream, 65536).use { input ->
          FileOutputStream(tmpFile).use { output ->
            val buffer = ByteArray(32768)
            while (true) {
              val count = input.read(buffer)
              if (count == -1) break
              output.write(buffer, 0, count)
              downloaded += count
              val now = System.currentTimeMillis()
              val percent = if (totalBytes > 0L) {
                ((downloaded * 100L) / totalBytes).toInt().coerceIn(0, 100)
              } else {
                0
              }
              if ((percent != lastPercent && (percent - lastPercent >= 2 || now - lastEmitTime >= 250L)) ||
                now - lastEmitTime >= 400L
              ) {
                lastPercent = percent
                lastEmitTime = now
                emitProgress(percent, downloaded, totalBytes)
              }
            }
            output.flush()
          }
        }

        if (!tmpFile.renameTo(targetFile)) {
          tmpFile.copyTo(targetFile, overwrite = true)
          tmpFile.delete()
        }

        emitProgress(100, targetFile.length(), if (totalBytes > 0L) totalBytes else targetFile.length())
        launchInstaller(targetFile, promise)
      } catch (e: Exception) {
        promise.reject("UPDATE_FAILED", e.message ?: "Güncelleme indirilirken hata oluştu.", e)
      } finally {
        conn?.disconnect()
      }
    }.start()
  }

  @ReactMethod
  fun installCachedApk(promise: Promise) {
    try {
      val targetFile = cachedApkFile()
      launchInstaller(targetFile, promise)
    } catch (e: Exception) {
      promise.reject("INSTALL_FAILED", e.message ?: "Kurulum başlatılamadı.", e)
    }
  }
}
