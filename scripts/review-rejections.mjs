// Offline rejection checks only. Node 22+; no provider or deployment bindings.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {pay} from '../backend/pay.mjs';
import {consume} from '../backend/orders.mjs';
import {refresh} from '../backend/settlement.mjs';
let calls=0;
globalThis.fetch=()=>{calls++;throw Error('offline')};
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync('migrations/0003_review.sql','utf8'));
const DB={prepare(query){const stmt=sql.prepare(query);return {bind(...v){return {all:()=>({results:stmt.all(...v)}),run:()=>({meta:stmt.run(...v)}),first:()=>stmt.get(...v)}}}}};
for(const SHIPSITE_ENVIRONMENT of ['preview','production']){
 const env={DB,SHIPSITE_ENVIRONMENT,SHIPSITE_PROJECT_ID:'isolated-rejection',WAFFO_STORE_ID:'unbound'};
 const request=(path,options)=>pay(new Request('https://ieltsspeakingmocktest.online/api/pay/'+path,options),env);
 const status=await (await request('status')).json();
 assert.equal(status.ready,false);assert.equal(status.keysBound,false);
 assert.equal((await request('checkout?plan=unknown')).status,400);
 assert.equal((await request('checkout?plan=review&interval=year')).status,400);
 for(const plan of ['review','review-year']){
  for(const suffix of ['', '&moment=page&offer='+plan,'&sfr=1234567890abcdef&offer='+plan+'&variant=a&moment=page']){
   const r=await request('checkout?plan='+plan+suffix);
   assert.equal(r.status,403);assert.equal((await r.json()).error,'sales_paused');
  }
  const other=plan==='review'?'review-year':'review';
  for(const suffix of ['&plan='+plan,'&offer='+other,'&offer='+plan+'&offer='+plan,'&price=0','&interval=year','&moment=page&moment=page','&moment=unlisted','&sfr=invalid','&variant=','&redirect=other']){
   assert.equal((await request('checkout?plan='+plan+suffix)).status,400);
  }
 }
 assert.equal((await request('webhook',{method:'POST',body:'{}'})).status,400);
 assert.equal((await (await request('plan')).json()).paid,false);
 await refresh(env,null,'wrong-buyer',crypto.randomUUID());
 for(const action of ['save','export'])assert.equal(await consume(env,'wrong-buyer',action,crypto.randomUUID()),false);
 console.log(SHIPSITE_ENVIRONMENT,'closed, invalid requests rejected, no access');
}
for(const table of ['review_usage','review_orders'])assert.equal(sql.prepare('SELECT count(*) AS n FROM '+table).get().n,0);
assert.equal(calls,0);console.log('0 network attempts, orders or usage rows');
