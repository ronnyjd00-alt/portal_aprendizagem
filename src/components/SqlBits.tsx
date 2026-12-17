import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { QueryResult } from '../engine/sqlCore';
import { useApp } from '../context';
import { run, tablePreview } from '../engine/sql';
import { TABLE_NAMES } from '../content/sql/dataset';

export function ResultTable({ result, max = 20 }: { result: QueryResult; max?: number }) {
  const { t } = useApp();
  if (result.columns.length === 0) return <p className="muted">{t('step.noRows')}</p>;
  const rows = result.rows.slice(0, max);
  return (
    <div className="result-wrap">
      <table className="result">
        <thead>
          <tr>{result.columns.map((c, i) => <th key={i}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j} className={v === null ? 'null' : typeof v === 'number' ? 'num' : ''}>
                  {v === null ? 'NULL' : String(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        {t('step.rows', { n: result.rows.length })}
        {result.rows.length > max ? t('step.rowsShown', { n: max }) : ''}
      </p>
    </div>
  );
}

export function SqlCode({ code }: { code: string }) {
  return <pre className="sql-code">{highlight(code)}</pre>;
}

const KW = /\b(SELECT|FROM|WHERE|AND|OR|NOT|IN|BETWEEN|LIKE|IS|NULL|AS|ORDER|BY|ASC|DESC|LIMIT|OFFSET|DISTINCT|COALESCE|COUNT|SUM|AVG|MIN|MAX|GROUP|HAVING)\b/gi;

function highlight(code: string) {
  const out: ReactNode[] = [];
  const re = new RegExp(`('(?:[^']|'')*')|${KW.source}|(\\b\\d+(?:\\.\\d+)?\\b)`, 'gi');
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(code))) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const cls = m[1] ? 'tok-str' : m[3] ? 'tok-num' : 'tok-kw';
    out.push(<span key={k++} className={cls}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  out.push(code.slice(last));
  return out;
}

/** Exemplo do conceito: o aluno toca em Executar e vê o resultado real. */
export function RunnableExample({ code }: { code: string }) {
  const { t } = useApp();
  const [res, setRes] = useState<QueryResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="example">
      <div className="example-head">
        <span>{t('step.example')}</span>
        <button
          className="btn small"
          onClick={async () => {
            const r = await run(code);
            if (r.ok) { setRes(r.result); setErr(null); } else setErr(t(r.error.key, r.error.vars));
          }}
        >
          ▶ {t('step.run')}
        </button>
      </div>
      <SqlCode code={code} />
      {res && <ResultTable result={res} />}
      {err && <p className="error">{err}</p>}
    </div>
  );
}

/** Gaveta com as tabelas do café, para o aluno consultar nomes de colunas e valores. */
export function TablesDrawer() {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<string>(TABLE_NAMES[0]);
  const [data, setData] = useState<QueryResult | null>(null);
  useEffect(() => {
    if (!open) return;
    tablePreview(tab).then((r) => r.ok && setData(r.result));
  }, [open, tab]);
  return (
    <div className="drawer">
      <button className="link-btn" onClick={() => setOpen(!open)}>
        📋 {open ? t('step.hideTables') : t('step.tables')}
      </button>
      {open && (
        <div className="drawer-body">
          <div className="tabs">
            {TABLE_NAMES.map((t) => (
              <button key={t} className={`chip ${t === tab ? 'on' : ''}`} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </div>
          {data && <ResultTable result={data} max={50} />}
        </div>
      )}
    </div>
  );
}

export function SqlEditor({ value, onChange, onRun }: { value: string; onChange: (v: string) => void; onRun: () => void }) {
  const { t } = useApp();
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="editor">
      <textarea
        ref={ref}
        value={value}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        placeholder={t('step.placeholder')}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun(); }
        }}
        rows={4}
      />
      <div className="kbd-hint muted small">{t('step.ctrlEnter')}</div>
    </div>
  );
}
