package com.voicenote.app

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.voicenote.app.capture.CapturePackage
import com.voicenote.app.notes.NotesPackage
import com.voicenote.app.speech.SpeechRecognitionPackage
import com.voicenote.app.title.TitleGenerationPackage

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          add(CapturePackage())
          add(NotesPackage())
          add(SpeechRecognitionPackage())
          add(TitleGenerationPackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }
}
