package com.voicenote.app.title

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule
import com.voicenote.app.NativeTitleGenerationSpec
import com.voicenote.app.inference.InferenceExecutor
import com.voicenote.app.models.BundledModels
import com.voicenote.titlegeneration.TitleGenerationEngine

@ReactModule(name = TitleGenerationModule.NAME)
class TitleGenerationModule(reactContext: ReactApplicationContext) :
    NativeTitleGenerationSpec(reactContext) {

  override fun getName(): String = NAME

  override fun prepare(promise: Promise) {
    InferenceExecutor.executor.execute {
      try {
        val model = BundledModels.ensure(reactApplicationContext, BundledModels.GEMMA)
        promise.resolve(model.absolutePath)
      } catch (error: Throwable) {
        promise.reject("E_TITLE_GENERATION", error)
      }
    }
  }

  override fun generateTitle(transcript: String, promise: Promise) {
    InferenceExecutor.executor.execute {
      try {
        val model = BundledModels.ensure(reactApplicationContext, BundledModels.GEMMA)
        val cacheDir = reactApplicationContext.cacheDir.absolutePath
        promise.resolve(
            TitleGenerationEngine.generateTitle(model.absolutePath, cacheDir, transcript)
        )
      } catch (error: Throwable) {
        promise.reject("E_TITLE_GENERATION", error)
      }
    }
  }

  companion object {
    const val NAME = "TitleGeneration"
  }
}
