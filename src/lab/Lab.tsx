import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import raw from '../../handoffs/2026-12-19-claude-missoes-v2/missoes.json?raw';
import {
  VARIANTS, answerFingerprint, baseSql, dedupe, levelOf, loadState, newAttemptId, plan, saveState,
  type AdaptiveState, type Attempt, type AttemptKind, type BaseName, type Recommendation,
} from './adaptive';
import { LAB_KEY } from './adaptive/store';
import './lab.css';

type Text = {pt:string};
type Rows = Record<string,(number|string|null)[][]>;
interface Step {
 id:string; fase:string; tipo:string; prompt?:Text; pergunta?:Text; code?:string; wrongCode?:string;
 options?:{correct:boolean;text:Text;why:Text}[]; answer?:string[]; distractors?:string[];
 solucao?:string; dicas?:Text[]; ordered?:boolean;
}
interface Mission { id:string; titulo:Text; decisoes:Step[]; schema:string; bases:{main:Rows}; bases_sql:Record<string,string> }
/** O que a tela precisa para mostrar um exercício: decisão da missão ou caso de recuperação. */
interface Exercise {
 itemId:string; decisionId:string; label:string; prompt:string; schema:string; rows:Rows; bases:Record<string,string>;
 solution?:string; ordered:boolean; options?:Step['options']; blocks:string[]; hints:Text[]; code?:string; example?:string; recovery:boolean;
}
const missions:Mission[]=JSON.parse(raw).missoes;
const CONTENT='missoes-v2';
const VERIFY_MS=12000;
function rotate<T>(list:T[],n:number){ const shift=n%list.length; return list.slice(shift).concat(list.slice(0,shift)); }
function legacy():Record<string,string>{ try{const v=JSON.parse(localStorage.getItem(LAB_KEY)||'{}');return v&&typeof v==='object'?v:{}}catch{return {}} }

function exerciseFor(m:Mission,d:Step,caso:string|null):Exercise{
 const v=caso?VARIANTS.find(x=>x.id===caso&&x.replaces.includes(d.id)):undefined;
 if(v)return {itemId:v.id,decisionId:d.id,label:'Caso novo · '+v.title.pt,prompt:v.prompt.pt,schema:v.schema,rows:v.bases.main,
   bases:{main:baseSql(v,'main'),hidden:baseSql(v,'hidden'),extra:baseSql(v,'extra')},solution:v.solution,ordered:v.ordered,
   blocks:[],hints:[],example:v.example.pt,recovery:true};
 return {itemId:d.id,decisionId:d.id,label:d.id.toUpperCase()+' · '+d.fase.replace('_',' '),
   prompt:d.id==='a2'?'Monte a consulta com id e nome dos clientes que nunca fizeram pedido.':((d.prompt||d.pergunta)?.pt??''),
   schema:m.schema,rows:m.bases.main,bases:m.bases_sql,solution:d.solucao,ordered:!!d.ordered,options:d.options,
   blocks:[...(d.answer||[]),...(d.distractors||[])],hints:d.dicas||[],code:d.wrongCode||d.code,recovery:false};
}
const linkFor=(r:Recommendation)=>{
 const m=missions.find(x=>x.id===r.missionId); if(!m||!r.decisionId)return null;
 const p=new URLSearchParams({missao:m.id,etapa:r.decisionId}); if(r.itemId&&r.itemId!==r.decisionId)p.set('caso',r.itemId);
 return p;
};

export default function Lab(){
 const [params,set]=useSearchParams();
 const [state,setState]=useState<AdaptiveState>(()=>loadState());
 const [stored,setStored]=useState(true);
 const [done,save]=useState(legacy);
 const m=missions.find(m=>m.id===params.get('missao'));
 const step=m?.decisoes.find(d=>d.id===params.get('etapa'));
 const caso=params.get('caso');
 const now=useMemo(()=>new Date(),[state]);
 const offset=-now.getTimezoneOffset();
 const p=useMemo(()=>plan(state.attempts,now,{skipped:state.skipped,offsetMinutes:offset}),[state,now,offset]);
 const stateRef=useRef(state); stateRef.current=state;
 function commit(next:AdaptiveState){ stateRef.current=next; setState(next); setStored(saveState(next)); }
 function record(a:Attempt){
   const cur=stateRef.current;
   if(cur.attempts.some(x=>x.id===a.id))return cur;
   const next={...cur,attempts:[...cur.attempts,a]};
   commit(next);
   return next;
 }
 if(params.get('mapas'))return <div className="world-preview"><Link to="/laboratorio">← Laboratório · Prévia sem XP real</Link><iframe sandbox="allow-scripts" title="Arquipélago e floresta" src={import.meta.env.BASE_URL+'biomas-v2.html'}/></div>;
 const go=(r:Recommendation)=>{const l=linkFor(r);if(l)set(l);document.querySelector('.lab')?.scrollTo(0,0)};
 const nextFrom=(h:Attempt[])=>plan(h,new Date(),{skipped:stateRef.current.skipped,offsetMinutes:offset}).next;
 return <main className="lab"><article>
 <Link to={m?'/laboratorio':'/trilha/sql/mapa'}>← {m?'Missões':'Mapa SQL'}</Link>
 <h1>{m?.titulo.pt||'Laboratório de SQL'}</h1>
 {!stored&&<p role="alert" className="lab-note">O navegador não deixou salvar. Seu progresso vale só nesta aba.</p>}
 {m&&step?<Task key={step.id+'|'+(caso||'')} ex={exerciseFor(m,step,caso)} history={state.attempts}
   onAttempt={a=>{
     const next=record(a);
     if(!a.correct||a.itemId!==undefined)return;
     // Registro antigo: "De primeira" só com prova (ou escolha certa na 1ª vez). Recarregar a página não promove um erro.
     const h=dedupe(next.attempts); const i=h.findIndex(x=>x.id===a.id);
     const lvl=i>=0?levelOf(h[i],h.slice(0,i)):'assistida';
     const first=lvl==='independente'||lvl==='transferencia'||(lvl==='concluida'&&!h.slice(0,i).some(x=>x.decisionId===a.decisionId&&!x.itemId));
     const rec={...done,[step.id]:done[step.id]==='De primeira'||first?'De primeira':'Com apoio'};
     save(rec);try{localStorage.setItem(LAB_KEY,JSON.stringify(rec))}catch{/* só nesta sessão */}
   }}
   next={h=>{const r=nextFrom(h);if(r.kind!=='concluido'&&linkFor(r))go(r);else set({})}}
   recovery={h=>{const r=nextFrom(h);if(r.kind==='variante')go(r)}}/>:<>
 <p>Pratique SQL com casos de clientes e pedidos. Primeiro, preveja o resultado. Depois, monte e execute uma consulta para conferir sua ideia.</p>
 <Today p={p} go={go} skip={()=>commit({...state,skipped:[...new Set([...state.skipped,...p.skippable])]})}/>
 <p className="lab-saved">Seu treino fica salvo neste navegador, separado das estrelas do mapa SQL.</p>
 <details className="lab-cases"><summary>Escolher outro caso ou rever uma etapa</summary>
 {missions.map(item=><section key={item.id}><h2>{item.titulo.pt}</h2>
 {item.decisoes.map((d,i)=><button key={d.id} onClick={()=>{set({missao:item.id,etapa:d.id});document.querySelector('.lab')?.scrollTo(0,0)}}>
 {i+1} · {d.fase.replace('_',' ')} {done[d.id]?'✓ '+done[d.id]:''}{p.pending.includes(d.id)?' · revisão pendente':''}</button>)}</section>)}
 </details>
 <Link to="/laboratorio/mapa">Ver os casos no mapa ilustrado 2D →</Link>
 </>}
 </article></main>
}

/** Painel "o que praticar hoje e por quê": sem pontuação, só o próximo passo e o motivo. */
function Today({p,go,skip}:{p:ReturnType<typeof plan>;go:(r:Recommendation)=>void;skip:()=>void}){
 const nextCase=missions.find(m=>m.decisoes.some(d=>d.id===p.next.decisionId));
 const nextStep=nextCase?.decisoes.find(d=>d.id===p.next.decisionId);
 return <section className="lab-today"  aria-labelledby="hoje">
 <h2 id="hoje">{nextCase?.titulo.pt ?? 'O que praticar hoje'}</h2>
 {p.next.kind==='concluido'?<p>{p.next.reason.pt}</p>:<p><button className="lab-primary" onClick={()=>go(p.next)}>{p.next.itemId?.startsWith('v-')?'Tentar outro exemplo':('Praticar agora →')}</button></p>}
 {nextStep && p.next.kind!=='concluido' && <p>Etapa {nextCase!.decisoes.indexOf(nextStep)+1} de {nextCase!.decisoes.length} · {nextStep.fase.replaceAll('_',' ')}</p>}
 {p.next.kind!=='concluido' && <p>{p.next.reason.pt}</p>}
 {p.review&&<p><button onClick={()=>go(p.review!)}>Fazer a revisão (opcional)</button> {p.review.reason.pt}</p>}
 {p.skippable.length>0&&<p><button onClick={skip}>Pular {p.skippable.length} prática(s) que você já domina</button> Você já resolveu esses conceitos sozinho em vários casos. Dá para voltar a elas quando quiser.</p>}
 {p.pending.length>0&&<p>Revisão pendente: {p.pending.map(x=>x.toUpperCase()).join(', ')}. Você seguiu adiante, e elas voltam amanhã com outros dados.</p>}
 </section>
}

interface Reply { reqId:number; ok:boolean; message:string; rows:string[][]; infra?:boolean; invalid?:boolean; basesEvaluated:BaseName[]; basesPassed:BaseName[]; divergent?:{side:string;values:(string|number|null)[]} }

function Task({ex,history,onAttempt,next,recovery}:{ex:Exercise;history:Attempt[];onAttempt:(a:Attempt)=>void;next:(h:Attempt[])=>void;recovery:(h:Attempt[])=>void}){
 const [code,write]=useState('');
 const [msg,say]=useState('');
 const [ok,pass]=useState(false);
 const [fails,setFails]=useState(()=>{let n=0;for(const a of [...dedupe(history)].reverse().filter(a=>a.decisionId===ex.decisionId)){if(a.correct)break;n++}return n});
 const [tries,retry]=useState(0);
 const [hint,tell]=useState(0);
 const [built,setBuilt]=useState(false);
 const [busy,lock]=useState(false);
 const [output,show]=useState<string[][]>([]);
 const [divergent,setDivergent]=useState<Reply['divergent']>();
 const worker=useRef<Worker|null>(null);
 const req=useRef(0);
 const inflight=useRef(false);
 const after=useRef<Attempt[]>(history);
 const status=useRef<HTMLParagraphElement>(null);
 useEffect(()=>()=>{req.current++;worker.current?.terminate();worker.current=null},[]);
 useEffect(()=>{if(msg)status.current?.focus()},[msg]);
 function log(correct:boolean,kind:AttemptKind,answer:string,basesEvaluated:BaseName[]=[],basesPassed:BaseName[]=[]){
   const a:Attempt={v:2,id:newAttemptId(),contentVersion:CONTENT,decisionId:ex.decisionId,itemId:ex.recovery?ex.itemId:undefined,kind,
     at:new Date().toISOString(),correct,hintsUsed:hint,basesEvaluated,basesPassed,answer:answerFingerprint(answer)};
   after.current=[...after.current,a];
   onAttempt(a);
   if(correct)pass(true);else{retry(n=>n+1);setFails(n=>n+1)}
 }
 function choose(o:NonNullable<Step['options']>[number]){
   if(ok||inflight.current)return;
   say(o.why.pt);log(o.correct,'choice',o.text.pt);
 }
 function verify(){
   if(inflight.current||ok||!code.trim()||!ex.solution)return;
   inflight.current=true;lock(true);setDivergent(undefined);
   const id=++req.current;
   worker.current?.terminate();
   const w=new Worker(new URL('./check.worker.ts',import.meta.url),{type:'module'});
   worker.current=w;
   const stop=()=>{clearTimeout(timer);w.terminate();if(worker.current===w)worker.current=null;inflight.current=false;lock(false)};
   const timer=setTimeout(()=>{if(req.current===id){stop();say('Tempo esgotado. Nada foi registrado: simplifique a consulta e tente de novo.')}},VERIFY_MS);
   w.onerror=()=>{if(req.current!==id)return;stop();say('Não foi possível iniciar o SQLite. Nada foi registrado; tente de novo.')};
   w.onmessage=({data}:{data:Reply})=>{
     if(data.reqId!==id||req.current!==id)return; // resposta atrasada de outra etapa ou de outro clique
     stop();show(data.rows||[]);setDivergent(data.divergent);say(data.message);
     if(data.infra||data.invalid)return; // falha do ambiente ou consulta que nem rodou: não é tentativa pedagógica
     log(data.ok,built?'build':'sql',code,data.basesEvaluated,data.basesPassed);
   };
   w.postMessage({reqId:id,bases:ex.bases,code,solution:ex.solution,ordered:ex.ordered});
 }
 return <>
 <small>{ex.label}</small>
 <p>{ex.prompt}</p>
 <details><summary>Ver tabelas e registros</summary>
 {Object.entries(ex.rows).map(([name,rows])=><div key={name}><pre>{ex.schema.split(';').find(x=>x.includes('TABLE '+name))}</pre>
 <div className="lab-table"><table><tbody>{rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v??'NULL'}</td>)}</tr>)}</tbody></table></div></div>)}</details>
 {ex.code&&<pre>{ex.code}</pre>}
 {ex.options?rotate(ex.options,1+ex.decisionId.charCodeAt(1)%3+tries).map(o=><button key={o.text.pt} disabled={ok} onClick={()=>choose(o)}>{o.text.pt}</button>):<>
 {ex.blocks.length>0&&<section aria-label="Blocos para montar a consulta">{rotate(ex.blocks,2).map(b=><button key={b} disabled={busy||ok} onClick={()=>{setBuilt(true);write(s=>s?s+'\n'+b:b)}}>{b}</button>)}
 {code&&!ok&&<button disabled={busy} onClick={()=>write(s=>s.split('\n').slice(0,-1).join('\n'))}>Apagar último bloco</button>}</section>}
 <textarea spellCheck={false} autoCapitalize="off" autoCorrect="off" disabled={busy||ok} aria-label="Consulta SQL" placeholder="SELECT …" value={code} onChange={e=>write(e.target.value)}/>
 {ex.hints.length>0&&hint<ex.hints.length&&!ok&&<button onClick={()=>tell(h=>h+1)}>Pedir dica</button>}
 {ex.hints.slice(0,hint).map(t=><p key={t.pt}>{t.pt}</p>)}
 {!ok&&<button className="lab-primary" disabled={busy||!code.trim()} onClick={verify}>{busy?'Verificando…':'Verificar consulta'}</button>}
 </>}
 <p role="status" aria-live="polite" tabIndex={-1} ref={status}>{msg}</p>
 {divergent&&<p className="lab-note">Na base que você vê, esta linha está {divergent.side}: <code>{divergent.values.map(v=>v??'NULL').join(' | ')}</code></p>}
 {output.length>0&&<div className="lab-table"><table><tbody>{output.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>}
 {!ok&&fails>0&&<div className="lab-recover" role="group" aria-label="Como seguir depois do erro">
   {ex.example&&<p>{ex.example}</p>}
   {!ex.recovery&&fails===1&&<button onClick={()=>recovery(after.current)}>Tentar um caso novo com outros dados</button>}
   {fails>=2&&<button onClick={()=>next(after.current)}>Seguir com revisão pendente</button>}
 </div>}
 {ok&&<button className="lab-primary" onClick={()=>next(after.current)}>Próximo passo recomendado →</button>}
 </>
}
