'use client';
import {useState,type FormEvent} from 'react';
import type {uiStringsFor} from '@/lib/ui-strings';
export default function Inbox({u}:{u:ReturnType<typeof uiStringsFor>}){
 const [pending,setPending]=useState(false),[feedback,setFeedback]=useState('');
 async function send(e:FormEvent<HTMLFormElement>){
  e.preventDefault(); if(pending)return;
  const form=e.currentTarget, data=Object.fromEntries(new FormData(form));
  setPending(true);setFeedback('');
  try{
   const r=await fetch('/api/_site/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,path:location.pathname})});
   const response=await r.json();
   if(r.ok&&response.ok){form.reset();setFeedback(u.noteOk)}
   else setFeedback(r.status===429?u.noteLimit:r.status===400?u.noteInvalid:u.noteFailed);
  }catch{setFeedback(u.noteFailed)}finally{setPending(false)}
 }
 return <form className="inbox" data-shipsite-contact="" onSubmit={send}>
 <label>{u.replyAddress}<input type="email" name="email" autoComplete="email" maxLength={254} required readOnly={pending}/></label>
 <label>{u.noteLabel}<textarea name="message" rows={6} maxLength={4000} required readOnly={pending}/></label>
 <button className="practice-action" type="submit" disabled={pending} aria-busy={pending}>{pending?u.sendingNote:u.sendNote}</button>
 <p data-shipsite-status="" role="status" aria-live="polite">{feedback}</p></form>
}
