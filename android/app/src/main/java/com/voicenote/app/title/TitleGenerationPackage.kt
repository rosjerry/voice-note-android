package com.voicenote.app.title

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

class TitleGenerationPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      if (name == TitleGenerationModule.NAME) {
        TitleGenerationModule(reactContext)
      } else {
        null
      }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider = ReactModuleInfoProvider {
    mapOf(
        TitleGenerationModule.NAME to
            ReactModuleInfo(
                TitleGenerationModule.NAME,
                TitleGenerationModule::class.java.name,
                false,
                false,
                false,
                true,
            )
    )
  }
}
