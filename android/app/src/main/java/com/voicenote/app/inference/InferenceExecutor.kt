package com.voicenote.app.inference

import java.util.concurrent.Executors

object InferenceExecutor {
  val executor =
      Executors.newSingleThreadExecutor { runnable ->
        Thread(runnable, "voice-note-inference").apply { isDaemon = true }
      }
}
