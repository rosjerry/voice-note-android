package com.voicenote.titlegeneration

import com.google.ai.edge.litertlm.Backend
import com.google.ai.edge.litertlm.Content
import com.google.ai.edge.litertlm.Contents
import com.google.ai.edge.litertlm.ConversationConfig
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import com.google.ai.edge.litertlm.SamplerConfig

object TitleGenerationEngine {
  fun engineConfigClassName(): String = EngineConfig::class.java.name

  fun generateTitle(modelPath: String, cacheDir: String, transcript: String): String {
    val cleanedTranscript = transcript.trim()
    if (cleanedTranscript.isEmpty()) {
      return ""
    }

    val engine =
        Engine(
            EngineConfig(
                modelPath = modelPath,
                backend = Backend.CPU(),
                cacheDir = cacheDir,
            )
        )
    try {
      engine.initialize()
      return engine
          .createConversation(
              ConversationConfig(
                  systemInstruction =
                      Contents.of(
                          "You name voice notes. Reply with a short English title only, at most six words. No quotes, no trailing punctuation, no explanation."
                      ),
                  samplerConfig = SamplerConfig(topK = 20, topP = 0.9, temperature = 0.3, seed = 0),
                  maxOutputToken = 32,
              )
          )
          .use { conversation ->
            val response =
                conversation.sendMessage("Write a title for this transcript:\n$cleanedTranscript")
            sanitizeTitle(response.plainText())
          }
    } finally {
      if (engine.isInitialized()) {
        engine.close()
      }
    }
  }

  private fun com.google.ai.edge.litertlm.Message.plainText(): String =
      contents.contents.mapNotNull { content -> (content as? Content.Text)?.text }.joinToString("")

  private fun sanitizeTitle(raw: String): String {
    var title =
        raw.trim()
            .trim('"', '\'', '“', '”', '`')
            .substringBefore('\n')
            .trim()
            .trimEnd('.', '!', '?', ',', ';', ':')
            .trim()
    val words = title.split(Regex("\\s+")).filter { it.isNotEmpty() }
    title = words.take(8).joinToString(" ")
    return title
  }
}
