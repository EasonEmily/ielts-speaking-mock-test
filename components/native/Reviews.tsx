'use client';
import {useEffect,useRef,useState} from 'react';
import type {Take} from './audio';

type Review={id:string,date:string,questions:string[],clips:Blob[][]};
function database(scope:string){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('review-'+scope,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('tests',{keyPath:'id'}).createIndex('date','date');
  req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
 });
}
async function historyFor(scope:string,item?:Review,remove?:string){
 const db=await database(scope);
 try{return await new Promise<Review[]>((resolve,reject)=>{
  const tx=db.transaction('tests','readwrite'),store=tx.objectStore('tests');
  if(item)store.put(item);
  if(remove)store.delete(remove);
  const req=store.index('date').getAll();
  req.onsuccess=()=>{for(const old of req.result.slice(0,-90))store.delete(old.id)};
  tx.oncomplete=()=>resolve(req.result.slice(-90).reverse());tx.onabort=()=>reject(tx.error);
 })}finally{db.close()}
}
function Recording({clip}:{clip:Blob}){
 const [url,set]=useState('');
 useEffect(()=>{const u=URL.createObjectURL(clip);set(u);return ()=>URL.revokeObjectURL(u)},[clip]);
 return <audio controls preload="none" src={url||undefined} style={{maxWidth:'100%'}}/>;
}
async function download(review:Review){
 const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
 let html='<!doctype html><meta charset="utf-8"><title>Speaking review</title><h1>Speaking review</h1>'+review.date;
 for(const [i,clips] of review.clips.entries()){
  html+='<h2>'+escape(review.questions[i])+'</h2>';
  for(const clip of clips){
   const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(clip)});
   html+=`<audio controls src="${data}"></audio>`;
  }
 }
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));link.download='speaking-review.html';
 try{link.click()}finally{setTimeout(()=>URL.revokeObjectURL(link.href),60000)}
}
export function Reviews({questions,answers,busy}:{questions:string[],answers:Take[][],busy:boolean}){
 const [scope,setScope]=useState(''),[items,setItems]=useState<Review[]>([]),[message,say]=useState(''),[working,setWorking]=useState(false);
 const operations=useRef(new Map<string,string>());
 useEffect(()=>{let mounted=true;
  async function load(){
   const plan=await (await fetch('/api/pay/plan',{cache:'no-store'})).json();
   if(!mounted||!plan.active||!plan.scope)return;
   setScope(plan.scope);setItems(await historyFor(plan.scope));
  }
  load().catch(()=>say('Could not open local history. Check browser storage and reload.'));return ()=>{mounted=false};
 },[]);
 if(!scope)return null;
 const complete=answers.every(a=>a.length>0&&a.length<=2);
 async function act(action:'save'|'export'|'delete',entry?:Review){
  setWorking(true);say(action==='export'?'Preparing review…':'Updating local history…');
  const key=action+(entry?.id||JSON.stringify(answers.map(a=>a.map(t=>t.url))));
  try{
   const operation=operations.current.get(key)||crypto.randomUUID();operations.current.set(key,operation);
   if(action==='delete'&&entry){setItems(await historyFor(scope,undefined,entry.id));say('Removed from this device.');return}
   const review=entry||{id:operation,date:new Date().toISOString(),questions,clips:await Promise.all(answers.map(a=>Promise.all(a.map(async t=>{const r=await fetch(t.url);if(!r.ok)throw Error();return r.blob()}))))};
   const r=await fetch('/api/pay/use',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({scope,action,operation})});
   if(r.status===403){say('Check your account and monthly allowance before retrying.');return}
   if(!r.ok||!(await r.json()).ok)throw Error();
   if(action==='export'){await download(review);say('Review download requested.')}else{setItems(await historyFor(scope,review));say('Saved on this device.')}
   operations.current.delete(key);
  }catch{say('Could not finish. Check your connection and local storage, then retry here.')}
  finally{setWorking(false)}
 }
 const disabled=busy||working;
 return <section><h3>Review Plus</h3><a href="/api/pay/portal">Manage subscription</a>
 <p>Save all five answers on this device. Only the latest 90 tests are kept.</p>
 <button className="ss-secondary" disabled={disabled||!complete} onClick={()=>act('save')}>Save test</button>
 <p role="status">{message}</p>
 {items.map(item=><details key={item.id}><summary>{new Date(item.date).toLocaleString()}</summary>
 {item.questions.map((q,i)=><div key={i}><p>{q}</p>{item.clips[i].map((clip,j)=><Recording clip={clip} key={j}/>)}</div>)}
 <button disabled={disabled} className="ss-secondary" onClick={()=>act('export',item)}>Export review</button>
 <button disabled={disabled} className="quiet" onClick={()=>act('delete',item)}>Delete test</button></details>)}
 </section>;
}
