import {catalog,grant} from './orders.mjs';

const exact=(value,cents)=>/^\d+(?:\.\d{1,2})?$/.test(String(value))&&Number(value)===cents/100;
const interval=item=>item.period==='month'?'monthly':'yearly';
async function lookup(api,query,variables){
 const result=await api.graphql.query({query,variables});
 if(result.errors?.length)throw Error('Incomplete provider response');
 return result.data;
}
export async function checkPrice(env,api,tier){
 const item=catalog(env)[tier];
 const data=await lookup(api,`query($storeId:String!){subscriptionProducts(storeId:$storeId){id status metadata billingPeriod prices{currency priceInfo{amount}}}}`,{storeId:env.WAFFO_STORE_ID});
 const matches=data.subscriptionProducts.filter(x=>x.id===item.product);
 if(matches.length!==1)return false;
 const p=matches[0],usd=p.prices.filter(x=>x.currency==='USD');
 return p.status==='active'&&p.metadata?.shipsite_project_id===env.SHIPSITE_PROJECT_ID&&p.metadata.shipsite_tier_id===tier&&p.billingPeriod===interval(item)&&usd.length===1&&exact(usd[0].priceInfo?.amount,item.cents);
}
async function reconcile(env,api,row,event){
 const item=catalog(env)[row.tier];
 if(!item?.product||item.product!==row.product||item.cents!==row.cents||item.period!==row.period||row.currency!=='USD'||!row.session)return;
 const data=await lookup(api,`query($storeId:String!,$ref:String!){subscriptionOrders(storeId:$storeId,filter:{orderMerchantExternalId:{eq:$ref}}){
 id orderMerchantExternalId status billingPeriod currentPeriodNumber currentPeriodEnd productId metadata buyerIdentity checkoutSessionId
 payments{id status periodNumber snapshotAmountDetails{currency listTotal discountAmount total} refunds{id status}}
 }}`,{storeId:row.store,ref:row.ref});
 if(data.subscriptionOrders.length!==1)return;
 const o=data.subscriptionOrders[0];
 if(!o.id||o.id===row.session||o.orderMerchantExternalId!==row.ref||o.checkoutSessionId!==row.session||o.productId!==row.product||o.buyerIdentity!==row.buyer||o.billingPeriod!==interval(item)||row.provider_order&&row.provider_order!==o.id||event&&event.orderId!==o.id)return;
 for(const meta of [o.metadata,event?.orderMetadata,event?.productMetadata]){
  if(meta?.shipsite_project_id!==undefined&&meta.shipsite_project_id!==row.project||meta?.shipsite_tier_id!==undefined&&meta.shipsite_tier_id!==row.tier)return;
 }
 const payments=o.payments.filter(p=>p.periodNumber===o.currentPeriodNumber&&p.status==='succeeded');
 // Cancellation stops renewal, not access to a verified paid period.
 if(o.payments.some(p=>p.refunds.some(r=>r.status==='succeeded'))){
  await env.DB.prepare(`UPDATE preview_orders SET valid_until=0,provider_order=? WHERE ref=? AND session=? AND mode='test' AND (provider_order IS NULL OR provider_order=?)`).bind(o.id,row.ref,row.session,o.id).run();
  return;
 }
 if(o.status!=='active'||payments.length!==1||!(o.currentPeriodNumber>0)||payments[0].refunds.length)return;
 const amount=payments[0].snapshotAmountDetails;
 if(amount?.currency!=='USD'||!exact(amount.listTotal,row.cents)||!exact(amount.total,row.cents)||!exact(amount.discountAmount,0))return;
 const until=Date.parse(o.currentPeriodEnd);
 if(!(until>Date.now()))return;
 if(!row.provider_order)return grant(env,row,o.id,until);
 await env.DB.prepare(`UPDATE preview_orders SET valid_until=? WHERE ref=? AND session=? AND provider_order=? AND mode='test' AND valid_until>0 AND valid_until<?`).bind(until,row.ref,row.session,o.id,until).run();
}
export async function refresh(env,api,buyer,ref=null){
 const {results}=await env.DB.prepare(`SELECT * FROM preview_orders WHERE project=? AND store=? AND mode='test' AND buyer=? AND session IS NOT NULL AND (? IS NULL OR ref=?) AND (valid_until IS NULL OR valid_until>0) ORDER BY created DESC LIMIT 3`).bind(env.SHIPSITE_PROJECT_ID,env.WAFFO_STORE_ID,buyer,ref,ref).all();
 await Promise.all(results.map(row=>reconcile(env,api,row)));
}
export async function delivery(env,api,event){
 if(event.mode!=='test'||event.storeId!==env.WAFFO_STORE_ID||!event.data?.orderId)return;
 const d=event.data;
 const row=await env.DB.prepare(`SELECT * FROM preview_orders WHERE project=? AND store=? AND mode='test' AND session IS NOT NULL AND ref=?`).bind(env.SHIPSITE_PROJECT_ID,event.storeId,d.orderMerchantExternalId||'').first();
 if(row)await reconcile(env,api,row,d);
}
