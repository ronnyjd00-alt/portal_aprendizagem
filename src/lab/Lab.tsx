import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import raw from '../../handoffs/2026-12-19-claude-missoes-v2/missoes.json?raw';
import './lab.css';

type Text = {pt:string};
interface Step {
 id:string; fase:string; tipo:string; prompt?:Text; pergunta?:Text; code?:string; wrongCode?:string;
 options?:{correct:boolean;text:Text;why:Text}[]; answer?:string[]; distractors?:string[];
 solucao?:string; dicas?:Text[]; ordered?:boolean;
}
interface Mission {
 id:string; titulo:Text; decisoes:Step[]; schema:string;
 bases:{main:Record<string,(number|string|null)[][]>}; bases_sql:Record<string,string>;
}
const missions:Mission[]=JSON.parse(raw).missoes;
const key='portal.laboratorio.v2';
function progress():Record<string,string>{
 try{return JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{return {}}
}
function rotate<T>(list:T[],n:number){
 const shift=n%list.length;
 return list.slice(shift).concat(list.slice(0,shift));
}
export default function Lab(){
 const [params,set]=useSearchParams();
 const [done,save]=useState(progress);
 const m=missions.find(m=>m.id===params.get('missao'));
 const scene=params.get('mapas');
 const step=m?.decisoes.find(d=>d.id===params.get('etapa'));
 if(scene)return <div className="world-preview"><Link to="/laboratorio">← Laboratório · Prévia sem XP real</Link><iframe sandbox="allow-scripts" title="Arquipélago e floresta" src="/biomas-v2.html"/></div>;
 return <main className="lab"><article>
 <Link to={m?'/laboratorio':'/trilha/sql/mapa'}>← {m?'Missões':'Mapa SQL'}</Link>
 <h1>{m?.titulo.pt||'Laboratório de SQL'}</h1>
 {m&&step?<Task key={step.id} m={m} d={step} complete={status=>{
   const record={...done,[step.id]:done[step.id]==='De primeira'?'De primeira':status};
   save(record);try{localStorage.setItem(key,JSON.stringify(record))}catch{/* session only */}
 }} next={()=>{
   const following=m.decisoes[m.decisoes.indexOf(step)+1];
   set(following?{missao:m.id,etapa:following.id}:{});
   document.querySelector('.lab')?.scrollTo(0,0);
 }}/>:<>
 <p>Escolha um caso. Já conhece o assunto? Vá direto à prática. O progresso deste laboratório fica neste navegador e não altera as estrelas da trilha.</p>
 {missions.map(item=><section key={item.id}><h2>{item.titulo.pt}</h2>
 {item.decisoes.map((d,i)=><button key={d.id} onClick={()=>{set({missao:item.id,etapa:d.id});document.querySelector('.lab')?.scrollTo(0,0)}}>
 {i+1} · {d.fase.replace('_',' ')} {done[d.id]?'✓ '+done[d.id]:''}</button>)}</section>)}
 <Link to="?mapas=1">Conhecer dois mapas experimentais →</Link>
 </>}
 </article></main>
}
function Task({m,d,complete,next}:{m:Mission;d:Step;complete:(s:string)=>void;next:()=>void}){
 const [code,write]=useState('');
 const [msg,say]=useState('');
 const [ok,pass]=useState(false);
 const [tries,retry]=useState(0);
 const [hint,tell]=useState(0);
 const [busy,lock]=useState(false);
 const [output,show]=useState<string[][]>([]);
 const worker=useRef<Worker|null>(null);
 useEffect(()=>()=>worker.current?.terminate(),[]);
 function answer(right:boolean,why:string){
   say(why);pass(right);
   if(right)complete(tries||hint?'Com apoio':'De primeira');
   else retry(n=>n+1);
 }
 function verify(){
   if(busy||!code.trim())return;
   const w=new Worker(new URL('./check.worker.ts',import.meta.url),{type:'module'});
   worker.current=w;lock(true);
   const stop=()=>{clearTimeout(timer);w.terminate();lock(false)};
   const timer=setTimeout(()=>{if(worker.current===w){stop();say('Tempo esgotado. Simplifique a consulta e tente novamente.')}},12000);
   w.onerror=()=>{stop();say('Não foi possível iniciar o SQLite. Tente novamente.')};
   w.onmessage=({data})=>{stop();show(data.rows||[]);answer(data.ok,data.message)};
   w.postMessage({bases:m.bases_sql,code,solution:d.solucao,ordered:d.ordered});
 }
 const blocks=[...(d.answer||[]),...(d.distractors||[])];
 return <>
 <small>{d.id.toUpperCase()} · {d.fase.replace('_',' ')}</small>
 <p>{d.id==='a2'?'Monte a consulta com id e nome dos clientes que nunca fizeram pedido.':(d.prompt||d.pergunta)?.pt}</p>
 <details><summary>Ver tabelas e registros</summary>
 {Object.entries(m.bases.main).map(([name,rows])=><div key={name}><pre>{m.schema.split(';').find(x=>x.includes('TABLE '+name))}</pre>
 <div className="lab-table"><table><tbody>{rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v??'NULL'}</td>)}</tr>)}</tbody></table></div></div>)}</details>
 {(d.wrongCode||d.code)&&<pre>{d.wrongCode||d.code}</pre>}
 {d.options?rotate(d.options,1+d.id.charCodeAt(1)%3+tries).map(o=><button key={o.text.pt} disabled={ok} onClick={()=>answer(o.correct,o.why.pt)}>{o.text.pt}</button>):<>
 {blocks.length>0&&<section>{rotate(blocks,2).map(b=><button key={b} disabled={busy||ok} onClick={()=>write(s=>s?s+'\n'+b:b)}>{b}</button>)}</section>}
 <textarea spellCheck={false} disabled={busy||ok} aria-label="Consulta SQL" placeholder="SELECT …" value={code} onChange={e=>write(e.target.value)}/>
 {d.dicas&&hint<d.dicas.length&&!ok&&<button onClick={()=>tell(h=>h+1)}>Pedir dica</button>}
 {d.dicas?.slice(0,hint).map(t=><p key={t.pt}>{t.pt}</p>)}
 {!ok&&<button disabled={busy||!code.trim()} onClick={verify}>{busy?'Verificando…':'Verificar consulta'}</button>}
 </>}
 <p role="status">{msg}</p>
 {output.length>0&&<div className="lab-table"><table><tbody>{output.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>}
 {ok&&<button onClick={next}>{m.decisoes.at(-1)===d?'Voltar às missões':'Próxima etapa →'}</button>}
 </>
}
