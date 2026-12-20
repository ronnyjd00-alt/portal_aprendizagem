import type { CourseKey, DayPhase, HomeVisualVariant } from './data';

export function PeriodIcon({ phase }: { phase: DayPhase }) {
  if (phase === 'manha') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="5" fill="#F2B544" />
        <path
          d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"
          stroke="#F2B544"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (phase === 'tarde') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="9" cy="10" r="5" fill="#EE9A45" />
        <path
          d="M8 19h10a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.4A2.8 2.8 0 0 0 8 19Z"
          fill="#EBD2B8"
        />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15 3a8 8 0 1 0 6 13A7 7 0 0 1 15 3Z" fill="#E7D9A6" />
      <circle cx="6" cy="5" r="1.1" fill="#E7D9A6" />
    </svg>
  );
}

export function FlameIcon({ active, size = 18 }: { active: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="p-flame-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6B04A" />
          <stop offset="1" stopColor="#D9562A" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.5c.6 3-1.8 4.6-3.3 6.6C7.3 11 6 12.8 6 15.2A6 6 0 0 0 18 15c0-2.6-1.3-4.4-2.6-5.7.1 1.6-.6 2.9-1.7 3.4.6-3.4-.4-7.2-1.7-10.2Z"
        fill={active ? 'url(#p-flame-grad)' : 'none'}
        stroke={active ? 'none' : 'currentColor'}
        strokeWidth="1.6"
      />
      {active && (
        <path
          d="M12 13.5c-1.2 1.2-2 2.2-2 3.4a2 2 0 0 0 4 0c0-1.2-.8-2.2-2-3.4Z"
          fill="#FFE2A6"
        />
      )}
    </svg>
  );
}

export function GoalRing({ pct, size = 54, stroke = 6, met = false }: { pct: number; size?: number; stroke?: number; met?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, pct));
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      style={{ transform: 'rotate(-90deg)' }}
    >
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ph-sf2)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={met ? 'var(--ph-good)' : 'var(--ph-flame)'}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${c * clamped} ${c}`}
      />
    </svg>
  );
}

export function RubiFace({ variant, size = 36, phase }: { variant: HomeVisualVariant; size?: number; phase: DayPhase }) {
  if (variant === 'h3a-rubi') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19" fill="var(--ph-soft)" />
        <path d="M8 10l8 7h8l8-7-2 14c0 8-5 12-10 12S10 32 10 24Z" fill="#E07A35" />
        <path d="M10 24c2.5 7 5.5 10 10 10s7.5-3 10-10c-3.5 1.8-6.5 2.5-10 2.5s-6.5-.7-10-2.5Z" fill="#FFF4E8" />
        <path d="M10.5 12.5l4.2 4.2-3.4.8ZM29.5 12.5l-4.2 4.2 3.4.8Z" fill="#5A2E14" />
        <circle cx="15.8" cy="21.5" r="1.5" fill="#2A211B" />
        <circle cx="24.2" cy="21.5" r="1.5" fill="#2A211B" />
        <path d="M18.2 26h3.6L20 28Z" fill="#2A211B" />
        {phase === 'noite' && <circle cx="33" cy="6" r="2" fill="#FFD58A" />}
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="var(--ph-soft)" />
      <path d="M9 18c0-7 5-11 11-11s11 4 11 11c-2-3-6-4-11-4s-9 1-11 4Z" fill="#3B2328" />
      <circle cx="20" cy="21" r="10" fill="#E9BE98" />
      <path d="M10 17c2-5 6-7 10-7s8 2 10 7c-3-2-6-3-10-3s-7 1-10 3Z" fill="#3B2328" />
      <circle cx="16.5" cy="21" r="1.3" fill="#2A2024" />
      <circle cx="23.5" cy="21" r="1.3" fill="#2A2024" />
      <path d="M16.5 25c2 1.6 5 1.6 7 0" stroke="#7A3B44" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M27 10l3-3 3 3-3 4Z" fill="#C2274D" />
      {phase === 'noite' && <circle cx="33" cy="6" r="2" fill="#FFD58A" />}
    </svg>
  );
}

export function HomeSceneSvg({
  kind,
  phase,
  variant,
  height = 152,
}: {
  kind: 'loja' | 'cafe';
  phase: DayPhase;
  variant: HomeVisualVariant;
  height?: number;
}) {
  const sky = phase === 'manha' ? ['#CFE6F3', '#F8E8C6'] : phase === 'tarde' ? ['#F4B978', '#F6DDB0'] : ['#1B2240', '#3A3F6A'];
  const night = phase === 'noite';
  const wall = night ? '#463B4E' : kind === 'loja' ? '#F2E5D3' : '#EBDCCB';
  const wall2 = night ? '#362D3D' : kind === 'loja' ? '#E7D5BE' : '#DCC6AF';
  const floor = night ? '#2C2430' : '#C99D78';
  const accentColor = variant === 'h3a-rubi' ? '#C4541B' : '#B3264A';
  const accentDark = variant === 'h3a-rubi' ? '#8E3911' : '#8E1C3A';
  const label = `Ilustração: ${variant === 'h3a-rubi' ? 'Rubi raposa' : 'Rubi'} ${kind === 'loja' ? 'no caixa da loja' : 'no balcão do café'}`;

  return (
    <svg
      className="ph-scene"
      role="img"
      aria-label={label}
      viewBox="0 0 360 180"
      preserveAspectRatio="xMidYMid slice"
      style={{ height }}
    >
      <defs>
        <linearGradient id={`ph-sk-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
        <linearGradient id={`ph-wl-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={wall} />
          <stop offset="1" stopColor={wall2} />
        </linearGradient>
        <linearGradient id={`ph-rb-${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={accentColor} />
          <stop offset="1" stopColor={accentDark} />
        </linearGradient>
      </defs>
      <rect width="360" height="180" fill={`url(#ph-wl-${variant})`} />
      <rect y="150" width="360" height="30" fill={floor} />
      {/* Janela */}
      <rect x="22" y="34" width="96" height="76" rx="6" fill={`url(#ph-sk-${variant})`} />
      {phase === 'manha' && <circle cx="48" cy="58" r="11" fill="#FFF3C4" />}
      {phase === 'tarde' && <circle cx="90" cy="88" r="13" fill="#FFD08A" />}
      {phase === 'noite' && (
        <>
          <circle cx="92" cy="52" r="8" fill="#F4F1DC" />
          <circle cx="86" cy="50" r="7" fill={`url(#ph-sk-${variant})`} />
          <circle cx="36" cy="46" r="1.2" fill="#fff" />
          <circle cx="60" cy="62" r="1.2" fill="#fff" />
          <circle cx="74" cy="44" r="1.2" fill="#fff" />
        </>
      )}
      <path d="M70 34v76M22 72h96" stroke={night ? '#2A2230' : '#fff'} strokeWidth="4" />
      <rect x="22" y="34" width="96" height="76" rx="6" fill="none" stroke={night ? '#2A2230' : '#fff'} strokeWidth="5" />
      {kind === 'loja' && (
        <>
          <path d="M14 18h112l-8 12H22Z" fill={accentColor} />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={`M${22 + i * 14} 18h7l-1 12h-6Z`} fill="#fff" opacity=".85" />
          ))}
          <rect x="236" y="30" width="110" height="6" rx="2" fill="#8A5E3C" />
          <rect x="236" y="70" width="110" height="6" rx="2" fill="#8A5E3C" />
          <rect x="236" y="110" width="110" height="6" rx="2" fill="#8A5E3C" />
          <rect x="244" y="12" width="14" height="18" rx="2" fill="#4F8A6B" />
          <rect x="266" y="10" width="16" height="20" rx="2" fill="#E0A83A" />
          <rect x="290" y="14" width="14" height="16" rx="2" fill={accentColor} />
          <rect x="246" y="50" width="18" height="20" rx="2" fill="#5B7FB8" />
          <rect x="272" y="52" width="14" height="18" rx="2" fill="#4F8A6B" />
          <rect x="294" y="48" width="16" height="22" rx="2" fill="#E0A83A" />
        </>
      )}
      {kind === 'cafe' && (
        <>
          <rect x="232" y="40" width="104" height="58" rx="6" fill="#2F3B36" stroke="#8A5E3C" strokeWidth="4" />
          <path d="M244 56h40M244 66h56M244 76h34M244 86h48" stroke="#E8E2D2" strokeWidth="2" opacity=".55" strokeLinecap="round" />
        </>
      )}
      {/* Personagem */}
      {variant === 'h3a-rubi' ? (
        <g transform="translate(152 62)">
          <ellipse cx="28" cy="74" rx="26" ry="5" fill="#0002" />
          <path d="M8 72c0-20 8-30 20-30s20 10 20 30Z" fill="#E07A35" />
          <path d="M18 48h20v24H18Z" fill="#FFF4E8" />
          <path d="M10 14l11 10h14l11-10-3 22c0 12-7 18-15 18s-15-6-15-18Z" fill="#E07A35" />
          <path d="M13 36c3.5 9 8 13 15 13s11.5-4 15-13c-5 2.5-10 3.5-15 3.5s-10-1-15-3.5Z" fill="#FFF4E8" />
          <path d="M14 17l6 6-4.5 1.2ZM42 17l-6 6 4.5 1.2Z" fill="#5A2E14" />
          <circle cx="22" cy="33" r="2.2" fill="#2A211B" />
          <circle cx="34" cy="33" r="2.2" fill="#2A211B" />
          <path d="M25.5 39h5L28 42Z" fill="#2A211B" />
        </g>
      ) : (
        <g>
          <ellipse cx="180" cy="140" rx="30" ry="5" fill="#0002" />
          <path d="M156 138c0-26 8-40 24-40s24 14 24 40Z" fill={`url(#ph-rb-${variant})`} />
          <path d="M168 110h24v28h-24Z" fill="#F6EFE8" opacity=".92" />
          <circle cx="180" cy="78" r="17" fill="#E9BE98" />
          <path d="M162 74c1-13 9-19 18-19s17 6 18 19c-5-5-11-7-18-7s-13 2-18 7Z" fill="#3B2328" />
          <circle cx="194" cy="58" r="7" fill="#3B2328" />
          <path d="M198 53l4-4 4 4-4 5Z" fill="#E2405F" />
          <circle cx="174" cy="79" r="1.8" fill="#2A2024" />
          <circle cx="186" cy="79" r="1.8" fill="#2A2024" />
          <path d="M175 85c3 2.4 7 2.4 10 0" stroke="#7A3B44" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      )}
      {/* Balcão */}
      <rect x="96" y="128" width="194" height="46" rx="6" fill={night ? '#5A3F4A' : kind === 'loja' ? '#9C6A4A' : '#7E5B44'} />
      <rect x="96" y="124" width="194" height="8" rx="3" fill={night ? '#6E5060' : kind === 'loja' ? '#B98262' : '#A57A5C'} />
      {kind === 'loja' ? (
        <>
          <rect x="198" y="94" width="60" height="32" rx="5" fill="#3E3A40" />
          <rect x="204" y="99" width="30" height="13" rx="2" fill={night ? '#7FE0B8' : '#9BE3C4'} />
          <rect x="240" y="100" width="12" height="10" rx="2" fill={accentColor} />
        </>
      ) : (
        <>
          <rect x="214" y="86" width="50" height="40" rx="6" fill="#B9BDC2" />
          <rect x="220" y="92" width="38" height="10" rx="2" fill="#7E848A" />
          <rect x="232" y="108" width="14" height="12" rx="2" fill="#fff" />
        </>
      )}
      {night && <rect width="360" height="180" fill="#1B1430" opacity=".18" />}
    </svg>
  );
}

export function CourseThumb({ course }: { course: CourseKey }) {
  const bg: Record<CourseKey, [string, string]> = {
    sql: ['#E9DCCB', '#7E5B44'],
    excel: ['#F2E6D2', '#9C6A4A'],
    python: ['#DDE4EA', '#6F7C88'],
    ingles: ['#DCE6EE', '#56606A'],
  };
  const label: Record<CourseKey, string> = {
    sql: 'Ilustração: Rubi no café',
    excel: 'Ilustração: Rubi na loja',
    python: 'Ilustração: Rubi no centro de pedidos',
    ingles: 'Ilustração: Rubi na estação',
  };
  return (
    <svg viewBox="0 0 160 100" role="img" aria-label={label[course]} className="ph-thumb-svg">
      <rect width="160" height="100" fill={bg[course][0]} />
      <rect y="86" width="160" height="14" fill={bg[course][1]} opacity=".7" />
      {course === 'sql' && (
        <>
          <rect x="112" y="18" width="38" height="26" rx="3" fill="#2F3B36" />
          <path d="M118 26h20M118 32h26M118 38h14" stroke="#E8E2D2" strokeWidth="1.6" opacity=".6" />
          <rect x="12" y="62" width="22" height="22" rx="3" fill="#B9BDC2" />
          <rect x="18" y="70" width="8" height="8" rx="1" fill="#fff" />
        </>
      )}
      {course === 'excel' && (
        <>
          <rect x="108" y="16" width="44" height="4" fill="#8A5E3C" />
          <rect x="108" y="40" width="44" height="4" fill="#8A5E3C" />
          <rect x="110" y="6" width="8" height="10" fill="#4F8A6B" />
          <rect x="120" y="8" width="10" height="8" fill="#E0A83A" />
          <rect x="132" y="4" width="8" height="12" fill="#B3264A" />
          <rect x="10" y="62" width="30" height="18" rx="3" fill="#3E3A40" />
          <rect x="14" y="65" width="14" height="6" rx="1" fill="#9BE3C4" />
          <path d="M8 4h44l-4 8H12Z" fill="#C4541B" />
        </>
      )}
      {course === 'python' && (
        <>
          <path d="M0 84h160" stroke="#3E3A40" strokeWidth="6" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={8 + i * 38} y="68" width="22" height="16" rx="2" fill="#C99D78" />
          ))}
          <rect x="112" y="12" width="40" height="28" rx="4" fill="#2A2F36" />
          <path d="M118 20h14M118 26h22M118 32h10" stroke="#7FE0B8" strokeWidth="1.6" />
        </>
      )}
      {course === 'ingles' && (
        <>
          <rect x="0" y="70" width="160" height="30" fill="#8E969E" />
          <rect x="104" y="40" width="56" height="30" rx="8" fill="#2F5D9E" />
          <rect x="110" y="46" width="12" height="10" rx="2" fill="#CFE6F3" />
          <rect x="128" y="46" width="12" height="10" rx="2" fill="#CFE6F3" />
          <circle cx="30" cy="22" r="12" fill="#fff" stroke="#3E3A40" strokeWidth="2" />
          <path d="M30 14v8l5 3" stroke="#3E3A40" strokeWidth="2" fill="none" />
        </>
      )}
      {/* Rubi raposa */}
      <g transform="translate(68 50) scale(.9)">
        <ellipse cx="20" cy="40" rx="14" ry="3" fill="#0002" />
        <path d="M6 6l9 8h10l9-8-2 16c0 9-6 14-12 14S8 31 8 22Z" fill="#E07A35" />
        <path d="M8 22c3 8 7 11 12 11s9-3 12-11c-4 2-8 3-12 3s-8-1-12-3Z" fill="#FFF4E8" />
        <circle cx="15" cy="21" r="1.8" fill="#2A211B" />
        <circle cx="25" cy="21" r="1.8" fill="#2A211B" />
        <path d="M18 27h4l-2 2Z" fill="#2A211B" />
      </g>
    </svg>
  );
}

export function CourseIcon({ course }: { course: CourseKey }) {
  return (
    <span className="ph-ic" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24">
        {course === 'sql' && (
          <path d="M4 6c0-2 16-2 16 0v12c0 2-16 2-16 0ZM4 6c0 2 16 2 16 0M4 12c0 2 16 2 16 0" fill="none" stroke="currentColor" strokeWidth="1.8" />
        )}
        {course === 'excel' && (
          <path d="M4 4h16v16H4ZM4 10h16M4 15h16M10 4v16" fill="none" stroke="currentColor" strokeWidth="1.8" />
        )}
        {course === 'python' && (
          <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13 6l-2 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        )}
        {course === 'ingles' && (
          <path d="M4 5h11v8H9l-4 3v-3H4ZM15 9h5v8h-1v3l-3-3h-5v-2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        )}
      </svg>
    </span>
  );
}
