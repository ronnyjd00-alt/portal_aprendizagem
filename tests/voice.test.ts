import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { cleanSpeechText, speechId } from '../src/shared/voice/id';
import { speechId as nodeSpeechId, cleanSpeechText as nodeClean } from '../scripts/voz/lib.mjs';

describe('geração de ID estável de voz (ElevenLabs)', () => {
  it('mesmo texto gera o mesmo id no front (SHA-1 puro) e no Node (crypto)', () => {
    const text = 'Oi! Eu sou a Rubi. Hoje você vai aprender SQL do zero.';
    const expected = createHash('sha1').update(`pt|voice123|${text}`).digest('hex').slice(0, 10);

    expect(speechId('pt', 'voice123', text)).toBe(expected);
    expect(nodeSpeechId('pt', 'voice123', text)).toBe(expected);
    expect(speechId('pt-BR', 'voice123', text)).toBe(expected);
  });

  it('texto com emoji e Markdown gera exatamente o mesmo id do texto limpo', () => {
    const clean = 'Bora começar! Veja a tabela clientes.';
    const dirty = '🦊 **Bora** `começar`! ✨ Veja a tabela #clientes.  ';

    expect(cleanSpeechText(dirty)).toBe(clean);
    expect(nodeClean(dirty)).toBe(clean);
    expect(speechId('pt', 'v1', dirty)).toBe(speechId('pt', 'v1', clean));
  });

  it('muda o id quando muda o idioma ou a voz', () => {
    const text = 'Hello SQL!';
    expect(speechId('en', 'v1', text)).not.toBe(speechId('es', 'v1', text));
    expect(speechId('en', 'v1', text)).not.toBe(speechId('en', 'v2', text));
  });
});
