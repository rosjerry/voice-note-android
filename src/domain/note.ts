export type NoteId = string;

export type Note = {
  id: NoteId;
  recordingPath: string;
  transcript: string;
  title: string;
  createdAt: number;
};

export type Capture = {
  startedAt: number;
  endedAt?: number;
};
