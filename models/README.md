# Models

Weights are downloaded here and packed into the APK as assets. They are gitignored.

| File | Engine | Source |
| --- | --- | --- |
| `ggml-base.en.bin` | whisper.cpp Speech Recognition | [ggerganov/whisper.cpp](https://huggingface.co/ggerganov/whisper.cpp) English-only Base |
| `gemma3-270m-it-q8.litertlm` | LiteRT-LM Title Generation | [litert-community/gemma-3-270m-it](https://huggingface.co/litert-community/gemma-3-270m-it) CPU q8 |

```bash
npm run download:models
```

Gemma is gated. Accept the [Gemma license](https://huggingface.co/litert-community/gemma-3-270m-it) on Hugging Face, then set `HF_TOKEN`.
