import NativeNotes from './NativeNotes';

export function loadNotesJson(): Promise<string> {
  return NativeNotes.loadNotes();
}

export function saveNotesJson(json: string): Promise<string> {
  return NativeNotes.saveNotes(json);
}
