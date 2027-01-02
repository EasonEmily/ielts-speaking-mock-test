import {handleShipsiteAuth} from '../lib/shipsite-auth.mjs';
import {catalog,reserve,attachSession,identity,active,configured as matches,consume} from './orders.mjs';
import {WaffoPancake,verifyWebhook} from '@waffo/pancake-ts';
import {json,plans,tester,previewAuth} from './preview.mjs';
import {refresh,delivery,checkPrice} from './settlement.mjs';

// Per isolate, retain only a configuration fingerprint and a short-lived
// price verdict. Never reuse the verdict for checkout or for preview.
let priceProbe;
async function statusPrices(env,client,products){
 const verify=async()=>{
  try{
   const api=client();
   return await checkPrice(env,api,'review') && await checkPrice(env,api,'review-year');
  }catch{return false;}
 };
 if(env.SHIPSITE_ENVIRONMENT!=='production')return verify();
 const bytes=new TextEncoder().encode(JSON.stringify([env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID,
  products.review,products['review-year'],env.PAYMENT_MERCHANT_ID,env.PAYMENT_PRIVATE_KEY]));
 const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('.');
 if(priceProbe?.fingerprint===fingerprint && Date.now()<priceProbe.expires){
  return priceProbe.pending??priceProbe.valid;
 }
 const probe={fingerprint,expires:Date.now()+30000,pending:verify()};
 priceProbe=probe;
 probe.valid=await probe.pending;
 delete probe.pending;
 return probe.valid;
}

async function preflight(env,auth,client,products){
 try{
  if(!products.review||!products['review-year']||products.review===products['review-year'])return false;
  const config=await auth('config');
  if(!config?.ok||(await config.json()).sign_in_ready!==true)return false;
  // Resolve required columns even on empty tables without reading buyer data.
  await env.DB.prepare('SELECT ref,project,store,mode,buyer,tier,period,product,cents,currency,session,period_no,stopped,provider_order,valid_until,created FROM review_orders LIMIT 0').first();
  await env.DB.prepare('SELECT buyer,month,action,operation FROM review_usage LIMIT 0').first();
  return await statusPrices(env,client,products);
 }catch{return false;}
}

// Shipsite's consent-aware funnel decorates otherwise valid pricing links.
// Attributes are optional and never control the billing tier or return URL.
const funnelVariant = /^(?:[a-z0-9][a-z0-9_.-]{0,39}|[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7}(?:,[a-z][a-z0-9_]{2,15}:[a-z][a-z0-9_]{0,7})*)$/;
function validCheckoutParams(params,products,tier){
 if(!Object.hasOwn(products,tier))return false;
 const seen=new Set();
 for(const [key,value] of params){
  if(seen.has(key))return false;
  seen.add(key);
  if(key==='plan'||key==='offer'){
   if(value!==tier)return false;
  }else if(key==='moment'){
   if(!['page','wait','limit','result','export','return'].includes(value))return false;
  }else if(key==='sfr'){
   if(!/^[0-9a-f]{16}$/.test(value))return false;
  }else if(key==='variant'){
   if(value.length>80||!funnelVariant.test(value))return false;
  }else return false;
 }
 return seen.has('plan');
}

function redirect(target){
 const url=new URL(target);
 if(url.protocol!=='https:')throw Error('Unsafe redirect');
 return new Response(null,{status:302,headers:{Location:url.href,'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});
}
export async function pay(request,env){
 const url=new URL(request.url), path=url.pathname.replace(/\/+$/,'');
 const live=env.SHIPSITE_ENVIRONMENT==='production';
 const mode=live?'live':'test';
 const merchantId=live?env.PAYMENT_MERCHANT_ID:env.PAYMENT_TEST_MERCHANT_ID;
 const privateKey=live?env.PAYMENT_PRIVATE_KEY:env.PAYMENT_TEST_PRIVATE_KEY;
 const keysBound=!!(merchantId&&privateKey);
 const client=()=>new WaffoPancake({merchantId,privateKey:privateKey.replace(/\\n/g,'\n'),environment:live?'prod':'test'});
 const project=env.SHIPSITE_PROJECT_ID;
 const products=Object.fromEntries(Object.entries(catalog(env)).map(([tier,item])=>[tier,item.product||null]));
 const fail=(error,status)=>json({error},status);
 if(path==='/api/pay/webhook'){
  if(request.method!=='POST')return fail('method',405);
  let event;
  try{event=await verifyWebhook(await request.text(),request.headers.get('x-waffo-signature'),{environment:live?'prod':'test'});}
  catch{return fail('invalid_signature',400);}
  if(!matches(env,url.origin)||!keysBound)return fail('verification_unavailable',503);
  {
   try{await delivery(env,client(),event);}catch{return fail('verification_unavailable',503);}
  }
  return json({received:true});
 }
 if(request.method!==(path==='/api/pay/use'?'POST':'GET'))return fail('method',405);
 const allowed=live?matches(env,url.origin):await tester(request,env);
 const configured=allowed&&keysBound&&matches(env,url.origin);
 const selling=configured&&(!live||env.PUBLIC_SALES==='on');
 const auth=async endpoint=>(live?handleShipsiteAuth:previewAuth)(new Request(new URL('/api/auth/'+endpoint,url),{headers:request.headers}),env);
 if(path==='/api/pay/status'){
  const preflightReady=configured&&await preflight(env,auth,client,products);
  const ready=selling&&preflightReady;
  return json({keysBound,mode,project,products,preflightReady,ready,tester:!live&&allowed});
 }
 const html=request.headers.get('accept')?.includes('text/html');
 const back=()=>Response.redirect(new URL('/pricing/',url),302);
 const reject=(code,status)=>html?back():fail(code,status);
 const tier=url.searchParams.get('plan');
 if(path==='/api/pay/checkout'&&!validCheckoutParams(url.searchParams,products,tier))return reject('unknown_plan',400);
 if(path==='/api/pay/checkout'&&!selling)return reject('sales_paused',403);
 const me=allowed?await auth('me'):null;
 const account=me?.ok?await me.json():null;
 const buyer=account?.signedIn?await identity(env,request):null;
 if(path==='/api/pay/plan'){
  let row=null;
  if(buyer&&configured){
   if(configured)try{await refresh(env,client(),buyer);}catch{/* retain only previously verified access */}
   row=await active(env,buyer).catch(()=>null);
  }
  const plan=row?.tier||'free';
  return json({ok:true,paid:!!row,plan,tier:plan,plans,limits:plans[plan],scope:row?buyer:null,used:{},active:!!row,payment_connected:configured,delivery:{status:row?'delivered':'not_purchased',due_at:null,refund_path:'/refund/'},expires_at:row?.valid_until??null});
 }
 if(!allowed)return reject('preview_required',403);
 if(!buyer){
  const login=new URL('/api/auth/google/start',url);
  login.searchParams.set('returnTo',path==='/api/pay/checkout'?path+'?plan='+encodeURIComponent(tier):url.pathname+url.search);
  return html?redirect(login):fail('login_required',401);
 }
 if(path==='/api/pay/checkout'&&!products[tier])return reject('missing_price',409);
 if(!configured)return reject('sales_paused',403);
 try{
  if(path==='/api/pay/use'){
   if(request.headers.get('origin')!==url.origin)return fail('origin',403);
   const {scope,action,operation}=await request.json();
   if(scope!==buyer||!await consume(env,buyer,action,operation))return fail('limit_or_inactive',403);
   return json({ok:true});
  }
  const api=client(),storeId=env.WAFFO_STORE_ID;
  if(path==='/api/pay/return'){
   const ref=url.searchParams.get('ref');
   if(ref)await refresh(env,api,buyer,ref);
   return back();
  }
  if(path==='/api/pay/portal'){
   if(!await active(env,buyer))return reject('no_subscription',403);
   const {portalUrl}=await api.auth.createCustomerPortalLink({storeId,buyerIdentity:buyer});
   return redirect(portalUrl);
  }
  if(path!=='/api/pay/checkout')return fail('unknown_action',404);
  if(await active(env,buyer)||!products.review||!products['review-year']||products.review===products['review-year'])return reject('checkout_disabled',409);
  if(!await checkPrice(env,api,tier))return reject('invalid_price',409);
  const ref=await reserve(env,buyer,tier);
  const successUrl=new URL('/api/pay/return',url.origin);
  successUrl.searchParams.set('ref',ref);
  const {sessionId,checkoutUrl}=await api.checkout.authenticated.create({storeId,productId:products[tier],currency:'USD',buyerIdentity:buyer,orderMerchantExternalId:ref,allowPromotionCodes:false,successUrl:successUrl.href,metadata:{shipsite_project_id:project,shipsite_tier_id:tier}});
  await attachSession(env,ref,buyer,sessionId);
  return redirect(checkoutUrl);
 }catch(err){console.error('waffo_request_failed',path,err?.name);return reject('provider_unavailable',503);}
}
