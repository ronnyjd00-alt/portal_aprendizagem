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
    accent: '#ffb547',
  },
  powerbi: {
    daySky: ['#c5c9f5', '#edf0ff'],
    nightSky: ['#10122a', '#24234e'],
    groundDay: '#d7daf2',
    groundNight: '#1a1c3b',
    roadDay: '#494e87',
    roadNight: '#34366b',
    accent: '#8f72ff',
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
 * Cenário SVG inline leve e distinto para cada uma das 6 trilhas (sem WebGL, sem downloads externos).
 */
export function WorldArtwork({ trackId, coords, width, height, isNight, currentIndex }: WorldArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const pal = PALETTES[trackId];
  const [sky0, sky1] = isNight ? pal.nightSky : pal.daySky;
  const ground = isNight ? pal.groundNight : pal.groundDay;
  const road = isNight ? pal.roadNight : pal.roadDay;
  const pts = coords.map(([x, y]) => [(x * width) / 100, (y * height) / 100] as const);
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
        cy={height * 0.16}
        r={Math.min(width, height) * 0.055}
        fill={isNight ? '#ffe6a3' : '#fff8d9'}
        opacity={isNight ? 0.72 : 0.9}
      />

      {/* Silhueta / marcos específicos de cada trilha */}
      {trackId === 'sql' && (
        <g>
          {/* Rio sinuoso cruzando a Cidade dos Dados */}
          <path
            d={`M ${width * 0.36} 0 C ${width * 0.28} ${height * 0.35}, ${width * 0.56} ${height * 0.62}, ${width * 0.48} ${height}`}
            fill="none"
            stroke={isNight ? '#1f5a8a' : '#40b4de'}
            strokeWidth={Math.max(30, width * 0.05)}
            opacity={0.78}
          />
          <path
            d={`M 0 ${height * 0.46} Q ${width * 0.5} ${height * 0.38} ${width} ${height * 0.5} L ${width} ${height} L 0 ${height} Z`}
            fill={ground}
            opacity={0.75}
          />
        </g>
      )}

      {(trackId === 'excel' || trackId === 'powerbi') && (
        <g opacity={isNight ? 0.9 : 0.8}>
          {[0.05, 0.16, 0.29, 0.43, 0.58, 0.72, 0.86].map((fx, i) => {
            const bw = Math.max(26, width * 0.085);
            const bh = height * (0.22 + (i % 3) * 0.08);
            const by = height * 0.52 - bh * 0.55;
            return (
              <g key={fx}>
                <rect x={fx * width} y={by} width={bw} height={bh} rx={4} fill={isNight ? '#192a40' : '#9cc0be'} opacity={0.85} />
                {[0.2, 0.45, 0.7].map((wy) => (
                  <rect
                    key={wy}
                    x={fx * width + 6}
                    y={by + bh * wy}
                    width={bw - 12}
                    height={6}
                    rx={2}
                    fill={trackId === 'powerbi' ? (wy === 0.45 ? '#ffb547' : '#a993ff') : '#4be0a5'}
                    opacity={isNight ? 0.6 : 0.55}
                  />
                ))}
              </g>
            );
          })}
          <path d={`M 0 ${height * 0.5} Q ${width * 0.5} ${height * 0.44} ${width} ${height * 0.52} L ${width} ${height} L 0 ${height} Z`} fill={ground} />
        </g>
      )}

      {trackId === 'python' && (
        <g>
          {/* Estufas tecnológicas + linhas de circuito */}
          {[0.18, 0.52, 0.82].map((fx, i) => (
            <path
              key={fx}
              d={`M ${width * fx - 44} ${height * 0.46} A 44 38 0 0 1 ${width * fx + 44} ${height * 0.46} Z`}
              fill={isNight ? '#1c4f52' : '#7fd4bf'}
              stroke={isNight ? '#4be0cf' : '#256e5f'}
              strokeWidth={2}
              opacity={0.75 + i * 0.06}
            />
          ))}
          <path d={`M 0 ${height * 0.46} L ${width} ${height * 0.46} L ${width} ${height} L 0 ${height} Z`} fill={ground} />
          <g stroke={pal.accent} strokeWidth={1.8} opacity={0.3} fill="none">
            <path d={`M 0 ${height * 0.68} H ${width * 0.42} L ${width * 0.48} ${height * 0.74} H ${width}`} />
            <path d={`M 0 ${height * 0.84} H ${width * 0.6} L ${width * 0.66} ${height * 0.78} H ${width}`} />
          </g>
        </g>
      )}

      {(trackId === 'english' || trackId === 'spanish' || trackId === 'portuguese') && (
        <g>
          <path d={`M 0 ${height * 0.46} Q ${width * 0.5} ${height * 0.4} ${width} ${height * 0.48} L ${width} ${height} L 0 ${height} Z`} fill={ground} />
          {[0.16, 0.48, 0.8].map((fx) => (
            <g key={fx} transform={`translate(${fx * width}, ${height * 0.42})`}>
              <rect x={-26} y={-28} width={52} height={36} rx={5} fill={isNight ? '#2c3048' : '#fff7eb'} stroke={pal.accent} strokeWidth={2} />
              <path d="M -30 -28 L 30 -28 L 22 -42 L -22 -42 Z" fill={pal.accent} opacity={0.92} />
              <rect x={-7} y={-10} width={14} height={18} rx={2} fill={isNight ? '#ffd17a' : '#ffbd54'} />
            </g>
          ))}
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
          rx={idx === pts.length - 1 ? 36 : 28}
          ry={idx === pts.length - 1 ? 15 : 12}
          fill={idx < currentIndex ? '#ffbd54' : pal.accent}
          opacity={0.34}
        />
      ))}

      {/* Marco final do mundo */}
      {last && (
        <g transform={`translate(${last[0]}, ${last[1] - 26})`}>
          <rect x={-20} y={-34} width={40} height={44} rx={6} fill={pal.accent} stroke="#102028" strokeWidth={2.2} />
          <polygon points="-24,-34 0,-54 24,-34" fill="#ffbd54" stroke="#102028" strokeWidth={2.2} />
          <rect x={-6} y={-10} width={12} height={20} rx={2} fill="#fff3cf" />
        </g>
      )}
    </svg>
  );
}
