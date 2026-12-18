#!/usr/bin/env node
/**
 * Gera amostras curtas de até 4 vozes na ElevenLabs para comparação em public/audio/amostras/.
 * Sempre teste antes com --dry-run!
 * Uso: node scripts/voz/amostras.mjs [--dry-run] [--model=multilingual|flash] <voice1> [voice2] ...
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanSpeechText, loadDotEnv } from './lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
loadDotEnv(ROOT);

const SAMPLE_TEXT = cleanSpeechText(
  'Oi! Eu sou a Rubi. Hoje você vai aprender SQL do zero, no seu ritmo. Vamos transformar tabelas em respostas de verdade? Bora começar!',
);

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const modelFlag = args.find((a) => a.startsWith('--model='))?.split('=')[1] ?? 'multilingual';
const voiceIds = args.filter((a) => !a.startsWith('--')).slice(0, 4);

if (voiceIds.length === 0) {
  console.error('Passe de 1 a 4 voice_ids. Ex.: node scripts/voz/amostras.mjs --dry-run id1 id2 id3 id4');
  process.exit(1);
}

const MODEL_ID = modelFlag === 'flash' ? 'eleven_flash_v2_5' : 'eleven_multilingual_v2';
const CREDIT_RATE = modelFlag === 'flash' ? 0.5 : 1;
const totalChars = SAMPLE_TEXT.length * voiceIds.length;
const estCredits = Math.ceil(totalChars * CREDIT_RATE);

console.log(`Frase de amostra (${SAMPLE_TEXT.length} chars): "${SAMPLE_TEXT}"`);
console.log(`Vozes (${voiceIds.length}): ${voiceIds.join(', ')}`);
console.log(`Total de caracteres: ${totalChars} | Créditos estimados (${MODEL_ID}): ${estCredits}`);

if (dryRun) {
  console.log('Modo --dry-run: nenhuma chamada à API da ElevenLabs foi feita.');
  process.exit(0);
}

const API_KEY = process.env.ELEVENLABS_API_KEY || '';
if (!API_KEY) {
  console.error('Erro: ELEVENLABS_API_KEY não configurada no .env.');
  process.exit(1);
}

const OUT_DIR = join(ROOT, 'public', 'audio', 'amostras');
mkdirSync(OUT_DIR, { recursive: true });

for (const voiceId of voiceIds) {
  const outFile = join(OUT_DIR, `${voiceId}.mp3`);
  if (existsSync(outFile)) {
    console.log(`Já existe: ${outFile} (pulando)`);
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
      text: SAMPLE_TEXT,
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
    console.error(`Falha ElevenLabs (${voiceId}): HTTP ${res.status} — ${msg.slice(0, 180)}`);
    process.exit(1);
  }

  writeFileSync(outFile, Buffer.from(await res.arrayBuffer()));
  console.log(`Amostra salva em public/audio/amostras/${voiceId}.mp3`);
}
