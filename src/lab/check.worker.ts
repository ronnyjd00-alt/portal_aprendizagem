import init from 'sql.js';
import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { compareResults, runQuery } from '../engine/sqlCore';
import { diagnoseSql } from './adaptive/diagnose';

/** Verifica a consulta nas bases, na ordem main → hidden → extra, e para na primeira que falha.
 *  Resposta: o que a pessoa vê (linhas e explicação só da base pública) separado do que foi avaliado (bases).
 *  infra = falha do ambiente (SQLite não carregou): não é erro pedagógico e não deve ser registrada. */
type Base = 'main' | 'hidden' | 'extra';
const ORDER: Base[] = ['main', 'hidden', 'extra'];
self.onmessage = async ({ data }) => {
  const { reqId, bases, code, solution, ordered } = data as { reqId: number; bases: Record<Base, string>; code: string; solution: string; ordered: boolean };
  const basesEvaluated: Base[] = [], basesPassed: Base[] = [];
  const send = (x: Record<string, unknown>) => self.postMessage({ reqId, basesEvaluated, basesPassed, rows: [], ...x });
  if (!/^\s*(select|with)\b/i.test(code) || code.trim().replace(/;\s*$/, '').includes(';'))
    return send({ ok: false, invalid: true, message: 'Escreva uma única consulta SELECT ou WITH.' });
  let SQL;
  try { SQL = await init({ locateFile: () => wasm }); } catch { return send({ ok: false, infra: true, message: 'Não foi possível iniciar o SQLite. Nada foi registrado; tente novamente.' }); }
  let rows: string[][] = [];
  for (const name of ORDER) {
    if (!bases[name]) continue;
    basesEvaluated.push(name);
    const mine = runQuery(SQL, bases[name], code);
    const ref = runQuery(SQL, bases[name], solution);
    if (!ref.ok) return send({ ok: false, infra: true, message: 'O gabarito deste caso não rodou. Nada foi registrado.' });
    if (!mine.ok) return send({ ok: false, invalid: name === 'main', message: mine.error });
    if (name === 'main') rows = [mine.result.columns, ...mine.result.rows.slice(0, 30).map((r) => r.map((v) => String(v ?? 'NULL')))];
    const cmp = compareResults(mine.result, ref.result, ordered);
    if (!cmp.correct) {
      const diag = name === 'main' ? diagnoseSql(code, mine.result, ref.result, ordered) : diagnoseSql(code);
      const message = name === 'main' ? (diag?.text.pt ?? cmp.reason) :
        (diag?.text.pt ?? 'Nos dados que você vê deu certo, mas com outros dados o resultado mudou. Confira duplicatas, filtros, valores nulos e empates.');
      return send({ ok: false, message, rows, diagnosis: diag?.code, divergent: name === 'main' ? diag?.row : undefined, failedOn: name });
    }
    basesPassed.push(name);
  }
  send({ ok: true, message: `A consulta passou nas ${basesPassed.length} bases. Veja o resultado da primeira.`, rows });
};
