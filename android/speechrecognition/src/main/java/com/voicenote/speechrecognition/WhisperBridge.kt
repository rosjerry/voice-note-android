package com.voicenote.speechrecognition

internal object WhisperBridge {
  init {
    System.loadLibrary("speechrecognition")
  }

  @JvmStatic external fun nativeVersion(): String

  @JvmStatic external fun nativeTranscribe(modelPath: String, wavPath: String): String
}
