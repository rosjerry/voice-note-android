import NativeSpeechRecognition from './NativeSpeechRecognition';

export function prepareSpeechRecognition(): Promise<string> {
  return NativeSpeechRecognition.prepare();
}

export function transcribe(recordingPath: string): Promise<string> {
  return NativeSpeechRecognition.transcribe(recordingPath);
}
