import init from 'sql.js';
import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { checkQuery } from '../engine/sqlCore';
self.onmessage=async ({data})=>{
 const {bases,code,solution,ordered}=data;
 const send=(message:string,ok=false,rows?:string[][])=>self.postMessage({ok,message,rows});
 if(!/^\s*(select|with)\b/i.test(code)||code.trim().replace(/;$/,'').includes(';'))
   return send('Escreva uma única consulta SELECT ou WITH.');
 const SQL=await init({locateFile:()=>wasm});
 let rows:string[][]=[];
 for(const name of ['main','hidden','extra']){
   const result=checkQuery(SQL,bases[name],code,solution,ordered);
   if(name==='main'&&result.result){
     rows=[result.result.columns,...result.result.rows.slice(0,30).map(row=>row.map(v=>String(v??'NULL')))];
   }
   if(!result.correct)return send(name==='main'?result.reason:'Com outros dados o resultado mudou. Confira duplicatas, filtros, valores nulos e empates.',false,rows);
 }
 send('A consulta passou nas três bases. Veja o resultado da primeira.',true,rows);
};
