const initSqlJs = require('sql.js');
const fs = require('fs');
const src = JSON.parse(fs.readFileSync('' + __dirname + '/src.json', 'utf8'));
const lit = (v) => v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
function baseSql(schema, base, rev) {
  let s = schema + '\n';
  for (const [t, rows] of Object.entries(base)) {
    const rs = rev ? [...rows].reverse() : rows;
    for (const r of rs) s += `INSERT INTO ${t} VALUES (${r.map(lit).join(',')});\n`;
  }
  return s;
}
(async () => {
  const SQL = await initSqlJs();
  const run = (setup, q) => { const db = new SQL.Database(); db.run(setup); try { const r = db.exec(q); return r.length ? { cols: r[r.length-1].columns, rows: r[r.length-1].values } : { cols: [], rows: [] }; } finally { db.close(); } };
  const norm = (v) => v === null ? '∅' : typeof v === 'number' ? (Math.round(v*100)/100).toString() : v;
  const key = (rows, ordered) => { const k = rows.map(r => r.map(norm).join('\u0001')); return (ordered ? k : [...k].sort()).join('\n'); };
  const errors = []; const report = [];
  const version = run('', 'select sqlite_version()').rows[0][0];
  for (const m of src.missoes) {
    const V = {};
    for (const [bn, b] of Object.entries(m.bases)) { V[bn] = { normal: baseSql(m.schema, b, false), invertida: baseSql(m.schema, b, true) }; }
    m.bases_sql = Object.fromEntries(Object.entries(V).map(([k, v]) => [k, v.normal]));
    for (const d of m.decisoes) {
      if (d.contar) {
        d.resultado_esperado = {};
        for (const bn of Object.keys(V)) d.resultado_esperado[bn] = d.contar.map(q => run(V[bn].normal, q).rows.length);
        if (JSON.stringify(d.resultado_esperado.main) !== JSON.stringify(d.esperado)) errors.push(`${d.id}: contagem main ${d.resultado_esperado.main} ≠ ${d.esperado}`);
      }
      const sol = d.solucao; if (!sol) continue;
      const o = !!d.ordered;
      d.resultado_esperado = {};
      for (const bn of Object.keys(V)) {
        const a = run(V[bn].normal, sol), b = run(V[bn].invertida, sol);
        if (key(a.rows, o) !== key(b.rows, o)) errors.push(`${d.id}: solução não determinística em ${bn}`);
        if (!a.rows.length && (bn !== 'extra' || d.fase === 'caso_novo')) errors.push(`${d.id}: solução vazia em ${bn}`);
        d.resultado_esperado[bn] = { colunas: a.cols, linhas: a.rows };
      }
      for (const alt of d.alternativas || []) for (const bn of Object.keys(V)) for (const vv of ['normal', 'invertida'])
        if (key(run(V[bn][vv], alt).rows, o) !== key(run(V[bn][vv], sol).rows, o)) errors.push(`${d.id}: alternativa difere em ${bn}/${vv}: ${alt.slice(0, 60)}`);
      const wrongs = [...(d.erradas || [])];
      if (d.wrongCode) wrongs.push({ sql: d.wrongCode, why: { pt: '(wrongCode do passo)' } });
      for (const w of wrongs) {
        const det = {};
        for (const bn of Object.keys(V)) {
          const n = key(run(V[bn].normal, w.sql).rows, o) !== key(run(V[bn].normal, sol).rows, o);
          const i = key(run(V[bn].invertida, w.sql).rows, o) !== key(run(V[bn].invertida, sol).rows, o);
          det[bn] = n && i ? 'detecta' : n || i ? 'só numa ordem de inserção' : 'NÃO detecta';
        }
        w.deteccao = det;
        report.push({ missao: m.id, decisao: d.id, sql: w.sql, ...det });
        if (w.ordem_implicita) { if (!Object.values(det).includes('detecta')) errors.push(`${d.id}: ordem implícita sem contraexemplo`); } else for (const bn of ['main', 'hidden']) if (det[bn] !== 'detecta') errors.push(`${d.id}: errada não detectada de forma robusta em ${bn}: ${w.sql.slice(0, 70)}`);
        if (d.fase === 'caso_novo' && det.extra !== 'detecta') errors.push(`${d.id}: caso_novo sem detecção na base extra: ${w.sql.slice(0, 70)}`);
      }
      if (d.variante_solucao) { const r = run(V[d.variante.base].normal, d.variante_solucao); d.variante.resultado_esperado = { colunas: r.cols, linhas: r.rows }; if (!r.rows.length) errors.push(`${d.id}: variante vazia`); }
    }
  }
  fs.writeFileSync('' + __dirname + '/validated.json', JSON.stringify({ ...src, motor: `sql.js do portal (SQLite ${version})` }, null, 1));
  fs.writeFileSync('' + __dirname + '/report.json', JSON.stringify(report, null, 1));
  console.log('SQLite', version, '| erradas:', report.length, '| ERROS:', errors.length); errors.forEach(e => console.log(' -', e));
})();
