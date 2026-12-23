# Gemma 3 1B Instruct, int4 LiteRT-LM

Supersedes [0002](0002-gemma-270m-q8.md).

Gemma 3 270M Instruct produced titles that were too generic or off-topic. Title Generation now uses the official LiteRT-LM CPU build of Gemma 3 1B Instruct, `gemma3-1b-it-int4.litertlm` (~584 MB) from [litert-community/Gemma3-1B-IT](https://huggingface.co/litert-community/Gemma3-1B-IT).

1B int4 still loads only after Speech Recognition has unloaded. Peak RAM on a mid-range phone is around 1 GB for this file. SoC-locked NPU / Tensor builds are not used.
