#!/usr/bin/env node
/**
 * Gera áudios MP3 via ElevenLabs Text-to-Speech UMA ÚNICA VEZ e salva em public/audio/{lang}/{id}.mp3.
 * Regras de segurança:
 *  - Chave e vozes vêm de .env (ELEVENLABS_API_KEY, ELEVENLABS_VOICE_PT/EN/ES); nunca imprime segredos.
 *  - Use --dry-run primeiro para conferir caracteres e estimativa de créditos antes de gastar.
 * Flags: --dry-run, --lang=pt, --limit=N, --only=<arquivo>, --model=multilingual|flash
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectSpeeches, loadDotEnv, speechId } from './lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
loadDotEnv(ROOT);

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const langArg = args.find((a) => a.startsWith('--lang='))?.split('=')[1] ?? null;
const limitArg = Number(args.find((a) => a.startsWith('--limit='))?.split('=')[1] ?? '0') || Infinity;
const onlyArg = args.find((a) => a.startsWith('--only='))?.split('=')[1] ?? null;
const modelFlag = args.find((a) => a.startsWith('--model='))?.split('=')[1] ?? 'multilingual';

const MODEL_ID = modelFlag === 'flash' ? 'eleven_flash_v2_5' : 'eleven_multilingual_v2';
const CREDIT_RATE = modelFlag === 'flash' ? 0.5 : 1;

const VOICES = {
  pt: process.env.ELEVENLABS_VOICE_PT || '',
  en: process.env.ELEVENLABS_VOICE_EN || '',
  es: process.env.ELEVENLABS_VOICE_ES || '',
};

const API_KEY = process.env.ELEVENLABS_API_KEY || '';
const AUDIO_DIR = join(ROOT, 'public', 'audio');
const MANIFEST_PATH = join(AUDIO_DIR, 'manifest.json');

const speechesByLang = collectSpeeches(ROOT, { langFilter: langArg, onlyFile: onlyArg });

let manifest = { voices: {}, pt: {}, en: {}, es: {} };
if (existsSync(MANIFEST_PATH)) {
  try {
    manifest = { ...manifest, ...JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')) };
  } catch {}
}

let grandPending = 0;
let grandChars = 0;

for (const [lang, items] of speechesByLang.entries()) {
  const voiceId = VOICES[lang] || `voice-${lang}-pendente`;
  let pendingCount = 0;
  let pendingChars = 0;
  let skippedCount = 0;

  for (const item of items) {
    const id = speechId(lang, voiceId, item.clean);
    const outFile = join(AUDIO_DIR, lang, `${id}.mp3`);
    if (existsSync(outFile)) {
      skippedCount++;
      continue;
    }
    if (pendingCount >= limitArg) continue;
    pendingCount++;
    pendingChars += item.clean.length;
  }

  grandPending += pendingCount;
  grandChars += pendingChars;
  const estCredits = Math.ceil(pendingChars * CREDIT_RATE);
  console.log(
    `[${lang}] total=${items.length} | já existem=${skippedCount} | a gerar=${pendingCount} | chars=${pendingChars} | créditos estimados (${MODEL_ID})=${estCredits}`,
  );
}

console.log(`TOTAL: a gerar=${grandPending} | chars=${grandChars} | créditos estimados=${Math.ceil(grandChars * CREDIT_RATE)}`);

if (dryRun) {
  console.log('Modo --dry-run: nenhuma chamada à API da ElevenLabs foi feita.');
  process.exit(0);
}

if (!API_KEY) {
  console.error('Erro: ELEVENLABS_API_KEY não configurada no .env.');
  process.exit(1);
}

for (const [lang, items] of speechesByLang.entries()) {
  const voiceId = VOICES[lang];
  if (!voiceId) {
    console.warn(`[${lang}] ELEVENLABS_VOICE_${lang.toUpperCase()} não definida no .env — pulando.`);
    continue;
  }

  manifest.voices[lang] = voiceId;
  manifest[lang] ??= {};
  mkdirSync(join(AUDIO_DIR, lang), { recursive: true });

  let generated = 0;
  for (const item of items) {
    if (generated >= limitArg) break;
    const id = speechId(lang, voiceId, item.clean);
    const relPath = `${lang}/${id}.mp3`;
    const outFile = join(AUDIO_DIR, relPath);
    if (existsSync(outFile)) {
      manifest[lang][id] = relPath;
      continue;
    }

    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: {
        'xi-api-key': API_KEY,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: item.clean,
        model_id: MODEL_ID,
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.2,
          use_speaker_boost: true,
        },
      }),
    });

    if (!res.ok) {
      const msg = await res.text();
      console.error(`Falha ElevenLabs (${lang}/${id}): HTTP ${res.status} — ${msg.slice(0, 180)}`);
      process.exit(1);
    }

    const buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(outFile, buf);
    manifest[lang][id] = relPath;
    generated++;
    console.log(`Gerado ${relPath} (${item.clean.length} chars)`);
  }
}

mkdirSync(AUDIO_DIR, { recursive: true });
writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Manifesto atualizado em ${MANIFEST_PATH}`);
