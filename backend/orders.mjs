// Preview only. Never select a buyer from pending orders or provider email.
export function catalog(env){
 return {
  review:{product:env.WAFFO_PRODUCT_REVIEW,period:'month',cents:700},
  'review-year':{product:env.WAFFO_PRODUCT_REVIEW_YEAR,period:'year',cents:7000}
 };
}

export async function reserve(env,buyer,tier){
 const item=catalog(env)[tier];
 if(env.SHIPSITE_ENVIRONMENT!=='preview'||!buyer||!item?.product||!env.SHIPSITE_PROJECT_ID||!env.WAFFO_STORE_ID)throw Error('Invalid preview order');
 const ref=crypto.randomUUID();
 await env.DB.prepare(`INSERT INTO preview_orders
 (ref,project,store,mode,buyer,tier,period,product,cents,currency,created)
 VALUES(?,?,?,'test',?,?,?,?,?,'USD',?)`).bind(ref,env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID,buyer,tier,item.period,item.product,item.cents,Date.now()).run();
 return ref;
}

export async function attachSession(env,ref,buyer,session){
 if(!session)throw Error('Missing session');
 const result=await env.DB.prepare(`UPDATE preview_orders SET session=? WHERE ref=? AND buyer=? AND project=? AND store=? AND mode='test' AND session IS NULL`).bind(session,ref,buyer,env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID).run();
 if(result.meta.changes!==1)throw Error('Unbound checkout');
}

// Call only after verifying the original checkout, settled order and bindings.
// This row is the entitlement. Unique(store,mode,provider_order) plus the
// null guard make concurrent webhook and return processing atomic.
export async function grant(env,row,order,until){
 if(!order||order===row.session||!Number.isSafeInteger(until)||until<=Date.now())return false;
 const result=await env.DB.prepare(`UPDATE preview_orders SET provider_order=?, valid_until=?
 WHERE ref=? AND session=? AND buyer=? AND project=? AND store=? AND mode='test'
 AND tier=? AND period=? AND product=? AND cents=? AND currency='USD' AND provider_order IS NULL`)
 .bind(order,until,row.ref,row.session,row.buyer,env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID,row.tier,row.period,row.product,row.cents).run();
 return result.meta.changes===1;
}
