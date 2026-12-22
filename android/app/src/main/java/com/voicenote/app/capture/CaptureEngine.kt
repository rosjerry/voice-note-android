package com.voicenote.app.capture

import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean
import kotlin.math.sqrt

object CaptureEngine {
  private const val SAMPLE_RATE = 16_000
  private const val SPEECH_RMS = 0.018
  private const val SILENCE_MS = 1_500
  private const val MIN_SPEECH_MS = 400
  private const val MAX_MS = 90_000

  private val running = AtomicBoolean(false)
  private val stopRequested = AtomicBoolean(false)

  fun requestStop() {
    stopRequested.set(true)
  }

  fun start(outputDir: File): String {
    if (!running.compareAndSet(false, true)) {
      throw IllegalStateException("A Capture is already running")
    }
    stopRequested.set(false)
    try {
      return record(outputDir)
    } finally {
      running.set(false)
    }
  }

  private fun record(outputDir: File): String {
    outputDir.mkdirs()
    val minBuffer =
        AudioRecord.getMinBufferSize(
            SAMPLE_RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
        )
    if (minBuffer <= 0) {
      throw IllegalStateException("Microphone is not available")
    }
    val recorder =
        AudioRecord(
            MediaRecorder.AudioSource.MIC,
            SAMPLE_RATE,
            AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT,
            minBuffer * 2,
        )
    if (recorder.state != AudioRecord.STATE_INITIALIZED) {
      recorder.release()
      throw IllegalStateException("Could not open the microphone")
    }

    val pcm = ByteArrayOutputStream()
    val samples = ShortArray(minBuffer)
    var heardSpeech = false
    var speechMs = 0
    var silentMs = 0
    val startedAt = System.currentTimeMillis()

    try {
      recorder.startRecording()
      while (!stopRequested.get() && System.currentTimeMillis() - startedAt < MAX_MS) {
        val n = recorder.read(samples, 0, samples.size)
        if (n <= 0) {
          continue
        }
        val frame = ByteBuffer.allocate(n * 2).order(ByteOrder.LITTLE_ENDIAN)
        for (i in 0 until n) {
          frame.putShort(samples[i])
        }
        pcm.write(frame.array())
        val frameMs = n * 1000 / SAMPLE_RATE
        if (rms(samples, n) >= SPEECH_RMS) {
          heardSpeech = true
          speechMs += frameMs
          silentMs = 0
        } else if (heardSpeech) {
          silentMs += frameMs
          if (silentMs >= SILENCE_MS) {
            break
          }
        }
      }
    } finally {
      try {
        recorder.stop()
      } catch (_: Throwable) {
        // Already stopped or never started.
      }
      recorder.release()
    }

    if (!heardSpeech || speechMs < MIN_SPEECH_MS) {
      return ""
    }

    val file = File(outputDir, "${UUID.randomUUID()}.wav")
    file.writeBytes(pcmToWav(pcm.toByteArray()))
    return file.absolutePath
  }

  private fun rms(samples: ShortArray, n: Int): Double {
    var sum = 0.0
    for (i in 0 until n) {
      val s = samples[i] / 32768.0
      sum += s * s
    }
    return sqrt(sum / n)
  }

  private fun pcmToWav(pcm: ByteArray): ByteArray {
    val header = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN)
    val byteRate = SAMPLE_RATE * 2
    header.put("RIFF".toByteArray(Charsets.US_ASCII))
    header.putInt(36 + pcm.size)
    header.put("WAVE".toByteArray(Charsets.US_ASCII))
    header.put("fmt ".toByteArray(Charsets.US_ASCII))
    header.putInt(16)
    header.putShort(1)
    header.putShort(1)
    header.putInt(SAMPLE_RATE)
    header.putInt(byteRate)
    header.putShort(2)
    header.putShort(16)
    header.put("data".toByteArray(Charsets.US_ASCII))
    header.putInt(pcm.size)
    return header.array() + pcm
  }
}
