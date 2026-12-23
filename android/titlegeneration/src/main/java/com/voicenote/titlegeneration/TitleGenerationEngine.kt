package com.voicenote.titlegeneration

import com.google.ai.edge.litertlm.Backend
import com.google.ai.edge.litertlm.Content
import com.google.ai.edge.litertlm.Contents
import com.google.ai.edge.litertlm.ConversationConfig
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import com.google.ai.edge.litertlm.Message
import com.google.ai.edge.litertlm.SamplerConfig

object TitleGenerationEngine {
  fun engineConfigClassName(): String = EngineConfig::class.java.name

  fun generateTitle(modelPath: String, cacheDir: String, transcript: String): String {
    val cleanedTranscript = transcript.trim().replace(Regex("\\s+"), " ")
    if (cleanedTranscript.isEmpty()) {
      return ""
    }
    val clipped = cleanedTranscript.take(1_500)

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
                          "You name voice notes from a transcript. Output only a short English title in Title Case, 3 to 7 words. Capture the specific topic. No quotes, no labels, no punctuation at the end, no explanation. Never use generic names like Voice Note, Notes, Meeting, or Untitled."
                      ),
                  initialMessages =
                      listOf(
                          Message.user(
                              "Transcript:\nI need to buy milk, eggs, and bread on the way home and pick up the dry cleaning."
                          ),
                          Message.model("Grocery Run And Dry Cleaning"),
                          Message.user(
                              "Transcript:\nRemind me to call the dentist tomorrow morning about rescheduling Thursday."
                          ),
                          Message.model("Call Dentist To Reschedule"),
                      ),
                  samplerConfig = SamplerConfig(topK = 8, topP = 0.8, temperature = 0.2, seed = 0),
                  maxOutputToken = 24,
              )
          )
          .use { conversation ->
            val response = conversation.sendMessage("Transcript:\n$clipped")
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
            .replace(Regex("(?i)^\\s*(here'?s (a |the )?title:?|title:)\\s*"), "")
            .trim()
            .trim('"', '\'', '“', '”', '`', '*')
            .substringBefore('\n')
            .trim()
            .trimEnd('.', '!', '?', ',', ';', ':')
            .trim()
    val words = title.split(Regex("\\s+")).filter { it.isNotEmpty() }
    title = words.take(8).joinToString(" ")
    val generic = setOf("voice note", "voice notes", "untitled", "notes", "note", "meeting")
    if (title.isBlank() || generic.contains(title.lowercase())) {
      return ""
    }
    return title
  }
}
