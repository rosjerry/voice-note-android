# Move Note persistence off the Capture TurboModule

Date: 2026-12-25 16:39  
Scope: Notes TurboModule, `src/storage`, Capture Spec without Note I/O, Jest, README layout, and the testing / Kotlin Cursor rules. `src/capture` fill-in rules, `App.tsx` Capture flow, engines, ADRs, and `GLOSSARY.md` are unchanged.

This change implements candidate 1 from the 2026-12-25 architecture review (`architecture-review-20261225-134547.html`): put Note persistence on its own seam. That review treated the earlier Capture extraction as done and named leftover leakage: `notes.json` still wrote through the Capture TurboModule, so `src/storage` stayed shallow.

Commit notes in this folder now use `yyyy-mm-dd-HHMM-` so two notes on the same day do not share a prefix.

## Change history this sits on

| Commit | What it left in place |
| --- | --- |
| `8ec2df4` Implement Voice Note Android app with on-device capture and inference | Capture TurboModule owned recording **and** `filesDir/notes.json`. `src/storage` parsed JSON and called Capture for I/O. |
| `f5f027d` refactor(capture): move Note fill-in out of App.tsx | `src/capture` owned Capture through a saved Note and persisted through `src/storage`. Disk write still went through Capture. See [2026-12-25-0024-extract-capture-from-app.md](2026-12-25-0024-extract-capture-from-app.md). |

Until this change, a caller of Capture also had to know `loadNotes` / `saveNotes`. Storage tests only checked Note id from the WAV path.

## What changed

### Added

| File | Role |
| --- | --- |
| [`src/native/notes/NativeNotes.ts`](../../src/native/notes/NativeNotes.ts) | Codegen Spec for Notes: `loadNotes`, `saveNotes`. |
| [`src/native/notes/index.ts`](../../src/native/notes/index.ts) | `loadNotesJson` / `saveNotesJson` wrappers. |
| [`NotesModule.kt`](../../android/app/src/main/java/com/voicenote/app/notes/NotesModule.kt) | Reads `filesDir/notes.json`. Writes `notes.json.tmp`, then renames. Missing file resolves `"[]"`. Rejects `E_NOTES`. |
| [`NotesPackage.kt`](../../android/app/src/main/java/com/voicenote/app/notes/NotesPackage.kt) | Registers the Notes TurboModule. |

### Modified

| File | What changed |
| --- | --- |
| [`src/storage/index.ts`](../../src/storage/index.ts) | Imports JSON I/O from `src/native/notes`. Public `loadNotes` / `saveNotes` / `noteFromRecording` stay the same. |
| [`NativeCapture.ts`](../../src/native/capture/NativeCapture.ts) / [`index.ts`](../../src/native/capture/index.ts) | Capture Spec keeps `start` and `stop` only. |
| [`CaptureModule.kt`](../../android/app/src/main/java/com/voicenote/app/capture/CaptureModule.kt) | Recording only. No `notes.json` methods. |
| [`MainApplication.kt`](../../android/app/src/main/java/com/voicenote/app/MainApplication.kt) | Registers `NotesPackage`. |
| [`__tests__/storage.test.ts`](../../__tests__/storage.test.ts) | Mocks `src/native/notes`. Adds load of saved Notes, corrupt JSON → `[]`, and save. |
| [`__tests__/capture.test.ts`](../../__tests__/capture.test.ts) | Mocks `src/native/notes` for persist. Capture mock is start/stop only. |
| [`README.md`](../../README.md) | Layout lists `src/native/notes`. |
| [`.cursor/rules/testing.mdc`](../../.cursor/rules/testing.mdc) | Capture tests mock notes adapter. Storage tests mock `src/native/notes`. |
| [`.cursor/rules/kotlin.mdc`](../../.cursor/rules/kotlin.mdc) | Notes I/O stays off the Capture executor. Atomic tmp+rename for `notes.json`. |

`src/capture/index.ts` and `src/App.tsx` were not rewritten. Capture still loads Notes from storage, prepends, and saves.

## Why it changed

The 2026-12-23 review listed this as candidate 2. After Capture moved into `src/capture`, the 2026-12-25 review made it the top remaining candidate: Note bytes still rode on the Capture TurboModule, two JS callers (`App.tsx` and `src/capture`) shared a thin store, and the Capture interface mixed Recording with persistence.

The grilling loop settled:

- Do not overlay the previous Capture candidate. Fill-in, persist-after-fill-in, and the four Note outcomes stay in `src/capture`.
- Deepen `src/storage`. Do not invent a second JS persist module.
- New Notes TurboModule. Capture keeps `start` and `stop`.
- Same `notes.json` path and Note fields.
- Keep load outcomes: missing/empty/corrupt JSON → `[]` in storage; native failures reject `E_NOTES`.
- Native Notes stays a JSON file adapter. Storage still parses and validates.
- Atomic write, with copy-then-delete if rename fails.
- Notes I/O stays off the Capture executor.

## Expected benefits

- Locality: Note file I/O lives in the Notes module.
- Capture interface shrinks to Recording.
- Storage tests cover load, corrupt JSON, and save, not only Note id.
- `src/capture` no longer depends on the Capture TurboModule for Notes.

## Out of scope

- Overlay Capture Button.
- Splitting the two `startCapture` names (review candidate 2).
- Folding `prepare()` into Speech Recognition and Title Generation.
- Bundled-model catalog and Recording WAV contract.
- Engines, ADRs, and glossary terms.

## Verification

```
npm test
npx tsc --noEmit
npx eslint src/storage/index.ts src/native/notes/index.ts src/native/notes/NativeNotes.ts src/native/capture/index.ts src/native/capture/NativeCapture.ts __tests__/storage.test.ts __tests__/capture.test.ts
cd android && ./gradlew :app:compileDebugKotlin
```

Jest: 3 suites, 15 tests, all passing. Debug Kotlin compile succeeded, including Codegen for `NativeNotesSpec` and the trimmed `NativeCaptureSpec`.

## Suggested commit

```
refactor(notes): move notes.json off the Capture TurboModule

Give Note persistence its own Notes adapter so Capture only
records. Storage keeps the same load/save interface for
src/capture and the screen.
```
