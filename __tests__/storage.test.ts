jest.mock('../src/native/notes', () => ({
  loadNotesJson: jest.fn(async () => '[]'),
  saveNotesJson: jest.fn(async () => 'ok'),
}));

import {loadNotesJson, saveNotesJson} from '../src/native/notes';
import {loadNotes, noteFromRecording, saveNotes} from '../src/storage';
import type {Note} from '../src/domain/note';

const savedNote: Note = {
  id: 'abc-123',
  recordingPath: '/data/user/0/com.voicenote.app/files/recordings/abc-123.wav',
  transcript: 'Buy milk.',
  title: 'Grocery List',
  createdAt: 1,
};

beforeEach(() => {
  jest.clearAllMocks();
  (loadNotesJson as jest.Mock).mockResolvedValue('[]');
  (saveNotesJson as jest.Mock).mockResolvedValue('ok');
});

test('noteFromRecording uses the WAV filename as the Note id', () => {
  const note = noteFromRecording('/data/user/0/com.voicenote.app/files/recordings/abc-123.wav');
  expect(note.id).toBe('abc-123');
  expect(note.transcript).toBe('');
  expect(note.title).toBe('');
  expect(note.recordingPath).toContain('abc-123.wav');
});

test('loadNotes returns saved Notes', async () => {
  (loadNotesJson as jest.Mock).mockResolvedValue(JSON.stringify([savedNote]));

  await expect(loadNotes()).resolves.toEqual([savedNote]);
});

test('loadNotes returns no Notes when stored JSON is corrupt', async () => {
  (loadNotesJson as jest.Mock).mockResolvedValue('{');

  await expect(loadNotes()).resolves.toEqual([]);
});

test('saveNotes writes the Note list as JSON', async () => {
  await saveNotes([savedNote]);

  expect(saveNotesJson).toHaveBeenCalledWith(JSON.stringify([savedNote]));
});
