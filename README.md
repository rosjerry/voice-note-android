# Voice Note

Android-first, fully offline voice notes. Tap the Capture Button, speak, and stop on silence (or tap again). That creates a Note. Speech Recognition (Whisper Base English) writes the Transcript, then Title Generation (Gemma 3 1B Instruct) names it. Nothing leaves the device.

See [GLOSSARY.md](./GLOSSARY.md) for product language.

## Requirements

- Node.js 22.11 or newer
- npm
- JDK 17 (`JAVA_HOME` pointing at a JDK 17 install)
- Android SDK with:
  - `platforms/android-37.0` (compile/target SDK 37)
  - `build-tools/37.0.0`
  - `ndk/28.2.13676358`
  - `cmake/3.22.1`
  - `platform-tools`
- `ANDROID_HOME` (or `android/local.properties` `sdk.dir`)

This machine was bootstrapped with a portable JDK under `%USERPROFILE%\.jdks\jdk-17.0.21.1+2` and the SDK under `%LOCALAPPDATA%\Android\Sdk`. Point `JAVA_HOME` and `ANDROID_HOME` at those if you use the same layout.

## Setup

```bash
npm install
```

Create `android/local.properties` if it is missing:

```
sdk.dir=C:\\Users\\<you>\\AppData\\Local\\Android\\Sdk
```

### Models

`assembleDebug` **fails** unless both model files exist in `models/`. They are copied into the APK as assets.

```bash
# Whisper Base English (public)
npm run download:whisper

# Gemma 3 1B Instruct int4 (Hugging Face gated)
# 1. Open https://huggingface.co/litert-community/Gemma3-1B-IT and accept the Gemma license
# 2. Create a read token at https://huggingface.co/settings/tokens
set HF_TOKEN=hf_...
npm run download:gemma

# or both
npm run download:models
```

Scripts are idempotent: they skip a file that is already present and matches the expected size / SHA-256. Pass `--force` to download again.

### Run

The debug APK embeds the JS bundle so you can sideload it without Metro.

```bash
cd android
gradlew.bat assembleDebug
adb install app\build\outputs\apk\debug\app-debug.apk
```

Or, with a USB-connected device and Metro:

```bash
npx react-native start
npx react-native run-android
```

There is no iOS project. Community CLI always emits `ios/`; it is deleted after init. Throw it away again if an upgrade recreates it.

## Layout

```
src/domain                  Note / Capture types
src/capture                 Capture through a saved Note
src/native/capture          Capture TurboModule wrappers
src/native/notes            Notes TurboModule wrappers
src/native/speechRecognition
src/native/titleGeneration
src/storage                 Note load / save
android/speechrecognition   whisper.cpp via CMake FetchContent (v1.9.6)
android/titlegeneration     LiteRT-LM Maven (litertlm-android:0.21.0)
android/app                 TurboModule bindings
models/                     gitignored weights
scripts/download-models.mjs
```

Inference is sequential: transcribe, unload Whisper, generate title. The first Capture copies the bundled models into app storage (about 730 MB) and can take a while. Overlay Capture Button (`SYSTEM_ALERT_WINDOW`) is still later.

## Unresolved compatibility

- **Gemma 3 1B IT int4** (`gemma3-1b-it-int4.litertlm`, ~584 MB) is the CPU Title Generation file. SoC-locked NPU / Tensor builds are not used. Peak RAM after Whisper unloads is around 1 GB.
- **Gemma weights are gated.** A Hugging Face account must accept the license on [litert-community/Gemma3-1B-IT](https://huggingface.co/litert-community/Gemma3-1B-IT) (same account as `HF_TOKEN`) before file download works. Metadata APIs can return 200 while `/resolve/` still returns 403. `assembleDebug` will refuse to run until `models/gemma3-1b-it-int4.litertlm` exists.
- **whisper.cpp is cloned at Gradle configure/build time** (`FetchContent`, tag `v1.9.6`). The first native build needs Git and network, and compiles ggml for `arm64-v8a` and `x86_64` only.
- **Overlay Capture Button is not in the live manifest.** In-app Capture Button and `RECORD_AUDIO` are implemented; `SYSTEM_ALERT_WINDOW` is still later.
- **React Native 0.89.1 is New Architecture only.** Native surfaces are TurboModules + Codegen.

## Decisions

- [English-only Whisper Base](docs/adr/0001-english-only-whisper.md)
- [Gemma 3 270M q8](docs/adr/0002-gemma-270m-q8.md) (superseded)
- [Gemma 3 1B IT int4](docs/adr/0004-gemma-1b-int4.md)
- [Android-only tree](docs/adr/0003-android-only.md)
