package com.voicenote.app.models

import android.content.Context
import java.io.File

object BundledModels {
  const val WHISPER = "ggml-base.en.bin"
  const val GEMMA = "gemma3-1b-it-int4.litertlm"
  private val retired = listOf("gemma3-270m-it-q8.litertlm")

  fun ensure(context: Context, assetName: String): File {
    val modelsDir = File(context.filesDir, "models")
    for (name in retired) {
      File(modelsDir, name).delete()
    }
    val dest = File(modelsDir, assetName)
    dest.parentFile?.mkdirs()
    val expectedSize = assetLength(context, assetName)
    if (dest.exists() && dest.length() > 0L && (expectedSize == null || dest.length() == expectedSize)) {
      return dest
    }
    val tmp = File(dest.parentFile, "$assetName.tmp")
    context.assets.open(assetName).use { input ->
      tmp.outputStream().use { output ->
        val buffer = ByteArray(1024 * 1024)
        while (true) {
          val read = input.read(buffer)
          if (read <= 0) {
            break
          }
          output.write(buffer, 0, read)
        }
      }
    }
    if (dest.exists()) {
      dest.delete()
    }
    if (!tmp.renameTo(dest)) {
      tmp.copyTo(dest, overwrite = true)
      tmp.delete()
    }
    return dest
  }

  private fun assetLength(context: Context, assetName: String): Long? =
      try {
        context.assets.openFd(assetName).use { it.length }
      } catch (_: Throwable) {
        null
      }
}
