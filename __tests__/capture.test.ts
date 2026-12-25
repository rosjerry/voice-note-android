jest.mock('../src/native/capture', () => ({
  startCapture: jest.fn(async () => ''),
  stopCapture: jest.fn(async () => 'ok'),
}));

jest.mock('../src/native/notes', () => ({
  loadNotesJson: jest.fn(async () => '[]'),
  saveNotesJson: jest.fn(async () => 'ok'),
}));

jest.mock('../src/native/speechRecognition', () => ({
  prepareSpeechRecognition: jest.fn(async () => ''),
  transcribe: jest.fn(async () => ''),
}));

jest.mock('../src/native/titleGeneration', () => ({
  prepareTitleGeneration: jest.fn(async () => ''),
  generateTitle: jest.fn(async () => ''),
}));

import {
  startCapture as startNativeCapture,
  stopCapture as stopNativeCapture,
} from '../src/native/capture';
import {loadNotesJson, saveNotesJson} from '../src/native/notes';
import {
  prepareSpeechRecognition,
  transcribe,
} from '../src/native/speechRecognition';
import {
  generateTitle,
  prepareTitleGeneration,
} from '../src/native/titleGeneration';
import {startCapture, stopCapture} from '../src/capture';
import type {Note} from '../src/domain/note';

const recordingPath =
  '/data/user/0/com.voicenote.app/files/recordings/note-1.wav';

const existingNote: Note = {
  id: 'older',
  recordingPath: '/data/user/0/com.voicenote.app/files/recordings/older.wav',
  transcript: 'Earlier words.',
  title: 'Earlier Note',
  createdAt: 1,
};

function savedNotes(): Note[] {
  const calls = (saveNotesJson as jest.Mock).mock.calls;
  const last = calls[calls.length - 1]?.[0];
  return last ? (JSON.parse(last) as Note[]) : [];
}

async function waitFor(predicate: () => boolean): Promise<void> {
  for (let i = 0; i < 50; i += 1) {
    if (predicate()) {
      return;
    }
    await Promise.resolve();
  }
  throw new Error('Timed out waiting for Capture progress');
}

beforeEach(() => {
  jest.clearAllMocks();
  (startNativeCapture as jest.Mock).mockResolvedValue(recordingPath);
  (stopNativeCapture as jest.Mock).mockResolvedValue('ok');
  (loadNotesJson as jest.Mock).mockResolvedValue(JSON.stringify([existingNote]));
  (saveNotesJson as jest.Mock).mockResolvedValue('ok');
  (prepareSpeechRecognition as jest.Mock).mockResolvedValue('');
  (transcribe as jest.Mock).mockResolvedValue('Buy milk and eggs.');
  (prepareTitleGeneration as jest.Mock).mockResolvedValue('');
  (generateTitle as jest.Mock).mockResolvedValue('Grocery List');
});

test('empty Capture creates no Note', async () => {
  (startNativeCapture as jest.Mock).mockResolvedValue('');

  await expect(startCapture()).resolves.toBeNull();
  expect(transcribe).not.toHaveBeenCalled();
  expect(saveNotesJson).not.toHaveBeenCalled();
});

test('successful Capture fills Transcript and Title, then saves the Note', async () => {
  const phases: string[] = [];
  const result = await startCapture(phase => {
    phases.push(phase);
  });

  expect(phases).toEqual([
    'capturing',
    'preparingSpeechRecognition',
    'transcribing',
    'preparingTitleGeneration',
    'titling',
  ]);
  expect(prepareSpeechRecognition).toHaveBeenCalledTimes(1);
  expect(transcribe).toHaveBeenCalledWith(recordingPath);
  expect(prepareTitleGeneration).toHaveBeenCalledTimes(1);
  expect(generateTitle).toHaveBeenCalledWith('Buy milk and eggs.');
  expect(result?.note.transcript).toBe('Buy milk and eggs.');
  expect(result?.note.title).toBe('Grocery List');
  expect(result?.speechRecognitionError).toBeUndefined();
  expect(result?.titleGenerationError).toBeUndefined();
  expect(savedNotes()[0]?.id).toBe('note-1');
  expect(savedNotes()[1]?.id).toBe('older');
});

test('Speech Recognition failure still saves the Recording with an empty Transcript', async () => {
  (transcribe as jest.Mock).mockRejectedValue(new Error('Whisper failed'));

  const result = await startCapture();

  expect(generateTitle).not.toHaveBeenCalled();
  expect(result?.note.transcript).toBe('');
  expect(result?.note.title).toBe('');
  expect(result?.speechRecognitionError).toBe('Whisper failed');
  expect(savedNotes()[0]?.recordingPath).toBe(recordingPath);
});

test('empty Transcript skips Title Generation and still saves the Note', async () => {
  (transcribe as jest.Mock).mockResolvedValue('   ');

  const result = await startCapture();

  expect(prepareTitleGeneration).not.toHaveBeenCalled();
  expect(generateTitle).not.toHaveBeenCalled();
  expect(result?.note.transcript).toBe('   ');
  expect(savedNotes()[0]?.id).toBe('note-1');
});

test('Title Generation failure still saves the Note with the Transcript', async () => {
  (generateTitle as jest.Mock).mockRejectedValue(new Error('Gemma failed'));

  const result = await startCapture();

  expect(result?.note.transcript).toBe('Buy milk and eggs.');
  expect(result?.note.title).toBe('');
  expect(result?.titleGenerationError).toBe('Gemma failed');
  expect(savedNotes()[0]?.transcript).toBe('Buy milk and eggs.');
});

test('stop ends a Capture that is still recording', async () => {
  let finishRecording: (path: string) => void = () => {};
  (startNativeCapture as jest.Mock).mockImplementation(
    () =>
      new Promise<string>(resolve => {
        finishRecording = resolve;
      }),
  );

  const pending = startCapture();
  await waitFor(() => (startNativeCapture as jest.Mock).mock.calls.length > 0);
  await stopCapture();
  finishRecording('');
  await pending;

  expect(stopNativeCapture).toHaveBeenCalledTimes(1);
});

test('stop is ignored after recording ends', async () => {
  let finishTranscribe: (transcript: string) => void = () => {};
  (transcribe as jest.Mock).mockImplementation(
    () =>
      new Promise<string>(resolve => {
        finishTranscribe = resolve;
      }),
  );

  const pending = startCapture();
  await waitFor(() => (transcribe as jest.Mock).mock.calls.length > 0);
  await stopCapture();
  finishTranscribe('Buy milk and eggs.');
  await pending;

  expect(stopNativeCapture).not.toHaveBeenCalled();
});

test('second Capture throws while the previous Capture is still recording', async () => {
  let finishRecording: (path: string) => void = () => {};
  (startNativeCapture as jest.Mock).mockImplementation(
    () =>
      new Promise<string>(resolve => {
        finishRecording = resolve;
      }),
  );

  const pending = startCapture();
  await waitFor(() => (startNativeCapture as jest.Mock).mock.calls.length > 0);
  await expect(startCapture()).rejects.toThrow('A Capture is already running');
  finishRecording('');
  await pending;
});

test('second Capture throws while Title Generation is running', async () => {
  let finishTitle: (title: string) => void = () => {};
  (generateTitle as jest.Mock).mockImplementation(
    () =>
      new Promise<string>(resolve => {
        finishTitle = resolve;
      }),
  );

  const pending = startCapture();
  await waitFor(() => (generateTitle as jest.Mock).mock.calls.length > 0);
  await expect(startCapture()).rejects.toThrow('A Capture is already running');
  finishTitle('Grocery List');
  await pending;
});

test('save failure rejects the Capture', async () => {
  (saveNotesJson as jest.Mock).mockRejectedValue(new Error('disk full'));

  await expect(startCapture()).rejects.toThrow('disk full');
});
