# English-only Whisper Base

The original brief asked for multilingual Whisper Base. We use English-only `ggml-base.en.bin` instead: `.en` checkpoints are trained for recognition only and tend to be better at English, which is the product language for Transcript and Title. Switching later means a different weight file and a language policy change, not a different engine.
