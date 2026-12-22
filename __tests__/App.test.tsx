/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('../src/native/capture', () => ({
  startCapture: jest.fn(async () => ''),
  stopCapture: jest.fn(async () => 'ok'),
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

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
