jest.mock('../src/native/capture', () => ({
  loadNotesJson: jest.fn(async () => '[]'),
  saveNotesJson: jest.fn(async () => 'ok'),
  startCapture: jest.fn(async () => ''),
  stopCapture: jest.fn(async () => 'ok'),
}));

import {noteFromRecording} from '../src/storage';

test('noteFromRecording uses the WAV filename as the Note id', () => {
  const note = noteFromRecording('/data/user/0/com.voicenote.app/files/recordings/abc-123.wav');
  expect(note.id).toBe('abc-123');
  expect(note.transcript).toBe('');
  expect(note.title).toBe('');
  expect(note.recordingPath).toContain('abc-123.wav');
});
