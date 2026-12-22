package com.voicenote.app.speech

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import com.voicenote.app.NativeSpeechRecognitionSpec
import com.voicenote.app.inference.InferenceExecutor
import com.voicenote.app.models.BundledModels
import com.voicenote.speechrecognition.SpeechRecognitionEngine

@ReactModule(name = SpeechRecognitionModule.NAME)
class SpeechRecognitionModule(reactContext: ReactApplicationContext) :
    NativeSpeechRecognitionSpec(reactContext) {

  override fun getName(): String = NAME

  override fun prepare(promise: Promise) {
    InferenceExecutor.executor.execute {
      try {
        val model = BundledModels.ensure(reactApplicationContext, BundledModels.WHISPER)
        promise.resolve(model.absolutePath)
      } catch (error: Throwable) {
        promise.reject("E_SPEECH_RECOGNITION", error)
      }
    }
  }

  override fun transcribe(recordingPath: String, promise: Promise) {
    InferenceExecutor.executor.execute {
      try {
        val model = BundledModels.ensure(reactApplicationContext, BundledModels.WHISPER)
        promise.resolve(SpeechRecognitionEngine.transcribe(model.absolutePath, recordingPath))
      } catch (error: Throwable) {
        promise.reject("E_SPEECH_RECOGNITION", error)
      }
    }
  }

  companion object {
    const val NAME = "SpeechRecognition"
  }
}
