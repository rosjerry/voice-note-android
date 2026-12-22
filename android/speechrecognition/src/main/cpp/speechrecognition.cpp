#include <android/log.h>
#include <jni.h>

#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <exception>
#include <string>
#include <thread>
#include <vector>

#include "whisper.h"

#define LOG_TAG "VoiceNoteWhisper"
#define LOGI(...) __android_log_print(ANDROID_LOG_INFO, LOG_TAG, __VA_ARGS__)
#define LOGE(...) __android_log_print(ANDROID_LOG_ERROR, LOG_TAG, __VA_ARGS__)

static void throwJava(JNIEnv *env, const char *message) {
  jclass cls = env->FindClass("java/lang/IllegalStateException");
  if (cls != nullptr) {
    env->ThrowNew(cls, message);
  }
}

static std::string jstringToUtf8(JNIEnv *env, jstring value) {
  const char *chars = env->GetStringUTFChars(value, nullptr);
  if (chars == nullptr) {
    return {};
  }
  std::string copy(chars);
  env->ReleaseStringUTFChars(value, chars);
  return copy;
}

static uint32_t read_u32_le(const unsigned char *p) {
  return (uint32_t)p[0] | ((uint32_t)p[1] << 8) | ((uint32_t)p[2] << 16) | ((uint32_t)p[3] << 24);
}

static uint16_t read_u16_le(const unsigned char *p) {
  return (uint16_t)p[0] | ((uint16_t)p[1] << 8);
}

static bool load_wav16(const char *path, std::vector<float> &pcm) {
  FILE *file = fopen(path, "rb");
  if (file == nullptr) {
    return false;
  }

  unsigned char header[12];
  if (fread(header, 1, 12, file) != 12 || memcmp(header, "RIFF", 4) != 0 ||
      memcmp(header + 8, "WAVE", 4) != 0) {
    fclose(file);
    return false;
  }

  int channels = 1;
  int bits = 16;
  bool haveFmt = false;
  std::vector<unsigned char> data;

  while (true) {
    unsigned char chunk[8];
    if (fread(chunk, 1, 8, file) != 8) {
      break;
    }
    uint32_t size = read_u32_le(chunk + 4);
    if (memcmp(chunk, "fmt ", 4) == 0) {
      std::vector<unsigned char> fmt(size);
      if (fread(fmt.data(), 1, size, file) != size) {
        fclose(file);
        return false;
      }
      if (size >= 16) {
        channels = read_u16_le(fmt.data() + 2);
        bits = read_u16_le(fmt.data() + 14);
      }
      haveFmt = true;
    } else if (memcmp(chunk, "data", 4) == 0) {
      data.resize(size);
      if (fread(data.data(), 1, size, file) != size) {
        fclose(file);
        return false;
      }
      break;
    } else {
      if (fseek(file, size, SEEK_CUR) != 0) {
        fclose(file);
        return false;
      }
    }
    if (size % 2 == 1) {
      fseek(file, 1, SEEK_CUR);
    }
  }
  fclose(file);

  if (!haveFmt || bits != 16 || channels < 1 || data.size() < 2) {
    return false;
  }

  const int sampleWidth = 2 * channels;
  const size_t nFrames = data.size() / sampleWidth;
  pcm.resize(nFrames);
  for (size_t i = 0; i < nFrames; ++i) {
    const unsigned char *frame = data.data() + i * sampleWidth;
    int sum = 0;
    for (int c = 0; c < channels; ++c) {
      int16_t sample = (int16_t)(frame[c * 2] | (frame[c * 2 + 1] << 8));
      sum += sample;
    }
    pcm[i] = (sum / (float)channels) / 32768.0f;
  }
  return true;
}

extern "C" JNIEXPORT jstring JNICALL
Java_com_voicenote_speechrecognition_WhisperBridge_nativeVersion(JNIEnv *env, jclass) {
  return env->NewStringUTF(whisper_version());
}

static void progress_callback(whisper_context *, whisper_state *, int progress, void *) {
  LOGI("transcribe progress %d%%", progress);
}

extern "C" JNIEXPORT jstring JNICALL
Java_com_voicenote_speechrecognition_WhisperBridge_nativeTranscribe(JNIEnv *env, jclass,
                                                                   jstring modelPath,
                                                                   jstring wavPath) {
  try {
    const std::string model = jstringToUtf8(env, modelPath);
    const std::string wav = jstringToUtf8(env, wavPath);
    if (model.empty() || wav.empty()) {
      throwJava(env, "Missing Whisper model or Recording path");
      return nullptr;
    }

    std::vector<float> pcm;
    if (!load_wav16(wav.c_str(), pcm)) {
      throwJava(env, "Could not read Recording as 16-bit WAV");
      return nullptr;
    }
    LOGI("loaded wav frames=%zu model=%s", pcm.size(), model.c_str());

    whisper_context_params cparams = whisper_context_default_params();
    cparams.use_gpu = false;
    LOGI("loading whisper model");
    whisper_context *ctx = whisper_init_from_file_with_params(model.c_str(), cparams);
    if (ctx == nullptr) {
      throwJava(env, "Failed to load Whisper model");
      return nullptr;
    }

    whisper_full_params wparams = whisper_full_default_params(WHISPER_SAMPLING_GREEDY);
    unsigned int hardware = std::thread::hardware_concurrency();
    wparams.n_threads = std::max(1, std::min(4, hardware == 0 ? 4 : (int)hardware));
    wparams.translate = false;
    wparams.no_timestamps = true;
    wparams.print_progress = false;
    wparams.print_realtime = false;
    wparams.print_special = false;
    wparams.print_timestamps = false;
    wparams.language = "en";
    wparams.detect_language = false;
    wparams.progress_callback = progress_callback;

    LOGI("whisper_full start threads=%d", wparams.n_threads);
    const int rc = whisper_full(ctx, wparams, pcm.data(), (int)pcm.size());
    if (rc != 0) {
      whisper_free(ctx);
      throwJava(env, "Speech Recognition failed");
      return nullptr;
    }

    std::string text;
    const int n = whisper_full_n_segments(ctx);
    for (int i = 0; i < n; ++i) {
      const char *segment = whisper_full_get_segment_text(ctx, i);
      if (segment != nullptr) {
        text += segment;
      }
    }
    whisper_free(ctx);
    LOGI("whisper_full done segments=%d", n);

    size_t start = text.find_first_not_of(" \t\n\r");
    if (start == std::string::npos) {
      return env->NewStringUTF("");
    }
    size_t end = text.find_last_not_of(" \t\n\r");
    text = text.substr(start, end - start + 1);
    return env->NewStringUTF(text.c_str());
  } catch (const std::exception &ex) {
    LOGE("transcribe exception: %s", ex.what());
    throwJava(env, ex.what());
    return nullptr;
  } catch (...) {
    LOGE("transcribe unknown exception");
    throwJava(env, "Speech Recognition failed");
    return nullptr;
  }
}
