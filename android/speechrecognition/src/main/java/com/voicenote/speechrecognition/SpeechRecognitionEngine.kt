package com.voicenote.speechrecognition

object SpeechRecognitionEngine {
  fun nativeLibraryVersion(): String = WhisperBridge.nativeVersion()

  fun transcribe(modelPath: String, recordingPath: String): String =
      WhisperBridge.nativeTranscribe(modelPath, recordingPath)
}
