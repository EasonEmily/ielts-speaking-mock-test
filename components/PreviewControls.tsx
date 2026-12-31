'use client';
import {useEffect,useState} from 'react';
import {AccountArea} from '@/components/AccountArea';
export function PreviewControls({tier,fallback=null}:{tier?:'review'|'review-year';fallback?:React.ReactNode}) {
 const [live,setLive]=useState(false);
 const [enabled,setEnabled]=useState(false);
 useEffect(()=>{
  const controller=new AbortController();
  fetch(tier?'/api/pay/status':'/api/auth/config',{cache:'no-store',signal:controller.signal})
   .then(r=>r.ok?r.json():null).then(s=>{setLive(s?.mode==='live');setEnabled(tier?s?.ready===true && s.keysBound===true && (s.mode==='live'||(s.mode==='test'&&s.tester===true)) && !!s.products?.[tier]:s?.tester===true && s.sign_in_ready===true)}).catch(()=>{});
  return ()=>controller.abort();
 },[tier]);
 if(!enabled)return fallback;
 if(!tier)return <AccountArea />;
 return <a className="practice-action" href={`/api/pay/checkout?plan=${tier}`} data-shipsite-checkout data-product={tier} data-shipsite-cta>{live?'Start':'Test'} {tier==='review'?'monthly':'annual'} checkout</a>;
}
