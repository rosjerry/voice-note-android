# Voice Note

On-device, Android-only voice notes: a Capture produces a Note, then Speech Recognition and Title Generation fill it in. Nothing leaves the device.

## Language

**Note**:
The durable unit of the product. One Recording, one Transcript, and one Title, as a single aggregate.
_Avoid_: memo, document, entry

**Recording**:
The 16 kHz 16-bit mono WAV produced by a successful Capture.
_Avoid_: audio file, clip, voice memo

**Transcript**:
English text produced from a Recording by Speech Recognition. Empty until transcription succeeds.
_Avoid_: STT output, caption

**Title**:
A short English name generated from a Transcript. Empty until Title Generation succeeds.
_Avoid_: summary, headline, subject

**Capture**:
A recording session that starts on user action and ends on silence or stop. A successful Capture creates a Note. Cancelled or near-empty Captures create nothing and discard the WAV.

**Capture Button**:
The overlay and in-app control that starts a Capture.
_Avoid_: floating button, overlay button, FAB

**Speech Recognition**:
The on-device engine (whisper.cpp, English-only Whisper Base) that turns a Recording into a Transcript.

**Title Generation**:
The on-device engine (LiteRT-LM and Gemma 3 270M Instruct) that turns a Transcript into a Title.
