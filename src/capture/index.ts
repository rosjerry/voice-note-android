import {
  startCapture as startNativeCapture,
  stopCapture as stopNativeCapture,
} from '../native/capture';
import {
  prepareSpeechRecognition,
  transcribe,
} from '../native/speechRecognition';
import {
  generateTitle,
  prepareTitleGeneration,
} from '../native/titleGeneration';
import {loadNotes, noteFromRecording, saveNotes} from '../storage';
import type {Note} from '../domain/note';

export type CapturePhase =
  | 'capturing'
  | 'preparingSpeechRecognition'
  | 'transcribing'
  | 'preparingTitleGeneration'
  | 'titling';

export type CaptureResult = {
  note: Note;
  speechRecognitionError?: string;
  titleGenerationError?: string;
};

export type CaptureProgress = (phase: CapturePhase) => void;

let busy = false;
let recording = false;

export async function startCapture(
  onProgress?: CaptureProgress,
): Promise<CaptureResult | null> {
  if (busy) {
    throw new Error('A Capture is already running');
  }
  busy = true;
  try {
    onProgress?.('capturing');
    recording = true;
    let recordingPath = '';
    try {
      recordingPath = await startNativeCapture();
    } finally {
      recording = false;
    }

    if (!recordingPath) {
      return null;
    }

    const note = noteFromRecording(recordingPath);
    onProgress?.('preparingSpeechRecognition');
    try {
      await prepareSpeechRecognition();
      onProgress?.('transcribing');
      note.transcript = await transcribe(recordingPath);
    } catch (error) {
      await persistNote(note);
      return {
        note,
        speechRecognitionError: errorMessage(
          error,
          'Speech Recognition failed.',
        ),
      };
    }

    if (note.transcript.trim()) {
      onProgress?.('preparingTitleGeneration');
      try {
        await prepareTitleGeneration();
        onProgress?.('titling');
        note.title = await generateTitle(note.transcript);
      } catch (error) {
        note.title = '';
        await persistNote(note);
        return {
          note,
          titleGenerationError: errorMessage(error, 'Title Generation failed.'),
        };
      }
    }

    await persistNote(note);
    return {note};
  } finally {
    busy = false;
    recording = false;
  }
}

export async function stopCapture(): Promise<void> {
  if (!recording) {
    return;
  }
  await stopNativeCapture();
}

async function persistNote(note: Note): Promise<void> {
  const notes = await loadNotes();
  await saveNotes([note, ...notes]);
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
