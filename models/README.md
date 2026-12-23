# Models

Weights are downloaded here and packed into the APK as assets. They are gitignored.

| File | Engine | Source |
| --- | --- | --- |
| `ggml-base.en.bin` | whisper.cpp Speech Recognition | [ggerganov/whisper.cpp](https://huggingface.co/ggerganov/whisper.cpp) English-only Base |
| `gemma3-1b-it-int4.litertlm` | LiteRT-LM Title Generation | [litert-community/Gemma3-1B-IT](https://huggingface.co/litert-community/Gemma3-1B-IT) CPU int4 |

```bash
npm run download:models
```

Gemma is gated. Accept the [Gemma license](https://huggingface.co/litert-community/Gemma3-1B-IT) on Hugging Face, then set `HF_TOKEN`.
