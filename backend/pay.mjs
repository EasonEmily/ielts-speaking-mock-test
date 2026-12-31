import {catalog,reserve,attachSession,identity,active} from './orders.mjs';
import {WaffoPancake,verifyWebhook} from '@waffo/pancake-ts';
import {json,plans,tester,previewAuth} from './preview.mjs';
import {refresh,delivery,checkPrice} from './settlement.mjs';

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
  if(env.SHIPSITE_ENVIRONMENT==='preview'&&keysBound&&url.origin===env.VERIFIED_PREVIEW_ORIGIN){
   try{await delivery(env,client(),event);}catch{return fail('verification_unavailable',503);}
  }
  return json({received:true});
 }
 if(request.method!=='GET')return fail('method',405);
 const allowed=await tester(request,env);
 const configured=allowed&&keysBound&&!!(project&&env.WAFFO_STORE_ID&&env.DB);
 const auth=async endpoint=>previewAuth(new Request(new URL('/api/auth/'+endpoint,url),{headers:request.headers}),env);
 if(path==='/api/pay/status'){
  const config=configured?await auth('config'):null;
  const ready=!!(config?.ok&&(await config.json()).sign_in_ready&&products.review&&products['review-year']&&products.review!==products['review-year']);
  return json({keysBound,mode,project,products,ready,tester:allowed});
 }
 const html=request.headers.get('accept')?.includes('text/html');
 const back=()=>Response.redirect(new URL('/pricing/',url),302);
 const reject=(code,status)=>html?back():fail(code,status);
 const tier=url.searchParams.get('plan');
 if(path==='/api/pay/checkout'&&(!Object.hasOwn(products,tier)||[...url.searchParams].length!==1))return reject('unknown_plan',400);
 const me=allowed?await auth('me'):null;
 const account=me?.ok?await me.json():null;
 const buyer=account?.signedIn&&account.user?.email?await identity(env,account.user.email):null;
 if(path==='/api/pay/plan'){
  let row=null;
  if(buyer&&env.DB){
   if(configured)try{await refresh(env,client(),buyer);}catch{/* retain only previously verified access */}
   row=await active(env,buyer).catch(()=>null);
  }
  const plan=row?.tier||'free';
  return json({ok:true,paid:!!row,plan,tier:plan,plans,limits:plans[plan],used:{},active:!!row,payment_connected:configured,delivery:{status:row?'delivered':'not_purchased',due_at:null,refund_path:'/refund/'},expires_at:row?.valid_until??null});
 }
 if(!allowed)return reject('preview_required',403);
 if(!buyer){
  const login=new URL('/api/auth/google/start',url);
  login.searchParams.set('returnTo',url.pathname+url.search);
  return html?redirect(login):fail('login_required',401);
 }
 if(path==='/api/pay/checkout'&&!products[tier])return reject('missing_price',409);
 if(!configured)return reject('sales_paused',403);
 try{
  const api=client(),storeId=env.WAFFO_STORE_ID;
  if(path==='/api/pay/return'){
   const ref=url.searchParams.get('ref');
   if(ref)await refresh(env,api,buyer,ref);
   return back();
  }
  if(path==='/api/pay/portal'){
   if(!account.subscription)return reject('no_subscription',403);
   const {portalUrl}=await api.auth.createCustomerPortalLink({storeId,buyerIdentity:buyer});
   return redirect(portalUrl);
  }
  if(path!=='/api/pay/checkout')return fail('unknown_action',404);
  if(account.subscription||!products.review||!products['review-year']||products.review===products['review-year'])return reject('checkout_disabled',409);
  if(!await checkPrice(env,api,tier))return reject('invalid_price',409);
  const ref=await reserve(env,buyer,tier);
  const successUrl=new URL('/api/pay/return',env.VERIFIED_PREVIEW_ORIGIN);
  successUrl.searchParams.set('ref',ref);
  const {sessionId,checkoutUrl}=await api.checkout.authenticated.create({storeId,productId:products[tier],currency:'USD',buyerIdentity:buyer,orderMerchantExternalId:ref,allowPromotionCodes:false,successUrl:successUrl.href,metadata:{shipsite_project_id:project,shipsite_tier_id:tier}});
  await attachSession(env,ref,buyer,sessionId);
  return redirect(checkoutUrl);
 }catch(err){console.error('waffo_request_failed',path,err?.name);return reject('provider_unavailable',503);}
}
