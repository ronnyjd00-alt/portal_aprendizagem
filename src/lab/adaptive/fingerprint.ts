/** Normaliza uma consulta (espaços, maiúsculas, ; final) e devolve um hash curto (FNV-1a 32 bits). */
export function answerFingerprint(answer: string): string {
  const norm = answer.replace(/--[^\n]*/g, ' ').replace(/\s+/g, ' ').replace(/;\s*$/, '').trim().toLowerCase();
  let h = 0x811c9dc5;
  for (let i = 0; i < norm.length; i++) { h ^= norm.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
