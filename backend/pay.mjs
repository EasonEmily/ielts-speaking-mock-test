import {catalog} from './orders.mjs';
import {WaffoPancake,verifyWebhook} from '@waffo/pancake-ts';
import {json,plans,tester,previewAuth} from './preview.mjs';

export async function pay(request,env){
 const url=new URL(request.url), path=url.pathname.replace(/\/+$/,'');
 const live=env.SHIPSITE_ENVIRONMENT==='production';
 const mode=live?'live':'test';
 const keysBound=!!(live?env.PAYMENT_MERCHANT_ID&&env.PAYMENT_PRIVATE_KEY:env.PAYMENT_TEST_MERCHANT_ID&&env.PAYMENT_TEST_PRIVATE_KEY);
 const products=Object.fromEntries(Object.entries(catalog(env)).map(([tier,item])=>[tier,item.product||null]));
 const fail=(error,status)=>json({error},status);
 if(path==='/api/pay/webhook'){
  if(request.method!=='POST')return fail('method',405);
  try{await verifyWebhook(await request.text(),request.headers.get('x-waffo-signature'),{environment:live?'prod':'test'});}
  catch{return fail('invalid_signature',400);}
  // No checkout can be attributed to this project while sales are paused.
  return json({received:true});
 }
 if(request.method!=='GET')return fail('method',405);
 if(path==='/api/pay/status')return json({keysBound,mode,project:env.SHIPSITE_PROJECT_ID,products,ready:false});
 if(path==='/api/pay/plan')return json({ok:true,paid:false,plan:'free',tier:'free',plans,limits:plans.free,used:{},active:false,payment_connected:false,delivery:{status:'not_purchased',due_at:null,refund_path:'/refund/'},expires_at:null});
 const html=request.headers.get('accept')?.includes('text/html');
 const back=()=>Response.redirect(new URL('/pricing/',url),302);
 if(!await tester(request,env))return html?back():fail('preview_required',403);
 if(path==='/api/pay/checkout'){
  const tier=url.searchParams.get('plan');
  if(!Object.hasOwn(products,tier)||[...url.searchParams].length!==1)return fail('unknown_plan',400);
 }
 if(path==='/api/pay/checkout'||path==='/api/pay/portal'){
  const me=await previewAuth(new Request(new URL('/api/auth/me',url),{headers:request.headers}),env);
  const account=me?.ok?await me.json():null;
  if(!account?.signedIn||!account.user?.email){
   const login=new URL('/api/auth/google/start',url);
   login.searchParams.set('returnTo',url.pathname+url.search);
   return html?Response.redirect(login,302):fail('login_required',401);
  }
  if(path==='/api/pay/portal'&&keysBound&&env.WAFFO_STORE_ID&&env.SHIPSITE_PROJECT_ID){
   try{
    const client=new WaffoPancake({merchantId:env.PAYMENT_TEST_MERCHANT_ID,privateKey:env.PAYMENT_TEST_PRIVATE_KEY,environment:'test'});
    const identity=new TextEncoder().encode(JSON.stringify([env.SHIPSITE_PROJECT_ID,account.user.email]));
    const buyerIdentity=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',identity)),n=>n.toString(16).padStart(2,'0')).join('');
    const {portalUrl}=await client.auth.createCustomerPortalLink({storeId:env.WAFFO_STORE_ID,buyerIdentity});
    const location=new URL(portalUrl);
    if(location.protocol!=='https:')throw Error('Invalid portal');
    return new Response(null,{status:302,headers:{Location:location.href,'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}});
   }catch{return html?back():fail('portal_unavailable',503);}
  }
  if(path==='/api/pay/checkout'&&!products[url.searchParams.get('plan')])return html?back():fail('missing_price',409);
 }
 return html?back():fail('sales_paused',403);
}
