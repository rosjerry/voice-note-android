import NativeCapture from './NativeCapture';

export function startCapture(): Promise<string> {
  return NativeCapture.start();
}

export function stopCapture(): Promise<string> {
  return NativeCapture.stop();
}

export function loadNotesJson(): Promise<string> {
  return NativeCapture.loadNotes();
}

export function saveNotesJson(json: string): Promise<string> {
  return NativeCapture.saveNotes(json);
}
