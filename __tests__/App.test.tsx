/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('../src/capture', () => ({
  startCapture: jest.fn(async () => null),
  stopCapture: jest.fn(async () => {}),
}));

jest.mock('../src/storage', () => ({
  loadNotes: jest.fn(async () => []),
}));

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
