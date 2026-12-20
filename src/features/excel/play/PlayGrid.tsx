import { type KeyboardEvent } from 'react';
import { colName, colNum, evaluateCell, type Sheet } from '../engine';
import { show } from '../missions';

export interface GridMarks {
  /** Início e fim marcados (texto "início"/"fim", não só cor). */
  start?: string | null; end?: string | null;
  inRange?: Set<string>; pending?: Set<string>; cue?: Set<string>; target?: Set<string>; wrong?: Set<string>; match?: Set<string>; anchored?: Set<string>;
}
/** Grade de toque/teclado. Cada célula é um botão com endereço e valor lidos juntos. */
export function PlayGrid({ sheet, cols, rows, marks, onCell, label = 'Planilha' }: { sheet: Sheet; cols: number; rows: number; marks: GridMarks; onCell?: (ref: string) => void; label?: string }) {
  function key(e: KeyboardEvent<HTMLButtonElement>, c: number, r: number) {
    const d: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    const m = d[e.key]; if (!m) return;
    const next = e.currentTarget.closest('table')?.querySelector<HTMLButtonElement>(`[data-ref="${colName(c + m[0])}${r + m[1]}"]`);
    if (next) { e.preventDefault(); next.focus(); }
  }
  return <div className="xl-scroll" tabIndex={-1}><table className="xl-grid xl-play" aria-label={label}>
    <thead><tr><th scope="col"><span className="xl-sr">linha</span></th>{Array.from({ length: cols }, (_, c) => <th scope="col" key={c}>{colName(c + 1)}</th>)}</tr></thead>
    <tbody>{Array.from({ length: rows }, (_, r) => <tr key={r}><th scope="row">{r + 1}</th>{Array.from({ length: cols }, (_, c) => {
      const ref = colName(c + 1) + (r + 1), raw = sheet[ref];
      const out = raw === undefined ? null : evaluateCell(sheet, ref);
      const txt = marks.pending?.has(ref) ? '?' : out === null ? '' : out.ok ? show(out.value) : out.code;
      const isNum = out?.ok && typeof out.value === 'number';
      const cls = ['xl-cell', isNum ? 'xl-num' : '', marks.inRange?.has(ref) ? 'xl-in' : '', marks.target?.has(ref) ? 'xl-target' : '', marks.wrong?.has(ref) ? 'xl-wrong' : '', marks.match?.has(ref) ? 'xl-match' : '', marks.anchored?.has(ref) ? 'xl-fixed' : '', marks.cue?.has(ref) ? 'xl-cue-cell' : '', marks.start === ref || marks.end === ref ? 'xl-edge' : ''].filter(Boolean).join(' ');
      const tag = marks.start === ref && marks.end === ref ? 'início e fim' : marks.start === ref ? 'início' : marks.end === ref ? 'fim' : '';
      const state = [tag, marks.inRange?.has(ref) && !tag ? 'selecionada' : '', marks.wrong?.has(ref) ? 'diferente do esperado' : '', marks.match?.has(ref) ? 'atende ao critério' : ''].filter(Boolean).join(', ');
      return <td key={ref} className={cls}>{onCell
        ? <button type="button" data-ref={ref} className="xl-cellbtn" aria-pressed={!!marks.inRange?.has(ref)} aria-label={`${ref}, ${txt === '' ? 'vazia' : txt}${state ? ', ' + state : ''}`} onKeyDown={(e) => key(e, c + 1, r + 1)} onClick={() => onCell(ref)}>
          {tag && <i className="xl-tag" aria-hidden="true">{tag === 'início e fim' ? '●' : tag === 'início' ? '▶' : '◀'}</i>}{txt}{marks.wrong?.has(ref) && <i className="xl-flag" aria-hidden="true"> ✗</i>}</button>
        : <span aria-label={`${ref}, ${txt === '' ? 'vazia' : txt}`}>{txt}{marks.wrong?.has(ref) && <i className="xl-flag" aria-hidden="true"> ✗</i>}</span>}</td>;
    })}</tr>)}</tbody></table></div>;
}
export const gridSize = (sheet: Sheet) => {
  const ks = Object.keys(sheet);
  return { rows: Math.max(...ks.map((k) => Number(k.replace(/\D/g, '')))), cols: Math.max(...ks.map((k) => colNum(k.replace(/\d/g, '')))) };
};
