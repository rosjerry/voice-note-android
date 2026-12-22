import NativeTitleGeneration from './NativeTitleGeneration';

export function prepareTitleGeneration(): Promise<string> {
  return NativeTitleGeneration.prepare();
}

export function generateTitle(transcript: string): Promise<string> {
  return NativeTitleGeneration.generateTitle(transcript);
}
