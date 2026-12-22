#!/usr/bin/env node
/**
 * Idempotent downloads of on-device model weights into models/.
 * Whisper is public. Gemma 3 270M Instruct is Hugging Face gated (HF_TOKEN).
 */
import {createHash} from 'node:crypto';
import {createWriteStream} from 'node:fs';
import {access, mkdir, stat, unlink} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {pipeline} from 'node:stream/promises';
import {Readable} from 'node:stream';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const modelsDir = join(root, 'models');

const MODELS = {
  whisper: {
    id: 'whisper',
    file: 'ggml-base.en.bin',
    url: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin',
    bytes: 147964211,
    sha256: 'a03779c86df3323075f5e796cb2ce5029f00ec8869eee3fdfb897afe36c6d002',
    auth: false,
  },
  gemma: {
    id: 'gemma',
    file: 'gemma3-270m-it-q8.litertlm',
    url: 'https://huggingface.co/litert-community/gemma-3-270m-it/resolve/main/gemma3-270m-it-q8.litertlm',
    bytes: null,
    minBytes: 250_000_000,
    sha256: null,
    auth: true,
  },
};

function parseArgs(argv) {
  return {
    force: argv.includes('--force'),
    whisperOnly: argv.includes('--whisper-only'),
    gemmaOnly: argv.includes('--gemma-only'),
  };
}

function token() {
  return process.env.HF_TOKEN || process.env.HUGGING_FACE_HUB_TOKEN || '';
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function sha256File(path) {
  const hash = createHash('sha256');
  const {createReadStream} = await import('node:fs');
  await pipeline(createReadStream(path), hash);
  return hash.digest('hex');
}

async function alreadyPresent(model, dest) {
  if (!(await exists(dest))) {
    return false;
  }
  const info = await stat(dest);
  if (model.bytes && info.size !== model.bytes) {
    return false;
  }
  if (model.minBytes && info.size < model.minBytes) {
    return false;
  }
  if (model.sha256) {
    const digest = await sha256File(dest);
    return digest === model.sha256;
  }
  return info.size > 0;
}

async function download(model, {force}) {
  await mkdir(modelsDir, {recursive: true});
  const dest = join(modelsDir, model.file);
  if (!force && (await alreadyPresent(model, dest))) {
    console.log(`skip ${model.file} (already present)`);
    return dest;
  }

  if (model.auth && !token()) {
    throw new Error(
      `Downloading ${model.file} requires HF_TOKEN. Accept the Gemma license at ${model.url.replace('/resolve/main/' + model.file, '')} then set HF_TOKEN.`,
    );
  }

  const headers = {
    'User-Agent': 'voice-note-android-model-downloader',
  };
  if (model.auth || token()) {
    headers.Authorization = `Bearer ${token()}`;
  }

  console.log(`download ${model.file}`);
  const response = await fetch(model.url, {headers, redirect: 'follow'});
  if (!response.ok) {
    const body = (await response.text()).replace(/\s+/g, ' ').slice(0, 300);
    throw new Error(
      `HTTP ${response.status} for ${model.url}. ${body} If this is Gemma, open the model page, accept the Gemma license with the same Hugging Face account as HF_TOKEN, then retry.`,
    );
  }
  if (!response.body) {
    throw new Error(`Empty body for ${model.url}`);
  }

  const tmp = `${dest}.partial`;
  try {
    await pipeline(Readable.fromWeb(response.body), createWriteStream(tmp));
    if (model.sha256) {
      const digest = await sha256File(tmp);
      if (digest !== model.sha256) {
        throw new Error(`SHA-256 mismatch for ${model.file}: ${digest}`);
      }
    }
    const info = await stat(tmp);
    if (model.bytes && info.size !== model.bytes) {
      throw new Error(`Size mismatch for ${model.file}: ${info.size} != ${model.bytes}`);
    }
    if (model.minBytes && info.size < model.minBytes) {
      throw new Error(`File too small for ${model.file}: ${info.size}`);
    }
    await unlink(dest).catch(() => {});
    const {rename} = await import('node:fs/promises');
    await rename(tmp, dest);
  } catch (error) {
    await unlink(tmp).catch(() => {});
    throw error;
  }

  console.log(`wrote ${dest}`);
  return dest;
}

const args = parseArgs(process.argv.slice(2));
const selected = [];
if (!args.gemmaOnly) {
  selected.push(MODELS.whisper);
}
if (!args.whisperOnly) {
  selected.push(MODELS.gemma);
}

for (const model of selected) {
  await download(model, args);
}
