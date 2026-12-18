import { useEffect, useState } from 'react';
import { cleanSpeechText, speechId } from './id';

interface AudioManifest {
  voices?: Record<string, string>;
  pt?: Record<string, string>;
  en?: Record<string, string>;
  es?: Record<string, string>;
}

const SPEECH_LOCALE: Record<string, string> = {
  pt: 'pt-BR',
  en: 'en-US',
  es: 'es-ES',
};

let manifestPromise: Promise<AudioManifest | null> | null = null;
let currentAudio: HTMLAudioElement | null = null;
let speakingNow = false;
const listeners = new Set<(talking: boolean) => void>();

function notify(talking: boolean) {
  speakingNow = talking;
  for (const fn of listeners) fn(talking);
}

/** Assina mudanças do estado "falando" para animar a boca da mascote. */
export function subscribeSpeaking(fn: (talking: boolean) => void): () => void {
  listeners.add(fn);
  fn(speakingNow);
  return () => {
    listeners.delete(fn);
  };
}

/** Hook React com o estado global de fala da Rubi. */
export function useSpeaking(): boolean {
  const [talking, setTalking] = useState(speakingNow);
  useEffect(() => subscribeSpeaking(setTalking), []);
  return talking;
}

async function loadManifest(): Promise<AudioManifest | null> {
  if (!manifestPromise) {
    manifestPromise = fetch('/audio/manifest.json')
      .then((r) => (r.ok ? (r.json() as Promise<AudioManifest>) : null))
      .catch(() => null);
  }
  return manifestPromise;
}

/** Interrompe qualquer áudio ou síntese em andamento. */
export function stopSpeaking() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  notify(false);
}

function speakFallback(clean: string, normLang: 'pt' | 'en' | 'es') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    notify(false);
    return;
  }
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = SPEECH_LOCALE[normLang] ?? 'pt-BR';
  u.rate = 1.02;
  u.pitch = 1.05;
  const prefix = normLang.toLowerCase();
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (voice) u.voice = voice;
  u.onstart = () => notify(true);
  u.onend = () => notify(false);
  u.onerror = () => notify(false);
  window.speechSynthesis.cancel();
  notify(true);
  window.speechSynthesis.speak(u);
}

/**
 * Reproduz a fala pré-gerada da ElevenLabs (manifest.json -> public/audio/{lang}/{id}.mp3)
 * ou cai na síntese do navegador caso o arquivo não exista ainda.
 */
export async function speak(text: string, lang = 'pt') {
  const normLang = (lang.slice(0, 2).toLowerCase() === 'en'
    ? 'en'
    : lang.slice(0, 2).toLowerCase() === 'es'
      ? 'es'
      : 'pt') as 'pt' | 'en' | 'es';
  const clean = cleanSpeechText(text);
  if (!clean) return;

  stopSpeaking();

  const manifest = await loadManifest();
  const voiceId = manifest?.voices?.[normLang] ?? '';
  const id = speechId(normLang, voiceId, clean);
  const rel = manifest?.[normLang]?.[id];

  if (rel && typeof Audio !== 'undefined') {
    try {
      const audio = new Audio(`/audio/${rel}`);
      currentAudio = audio;
      audio.onended = () => {
        if (currentAudio === audio) currentAudio = null;
        notify(false);
      };
      audio.onerror = () => {
        if (currentAudio === audio) currentAudio = null;
        speakFallback(clean, normLang);
      };
      notify(true);
      await audio.play();
      return;
    } catch {
      if (currentAudio) currentAudio = null;
    }
  }

  speakFallback(clean, normLang);
}
