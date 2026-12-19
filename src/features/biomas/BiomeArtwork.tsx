import { useId } from 'react';
import type { BiomeId } from './types';
import styles from './BiomeMap.module.css';

export function RubiMarkerSvg({ size = 46 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" aria-hidden="true">
      <ellipse cx="48" cy="84" rx="22" ry="6" fill="rgba(10,16,30,0.3)" />
      <path d="M62 66c12-10 21-3 18 8-3 9-14 10-20 4z" fill="#e8772e" stroke="#3a1e12" strokeWidth="3.5" />
      <path d="M74 68c5 2 6 6 2 9-3 2-7 1-8-2 2-3 4-5 6-7z" fill="#fff2de" />
      <ellipse cx="48" cy="67" rx="18" ry="15" fill="#e8772e" stroke="#3a1e12" strokeWidth="3.5" />
      <ellipse cx="48" cy="69" rx="10" ry="10" fill="#fff2de" />
      <path d="M35 55 Q48 64 61 55 L58 63 Q48 69 38 63 Z" fill="#3dd6c6" stroke="#183d3b" strokeWidth="3" />
      <path d="M47 59 L55 69 L49 71 L45 61 Z" fill="#3dd6c6" stroke="#183d3b" strokeWidth="2.5" />
      <path d="M26 30 L34 10 L46 24 Z" fill="#e8772e" stroke="#3a1e12" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M70 30 L62 10 L50 24 Z" fill="#e8772e" stroke="#3a1e12" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M31 27 L35 16 L41 24 Z" fill="#ffd6b8" />
      <path d="M65 27 L61 16 L55 24 Z" fill="#ffd6b8" />
      <ellipse cx="48" cy="39" rx="25" ry="20" fill="#f28435" stroke="#3a1e12" strokeWidth="3.5" />
      <path d="M26 42 Q38 56 48 49 Q58 56 70 42 Q66 57 48 58 Q30 57 26 42 Z" fill="#fff4e3" />
      <rect x="30" y="18" width="16" height="10" rx="5" fill="#4f6d8a" stroke="#1f2c3a" strokeWidth="2.5" />
      <rect x="50" y="18" width="16" height="10" rx="5" fill="#4f6d8a" stroke="#1f2c3a" strokeWidth="2.5" />
      <line x1="46" y1="23" x2="50" y2="23" stroke="#1f2c3a" strokeWidth="3" />
      <circle cx="38" cy="38" r="4.5" fill="#231610" />
      <circle cx="39.5" cy="36.5" r="1.6" fill="#fff" />
      <circle cx="58" cy="38" r="4.5" fill="#231610" />
      <circle cx="59.5" cy="36.5" r="1.6" fill="#fff" />
      <ellipse cx="48" cy="45" rx="4" ry="2.8" fill="#2b1b14" />
      <path d="M43 49 Q48 53 53 49" fill="none" stroke="#2b1b14" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

interface SceneProps {
  biome: BiomeId;
  coords: readonly [number, number][];
  currentIndex: number;
  width: number;
  height: number;
  isNight: boolean;
}

export function BiomeArtworkSvg({ biome, coords, currentIndex, width, height, isNight }: SceneProps) {
  const gradId = useId().replace(/:/g, '');
  const pts = coords.map(([px, py]) => [(px * width) / 100, (py * height) / 100] as const);
  const last = pts[pts.length - 1];

  if (biome === 'city') {
    const skyTop = isNight ? '#0a1424' : '#c6e7eb';
    const skyBot = isNight ? '#162c3d' : '#eef7f4';
    const farBldg = isNight ? '#132638' : '#b7d4d9';
    const midBldg = isNight ? '#1c3648' : '#96bcc4';
    const groundCol = isNight ? '#122230' : '#dce8e4';
    const roadEdge = isNight ? '#284556' : '#f4f8f6';
    const roadFill = isNight ? '#203647' : '#536872';
    const roadDash = isNight ? '#38d9a0' : '#ffffff';
    const glassOn = isNight ? '#38d9a0' : '#e8fff5';
    const glassWarn = isNight ? '#ffd17a' : '#fff3cf';
    const accent = '#187c53';

    const skyline = [
      { x: 0.04, w: 0.09, h: 0.32, c: farBldg },
      { x: 0.14, w: 0.08, h: 0.42, c: midBldg },
      { x: 0.25, w: 0.1, h: 0.28, c: farBldg },
      { x: 0.38, w: 0.09, h: 0.38, c: midBldg },
      { x: 0.52, w: 0.11, h: 0.34, c: farBldg },
      { x: 0.66, w: 0.08, h: 0.44, c: midBldg },
      { x: 0.77, w: 0.1, h: 0.31, c: farBldg },
      { x: 0.89, w: 0.09, h: 0.39, c: midBldg },
    ];

    const routeD = pts
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`)
      .join(' ');

    return (
      <svg className={styles.svg} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <linearGradient id={`city-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBot} />
          </linearGradient>
          <linearGradient id={`city-hq-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e9c68" />
            <stop offset="100%" stopColor="#125e3f" />
          </linearGradient>
        </defs>
        <rect width={width} height={height} fill={`url(#city-${gradId})`} />

        {/* Horizonte de prédios com grade estilo planilha */}
        <g opacity={isNight ? 0.92 : 0.78}>
          {skyline.map((b, i) => {
            const bx = b.x * width;
            const bw = Math.max(24, b.w * width);
            const bh = b.h * height;
            const by = height * 0.48 - bh * 0.42;
            const cols = 3;
            const rows = 4;
            const cellW = (bw - 10) / cols;
            const cellH = Math.max(6, (bh - 18) / (rows + 2));
            return (
              <g key={`sky-${i}`}>
                <rect x={bx} y={by} width={bw} height={bh} rx={4} fill={b.c} />
                {Array.from({ length: rows }, (_, r) =>
                  Array.from({ length: cols }, (_, c) => (
                    <rect
                      key={`w-${r}-${c}`}
                      x={bx + 5 + c * cellW + 1}
                      y={by + 10 + r * (cellH + 3)}
                      width={Math.max(4, cellW - 3)}
                      height={Math.max(4, cellH - 2)}
                      rx={1.5}
                      fill={(i + r + c) % 4 === 0 ? glassWarn : glassOn}
                      opacity={isNight ? ((i + r + c) % 3 === 0 ? 0.85 : 0.35) : 0.52}
                    />
                  )),
                )}
              </g>
            );
          })}
        </g>

        {/* Piso / quadras do distrito */}
        <path
          d={`M 0 ${height * 0.48} Q ${width * 0.5} ${height * 0.42} ${width} ${height * 0.5} L ${width} ${height} L 0 ${height} Z`}
          fill={groundCol}
        />

        {/* Quadras sutis em formato de célula no pavimento */}
        <g stroke={isNight ? '#214252' : '#bdd4cf'} strokeWidth={1.2} opacity={0.55}>
          {[0.58, 0.72, 0.86].map((fy, i) => (
            <line key={`glh-${i}`} x1={0} y1={height * fy} x2={width} y2={height * fy} />
          ))}
          {[0.2, 0.4, 0.6, 0.8].map((fx, i) => (
            <line key={`glv-${i}`} x1={width * fx} y1={height * 0.48} x2={width * fx} y2={height} />
          ))}
        </g>

        {/* Avenida asfaltada conectando todas as missões */}
        {pts.length > 1 && (
          <g>
            <path d={routeD} fill="none" stroke={roadEdge} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
            <path d={routeD} fill="none" stroke={roadFill} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
            <path d={routeD} fill="none" stroke={roadDash} strokeWidth={2.5} strokeDasharray="10 10" strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
          </g>
        )}

        {/* Quarteirões / plataformas circulares sob cada etapa */}
        {pts.slice(0, -1).map(([x, y], idx) => (
          <g key={`plaza-${idx}`}>
            <ellipse cx={x} cy={y + 8} rx={36} ry={16} fill={isNight ? '#0a1622' : '#8ea8a3'} opacity={0.45} />
            <ellipse cx={x} cy={y + 2} rx={33} ry={14} fill={idx < currentIndex ? '#1f9163' : accent} stroke="#e9fff6" strokeWidth={2.4} />
          </g>
        ))}

        {/* Quiosque / Loja inicial */}
        {pts[0] && (
          <g transform={`translate(${pts[0][0] - 44}, ${pts[0][1] - 18})`} opacity={0.95}>
            <rect x={-16} y={-10} width={32} height={22} rx={3} fill={isNight ? '#2a4154' : '#f7f4eb'} stroke="#172f29" strokeWidth={2} />
            <path d="M -19 -10 L 19 -10 L 15 -20 L -15 -20 Z" fill="#187c53" stroke="#172f29" strokeWidth={2} />
            <rect x={-6} y={-2} width={12} height={14} rx={1.5} fill="#ffbd54" stroke="#172f29" strokeWidth={1.6} />
          </g>
        )}

        {/* Torre das Planilhas (sede final / boss) */}
        {last && (
          <g transform={`translate(${last[0]}, ${last[1] - 20})`}>
            <ellipse cx={0} cy={22} rx={48} ry={18} fill={isNight ? '#09131e' : '#7a9e95'} opacity={0.45} />
            <rect x={-26} y={-52} width={52} height={70} rx={6} fill={`url(#city-hq-${gradId})`} stroke="#0f2920" strokeWidth={2.4} />
            <rect x={-18} y={-44} width={10} height={9} rx={1.5} fill="#e8fff5" opacity={0.92} />
            <rect x={-5} y={-44} width={10} height={9} rx={1.5} fill="#ffd17a" opacity={0.95} />
            <rect x={8} y={-44} width={10} height={9} rx={1.5} fill="#e8fff5" opacity={0.92} />
            <rect x={-18} y={-31} width={10} height={9} rx={1.5} fill="#e8fff5" opacity={0.78} />
            <rect x={-5} y={-31} width={10} height={9} rx={1.5} fill="#e8fff5" opacity={0.92} />
            <rect x={8} y={-31} width={10} height={9} rx={1.5} fill="#e8fff5" opacity={0.78} />
            <rect x={-18} y={-18} width={10} height={9} rx={1.5} fill="#ffd17a" opacity={0.85} />
            <rect x={-5} y={-18} width={10} height={9} rx={1.5} fill="#e8fff5" opacity={0.88} />
            <rect x={8} y={-18} width={10} height={9} rx={1.5} fill="#e8fff5" opacity={0.88} />
            <rect x={-7} y={-3} width={14} height={21} rx={2} fill="#ffbd54" stroke="#0f2920" strokeWidth={1.8} />
            <line x1={0} y1={-52} x2={0} y2={-68} stroke="#0f2920" strokeWidth={2.4} />
            <circle cx={0} cy={-71} r={5} fill={isNight ? '#38d9a0' : '#ffbd54'} stroke="#0f2920" strokeWidth={1.8} />
          </g>
        )}
      </svg>
    );
  }

  if (biome === 'observatory') {
    const seaTop = isNight ? '#0b1630' : '#1b5f8c';
    const seaBot = isNight ? '#152d52' : '#40a2c7';
    const cliff = isNight ? '#28324b' : '#7a7570';
    const cliffCap = isNight ? '#29575c' : '#6cb574';
    const pierWood = isNight ? '#584c66' : '#c4a47c';
    const pierRim = isNight ? '#8c7ca1' : '#e6d3b3';

    const stars: [number, number][] = [
      [0.12, 0.14], [0.22, 0.08], [0.36, 0.12], [0.51, 0.07],
      [0.64, 0.15], [0.78, 0.09], [0.89, 0.18], [0.46, 0.24],
    ];

    return (
      <svg className={styles.svg} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <linearGradient id={`obs-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={seaTop} />
            <stop offset="100%" stopColor={seaBot} />
          </linearGradient>
        </defs>
        <rect width={width} height={height} fill={`url(#obs-${gradId})`} />

        {/* Constelação conectada no arco superior */}
        <g opacity={isNight ? 0.92 : 0.34}>
          <polyline
            points={stars.slice(0, 6).map(([sx, sy]) => `${sx * width},${sy * height}`).join(' ')}
            fill="none"
            stroke="#c7ecff"
            strokeWidth={1.6}
            strokeDasharray="4 6"
          />
          {stars.map(([sx, sy], i) => (
            <circle
              key={`st-${i}`}
              cx={sx * width}
              cy={sy * height}
              r={i % 2 === 0 ? 3 : 2.1}
              fill={i % 3 === 0 ? '#ffd97a' : '#eaf6ff'}
            />
          ))}
        </g>

        {/* Ondas costeiras suaves */}
        <g opacity={0.3} fill="none" stroke="#c8f0ff" strokeWidth={2.5} strokeLinecap="round">
          <path d={`M ${width * 0.06} ${height * 0.56} Q ${width * 0.22} ${height * 0.52} ${width * 0.38} ${height * 0.56}`} />
          <path d={`M ${width * 0.56} ${height * 0.88} Q ${width * 0.72} ${height * 0.84} ${width * 0.9} ${height * 0.88}`} />
          <path d={`M ${width * 0.26} ${height * 0.9} Q ${width * 0.38} ${height * 0.86} ${width * 0.5} ${height * 0.9}`} />
        </g>

        {/* Enseada rochosa principal onde repousa o Observatório Costeiro */}
        {last && (
          <g>
            <ellipse cx={last[0]} cy={last[1] + 12} rx={78} ry={34} fill={cliff} />
            <ellipse cx={last[0]} cy={last[1] + 2} rx={68} ry={26} fill={cliffCap} />
          </g>
        )}

        {/* Passarelas costeiras curvas conectando as plataformas */}
        {pts.slice(0, -1).map(([x1, y1], i) => {
          const [x2, y2] = pts[i + 1];
          const cx = (x1 + x2) / 2;
          const cy = (y1 + y2) / 2 + (i % 2 === 0 ? 10 : -8);
          const done = i < currentIndex;
          return (
            <g key={`pier-${i}`}>
              <path d={`M${x1} ${y1 + 5} Q${cx} ${cy} ${x2} ${y2 + 5}`} fill="none" stroke="rgba(10,16,30,0.34)" strokeWidth={15} strokeLinecap="round" />
              <path d={`M${x1} ${y1 + 2} Q${cx} ${cy - 2} ${x2} ${y2 + 2}`} fill="none" stroke={done ? '#ffb547' : pierWood} strokeWidth={10} strokeLinecap="round" />
              <path d={`M${x1} ${y1 + 2} Q${cx} ${cy - 2} ${x2} ${y2 + 2}`} fill="none" stroke={done ? '#fff2cc' : pierRim} strokeWidth={2.5} strokeDasharray="8 10" strokeLinecap="round" />
            </g>
          );
        })}

        {/* Decks circulares sobre a água em cada etapa */}
        {pts.slice(0, -1).map(([x, y], idx) => (
          <g key={`deck-${idx}`}>
            <ellipse cx={x} cy={y + 8} rx={36} ry={17} fill={cliff} opacity={0.85} />
            <ellipse cx={x} cy={y + 2} rx={34} ry={15} fill={pierWood} stroke={pierRim} strokeWidth={2.5} />
          </g>
        ))}

        {/* Farol das Constelações + cúpula astronômica na etapa final */}
        {last && (
          <g transform={`translate(${last[0]}, ${last[1] - 26})`}>
            {isNight && (
              <>
                <defs>
                  <linearGradient id={`obs-beam-${gradId}`} x1="0%" y1="50%" x2="100%" y2="50%">
                    <stop offset="0%" stopColor="#ffe599" stopOpacity="0.42" />
                    <stop offset="55%" stopColor="#ffd175" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#ffd175" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polygon
                  className={styles.animBeam}
                  points="-4,-49 178,-102 178,4"
                  fill={`url(#obs-beam-${gradId})`}
                />
              </>
            )}
            {/* Farol */}
            <path d="M-24,6 L-18,-44 L-2,-44 L4,6 Z" fill="#f7f4ec" stroke="#1b2638" strokeWidth={2.4} />
            <rect x={-22} y={-20} width={24} height={7} fill="#d64a40" />
            <rect x={-19} y={-36} width={18} height={7} fill="#d64a40" />
            <rect x={-18} y={-53} width={16} height={9} rx={2} fill="#ffe17a" stroke="#1b2638" strokeWidth={2} />
            <polygon points="-20,-53 -10,-65 0,-53" fill="#d64a40" stroke="#1b2638" strokeWidth={2} />
            {/* Cúpula do Observatório */}
            <rect x={6} y={-22} width={30} height={28} rx={5} fill="#e9eef7" stroke="#1b2638" strokeWidth={2.2} />
            <path d="M4 -20 A17 17 0 0 1 38 -20 Z" fill={isNight ? '#4472ad' : '#2d7fb8'} stroke="#1b2638" strokeWidth={2.2} />
            <rect x={24} y={-38} width={16} height={5.5} rx={3} transform="rotate(-32 24 -38)" fill="#ffb547" stroke="#1b2638" strokeWidth={1.8} />
          </g>
        )}
      </svg>
    );
  }

  if (biome === 'cloud') {
    const skyTop = isNight ? '#0a1026' : '#4a98dc';
    const skyBot = isNight ? '#281f4d' : '#dff2ff';
    const cloudCol = isNight ? '#2a375c' : '#ffffff';
    const cloudShadow = isNight ? '#19223e' : '#cfe5f7';
    const islandTop = isNight ? '#2e6b5c' : '#65bf67';
    const islandSide = isNight ? '#443c5e' : '#9c785c';
    const islandDeep = isNight ? '#2a2640' : '#6e523d';
    const bridgeCol = isNight ? '#8f724d' : '#c99357';

    return (
      <svg className={styles.svg} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <linearGradient id={`cloud-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBot} />
          </linearGradient>
        </defs>
        <rect width={width} height={height} fill={`url(#cloud-${gradId})`} />

        {isNight &&
          Array.from({ length: 28 }, (_, s) => {
            const sx = (((s * 97) % 96) * width) / 100 + 8;
            const sy = (((s * 53) % 72) * height) / 100 + 10;
            return (
              <circle
                key={s}
                cx={sx}
                cy={sy}
                r={(s % 3) * 0.7 + 1.1}
                fill="#fff7d6"
                opacity={0.35 + (s % 5) * 0.13}
              />
            );
          })}

        <g className={styles.animCloud} opacity={0.88}>
          <ellipse cx={width * 0.2} cy={height * 0.18} rx={58} ry={22} fill={cloudShadow} />
          <ellipse cx={width * 0.2} cy={height * 0.16} rx={52} ry={20} fill={cloudCol} />
          <circle cx={width * 0.16} cy={height * 0.14} r={18} fill={cloudCol} />
        </g>
        <g className={styles.animCloudSlow} opacity={0.82}>
          <ellipse cx={width * 0.74} cy={height * 0.76} rx={72} ry={24} fill={cloudShadow} />
          <ellipse cx={width * 0.74} cy={height * 0.74} rx={66} ry={22} fill={cloudCol} />
          <circle cx={width * 0.7} cy={height * 0.71} r={22} fill={cloudCol} />
        </g>

        {pts.slice(0, -1).map(([x1, y1], i) => {
          const [x2, y2] = pts[i + 1];
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2 + 12;
          const done = i < currentIndex;
          const stroke = done ? (isNight ? '#ffb547' : '#e59318') : bridgeCol;
          return (
            <g key={`bridge-${i}`}>
              <path d={`M${x1} ${y1 + 4} Q${mx} ${my} ${x2} ${y2 + 4}`} fill="none" stroke="#2c1d13" strokeWidth={13} strokeLinecap="round" opacity={0.25} />
              <path d={`M${x1} ${y1 + 2} Q${mx} ${my - 2} ${x2} ${y2 + 2}`} fill="none" stroke={stroke} strokeWidth={8.5} strokeLinecap="round" />
              <path d={`M${x1} ${y1 + 2} Q${mx} ${my - 2} ${x2} ${y2 + 2}`} fill="none" stroke={isNight ? '#ffe3a8' : '#fff3cf'} strokeWidth={2.5} strokeDasharray="10 12" strokeLinecap="round" />
            </g>
          );
        })}

        {pts.map(([x, y], idx) => {
          const isLast = idx === pts.length - 1;
          const rx = isLast ? 62 : 46;
          const ry = isLast ? 28 : 21;
          const drop = isLast ? 44 : 32;
          return (
            <g key={`island-${idx}`} className={idx % 3 === 1 ? styles.animBob : undefined}>
              <path d={`M${x - rx} ${y + 6} L${x - rx * 0.52} ${y + drop + 12} L${x} ${y + drop + 22} L${x + rx * 0.52} ${y + drop + 10} L${x + rx} ${y + 6} Z`} fill={islandDeep} />
              <path d={`M${x - rx} ${y + 6} L${x - rx * 0.35} ${y + drop} L${x + rx * 0.25} ${y + drop + 8} L${x + rx} ${y + 6} Z`} fill={islandSide} opacity={0.9} />
              <ellipse cx={x} cy={y + 6} rx={rx} ry={ry} fill={islandTop} stroke={isNight ? '#1c423b' : '#408f46'} strokeWidth={2.5} />
              {idx % 2 === 0 && !isLast && (
                <path d={`M${x - 14} ${y + 18} L${x - 10} ${y + drop + 40}`} stroke={isNight ? '#58a8e8' : '#7dd7fa'} strokeWidth={5.5} strokeLinecap="round" opacity={0.5} />
              )}
            </g>
          );
        })}

        {last && (
          <g transform={`translate(${last[0]}, ${last[1] - 30})`}>
            <rect x={-20} y={-32} width={40} height={38} rx={7} fill={isNight ? '#d2dcef' : '#f4f7fb'} stroke="#2f3f58" strokeWidth={2.5} />
            <path d="M-23 -30 A23 23 0 0 1 23 -30 Z" fill={isNight ? '#3d6ea8' : '#2d7fb8'} stroke="#1b2c44" strokeWidth={2.5} />
            <rect x={5} y={-48} width={20} height={7} rx={3.5} transform="rotate(-28 5 -48)" fill="#ffb547" stroke="#2f3f58" strokeWidth={2} />
            {isNight && <circle cx={0} cy={-54} r={11} fill="#3dd6c6" opacity={0.35} />}
          </g>
        )}
      </svg>
    );
  }

  // Bioma Floresta dos Rios: duas nascentes convergindo, clareiras e Farol das Águas
  const bgTop = isNight ? '#112529' : '#64b86a';
  const bgBot = isNight ? '#0a1820' : '#3a8c4e';
  const clearingCol = isNight ? '#1f423d' : '#95d46e';
  const waterCol = isNight ? '#1e5c8c' : '#2db4d8';
  const waterFoam = isNight ? '#76c5ff' : '#c6f4ff';
  const treeDark = isNight ? '#163d34' : '#286c43';
  const treeLight = isNight ? '#21584b' : '#3c9455';
  const forkA = `M ${width * 0.05} ${height * 0.06} C ${width * 0.28} ${height * 0.22}, ${width * 0.38} ${height * 0.38}, ${width * 0.5} ${height * 0.5}`;
  const forkB = `M ${width * 0.74} ${height * 0.04} C ${width * 0.62} ${height * 0.24}, ${width * 0.56} ${height * 0.38}, ${width * 0.5} ${height * 0.5}`;
  const mainRiver = `M ${width * 0.5} ${height * 0.5} C ${width * 0.44} ${height * 0.68}, ${width * 0.6} ${height * 0.82}, ${width * 0.52} ${height * 1.02}`;

  const trees: [number, number][] = [
    [0.08, 0.34], [0.12, 0.48], [0.22, 0.16], [0.88, 0.56], [0.9, 0.72], [0.14, 0.88], [0.91, 0.36],
  ];

  return (
    <svg className={styles.svg} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id={`river-${gradId}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bgTop} />
          <stop offset="100%" stopColor={bgBot} />
        </linearGradient>
      </defs>
      <rect width={width} height={height} fill={`url(#river-${gradId})`} />

      <path d={forkA} fill="none" stroke={isNight ? '#10344f' : '#238ba8'} strokeWidth={38} strokeLinecap="round" />
      <path d={forkB} fill="none" stroke={isNight ? '#10344f' : '#238ba8'} strokeWidth={34} strokeLinecap="round" />
      <path d={mainRiver} fill="none" stroke={isNight ? '#10344f' : '#238ba8'} strokeWidth={52} strokeLinecap="round" />
      <path d={forkA} fill="none" stroke={waterCol} strokeWidth={26} strokeLinecap="round" />
      <path d={forkB} fill="none" stroke={waterCol} strokeWidth={24} strokeLinecap="round" />
      <path d={mainRiver} fill="none" stroke={waterCol} strokeWidth={40} strokeLinecap="round" />
      <path className={styles.animWater} d={forkA} fill="none" stroke={waterFoam} strokeWidth={3.5} strokeDasharray="14 28" strokeLinecap="round" opacity={0.65} />
      <path className={styles.animWater} d={forkB} fill="none" stroke={waterFoam} strokeWidth={3.5} strokeDasharray="14 28" strokeLinecap="round" opacity={0.65} />
      <path className={styles.animWater} d={mainRiver} fill="none" stroke={waterFoam} strokeWidth={4.5} strokeDasharray="18 30" strokeLinecap="round" opacity={0.65} />

      {pts.map(([x, y], idx) => (
        <ellipse key={`clear-${idx}`} cx={x} cy={y + 4} rx={idx === pts.length - 1 ? 52 : 38} ry={idx === pts.length - 1 ? 28 : 21} fill={clearingCol} opacity={0.9} />
      ))}

      {trees.map(([tx, ty], i) => (
        <g key={`tree-${i}`} transform={`translate(${tx * width}, ${ty * height})`}>
          <ellipse cx={0} cy={14} rx={14} ry={5} fill="rgba(0,0,0,0.2)" />
          <polygon points="0,-20 -14,12 14,12" fill={i % 2 === 0 ? treeDark : treeLight} />
          <polygon points="0,-30 -11,-4 11,-4" fill={treeLight} />
        </g>
      ))}

      {pts.slice(0, -1).map(([x1, y1], i) => {
        const [x2, y2] = pts[i + 1];
        const done = i < currentIndex;
        const col = done ? '#ffb547' : isNight ? '#8f89ab' : '#edd59f';
        return (
          <g key={`path-${i}`}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1c2720" strokeWidth={12} strokeLinecap="round" opacity={0.22} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={7} strokeLinecap="round" strokeDasharray={done ? undefined : '12 10'} />
          </g>
        );
      })}

      {last && (
        <g transform={`translate(${last[0]}, ${last[1] - 28})`}>
          {isNight && <polygon className={styles.animBeam} points="0,-42 135,-84 135,-6" fill="#ffd97a" opacity={0.34} />}
          <path d="M-14,0 L-8,-40 L8,-40 L14,0 Z" fill="#f7f4eb" stroke="#22303a" strokeWidth={2.5} />
          <rect x={-12} y={-16} width={24} height={7} fill="#d84a3e" />
          <rect x={-9} y={-30} width={18} height={7} fill="#d84a3e" />
          <rect x={-8} y={-49} width={16} height={9} rx={2} fill="#ffe17a" stroke="#22303a" strokeWidth={2} />
          <polygon points="-10,-49 0,-60 10,-49" fill="#d84a3e" stroke="#22303a" strokeWidth={2} />
        </g>
      )}

      {isNight &&
        [
          [0.32, 0.44], [0.56, 0.62], [0.42, 0.72], [0.7, 0.34],
        ].map(([fx, fy], i) => (
          <circle
            key={`ff-${i}`}
            className={styles.animFirefly}
            style={{ animationDelay: `${i * 0.6}s` }}
            cx={fx * width}
            cy={fy * height}
            r={4}
            fill="#ffd97a"
          />
        ))}
    </svg>
  );
}
