import {loadNotesJson, saveNotesJson} from '../native/capture';
import type {Note} from '../domain/note';

function noteIdFromRecordingPath(recordingPath: string): string {
  const name = recordingPath.split(/[/\\]/).pop() ?? recordingPath;
  return name.replace(/\.wav$/i, '');
}

export function noteFromRecording(recordingPath: string): Note {
  return {
    id: noteIdFromRecordingPath(recordingPath),
    recordingPath,
    transcript: '',
    title: '',
    createdAt: Date.now(),
  };
}

export async function loadNotes(): Promise<Note[]> {
  const raw = await loadNotesJson();
  if (!raw.trim()) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isNote);
  } catch {
    return [];
  }
}

export async function saveNotes(notes: Note[]): Promise<void> {
  await saveNotesJson(JSON.stringify(notes));
}

function isNote(value: unknown): value is Note {
  if (value === null || typeof value !== 'object') {
    return false;
  }
  const note = value as Partial<Note>;
  return (
    typeof note.id === 'string' &&
    typeof note.recordingPath === 'string' &&
    typeof note.transcript === 'string' &&
    typeof note.title === 'string' &&
    typeof note.createdAt === 'number'
  );
}
