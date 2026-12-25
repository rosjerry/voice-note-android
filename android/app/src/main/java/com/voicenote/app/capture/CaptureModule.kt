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

  companion object {
    const val NAME = "Capture"
  }
}
