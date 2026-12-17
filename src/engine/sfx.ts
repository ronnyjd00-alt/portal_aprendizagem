// Efeitos sonoros sintetizados com Web Audio: nenhum arquivo para baixar, custo zero.
let ctx: AudioContext | null = null;
let muted = localStorage.getItem('trilha:mute') === '1';

export const isMuted = () => muted;
export function setMuted(v: boolean) {
  muted = v;
  localStorage.setItem('trilha:mute', v ? '1' : '0');
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.12) {
  if (!ctx) ctx = new AudioContext();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur);
}

export function sfx(kind: 'correct' | 'wrong' | 'combo' | 'win' | 'tap') {
  if (muted) return;
  try {
    if (kind === 'correct') { tone(660, 0, 0.12); tone(990, 0.09, 0.18); }
    if (kind === 'wrong') { tone(220, 0, 0.18, 'triangle'); tone(180, 0.12, 0.22, 'triangle'); }
    if (kind === 'combo') { [660, 830, 990, 1320].forEach((f, i) => tone(f, i * 0.06, 0.12, 'square', 0.05)); }
    if (kind === 'win') { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle')); }
    if (kind === 'tap') tone(880, 0, 0.05, 'sine', 0.05);
  } catch {
    /* navegador sem áudio */
  }
}
