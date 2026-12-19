import { useState } from 'react';
import { Link } from 'react-router-dom';
import { track } from './shared/analytics';
import { loadSql } from './engine/sql';
import './demo.css';

const scenes = [
  { title:'Quem sumiu do relatório?', task:'O café tem três clientes. Mostre todos, inclusive quem nunca fez um pedido.', people:['Ana','Bia','Caio'], pairs:[1,1,3], left:'clientes',right:'pedidos',key:'cliente_id', unit:'pedido', question:'Que junção mantém os três clientes?' },
  { title:'Agora é com você', task:'Na biblioteca, liste apenas leitores que pegaram algum livro. Mostre uma linha por empréstimo.', people:['Ivo','Lua','Rui'], pairs:[2,3,3], left:'leitores',right:'emprestimos',key:'leitor_id',unit:'empréstimo',question:'Qual junção resolve esse novo caso?' },
];
const choices = ['INNER JOIN','LEFT JOIN'];
export default function Demo(){
  const [index,stage]=useState(0);
  const [picked,pick]=useState('');
  const [rows,show]=useState<string[][]>([]);
  const [busy,lock]=useState(false);
  const [error,fail]=useState(false);
  const [missed,mark]=useState(false);
  const s=scenes[index];
  const sql=(join:string)=>`SELECT a.nome, b.id\nFROM ${s.left} a\n${join} ${s.right} b\nON a.id = b.${s.key}`;
  const correct=picked===choices[1-index];
  async function tryJoin(join:string){
    if(busy||correct)return;
    lock(true);fail(false);
    try{
      const SQL=await loadSql();
      const db=new SQL.Database();
      try{
        db.run(`CREATE TABLE ${s.left}(id INTEGER,nome TEXT); CREATE TABLE ${s.right}(id INTEGER,${s.key} INTEGER)`);
        s.people.forEach((p,i)=>db.run('INSERT INTO '+s.left+' VALUES (?,?)',[i+1,p]));
        s.pairs.forEach((p,i)=>db.run('INSERT INTO '+s.right+' VALUES (?,?)',[101+i,p]));
        show(db.exec(sql(join)+' ORDER BY a.id,b.id')[0].values.map(r=>r.map(String)));
      }finally{db.close()}
      pick(join);
      const ok=join===choices[1-index];
      if(!ok)mark(true);
      track('demo_answer',{phase:index+1,ok,first:!picked});
    }catch{fail(true)}finally{lock(false)}
  }
  return <main className="sql-demo">
    <article>
      <small>SQL  /  MISSÃO GRÁTIS  ·  {index+1} DE 2</small>
      <h1>{s.title}</h1><p>{s.task}</p>
      <div className="demo-data">{s.people.map((name,i)=><div key={name}><b>{name}</b><br/>{s.pairs.map((p,j)=>p===i+1?' #'+(101+j):'').join('')||'Nenhum'}</div>)}</div>
      <p><b>{s.question}</b></p>
      <div className="demo-options">{choices.map(j=><button key={j} aria-pressed={picked===j} disabled={busy||correct} onClick={()=>tryJoin(j)}>{j}</button>)}</div>
      <div aria-live="polite">
        {busy&&<p>Executando no navegador…</p>}
        {error&&<p>Falha ao abrir o banco. Recarregue a página e tente novamente.</p>}
        {picked&&<>
          <p><strong>{correct?'Acertou!':'Observe o resultado e tente outra vez.'}</strong> {index===0?
          correct?'LEFT JOIN manteve Bia. NULL indica que não há pedido correspondente. Ana aparece duas vezes porque fez dois pedidos.':'INNER JOIN excluiu Bia porque ela não tem pedido. Precisamos manter a tabela da esquerda.':
          correct?'INNER JOIN excluiu Ivo e trouxe uma linha para cada empréstimo.':'LEFT JOIN manteve Ivo com NULL. A biblioteca só pediu registros com empréstimo.'}</p>
          <table><thead><tr><th>Nome</th><th>{s.unit}</th></tr></thead><tbody>{rows.map(([name,id],i)=><tr key={i}><td>{name}</td><td>{id==='null'?'NULL':id}</td></tr>)}</tbody></table>
          <pre>{sql(picked)}</pre>
          {correct&&(index===0?<button onClick={()=>{stage(1);pick('');mark(false);window.scrollTo(0,0)}}>Testar em outro cenário →</button>:<>
          <p>{missed?'Você resolveu com apoio.':'Você resolveu o segundo caso de primeira.'} Na trilha, você também escreve as consultas.</p>
          <Link to="/trilha/sql/mapa" onClick={()=>track('demo_continue',{assisted:missed})}>Explorar a trilha de SQL →</Link></>)}
        </>}
      </div>
    </article>
  </main>
}
