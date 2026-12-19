import { useMemo, useState } from 'react';
import { getSqlLang } from '../engine/sql';
import { answerLabel, diagnoseBuild } from '../content/sql/w1/diagnose';
import type { BuildStep, ChoiceStep, ConceptStep, MistakeStep, SqlStep } from '../content/types';
import type { QueryResult } from '../engine/sqlCore';
import { check, run } from '../engine/sql';
import { rich } from './RichText';
import { ResultTable, RunnableExample, SqlCode, SqlEditor, TablesDrawer } from './SqlBits';
import { sfx } from '../engine/sfx';

export interface Report {
  correct: boolean;
  message: string;
  retryable?: boolean; // errou, mas pode tentar de novo no mesmo passo (exercícios de SQL)
  revealed?: boolean; // aluno pediu a solução
}

export function ConceptView({ step }: { step: ConceptStep }) {
  return (
    <div className="concept">
      <h2>{step.title}</h2>
      {step.body.map((p, i) => <p key={i}>{rich(p)}</p>)}
      {step.syntax && (
        <div className="syntax">
          <span className="label">Sintaxe</span>
          <SqlCode code={step.syntax} />
        </div>
      )}
      {step.example && <RunnableExample code={step.example} />}
      {step.tip && <p className="tip">💡 {rich(step.tip)}</p>}
    </div>
  );
}

function shuffle<T>(arr: T[], seed: string): T[] {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) | 0;
    const j = Math.abs(h) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function ChoiceView({
  rotation,
  step,
  locked,
  onReport,
}: {
  rotation: number;
  step: ChoiceStep | MistakeStep;
  locked: boolean;
  onReport: (r: Report) => void;
}) {
  const options = useMemo(() => {
    const base = shuffle(step.options, step.id);
    const offset = rotation % base.length;
    return base.slice(offset).concat(base.slice(0, offset));
  }, [step, rotation]);
  const [sel, setSel] = useState<number | null>(null);
  const question = step.kind === 'choice' ? step.question : step.prompt;
  const code = step.kind === 'choice' ? step.code : step.wrongCode;
  return (
    <div className="choice">
      {step.kind === 'mistake' && <span className="badge warn">🔍 Erro comum</span>}
      <h2>{rich(question)}</h2>
      {code && <SqlCode code={code} />}
      <div className="options">
        {options.map((o, i) => (
          <button
            key={i}
            disabled={locked}
            className={`option ${sel === i ? 'sel' : ''} ${locked && o.correct ? 'right' : ''} ${locked && sel === i && !o.correct ? 'wrong' : ''}`}
            onClick={() => { setSel(i); sfx('tap'); }}
          >
            {rich(o.text)}
          </button>
        ))}
      </div>
      <button
        className="btn primary wide"
        disabled={sel === null || locked}
        onClick={() => {
          const o = options[sel!];
          const right = options.find((x) => x.correct)!;
          onReport({ correct: !!o.correct, message: o.correct ? o.why : `${o.why} Resposta: ${right.text}` });
        }}
      >
        Verificar
      </button>
    </div>
  );
}

export function BuildView({ step, locked, onReport }: { step: BuildStep; locked: boolean; onReport: (r: Report) => void }) {
  const bank = useMemo(
    () => shuffle([...step.answer, ...(step.distractors ?? [])].map((t, i) => ({ t, i })), step.id),
    [step],
  );
  const [picked, setPicked] = useState<number[]>([]);
  const built = picked.map((i) => bank.find((b) => b.i === i)!.t);
  return (
    <div className="build">
      <span className="badge">🧩 Monte a consulta</span>
      <h2>{rich(step.prompt)}</h2>
      <div className="build-line">
        {built.length === 0 && <span className="muted">Toque nos blocos abaixo, na ordem certa</span>}
        {picked.map((i, pos) => (
          <button key={i} className="token placed" disabled={locked} onClick={() => setPicked(picked.filter((_, p) => p !== pos))}>
            {bank.find((b) => b.i === i)!.t}
          </button>
        ))}
      </div>
      <div className="bank">
        {bank.map((b) => (
          <button
            key={b.i}
            className="token"
            disabled={locked || picked.includes(b.i)}
            onClick={() => { setPicked([...picked, b.i]); sfx('tap'); }}
          >
            {b.t}
          </button>
        ))}
      </div>
      <button
        className="btn primary wide"
        disabled={picked.length === 0 || locked}
        onClick={() => {
          const ok = built.join(' ') === step.answer.join(' ');
          const lang = getSqlLang();
          onReport({
            correct: ok,
            message: ok ? step.explain : `${diagnoseBuild(step.answer, built, lang, step.distractorWhy)} ${answerLabel(lang)}: ${step.answer.join(' ')}`,
          });
        }}
      >
        Verificar
      </button>
    </div>
  );
}

export function SqlView({ step, locked, onReport, lessonId, repeated }: { lessonId: string; repeated: boolean; step: SqlStep; locked: boolean; onReport: (r: Report) => void }) {
  const [code, setCode] = useState(step.starter ?? '');
  const [res, setRes] = useState<QueryResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [fails, setFails] = useState(0);
  const [busy, setBusy] = useState(false);

  const doRun = async () => {
    const r = await run(code);
    if (r.ok) { setRes(r.result); setErr(null); } else { setErr(r.error); setRes(null); }
  };

  const doCheck = async () => {
    setBusy(true);
    try {
      const r = await check(code, step.solution, step.ordered, lessonId);
      if (r.correct) {
        setRes(r.result);
        setErr(null);
        onReport({ correct: true, message: 'Resultado igual ao esperado. Consulta aprovada! ✅' });
      } else {
        if (r.result) setRes(r.result);
        const n = fails + 1;
        setFails(n);
        const hint = step.hints[Math.min(n - 1, step.hints.length - 1)];
        onReport({ correct: false, retryable: true, message: `${r.reason}${hint ? `\n💡 Dica: ${hint}` : ''}` });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sqlstep">
      <span className="badge code">⌨️ Escreva SQL</span>
      <h2>{rich(step.prompt)}</h2>
      <TablesDrawer />
      <SqlEditor value={code} onChange={setCode} onRun={doRun} onVerify={doCheck} />
      <div className="row">
        <button className="btn" onClick={doRun} disabled={locked}>▶ Executar</button>
        <button className="btn primary" onClick={doCheck} disabled={locked || busy || !code.trim()}>Verificar</button>
      </div>
      {fails >= 2 && !locked && (
        <button
          className="link-btn"
          onClick={() => {
            setCode(step.solution);
            onReport({
              correct: false,
              revealed: true,
              message: `Sem problema, faz parte! Leia a solução com calma:\n${step.solution}\n${repeated ? 'Agora refaça a consulta sem a solução.' : 'Esse exercício volta no fim da lição para você fazer sozinho.'}`,
            });
          }}
        >
          👀 Ver solução
        </button>
      )}
      {err && <p className="error">{err}</p>}
      {res && <ResultTable result={res} />}
    </div>
  );
}
