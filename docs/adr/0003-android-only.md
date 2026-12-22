# Android-only tree

The product is Android-first and the engines (whisper.cpp Android sample, LiteRT-LM Android AAR, overlay Capture Button) have no iOS counterpart in this repo. React Native Community CLI still emits `ios/`. We delete that folder and strip iOS scripts after init so the tree cannot pretend to be cross-platform. Upgrading React Native will try to recreate iOS files; throw them away again.
