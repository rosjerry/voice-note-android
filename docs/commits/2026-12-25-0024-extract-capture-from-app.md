# Extract Capture from the screen

Date: 2026-12-25 00:24  
Scope: JS Capture module, `App.tsx`, Jest, README layout, and the React Native / testing Cursor rules. Native engines, TurboModules, ADRs, and `GLOSSARY.md` are unchanged.

This change implements candidate 1 from the 2026-12-23 architecture review (`architecture-review-20261223-231359.html`): deepen Note completion out of the screen. The review’s top recommendation was that product rules for turning a Capture into a Note lived in `App.tsx`, Jest never ran them, and the overlay Capture Button would need the same sequence.

## Change history this sits on

| Commit | What it left in place |
| --- | --- |
| `8ec2df4` Implement Voice Note Android app with on-device capture and inference | First working Capture → Speech Recognition → Title Generation path. `src/App.tsx` owned permission, start/stop, empty Capture, persist-on-Speech-Recognition-failure, Title only when Transcript is non-empty, and sequential inference. |
| `356d1f4` Replace gemma 270m model with gemma 1b | Title Generation weights changed. Fill-in order and screen ownership did not. |
| `d166b55` Generate cursor rules | Rules restated that `App.tsx` owns Capture → persist draft Note → Speech Recognition → Title Generation. |
| `e0dce59` docs(cursor): separate coding rules from ADRs | Dropped that App recipe from the rules. The screen still contained the recipe in code. |
| `684ae75` chore: add skills configuration and lockfile | Skills landed, including the architecture-review and grilling loop used to settle this design. |

Until this change, understanding how a Capture becomes a filled Note meant reading `onCapturePress`. `__tests__/App.test.tsx` only checked that the screen rendered. `__tests__/storage.test.ts` only checked Note id from the WAV path.

## What changed

### Added

| File | Role |
| --- | --- |
| [`src/capture/index.ts`](../../src/capture/index.ts) | Plain JS Capture module. `startCapture` runs recording through a saved Note. `stopCapture` ends a Capture that is still recording. Progress phases: capturing, preparing Speech Recognition, transcribing, preparing Title Generation, titling. |
| [`__tests__/capture.test.ts`](../../__tests__/capture.test.ts) | Tests at the `src/capture` seam, with native adapters mocked: empty Capture, fill-in and persist order, Speech Recognition failure, empty Transcript, Title Generation failure, stop during recording, stop ignored after recording, second start while recording, second start while titling, save failure. |

`startCapture` returns `null` when no Note is created. Otherwise it returns the saved Note plus Speech Recognition or Title Generation error text when those fail. A second start throws `A Capture is already running` for the whole creation, from recording through Title Generation. Persist loads Notes from `src/storage`, prepends the new Note, and saves. `notes.json` still lands on disk through the Capture TurboModule.

### Modified

| File | What changed |
| --- | --- |
| [`src/App.tsx`](../../src/App.tsx) | Screen requests `RECORD_AUDIO`, maps Capture phases to status copy, starts and stops through `src/capture`, prepends and expands a returned Note. It no longer calls Speech Recognition, Title Generation, `noteFromRecording`, or `saveNotes`. Title Generation failure is now visible. Save failure is reported as a save failure. |
| [`__tests__/App.test.tsx`](../../__tests__/App.test.tsx) | Render test mocks `src/capture` and `src/storage` instead of the three native folders. |
| [`README.md`](../../README.md) | Layout lists `src/capture`. `src/storage` is described as Note load/save, not a placeholder. |
| [`.cursor/rules/react-native.mdc`](../../.cursor/rules/react-native.mdc) | Screens must start and stop Capture through `src/capture`. Screens do not run Speech Recognition or Title Generation. |
| [`.cursor/rules/testing.mdc`](../../.cursor/rules/testing.mdc) | App tests mock `src/capture` and `src/storage`. Capture and storage tests still mock the native adapters. |

## Why it changed

The architecture review found `App.tsx` shallow as a product module: the interface a reader had to learn was the whole Capture sequence. Empty Capture, persist-on-failure, Title Generation only after a non-empty Transcript, and transcribe-then-title order were caller knowledge on the screen. Jest mocked `startCapture` to `''`, so the pipeline never ran. Overlay Capture Button is still later, but it would have duplicated that sequence.

The grilling loop settled the deepened shape before code moved:

- Extract now. Jest is a second consumer of the Capture interface; overlay Capture Button can call the same module later.
- Keep the sequence in JS. Engines and TurboModules stay native.
- The module owns Capture through a saved Note. The screen keeps permission, the Capture Button, and status copy.
- Keep the four Note outcomes: empty Capture creates nothing; Speech Recognition failure still saves the Recording; empty Transcript skips Title Generation; Title Generation failure still saves the Transcript.
- Silence is the usual Capture end. Tap-to-stop is the override. Stop is ignored once recording has ended.
- Persist after fill-in, by loading from `src/storage` rather than from React state.
- Title Generation failure stays a saved Note with empty Title, and is now surfaced.
- No second Capture while recording, transcribing, titling, or any other creation step.

Sequential inference is unchanged: transcribe, unload Whisper, then generate the Title. Native load/unload stays in whisper.cpp JNI and LiteRT-LM.

## Expected benefits

- Locality: Capture rules live in `src/capture`, not in the screen.
- Leverage: overlay Capture Button can reuse the same start/stop/fill-in path.
- Tests hit Capture behavior through the module interface. Twelve Jest tests pass, including the previous render and Note-id checks.
- The screen no longer persists from a possibly stale `notes` array.

## Out of scope

- Overlay Capture Button (`SYSTEM_ALERT_WINDOW`).
- Moving `notes.json` off the Capture TurboModule (review candidate 2). JS still saves through `src/storage`; the file write remains `CaptureModule`.
- Folding `prepare()` into `transcribe` / `generateTitle` (review candidate 3).
- Bundled-model catalog and Recording WAV contract (candidates 4 and 5).
- Native engines, ADRs, and glossary terms.

## Verification

```
npm test
npx tsc --noEmit
npx eslint src/capture/index.ts src/App.tsx __tests__/capture.test.ts __tests__/App.test.tsx
```

Jest: 3 suites, 12 tests, all passing.

## Suggested commit

```
refactor(capture): move Note fill-in out of App.tsx

Put Capture through a saved Note in src/capture so the screen
only handles permission, status, and the Note list. Jest can
now assert empty Capture, sequential fill-in, and persist rules.
```
