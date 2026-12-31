export const live=e=>e.SHIPSITE_ENVIRONMENT==='production';
export const mode=e=>live(e)?'live':'test';
export function configured(e,origin){
 if(!e.DB||!e.SHIPSITE_PROJECT_ID||!e.WAFFO_STORE_ID)return false;
 if(!live(e))return e.SHIPSITE_ENVIRONMENT==='preview'&&origin===e.VERIFIED_PREVIEW_ORIGIN&&!origin.endsWith('.shipsite-preview.dev')&&origin.startsWith('https://');
 const site=URL.parse(origin);
 return site?.protocol==='https:'&&site.host==='ieltsspeakingmocktest.online'&&site.origin===origin&&origin===e.NEXT_PUBLIC_SITE_URL&&e.SHIPSITE_PROJECT_ID==='prj_ff27190c-6e2'&&e.WAFFO_STORE_ID==='STO_4NhitcynVhzuuoFR1da5Gf'&&e.WAFFO_PRODUCT_REVIEW==='PROD_3YmgLYrsJBJzg3AaXTMgfN'&&e.WAFFO_PRODUCT_REVIEW_YEAR==='PROD_7kj6fgfOAe8QRKJXKUNZiB';
}
// Never select a buyer from pending orders or provider email.
export function catalog(env){
 return {
  review:{product:env.WAFFO_PRODUCT_REVIEW,period:'month',cents:700},
  'review-year':{product:env.WAFFO_PRODUCT_REVIEW_YEAR,period:'year',cents:7000}
 };
}

export async function reserve(env,buyer,tier){
 const item=catalog(env)[tier];
 if(!buyer||!item?.product||!env.SHIPSITE_PROJECT_ID||!env.WAFFO_STORE_ID)throw Error('Invalid preview order');
 const ref=crypto.randomUUID();
 await env.DB.prepare(`INSERT INTO review_orders
 (ref,project,store,mode,buyer,tier,period,product,cents,currency,created)
 VALUES(?,?,?,?,?,?,?,?,?,'USD',?)`).bind(ref,env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID,mode(env),buyer,tier,item.period,item.product,item.cents,Date.now()).run();
 return ref;
}

export async function attachSession(env,ref,buyer,session){
 if(!session)throw Error('Missing session');
 const result=await env.DB.prepare(`UPDATE review_orders SET session=? WHERE ref=? AND buyer=? AND project=? AND store=? AND mode=? AND session IS NULL`).bind(session,ref,buyer,env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID,mode(env)).run();
 if(result.meta.changes!==1)throw Error('Unbound checkout');
}

// Call only after verifying the original checkout, settled order and bindings.
// This row is the entitlement. Unique(store,mode,provider_order) plus the
// null guard make concurrent webhook and return processing atomic.
export async function grant(env,row,order,until,period,stop=false){
 if(!order||order===row.session||!Number.isSafeInteger(until)||!Number.isSafeInteger(period))return false;
 const result=await env.DB.prepare(`UPDATE review_orders SET provider_order=?, valid_until=?,period_no=?, stopped=?
 WHERE ref=? AND session=? AND buyer=? AND project=? AND store=? AND mode=?
 AND tier=? AND period=? AND product=? AND cents=? AND currency='USD' AND stopped=0 AND (provider_order IS NULL OR provider_order=?) AND (?=1 OR period_no<?)`)
 .bind(order,stop?0:until,period,+stop,row.ref,row.session,row.buyer,env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID,mode(env),row.tier,row.period,row.product,row.cents,order,+stop,period).run();
 return result.meta.changes===1;
}
async function digest(value){
 const input=new TextEncoder().encode(value);
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',input)),n=>n.toString(16).padStart(2,'0')).join('');
}
export function active(env,buyer){
 return env.DB.prepare(`SELECT * FROM review_orders WHERE project=? AND store=? AND buyer=? AND mode=? AND provider_order IS NOT NULL AND stopped=0 AND valid_until>? ORDER BY valid_until DESC LIMIT 1`).bind(env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID,buyer,mode(env),Date.now()).first();
}

// Auth/me has validated the session. Bind the immutable subject, never an email.
export async function identity(env,request){
 const token=request.headers.get('cookie')?.match(/(?:^|;\s*)shipsite_session=([\w-]{16,128})(?:;|$)/)?.[1];
 if(!token)return null;
 const cols=await env.DB.prepare('PRAGMA table_info(shipsite_sessions)').all();
 const table=cols.results.some(c=>c.name==='session_key')?'shipsite_bridge_sessions':'shipsite_sessions';
 const row=await env.DB.prepare(`SELECT user_sub FROM ${table} WHERE token_hash=?`).bind(await digest(token)).first();
 return row?.user_sub?digest(JSON.stringify([env.SHIPSITE_PROJECT_ID,mode(env),row.user_sub])):null;
}
export async function consume(env,buyer,action,operation){
 const limit=action==='save'?30:action==='export'?10:0;
 if(!limit||typeof operation!=='string'||!/^[-a-f0-9]{36}$/.test(operation))return false;
 const month=new Date().toISOString().slice(0,7);
 const result=await env.DB.prepare(`INSERT INTO review_usage(buyer,month,action,operation)
 SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM review_orders WHERE buyer=? AND project=? AND store=? AND mode=? AND stopped=0 AND valid_until>? AND provider_order IS NOT NULL)
 AND ((SELECT count(*) FROM review_usage WHERE buyer=? AND month=? AND action=?)<? OR EXISTS(SELECT 1 FROM review_usage WHERE buyer=? AND action=? AND operation=?))
 ON CONFLICT(buyer,action,operation) DO UPDATE SET operation=excluded.operation`).bind(buyer,month,action,operation,buyer,env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID,mode(env),Date.now(),buyer,month,action,limit,buyer,action,operation).run();
 return result.meta.changes===1;
}
