import {beforeAll,expect,it} from 'vitest';
import init,{type SqlJsStatic} from 'sql.js';
import data from '../handoffs/2026-12-19-claude-missoes-v2/missoes.json';
import {checkQuery} from '../src/engine/sqlCore';
let sql:SqlJsStatic;
beforeAll(async()=>{sql=await init()});
for(const m of data.missoes) for(const d of m.decisoes){
  it('validates lab '+d.id,()=>{
    if(d.options)expect(d.options.filter(o=>o.correct)).toHaveLength(1);
    if(!d.solucao)return;
    const bases=Object.values(m.bases_sql);
    const check=(q:string,base:string)=>checkQuery(sql,base,q,d.solucao!,!!d.ordered).correct;
    for(const q of [d.solucao,...(d.alternativas||[]),...(d.answer?[d.answer.join(' ')]:[])])
      for(const base of bases)expect(check(q,base)).toBe(true);
    for(const w of d.erradas||[])expect(bases.some(base=>!check(w.sql,base))).toBe(true);
  });
}
