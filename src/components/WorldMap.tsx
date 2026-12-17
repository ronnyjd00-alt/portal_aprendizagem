import { useEffect, useRef } from 'react';
import type { World } from '../content/types';
import { Mascot } from './Mascot';
import { useApp } from '../context';

// Mapa do mundo desenhado em SVG: caminho sinuoso, cenário e fases por cima.
// Para trocar o visual por uma ilustração gerada por IA, basta pôr a imagem em <image> no fundo;
// as posições das fases continuam vindo de nodePos().

const W = 400;
const GAP = 170;
const TOP = 230;

export function nodePos(i: number, n: number) {
  const y = TOP + (n - 1 - i) * GAP; // fase 1 embaixo, sobe até o topo
  const x = W / 2 + Math.sin(i * 1.15) * 105;
  return { x, y };
}

function rand(seed: number) {
  const x = Math.sin(seed * 999) * 10000;
  return x - Math.floor(x);
}

export function WorldMap({
  world,
  stars,
  placedOut = [],
  onPlay,
}: {
  world: World;
  stars: Record<string, number>;
  placedOut?: string[];
  onPlay: (levelIndex: number) => void;
}) {
  const { t, mascot } = useApp();
  const n = world.levels.length;
  const H = TOP + (n - 1) * GAP + 180;
  const pts = world.levels.map((_, i) => nodePos(i, n));
  const done = (i: number) => {
    const l = world.levels[i].lesson;
    return l ? (stars[l.id] ?? 0) > 0 || placedOut.includes(l.id) : false;
  };
  const unlocked = (i: number) => i === 0 || done(i - 1);
  const current = world.levels.findIndex((l, i) => unlocked(i) && !done(i) && l.lesson);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Rola até a fase atual ao abrir o mapa.
    const el = scroller.current;
    if (!el) return;
    const target = current >= 0 ? pts[current].y : pts[0].y;
    const scale = el.clientWidth / W;
    el.scrollTop = Math.max(0, target * Math.min(scale, 1.6) - el.clientHeight / 2);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // caminho suave passando por todas as fases
  let d = `M ${pts[0].x} ${pts[0].y + 120}`;
  d += ` Q ${pts[0].x} ${pts[0].y + 60} ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < n; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const my = (a.y + b.y) / 2;
    d += ` C ${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y}`;
  }

  // o rio cruza o caminho entre a fase 4 e a 5 (meio do mundo)
  const mid = Math.min(4, n - 1);
  const riverY = (pts[mid - 1].y + pts[mid].y) / 2 + 6;
  const bridge = {
    x: (pts[mid - 1].x + pts[mid].x) / 2,
    y: riverY,
    angle: (Math.atan2(pts[mid - 1].y - pts[mid].y, pts[mid - 1].x - pts[mid].x) * 180) / Math.PI - 90,
  };

  const trees = Array.from({ length: 60 }, (_, k) => {
    const y = 120 + rand(k + 1) * (H - 160);
    const side = rand(k + 50) > 0.5 ? 1 : -1;
    // mantém as árvores longe do caminho
    const nearest = pts.reduce((m, p) => (Math.abs(p.y - y) < Math.abs(m.y - y) ? p : m), pts[0]);
    let x = nearest.x + side * (90 + rand(k + 7) * 120);
    if (x < 10 || x > W - 10) x = nearest.x - side * (90 + rand(k + 7) * 60);
    return { x, y, s: 0.7 + rand(k + 3) * 0.6, kind: rand(k + 9) > 0.35 ? 'tree' : 'bush' };
  })
    .filter((t) => Math.abs(t.y - riverY) > 50)
    .sort((a, b) => a.y - b.y);

  return (
    <div className="map-scroll" ref={scroller}>
      <svg className="map-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#bfe9ff" />
            <stop offset="0.08" stopColor="#d9f4c8" />
            <stop offset="0.12" stopColor="#8fd16a" />
            <stop offset="1" stopColor="#4fae4a" />
          </linearGradient>
          <radialGradient id="nodeOn" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#c99bff" />
            <stop offset="1" stopColor="#7b3fe4" />
          </radialGradient>
          <radialGradient id="nodeDone" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#ffe27a" />
            <stop offset="1" stopColor="#f0a020" />
          </radialGradient>
          <radialGradient id="nodeOff" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#e9eef2" />
            <stop offset="1" stopColor="#a9b4bd" />
          </radialGradient>
          <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="6" stdDeviation="4" floodColor="#1d4d1d" floodOpacity=".35" />
          </filter>
        </defs>

        <rect width={W} height={H} fill="url(#sky)" />
        {/* nuvens e montanhas no topo */}
        <g opacity=".9">
          <ellipse cx="70" cy="40" rx="40" ry="14" fill="#fff" />
          <ellipse cx="320" cy="60" rx="50" ry="16" fill="#fff" />
          <path d={`M0 120 L60 60 L110 110 L170 40 L240 115 L300 70 L${W} 120 Z`} fill="#9cc7a5" />
          <path d="M170 40 L188 58 L176 56 L170 64 L163 56 L152 58 Z" fill="#fff" />
        </g>
        {/* textura de grama: manchas claras e escuras */}
        {Array.from({ length: 70 }, (_, k) => (
          <ellipse
            key={`g${k}`}
            cx={rand(k + 200) * W}
            cy={140 + rand(k + 300) * (H - 140)}
            rx={20 + rand(k + 400) * 50}
            ry={8 + rand(k + 500) * 16}
            fill={k % 2 ? '#6cc35a' : '#479f42'}
            opacity=".45"
          />
        ))}
        {/* rio atravessando o mapa, com ponte de madeira no caminho */}
        <path
          d={`M -20 ${riverY - 25} C 130 ${riverY + 30}, 270 ${riverY - 30}, ${W + 20} ${riverY + 25}`}
          fill="none"
          stroke="#3aa0c8"
          strokeWidth="44"
        />
        <path
          d={`M -20 ${riverY - 25} C 130 ${riverY + 30}, 270 ${riverY - 30}, ${W + 20} ${riverY + 25}`}
          fill="none"
          stroke="#69cdf0"
          strokeWidth="34"
        />
        <path
          d={`M -20 ${riverY - 29} C 130 ${riverY + 26}, 270 ${riverY - 34}, ${W + 20} ${riverY + 21}`}
          fill="none"
          stroke="#c9f1ff"
          strokeWidth="2"
          strokeDasharray="18 26"
          opacity=".8"
        />
        {/* lago e clareiras */}
        <ellipse cx={W - 60} cy={H * 0.55} rx="70" ry="34" fill="#5ec3e8" stroke="#3aa0c8" strokeWidth="4" />
        <ellipse cx="60" cy={H * 0.3} rx="60" ry="26" fill="#e8d08a" opacity=".8" />
        <ellipse cx="50" cy={H * 0.78} rx="55" ry="22" fill="#e8d08a" opacity=".8" />

        {/* caminho: borda, terra e faixa central tracejada */}
        <path d={d} fill="none" stroke="#b9853f" strokeWidth="46" strokeLinecap="round" />
        <path d={d} fill="none" stroke="#e9c27a" strokeWidth="36" strokeLinecap="round" />
        <path d={d} fill="none" stroke="#fff6dc" strokeWidth="3" strokeDasharray="10 12" strokeLinecap="round" opacity=".9" />

        {/* ponte sobre o rio */}
        <g transform={`translate(${bridge.x} ${bridge.y}) rotate(${bridge.angle})`}>
          <rect x="-30" y="-26" width="60" height="52" rx="4" fill="#a0642f" />
          {[-18, -6, 6, 18].map((y) => <rect key={y} x="-30" y={y - 3} width="60" height="5" fill="#7a4720" opacity=".6" />)}
          <rect x="-34" y="-30" width="6" height="60" rx="3" fill="#6b3d1b" />
          <rect x="28" y="-30" width="6" height="60" rx="3" fill="#6b3d1b" />
        </g>

        {/* flores e pedrinhas */}
        {Array.from({ length: 50 }, (_, k) => {
          const x = rand(k + 600) * W;
          const y = 150 + rand(k + 700) * (H - 180);
          return k % 3 === 0 ? (
            <ellipse key={`r${k}`} cx={x} cy={y} rx="7" ry="4.5" fill="#c9cfc4" stroke="#9aa494" strokeWidth="1.5" />
          ) : (
            <g key={`f${k}`} transform={`translate(${x} ${y})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 3.5} cy={Math.sin((a * Math.PI) / 180) * 3.5} r="2.6" fill={k % 2 ? '#fff' : '#ffd23f'} />
              ))}
              <circle r="2" fill={k % 2 ? '#ffd23f' : '#ff7a59'} />
            </g>
          );
        })}

        {trees.map((t, k) =>
          t.kind === 'tree' ? (
            <g key={k} transform={`translate(${t.x} ${t.y}) scale(${t.s})`}>
              <ellipse cx="0" cy="22" rx="18" ry="5" fill="#2e6b2b" opacity=".35" />
              <rect x="-3" y="5" width="6" height="16" rx="2" fill="#7a4b26" />
              <circle cx="0" cy="-4" r="16" fill="#2f8f3a" />
              <circle cx="-7" cy="-10" r="9" fill="#46ad4c" />
            </g>
          ) : (
            <g key={k} transform={`translate(${t.x} ${t.y}) scale(${t.s})`}>
              <circle cx="-8" cy="0" r="9" fill="#3b9b3f" />
              <circle cx="6" cy="-2" r="11" fill="#4bb74f" />
              <circle cx="3" cy="-6" r="2.5" fill="#ff6f91" />
            </g>
          ),
        )}

        {/* café da raposa no topo do mapa */}
        <g transform={`translate(${pts[n - 1].x - 150} ${pts[n - 1].y - 140})`} filter="url(#soft)">
          <rect x="0" y="40" width="96" height="70" rx="6" fill="#ffe7c2" />
          <path d="M-8 44 L48 6 L104 44 Z" fill="#e8553f" />
          {Array.from({ length: 7 }).map((_, k) => (
            <path key={k} d={`M${k * 14} 40 h14 v12 a7 7 0 0 1 -14 0 Z`} fill={k % 2 ? '#fff' : '#ff6f61'} />
          ))}
          <rect x="38" y="72" width="22" height="38" rx="3" fill="#8a5a33" />
          <rect x="10" y="70" width="20" height="18" rx="3" fill="#8fd3e8" />
          <rect x="66" y="70" width="20" height="18" rx="3" fill="#8fd3e8" />
          <text x="48" y="32" textAnchor="middle" fontSize="16">☕</text>
        </g>

        {world.levels.map((lvl, i) => {
          const p = pts[i];
          const isDone = done(i);
          const isOpen = unlocked(i) && !!lvl.lesson;
          const s = lvl.lesson ? stars[lvl.lesson.id] ?? 0 : 0;
          const r = lvl.boss ? 36 : 30;
          const fill = isDone ? 'url(#nodeDone)' : isOpen ? 'url(#nodeOn)' : 'url(#nodeOff)';
          return (
            <g
              key={lvl.id}
              className={`node ${isOpen ? 'open' : 'locked'} ${i === current ? 'current' : ''}`}
              transform={`translate(${p.x} ${p.y})`}
              onClick={() => isOpen && onPlay(i)}
              role="button"
              aria-label={`${t('map.level', { n: lvl.number })}: ${lvl.title}${isOpen ? '' : ` (${t('map.locked')})`}`}
              tabIndex={isOpen ? 0 : -1}
              onKeyDown={(e) => e.key === 'Enter' && isOpen && onPlay(i)}
            >
              {i === current && <circle r={r + 14} fill="#fff" opacity=".35" className="pulse" />}
              <ellipse cx="0" cy={r - 2} rx={r} ry={r * 0.45} fill="#000" opacity=".22" />
              <circle r={r} cy="6" fill={isDone ? '#c47d10' : isOpen ? '#5523b0' : '#7f8a93'} />
              <circle r={r} fill={fill} stroke="#fff" strokeWidth="4" />
              <text y="8" textAnchor="middle" fontSize={lvl.boss ? 26 : 22} fontWeight="800" fill="#fff" className="node-num">
                {lvl.boss ? (isOpen || isDone ? '👑' : '🔒') : isOpen || isDone ? lvl.number : '🔒'}
              </text>
              {isDone && (
                <g transform={`translate(0 ${-r - 12})`}>
                  {[0, 1, 2].map((k) => (
                    <text key={k} x={(k - 1) * 18} y={k === 1 ? -4 : 0} textAnchor="middle" fontSize="16" opacity={k < s ? 1 : 0.3}>
                      ⭐
                    </text>
                  ))}
                </g>
              )}
              <g transform={`translate(0 ${r + 22})`}>
                <rect x="-70" y="-13" width="140" height="22" rx="11" fill="#fff" opacity=".92" />
                <text y="3" textAnchor="middle" fontSize="11" fontWeight="700" fill="#2d3b2d">
                  {lvl.title.length > 24 ? lvl.title.slice(0, 23) + '…' : lvl.title}
                </text>
              </g>
              {!lvl.lesson && (
                <text y={r + 44} textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">{t('map.building')}</text>
              )}
            </g>
          );
        })}

        {current >= 0 && (
          <foreignObject x={pts[current].x + (pts[current].x > W / 2 ? -130 : 45)} y={pts[current].y - 60} width="90" height="90">
            <div className="map-fox"><Mascot id={mascot} size={80} /></div>
          </foreignObject>
        )}
      </svg>
    </div>
  );
}
