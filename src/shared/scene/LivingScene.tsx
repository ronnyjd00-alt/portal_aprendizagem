import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { prefersReducedMotion } from '../theme/theme';
import './scene.css';

// Cena viva de fundo: vilarejo em camadas com paralaxe (mouse no desktop, inclinação no celular),
// luzes flutuando à noite e folhas de dia, fumaça nas chaminés.
// Provisória: quando o cenário 3D for aprovado, ela é trocada sem mudar quem a usa.

type Props = { children?: ReactNode; className?: string; intensity?: number };

const LAYERS = [0.012, 0.022, 0.036, 0.055]; // quanto cada camada se move

export function LivingScene({ children, className = '', intensity = 1 }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let raf = 0;
    let tx = 0, ty = 0, x = 0, y = 0;
    const set = (nx: number, ny: number) => { tx = nx; ty = ny; };
    const onMouse = (e: MouseEvent) => set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
    const onTilt = (e: DeviceOrientationEvent) => set(((e.gamma ?? 0) / 45) * 0.5, ((e.beta ?? 45) - 45) / 90);
    const loop = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      el.style.setProperty('--px', String(x * intensity));
      el.style.setProperty('--py', String(y * intensity));
      raf = requestAnimationFrame(loop);
    };
    addEventListener('mousemove', onMouse);
    addEventListener('deviceorientation', onTilt);
    raf = requestAnimationFrame(loop);
    return () => {
      removeEventListener('mousemove', onMouse);
      removeEventListener('deviceorientation', onTilt);
      cancelAnimationFrame(raf);
    };
  }, [intensity]);

  const particles = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        left: (i * 47) % 100,
        top: 8 + ((i * 29) % 62),
        size: 3 + (i % 4) * 2,
        delay: (i % 9) * 0.9,
        dur: 7 + (i % 5) * 2,
      })),
    [],
  );

  return (
    <div ref={ref} className={`scene ${className}`} aria-hidden>
      <div className="scene-sky" />
      <div className="scene-stars" />
      <div className="scene-moon" style={layer(LAYERS[0])} />
      <div className="scene-particles">
        {particles.map((p, i) => (
          <i key={i} style={{ left: `${p.left}%`, top: `${p.top}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }} />
        ))}
      </div>
      <svg className="scene-layer" style={layer(LAYERS[0])} viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice">
        <path d="M0 360 Q200 250 420 320 T860 300 T1300 280 T1600 300 V600 H0Z" fill="var(--hill-far)" />
        <g fill="var(--tree)" opacity=".7">{trees([120, 300, 520, 760, 980, 1210, 1450], 330, 0.8)}</g>
      </svg>
      <svg className="scene-layer" style={layer(LAYERS[1])} viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice">
        <path d="M0 430 Q260 350 520 410 T1040 390 T1600 400 V600 H0Z" fill="var(--hill-mid)" />
        {houses([[260, 400, 1], [640, 392, 1.2], [1120, 388, 1], [1400, 400, 0.9]])}
      </svg>
      <svg className="scene-layer" style={layer(LAYERS[2])} viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice">
        <path d="M0 500 Q300 440 640 490 T1280 470 T1600 480 V600 H0Z" fill="var(--hill-near)" />
        {houses([[90, 492, 1.5], [880, 478, 1.7], [1500, 486, 1.4]])}
        <g fill="var(--tree)">{trees([30, 420, 560, 1040, 1300, 1580], 500, 1.4)}</g>
        <path className="scene-path" d="M500 600 Q620 540 760 545 T1000 520" stroke="var(--window)" strokeOpacity=".35" strokeWidth="6" strokeDasharray="2 18" strokeLinecap="round" fill="none" />
      </svg>
      <svg className="scene-layer front" style={layer(LAYERS[3])} viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice">
        <g fill="var(--tree)">{trees([-20, 1620], 600, 3)}</g>
      </svg>
      <div className="scene-vignette" />
      {children && <div className="scene-content">{children}</div>}
    </div>
  );
}

const layer = (k: number) => ({ transform: `translate3d(calc(var(--px, 0) * ${-k * 1000}px), calc(var(--py, 0) * ${-k * 500}px), 0)` });

function trees(xs: number[], base: number, s: number) {
  return xs.map((x) => (
    <path key={x} d={`M${x} ${base} l${-22 * s} 0 l${22 * s} ${-70 * s} l${22 * s} ${70 * s}z M${x} ${base - 30 * s} l${-18 * s} 0 l${18 * s} ${-55 * s} l${18 * s} ${55 * s}z`} />
  ));
}

function houses(list: [number, number, number][]) {
  return list.map(([x, base, s]) => {
    const w = 70 * s, h = 52 * s;
    return (
      <g key={x}>
        <rect x={x + w * 0.64} y={base - h - 30 * s} width={10 * s} height={30 * s} fill="var(--house)" />
        <g className="scene-smoke">
          <circle cx={x + w * 0.64 + 5 * s} cy={base - h - 36 * s} r={6 * s} />
          <circle cx={x + w * 0.64 + 9 * s} cy={base - h - 48 * s} r={8 * s} style={{ animationDelay: '1.2s' }} />
        </g>
        <path d={`M${x - 8 * s} ${base - h} L${x + w / 2} ${base - h - 38 * s} L${x + w + 8 * s} ${base - h}Z`} fill="var(--tree)" />
        <rect x={x} y={base - h} width={w} height={h} rx={4 * s} fill="var(--house)" />
        <rect className="scene-window" x={x + w * 0.16} y={base - h * 0.72} width={w * 0.22} height={h * 0.28} rx={2} fill="var(--window)" />
        <rect className="scene-window" x={x + w * 0.6} y={base - h * 0.72} width={w * 0.22} height={h * 0.28} rx={2} fill="var(--window)" style={{ animationDelay: '2s' }} />
        <rect x={x + w * 0.4} y={base - h * 0.42} width={w * 0.2} height={h * 0.42} rx={2} fill="var(--tree)" />
      </g>
    );
  });
}
