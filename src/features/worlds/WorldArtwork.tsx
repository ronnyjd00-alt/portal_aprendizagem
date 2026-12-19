import { useId } from 'react';
import type { WorldTrackId } from './contract';

interface WorldArtworkProps {
  trackId: WorldTrackId;
  coords: readonly [number, number][];
  width: number;
  height: number;
  isNight: boolean;
  currentIndex: number;
}

const PALETTES: Record<
  WorldTrackId,
  { daySky: [string, string]; nightSky: [string, string]; groundDay: string; groundNight: string; roadDay: string; roadNight: string; accent: string }
> = {
  sql: {
    daySky: ['#8cc8eb', '#e0f4ff'],
    nightSky: ['#0b1630', '#1c2f52'],
    groundDay: '#7cc285',
    groundNight: '#16353a',
    roadDay: '#e8d7b2',
    roadNight: '#536278',
    accent: '#0c8f83',
  },
  excel: {
    daySky: ['#c6e7eb', '#eef7f4'],
    nightSky: ['#0a1424', '#162c3d'],
    groundDay: '#dce8e4',
    groundNight: '#122230',
    roadDay: '#536872',
    roadNight: '#203647',
    accent: '#187c53',
  },
  python: {
    daySky: ['#a8e0d8', '#e8fbf4'],
    nightSky: ['#0a1c22', '#17383a'],
    groundDay: '#5fa88a',
    groundNight: '#132d2d',
    roadDay: '#2d5354',
    roadNight: '#1f3e42',
    accent: '#d98a12',
  },
  powerbi: {
    daySky: ['#c5c9f5', '#edf0ff'],
    nightSky: ['#10122a', '#24234e'],
    groundDay: '#d7daf2',
    groundNight: '#1a1c3b',
    roadDay: '#494e87',
    roadNight: '#34366b',
    accent: '#7c5ce0',
  },
  english: {
    daySky: ['#a8d5f2', '#f7f1e3'],
    nightSky: ['#141a30', '#2a2b4d'],
    groundDay: '#e3dbc8',
    groundNight: '#24243b',
    roadDay: '#6d625a',
    roadNight: '#3e394d',
    accent: '#e0662a',
  },
  spanish: {
    daySky: ['#f6cfa6', '#fff2df'],
    nightSky: ['#22131c', '#3d222b'],
    groundDay: '#ebd3b7',
    groundNight: '#2e1d24',
    roadDay: '#8e5a44',
    roadNight: '#523438',
    accent: '#cf4842',
  },
  portuguese: {
    daySky: ['#b5e4cd', '#eefaf2'],
    nightSky: ['#0e211b', '#1b3830'],
    groundDay: '#79b88b',
    groundNight: '#152e27',
    roadDay: '#d9ccb2',
    roadNight: '#384c47',
    accent: '#187c53',
  },
};

/**
 * Cenário SVG inline leve e reconhecível pela silhueta para cada uma das 6 trilhas.
 * Sem WebGL, sem downloads externos e sem animações contínuas pesadas.
 */
export function WorldArtwork({ trackId, coords, width, height, isNight, currentIndex }: WorldArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const pal = PALETTES[trackId];
  const [sky0, sky1] = isNight ? pal.nightSky : pal.daySky;
  const ground = isNight ? pal.groundNight : pal.groundDay;
  const road = isNight ? pal.roadNight : pal.roadDay;
  const pts = coords.map(([x, y]) => [(x * width) / 100, (y * height) / 100] as const);
  const first = pts[0];
  const last = pts[pts.length - 1];
  const pathD = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
    >
      <defs>
        <linearGradient id={`wsky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky0} />
          <stop offset="100%" stopColor={sky1} />
        </linearGradient>
      </defs>
      <rect width={width} height={height} fill={`url(#wsky-${uid})`} />

      {/* Sol / lua discreta */}
      <circle
        cx={width * 0.14}
        cy={height * 0.18}
        r={Math.min(width, height) * 0.06}
        fill={isNight ? '#ffe6a3' : '#fff8d9'}
        opacity={isNight ? 0.72 : 0.9}
      />

      {/* SQL: Investigação urbana, rio com ponte e lupa sutil */}
      {trackId === 'sql' && (
        <g>
          <path
            d={`M ${width * 0.36} 0 C ${width * 0.28} ${height * 0.35}, ${width * 0.58} ${height * 0.62}, ${width * 0.48} ${height}`}
            fill="none"
            stroke={isNight ? '#1f5a8a' : '#40b4de'}
            strokeWidth={Math.max(26, width * 0.05)}
            opacity={0.78}
          />
          <path
            d={`M 0 ${height * 0.48} Q ${width * 0.5} ${height * 0.4} ${width} ${height * 0.52} L ${width} ${height} L 0 ${height} Z`}
            fill={ground}
            opacity={0.68}
          />
          {/* Ponte sobre o rio */}
          <rect
            x={width * 0.36}
            y={height * 0.49}
            width={width * 0.2}
            height={10}
            rx={4}
            fill={isNight ? '#7a634c' : '#c99357'}
          />
          {/* Marco de investigação (lupa) */}
          <g transform={`translate(${width * 0.78}, ${height * 0.28})`} opacity={0.45}>
            <circle cx={0} cy={0} r={14} fill="none" stroke={isNight ? '#62efe0' : '#0b6a53'} strokeWidth={4} />
            <line x1={10} y1={10} x2={22} y2={22} stroke={isNight ? '#62efe0' : '#0b6a53'} strokeWidth={4.5} strokeLinecap="round" />
          </g>
        </g>
      )}

      {/* EXCEL: Distrito comercial com prédios em grade, loja e caixas de entrega */}
      {trackId === 'excel' && (
        <g opacity={isNight ? 0.92 : 0.85}>
          {[0.05, 0.17, 0.31, 0.45, 0.6, 0.74, 0.87].map((fx, i) => {
            const bw = Math.max(24, width * 0.085);
            const bh = height * (0.24 + (i % 3) * 0.09);
            const by = height * 0.54 - bh * 0.56;
            return (
              <g key={fx}>
                <rect x={fx * width} y={by} width={bw} height={bh} rx={4} fill={isNight ? '#192f42' : '#96bdb8'} />
                {[0.22, 0.46, 0.7].map((wy) => (
                  <g key={wy}>
                    <rect x={fx * width + 5} y={by + bh * wy} width={(bw - 14) / 2} height={6} rx={1.5} fill={isNight ? '#38d9a0' : '#e8fff5'} opacity={0.7} />
                    <rect x={fx * width + 8 + (bw - 14) / 2} y={by + bh * wy} width={(bw - 14) / 2} height={6} rx={1.5} fill={isNight ? '#ffd17a' : '#fff3cf'} opacity={0.6} />
                  </g>
                ))}
              </g>
            );
          })}
          <path d={`M 0 ${height * 0.5} Q ${width * 0.5} ${height * 0.45} ${width} ${height * 0.52} L ${width} ${height} L 0 ${height} Z`} fill={ground} />
          {/* Caixas de entrega próximas à loja */}
          <g transform={`translate(${width * 0.24}, ${height * 0.74})`} opacity={0.85}>
            <rect x={0} y={0} width={14} height={12} rx={2} fill="#c99357" stroke="#3a2818" strokeWidth={1.2} />
            <rect x={16} y={3} width={11} height={9} rx={2} fill="#e0b072" stroke="#3a2818" strokeWidth={1.2} />
          </g>
        </g>
      )}

      {/* PYTHON: Floresta tecnológica com estufas, laços/engrenagens e circuitos */}
      {trackId === 'python' && (
        <g>
          {[0.18, 0.52, 0.82].map((fx, i) => (
            <path
              key={fx}
              d={`M ${width * fx - 40} ${height * 0.48} A 40 34 0 0 1 ${width * fx + 40} ${height * 0.48} Z`}
              fill={isNight ? '#1c4f52' : '#7fd4bf'}
              stroke={isNight ? '#4be0cf' : '#256e5f'}
              strokeWidth={2}
              opacity={0.78 + i * 0.05}
            />
          ))}
          <path d={`M 0 ${height * 0.48} L ${width} ${height * 0.48} L ${width} ${height} L 0 ${height} Z`} fill={ground} />
          {/* Engrenagens / laços */}
          <g transform={`translate(${width * 0.74}, ${height * 0.68})`} opacity={0.35} fill="none" stroke={pal.accent} strokeWidth={3}>
            <circle cx={0} cy={0} r={16} strokeDasharray="6 4" />
            <circle cx={24} cy={-12} r={10} strokeDasharray="4 3" />
          </g>
          <g stroke={pal.accent} strokeWidth={1.8} opacity={0.32} fill="none">
            <path d={`M 0 ${height * 0.68} H ${width * 0.4} L ${width * 0.46} ${height * 0.74} H ${width}`} />
            <path d={`M 0 ${height * 0.84} H ${width * 0.6} L ${width * 0.66} ${height * 0.78} H ${width}`} />
          </g>
        </g>
      )}

      {/* POWER BI: Observatório com constelações, barras de gráfico e cúpula */}
      {trackId === 'powerbi' && (
        <g>
          <polyline
            points={`${width * 0.2},${height * 0.2} ${width * 0.36},${height * 0.14} ${width * 0.56},${height * 0.22} ${width * 0.74},${height * 0.12}`}
            fill="none"
            stroke={isNight ? '#c7ecff' : '#5f5aa8'}
            strokeWidth={1.6}
            strokeDasharray="4 6"
            opacity={0.55}
          />
          {[0.2, 0.36, 0.56, 0.74].map((fx, i) => (
            <circle key={fx} cx={width * fx} cy={height * [0.2, 0.14, 0.22, 0.12][i]} r={3.2} fill="#ffd17a" />
          ))}
          <path d={`M 0 ${height * 0.5} Q ${width * 0.5} ${height * 0.42} ${width} ${height * 0.52} L ${width} ${height} L 0 ${height} Z`} fill={ground} />
          {/* Pavilhão de barras de indicador */}
          <g transform={`translate(${width * 0.18}, ${height * 0.66})`} opacity={0.65}>
            <rect x={0} y={14} width={10} height={20} rx={2} fill={pal.accent} />
            <rect x={14} y={6} width={10} height={28} rx={2} fill="#ffb547" />
            <rect x={28} y={0} width={10} height={34} rx={2} fill={pal.accent} />
          </g>
        </g>
      )}

      {/* INGLÊS: Estação central, livraria e café */}
      {trackId === 'english' && (
        <g>
          <path d={`M 0 ${height * 0.48} Q ${width * 0.5} ${height * 0.42} ${width} ${height * 0.5} L ${width} ${height} L 0 ${height} Z`} fill={ground} />
          {[0.18, 0.5, 0.8].map((fx, idx) => (
            <g key={fx} transform={`translate(${fx * width}, ${height * 0.44})`}>
              <rect x={-26} y={-28} width={52} height={36} rx={5} fill={isNight ? '#2c3048' : '#fff7eb'} stroke={pal.accent} strokeWidth={2} />
              <path d="M -30 -28 L 30 -28 L 22 -42 L -22 -42 Z" fill={idx === 1 ? '#1e4f7a' : pal.accent} opacity={0.92} />
              <rect x={-7} y={-10} width={14} height={18} rx={2} fill={isNight ? '#ffd17a' : '#ffbd54'} />
              {idx === 1 && <circle cx={0} cy={-20} r={6} fill="#fff7eb" stroke="#1e4f7a" strokeWidth={1.6} />}
            </g>
          ))}
        </g>
      )}

      {/* ESPANHOL & PORTUGUÊS: Praça com arcos de mercado, terraços e bondinho */}
      {(trackId === 'spanish' || trackId === 'portuguese') && (
        <g>
          <path d={`M 0 ${height * 0.48} Q ${width * 0.5} ${height * 0.4} ${width} ${height * 0.5} L ${width} ${height} L 0 ${height} Z`} fill={ground} />
          {[0.16, 0.48, 0.8].map((fx) => (
            <g key={fx} transform={`translate(${fx * width}, ${height * 0.44})`}>
              <rect x={-28} y={-26} width={56} height={34} rx={4} fill={isNight ? '#3a232b' : '#fff4e4'} stroke={pal.accent} strokeWidth={2} />
              <path d="M -32 -26 L 32 -26 L 24 -40 L -24 -40 Z" fill={pal.accent} opacity={0.92} />
              <path d="M -12 8 L -12 -6 A 12 12 0 0 1 12 -6 L 12 8 Z" fill={isNight ? '#ffb547' : '#e0894a'} opacity={0.85} />
            </g>
          ))}
          <line x1={0} y1={height * 0.78} x2={width} y2={height * 0.78} stroke={isNight ? '#ffd17a' : '#8e5a44'} strokeWidth={2} strokeDasharray="8 6" opacity={0.45} />
        </g>
      )}

      {/* Trilha principal conectando as fases */}
      {pts.length > 1 && (
        <g>
          <path d={pathD} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
          <path d={pathD} fill="none" stroke={road} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
          <path d={pathD} fill="none" stroke={pal.accent} strokeWidth={2.5} strokeDasharray="9 9" strokeLinecap="round" opacity={0.9} />
        </g>
      )}

      {/* Plataformas das etapas */}
      {pts.map(([x, y], idx) => (
        <ellipse
          key={idx}
          cx={x}
          cy={y + 6}
          rx={idx === pts.length - 1 ? 34 : 26}
          ry={idx === pts.length - 1 ? 14 : 11}
          fill={idx < currentIndex ? '#ffbd54' : pal.accent}
          opacity={0.34}
        />
      ))}

      {/* Marco de início (bandeirola discreta) */}
      {first && pts.length > 1 && (
        <g transform={`translate(${first[0] - 28}, ${first[1] - 12})`} opacity={0.85}>
          <line x1={0} y1={0} x2={0} y2={-22} stroke="#102028" strokeWidth={2.5} />
          <polygon points="0,-22 16,-16 0,-10" fill={pal.accent} stroke="#102028" strokeWidth={1.2} />
        </g>
      )}

      {/* Marco final do mundo */}
      {last && (
        <g transform={`translate(${last[0]}, ${last[1] - 24})`}>
          <rect x={-18} y={-32} width={36} height={40} rx={5} fill={pal.accent} stroke="#102028" strokeWidth={2.2} />
          <polygon points="-22,-32 0,-50 22,-32" fill="#ffbd54" stroke="#102028" strokeWidth={2.2} />
          <rect x={-6} y={-10} width={12} height={18} rx={2} fill="#fff3cf" />
        </g>
      )}
    </svg>
  );
}
