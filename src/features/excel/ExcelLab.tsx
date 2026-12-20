
import { useRef, useState } from 'react';
import { MISSIONS } from './missions';
import { Task } from './play/Task';
import { MISSIONS2 } from './missions2';
import { MISSIONS3 } from './missions3';
import { loadProgress, record, saveProgress, type Level } from './progress';
import './excel.css';

const LABEL: Record<Level, string> = { assistida: 'com apoio', independente: 'sozinho', transferencia: 'sozinho em outro assunto' };

/** Mundo 2 abre depois da missão 3 do Mundo 1 (SE). Troque aqui para mudar a regra. */
export const WORLD2_REQUIRES = 'x3-se';
export const WORLDS = [
  { id: 1, name: 'Mundo 1 · Fórmulas básicas', missions: MISSIONS },
  { id: 2, name: 'Mundo 2 · Contar, somar e buscar', missions: MISSIONS2 },
  { id: 3, name: 'Mundo 3 · Contas do dia a dia', missions: MISSIONS3 },
] as const;

/** Laboratório de Excel (Mundos 1 a 3). Independente de rota: o Codex monta <ExcelLab /> onde quiser. */
/** Variante visual opcional pedida na URL (?variante=p1a). Só lê; sem rota nova. */
function variantFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const q = (window.location.search || '') + '&' + (window.location.hash.split('?')[1] ?? '');
  return new URLSearchParams(q).get('variante');
}

export function ExcelLab({ onComplete, target, variant }: { target?: string | null; variant?: string | null; onComplete?: (missionId: string, level: Level) => void }) {
  const variantName = variant ?? variantFromUrl();
  const [progress, setProgress] = useState(() => loadProgress());
  /** Cada missão avisa o Codex uma vez só, mesmo com StrictMode, repetição de gesto ou volta à missão. */
  const fired = useRef(new Set<string>());
  const world2Open = !!progress[WORLD2_REQUIRES];
  const openIds: number[] = world2Open ? [1, 2, 3] : [1];


  const selected = WORLDS.find(w => openIds.includes(w.id) && w.missions.some((m,i) =>
    m.id === target && (!i || !!progress[w.missions[i-1].id])));
  const firstOpen = (w: (typeof WORLDS)[number]) => Math.max(0, w.missions.findIndex((x) => !progress[x.id]));
  const [worldId, setWorldId] = useState<1 | 2 | 3>(() => selected?.id ?? (WORLDS[0].missions.every((x) => progress[x.id]) && loadProgress()[WORLD2_REQUIRES] ? 2 : 1));
  const world = WORLDS[worldId - 1];
  const [idxs, setIdxs] = useState<number[]>(() => WORLDS.map(w => w === selected ? w.missions.findIndex(m => m.id === target) : firstOpen(w)));
  const idx = idxs[worldId - 1];
  const setIdx = (f: (i: number) => number) => setIdxs((p) => p.map((v, k) => (k === worldId - 1 ? f(v) : v)));
  const m = world.missions[idx];
  const doneIn = (w: (typeof WORLDS)[number]) => w.missions.filter((x) => progress[x.id]).length;
  const unlocked = (i: number) => i === 0 || !!progress[world.missions[i - 1].id];
  return <main className={variantName === 'p1a' ? 'xl xl-wide' : 'xl'}>
    <h1 className={variantName === 'p1a' ? 'xl-sr' : 'xl-h1'}>Excel</h1>
    <details className="xl-menu"><summary>{world.name} · missão {idx + 1} de {world.missions.length} · trocar</summary>
    <div className="xl-worlds" role="tablist" aria-label="Mundos">{WORLDS.map((w) => {
      const open = openIds.includes(w.id);
      return <button key={w.id} role="tab" aria-selected={w.id === worldId} disabled={!open} onClick={() => setWorldId(w.id)}>
        {w.name}<small> · {doneIn(w)}/{w.missions.length}{open ? '' : ' · conclua a missão 3 do Mundo 1 para abrir'}</small></button>;
    })}</div>
    <p className="xl-count" aria-live="polite">Progresso: {doneIn(world)} de {world.missions.length} missões do {world.name.split(' · ')[0]}.</p>
    <nav aria-label="Missões">{world.missions.map((x, i) => <button key={x.id} disabled={!unlocked(i)} aria-current={i === idx ? 'step' : undefined} onClick={() => setIdx(() => i)}>
      {i + 1}. {x.title}{progress[x.id] ? ` ✓ ${LABEL[progress[x.id]]}` : unlocked(i) ? '' : ' 🔒 termine a anterior'}</button>)}</nav>
    </details>
    <Task key={m.id} variant={variantName} m={m} done={progress[m.id]} last={idx === world.missions.length - 1} worldName={world.name.split(' · ')[0]}
      onPass={(l) => { const p = record(progress, m.id, l); setProgress(p); saveProgress(p); if (!fired.current.has(m.id)) { fired.current.add(m.id); onComplete?.(m.id, l); } }}
      next={() => setIdx((i) => Math.min(i + 1, world.missions.length - 1))} />
    <details><summary>O que este laboratório aceita</summary>
      <p>Mundo 1: SOMA (SUM), MÉDIA (AVERAGE) e SE (IF). Mundo 2: CONT.SE (COUNTIF), SOMASE (SUMIF), SOMASES (SUMIFS), PROCV (VLOOKUP) e SEERRO (IFERROR). Mundo 3: porcentagem, parênteses, divisão por zero e SE em contas. Operadores: + − × ÷ % &amp;, e comparações = &lt;&gt; &lt; &gt; &lt;= &gt;=. Referências A1, $A$1 e intervalos A1:B5; texto entre aspas. Critérios aceitam operadores (&quot;&gt;=100&quot;) e coringas ? e *.</p>
      <p>Em português o separador é “;” e a vírgula é decimal (<code>=SE(A1&gt;=1,5;"s";"n")</code>). Em inglês o separador é “,” e o decimal é “.”. Se a fórmula tiver “;”, valem as regras em português. Os nomes das funções aceitam os dois idiomas.</p>
      <p>Fora deste laboratório: outras funções, matrizes, formatação de célula e datas. O PROCV aproximado supõe a primeira coluna em ordem crescente. Isto não substitui o Excel.</p></details>
  </main>;
}

export function ExcelMissionTask(props: Parameters<typeof Task>[0]) { return <Task {...props} />; }
