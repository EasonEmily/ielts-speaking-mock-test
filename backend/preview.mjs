import {handleShipsiteAuth} from '../lib/shipsite-auth.mjs';

import {identity,active} from './orders.mjs';
const review={usage_per_month:30,history_sessions:90,exports_per_month:10,takes_per_prompt:2};
export const plans={free:{active_sessions:1,takes_per_prompt:2},review,'review-year':review};
export const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});

// Each isolated tester receives a separate high-entropy __Host- cookie via
// the preview operator. Only SHA-256 fingerprints are allowlisted here.
export async function tester(request,env){
 const url=new URL(request.url);
 if(env.SHIPSITE_ENVIRONMENT!=='preview'||url.protocol!=='https:'||url.origin!==env.VERIFIED_PREVIEW_ORIGIN||url.hostname.endsWith('.shipsite-preview.dev'))return false;
 const token=request.headers.get('cookie')?.match(/(?:^|;\s*)__Host-preview-tester=([\w-]{43,128})(?:;|$)/)?.[1];
 if(!token)return false;
 const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),n=>n.toString(16).padStart(2,'0')).join('');
 return env.PREVIEW_TESTER_HASHES?.split(',').includes(fingerprint)===true;
}
export async function previewAuth(request,env){
 if(!await tester(request,env))return null;
 const response=await handleShipsiteAuth(request,env);
 if(response?.ok&&new URL(request.url).pathname==='/api/auth/config')return json({...await response.json(),tester:true});
 if(response?.ok&&new URL(request.url).pathname==='/api/auth/me'){
  const account=await response.json();
  const buyer=account.signedIn&&account.user?.email?await identity(env,account.user.email):null;
  const row=buyer&&env.DB?await active(env,buyer).catch(()=>null):null;
  return json({...account,plan:row?.tier||'free',subscription:row?{status:'active',plan:row.tier}:null});
 }
 return response;
}
