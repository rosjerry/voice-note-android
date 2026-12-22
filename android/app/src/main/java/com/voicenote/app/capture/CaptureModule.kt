package com.voicenote.app.capture

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import com.voicenote.app.NativeCaptureSpec
import java.io.File
import java.util.concurrent.Executors

@ReactModule(name = CaptureModule.NAME)
class CaptureModule(reactContext: ReactApplicationContext) : NativeCaptureSpec(reactContext) {
  private val captureExecutor =
      Executors.newSingleThreadExecutor { runnable ->
        Thread(runnable, "voice-note-capture").apply { isDaemon = true }
      }

  override fun getName(): String = NAME

  override fun start(promise: Promise) {
    val outputDir = File(reactApplicationContext.filesDir, "recordings")
    captureExecutor.execute {
      try {
        promise.resolve(CaptureEngine.start(outputDir))
      } catch (error: Throwable) {
        promise.reject("E_CAPTURE", error)
      }
    }
  }

  override fun stop(promise: Promise) {
    CaptureEngine.requestStop()
    promise.resolve("ok")
  }

  override fun loadNotes(promise: Promise) {
    try {
      val file = notesFile()
      promise.resolve(if (file.exists()) file.readText() else "[]")
    } catch (error: Throwable) {
      promise.reject("E_NOTES", error)
    }
  }

  override fun saveNotes(json: String, promise: Promise) {
    try {
      notesFile().writeText(json)
      promise.resolve("ok")
    } catch (error: Throwable) {
      promise.reject("E_NOTES", error)
    }
  }

  private fun notesFile(): File = File(reactApplicationContext.filesDir, "notes.json")

  companion object {
    const val NAME = "Capture"
  }
}
