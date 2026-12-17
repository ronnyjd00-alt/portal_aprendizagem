// Narração: usa o áudio pré-gerado pela ElevenLabs quando existe (public/audio, ver scripts/generate-voice.mjs);
// senão cai na voz do próprio navegador. Os alunos nunca gastam créditos: o áudio é gerado uma vez e servido como arquivo.
import type { Locale } from '../i18n';
import { speechLang } from '../i18n';

let manifest: Record<string, string> | null = null;
let loading: Promise<void> | null = null;
let current: HTMLAudioElement | null = null;

/** Mesmo hash do script de geração: texto limpo + idioma. */
export function voiceKey(text: string, locale: Locale): string {
  const clean = cleanForSpeech(text);
  let h = 2166136261;
  const s = `${locale}|${clean}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function cleanForSpeech(text: string): string {
  return text
    .replace(/[*`#]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function loadManifest() {
  if (!loading) {
    loading = fetch(`${import.meta.env.BASE_URL}audio/manifest.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((m) => { manifest = m; })
      .catch(() => { manifest = {}; });
  }
  return loading;
}

export function stopVoice() {
  current?.pause();
  current = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

export async function speak(text: string, locale: Locale) {
  stopVoice();
  await loadManifest();
  const file = manifest?.[voiceKey(text, locale)];
  if (file) {
    current = new Audio(`${import.meta.env.BASE_URL}audio/${file}`);
    current.play().catch(() => browserSpeak(text, locale));
    return;
  }
  browserSpeak(text, locale);
}

function browserSpeak(text: string, locale: Locale) {
  if (!('speechSynthesis' in window)) return;
  const lang = speechLang(locale);
  const u = new SpeechSynthesisUtterance(cleanForSpeech(text));
  u.lang = lang;
  u.rate = 1;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(locale));
  // Preferência por voz masculina natural quando o navegador oferece (nomes comuns nos sistemas).
  const male = voices.find((v) => /daniel|antonio|ricardo|jorge|diego|guy|davis|andrew|brian|male|masculin/i.test(v.name));
  u.voice = male ?? voices.find((v) => v.lang === lang) ?? voices[0] ?? null;
  speechSynthesis.speak(u);
}
