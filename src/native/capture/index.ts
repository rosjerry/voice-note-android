import NativeCapture from './NativeCapture';

export function startCapture(): Promise<string> {
  return NativeCapture.start();
}

export function stopCapture(): Promise<string> {
  return NativeCapture.stop();
}
