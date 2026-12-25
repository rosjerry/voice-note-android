# Revise Cursor rules to coding standards

Date: 2026-12-24 16:00  
Scope: `.cursor/rules/` only (plus this note). No application source, ADRs, or skills.

This change revises the Cursor rules added in `d166b55` (`Generate cursor rules`). The working tree at the time of writing contained only that revision: four rule files deleted, `react-native.mdc` rewritten, and six new rule files untracked.

## What changed

The previous always-on and glob-scoped rules restated product constraints, engine filenames, and Capture → Speech Recognition → Title Generation flow. Those facts already live in [GLOSSARY.md](../../GLOSSARY.md) and [docs/adr/](../adr/). The new set defines **how** to write code: control flow, types, errors, threading, tests, and security. Architectural choices are referenced, not copied.

### Removed

| File | Why it was removed |
| --- | --- |
| [.cursor/rules/project.mdc](../../.cursor/rules/project.mdc) | Always-apply dump of glossary table, layout, model names, SDK/NDK versions, and sequential inference. Duplicated [GLOSSARY.md](../../GLOSSARY.md) and ADRs. |
| [.cursor/rules/android-native.mdc](../../.cursor/rules/android-native.mdc) | Listed Whisper/Gemma files, title-prompt policy, WAV rates, and overlay permissions instead of Kotlin seams. |
| [.cursor/rules/whisper-jni.mdc](../../.cursor/rules/whisper-jni.mdc) | Restated English-only CPU Whisper, FetchContent tag `v1.9.6`, and `whisper_full` policy already in [docs/adr/0001-english-only-whisper.md](../adr/0001-english-only-whisper.md) and `android/speechrecognition/src/main/cpp/CMakeLists.txt`. |
| [.cursor/rules/jest.mdc](../../.cursor/rules/jest.mdc) | Replaced by [testing.mdc](../../.cursor/rules/testing.mdc) under a clearer name. Mock-before-import guidance was kept and tightened. |

### Modified

| File | What changed |
| --- | --- |
| [.cursor/rules/react-native.mdc](../../.cursor/rules/react-native.mdc) | Dropped the App.tsx product recipe (permission, empty Capture, failed transcription, Title only when Transcript is non-empty). Kept function components, RN primitives, Safe Area, and TurboModule `NativeX.ts` + `index.ts` wrappers. Globs narrowed to `**/*.tsx` and `src/native/**/*.ts`. TypeScript/Prettier moved to [typescript.mdc](../../.cursor/rules/typescript.mdc). iOS `Platform` ban now points at [docs/adr/0003-android-only.md](../adr/0003-android-only.md). |

### Added

| File | Activation | What it requires |
| --- | --- | --- |
| [.cursor/rules/core.mdc](../../.cursor/rules/core.mdc) | `alwaysApply` | Early returns, no `else` after `return`/`throw`, no swallowed errors, no unrelated refactors, no abstraction before a second call site, comments only for non-obvious constraints, colocate work with the existing seam. Points at glossary and `docs/adr/`. |
| [.cursor/rules/security.mdc](../../.cursor/rules/security.mdc) | `alwaysApply` | No tokens/weights in git, no user-content logs, no runtime network for notes, `allowBackup` false, request `RECORD_AUDIO` at the call site, reject TurboModule failures instead of resolving `null`. |
| [.cursor/rules/typescript.mdc](../../.cursor/rules/typescript.mdc) | `**/*.ts`, `**/*.tsx`, `**/*.mjs`, `**/*.js` | `type` vs `interface`, `import type`, type guards on JSON, explicit exported types, no `any`, Prettier/`@react-native` ESLint. |
| [.cursor/rules/kotlin.mdc](../../.cursor/rules/kotlin.mdc) | `**/*.kt`, `**/*.kts`, `**/*.gradle`, `**/AndroidManifest.xml` | `Native*Spec` + `BaseReactPackage`, stable reject codes, `InferenceExecutor` vs Capture executor (`stop()` must not queue behind `start()`), `BundledModels.ensure` tmp+rename, close LiteRT-LM only if initialized. Sequential load/unload **references** [docs/adr/0004-gemma-1b-int4.md](../adr/0004-gemma-1b-int4.md). |
| [.cursor/rules/jni.mdc](../../.cursor/rules/jni.mdc) | `**/*.cpp`, `**/*.h`, `**/*.hpp`, `**/*.c`, `**/CMakeLists.txt` | Catch C++ exceptions in JNI, `whisper_free` on all success-init paths, `-O3 -DNDEBUG` in Debug, log sizes not PCM/Transcript. Engine policy **references** [docs/adr/0001-english-only-whisper.md](../adr/0001-english-only-whisper.md). |
| [.cursor/rules/testing.mdc](../../.cursor/rules/testing.mdc) | `__tests__/`, `*.test.ts(x)`, `jest.config.js` | Mock native wrappers **before** importing `App` or `src/storage`. No Whisper/LiteRT/mic in Jest. Glossary names in test titles. |

No database or HTTP-API rule files were added; this repository has neither surface.

## Why it changed

The first Cursor rules commit mixed three jobs in one always-on prompt: product glossary, architectural decisions, and a few coding hints. Agents then consumed duplicated ADR text on every turn and could treat a rule as a second source of truth that drifts from [docs/adr/](../adr/).

The intended split is:

- **ADRs** (`docs/adr/`): what was decided and why (English-only Whisper, Android-only tree, Gemma 3 1B int4).
- **Skills** (user/agent skill files, not this repo): how to run a task (grill, TDD, diagnose).
- **Cursor rules** (`.cursor/rules/`): how to write the next patch (early returns, type guards, executor threading, JNI exception handling).

Rules now use **Must** / **Must not** / **Should** and include short bad/good examples where that clarifies the behavior.

## Expected benefits

- Less duplicated context: always-apply files no longer paste the glossary table or model filenames.
- Clearer agent guidance: glob-scoped rules fire on the files being edited.
- More consistent quality: explicit types at public JS boundaries, no hanging Promises, no `-O0` ggml.
- Better maintainability: engine or model changes stay in ADRs; coding rules keep pointing at those files.
- No conflicting instructions: sequential inference and English-only Whisper are not redefined in rules.

## Out of scope

Application code, [docs/adr/](../adr/), [GLOSSARY.md](../../GLOSSARY.md), and skills were not modified.

## Suggested commit

```
docs(cursor): separate coding rules from ADRs

Replace architecture-copying Cursor rules with glob-scoped coding
standards. ADRs remain the source of truth for engine and platform
decisions; rules now cover how to implement against them.
```
