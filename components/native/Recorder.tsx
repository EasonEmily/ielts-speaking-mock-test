'use client';
import {useEffect,useRef,useState} from 'react';
import {Reviews} from './Reviews';
import {PrimaryAction,ToolFrame} from '@/components/Layout';
import type {UiStrings} from '@/lib/ui-strings';
import {decodeTake,type Take} from './audio';

function clock(seconds:number){return `${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`}
function halt(){document.querySelectorAll<HTMLAudioElement>('.practice audio, .example audio').forEach(a=>a.pause())}
function Player({take,second,longest,u,fail,busy}:{take:Take;second:boolean;longest:number;u:UiStrings;fail:()=>void;busy:boolean}){
 const audio=useRef<HTMLAudioElement>(null);
 const [playing,play]=useState(false),[time,seek]=useState(0);
 const label=second?(playing?u.pauseSecond:u.playSecond):(playing?u.pauseFirst:u.playFirst);
 async function toggle(){const a=audio.current!;if(a.paused){halt();try{await a.play()}catch(err){if(!(err instanceof DOMException && err.name==='AbortError'))if(audio.current===a)fail()}}else {a.pause();play(false)}}
 return <div className="take" data-take={second?'second':'first'}>
  <audio ref={audio} src={take.url} preload="auto" onPlaying={e=>play(!e.currentTarget.paused)} onPause={()=>play(false)} onTimeUpdate={e=>seek(e.currentTarget.currentTime)} onEnded={()=>play(false)}/>
  <button type="button" disabled={busy} className="ss-secondary" onClick={toggle} data-playing={playing}>{label}</button>
  <div className="timeline"><div style={{width:`${take.seconds/longest*100}%`}}>
    <svg viewBox="0 0 600 56" preserveAspectRatio="none" aria-hidden="true">{take.peaks.map((peak,i)=>{const step=600/take.peaks.length,h=Math.max(2,peak*54);return <rect key={i} x={step*i} y={28-h/2} width={step*.7} height={h} rx={1.5} fill={i/take.peaks.length<time/take.seconds?'var(--accent)':'var(--line)'}/>})}</svg>
    <input type="range" aria-label={second?u.seekSecond:u.seekFirst} min={0} max={take.seconds} step={0.01} value={time} aria-valuetext={clock(time)} onChange={e=>{audio.current!.currentTime=Number(e.target.value);seek(Number(e.target.value))}}/>
  </div></div><output>{clock(time)} / {take.seconds<1?take.seconds.toFixed(2)+' s':clock(Math.round(take.seconds))}</output>
 </div>
}

type Stage='idle'|'permission'|'recording'|'processing'|'success'|'error';
export default function Recorder({u}:{u:UiStrings}){
 const [ready,setReady]=useState(false);
 useEffect(()=>setReady(true),[]);
 const sets={places:[u.p1,u.p2,u.p3,u.p4,u.p5],skills:[u.s1,u.s2,u.s3,u.s4,u.s5]};
 const [set,choose]=useState<keyof typeof sets>('places');
 const [index,move]=useState(0),[answers,save]=useState<Record<string,Take[]>>({});
 const [selected,pick]=useState<File>();
 const [stage,step]=useState<Stage>('idle'),[error,warn]=useState('');
 const [elapsed,tick]=useState(0),[prep,prepare]=useState<number|null>(null);
 const key=set+index,takes=answers[key]||[],part=index<2?1:index===2?2:3;
 const recording=stage==='recording',pending=stage==='permission',busy=recording||pending||stage==='processing';
 const recorder=useRef<MediaRecorder|null>(null),generation=useRef(0),urls=useRef(new Set<string>());
 const audioPicker=useRef<HTMLInputElement>(null);
 const stopCapture=useRef<(()=>void)|null>(null);
 const positions=useRef({places:0,skills:0});
 useEffect(()=>()=>{generation.current++;if(recorder.current)release(recorder.current);urls.current.forEach(url=>URL.revokeObjectURL(url))},[]);
 useEffect(()=>{if(!recording&&prep===null)return;const start=Date.now();const interval=setInterval(()=>{const s=Math.floor((Date.now()-start)/1000);if(recording)tick(s);else {prepare(Math.max(0,60-s));if(s>=60)clearInterval(interval)}},200);return ()=>clearInterval(interval)},[recording,prep===null]);
 function go(i:number,name=set){if(busy)return;halt();positions.current[name]=i;move(i);choose(name);warn('');prepare(null);step('idle')}
 function fail(message:string){step('error');warn(message)}
 async function process(blob:Blob){halt();prepare(null);warn('');step('processing');const id=++generation.current;
  try{const result=await decodeTake(blob);if(generation.current!==id){URL.revokeObjectURL(result.url);return}
   urls.current.add(result.url);if(takes.length===2){URL.revokeObjectURL(takes[1].url);urls.current.delete(takes[1].url)}
   save(prev=>({...prev,[key]:[...takes.slice(0,1),result]}));step('success');
  }catch{if(generation.current===id)fail(u.badAudio)}
 }
 function release(r:MediaRecorder){
  if(recorder.current===r){recorder.current=null;stopCapture.current=null}
  r.onstart=r.onstop=r.ondataavailable=r.onerror=null;
  r.stream.getTracks().forEach(track=>track.stop());
 }
 async function record(){
  if(pending){
   generation.current++;
   if(recorder.current)release(recorder.current);
   step('idle');return;
  }
  if(recording){stopCapture.current?.();return}
  if(stage==='processing')return;
  if(selected){await process(selected);return}
  halt();prepare(null);warn('');tick(0);
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')return fail(u.recorderUnavailable);
  step('permission');
  const id=++generation.current;
  let stream:MediaStream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}
  catch(err){
   if(generation.current===id)fail(err instanceof DOMException&&['NotAllowedError','SecurityError'].includes(err.name)?u.micDenied:u.noMic);
   return;
  }
  const discard=()=>stream.getTracks().forEach(t=>t.stop());
  if(generation.current!==id){discard();return}
  if(!stream.getAudioTracks().some(t=>t.readyState==='live'&&t.enabled)){discard();return fail(u.noMic)}
  try{
   const mimeType=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4','audio/webm']
    .find(type=>MediaRecorder.isTypeSupported?.(type));
   const r=new MediaRecorder(stream,mimeType?{mimeType}:undefined);
   recorder.current=r;
   const current=()=>generation.current===id&&recorder.current===r;
   const chunks:Blob[]=[];
   let started=false,closing=false;
   function markActive(){
    if(!current()||started||closing||r.state!=='recording')return;
    started=true;step('recording');
   }
   function abort(){
    if(!current())return;
    release(r);fail(started?u.badAudio:u.launchFailed);
   }
   function flush(){
    if(!current()||r.state==='inactive')return;
    try{r.stop()}catch{abort()}
   }
   stopCapture.current=()=>{
    if(!current()||closing)return;
    closing=true;step('processing');
    // A rapid tap can precede the first encoded frame. The first chunk
    // can be just container headers. Wait for a second nonempty slice,
    // bounded for browsers that only deliver data on stop.
    if(chunks.length>=2)flush();else window.setTimeout(flush,900);
   };
   r.onstart=markActive;
   r.ondataavailable=e=>{
    if(!current()||!e.data.size)return;
    chunks.push(e.data);
    if(closing&&chunks.length>=2)flush();
   };
   r.onerror=abort;
   r.onstop=()=>{
    if(!current())return;
    const blob=new Blob(chunks,{type:chunks[0]?.type||r.mimeType});
    release(r);
    if(blob.size)void process(blob);else fail(started?u.badAudio:u.launchFailed);
   };
   r.start(150);
   markActive();
  }catch{
   if(generation.current!==id)return;
   if(recorder.current)release(recorder.current);else discard();
   fail(u.launchFailed);
  }
 }
 const state=busy?'working':stage==='error'?'error':stage==='success'?'success':'idle';
 const label=recording?u.stop:pending?u.cancelMic:busy?u.processing:selected?(takes.length===2?u.replaceFile:u.addFile):takes.length===0?u.first:takes.length===1?u.second:u.replace;
 // ToolFrame reports task transitions. The outer capability mirrors state for the tool contract only.
 return <div data-shipsite-manual-tasks="" data-capability="speak" data-operation="tool-spec" data-state={state} data-error={error?"audio_error":undefined}><ToolFrame label={u.questions} state={state} error="audio_error" className="practice">
  <div className="setup"><label>{u.setLabel} <span className="select-wrap"><select data-tool-input="set" disabled={busy} value={set} onChange={e=>{const v=e.target.value as keyof typeof sets;go(positions.current[v],v)}}><option value="places">{u.places}</option><option value="skills">{u.skills}</option></select></span></label>
   <div className="parts" aria-label={u.progress} role="group">{[1,2,3].map(i=><span key={i} aria-current={part===i?'step':undefined}>{u.part} {i}</span>)}</div>
  </div>
  <div className="question" key={key}><div className="prompt-meta">{[u.intro,u.longTurn,u.discussion][part-1]} · {index+1} / 5</div>
   <h2 className={index===2?'cue':''}>{sets[set][index]}</h2>
   {part===2&&<p>{u.prepGuide} {!busy&&<button className="quiet" onClick={()=>prepare(prep===null?60:null)}>{prep===null?u.startPrep:`${clock(prep)} ${u.stopPrep}`}</button>}</p>}
  </div>
  {selected&&<div className="picked-file">{selected.name} <button className="quiet" disabled={busy} onClick={()=>{pick(undefined);warn('');step('idle')}}>{u.removeFile}</button></div>}
  <PrimaryAction data-jtbd-action data-tool-primary onClick={record} disabled={!ready||stage==='processing'} aria-busy={stage==='processing'} aria-label={label}>{!busy&&<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6"/></svg>}{label}</PrimaryAction>
  {busy&&<div className="in-progress">{pending?<span role="status">{u.permission}</span>:recording?<>{u.live} {clock(elapsed)}{part===2&&elapsed>=120?u.timeUp:''}</>:u.processing}<progress aria-label={u.progress} {...(recording?{max:[30,120,60][part-1],value:elapsed}:{})}/></div>}
  {error&&<p role="alert" className="failure">{error}</p>}
  <div className="takes" data-tool-output="answer" aria-live="polite">{takes.map((take,i)=><Player key={take.url} busy={busy} take={take} second={i===1} u={u} longest={Math.max(...takes.map(t=>t.seconds))} fail={()=>fail(u.cantPlay)}/>)}</div>
  <div className="prompt-controls">
   {index>0&&<button type="button" className="quiet" disabled={busy} onClick={()=>go(index-1)}>{u.previous}</button>}
   <button type="button" className="choose-audio" disabled={busy} onClick={()=>audioPicker.current?.click()}>{u.file}</button>
   <input ref={audioPicker} hidden aria-label={u.file} type="file" accept="audio/*" data-tool-input="audio" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file){halt();pick(file);prepare(null);warn('');step('idle')};e.target.value=''}}/>
   <button type="button" className="quiet" disabled={busy} onClick={()=>go((index+1)%5)}>{index===4?u.restart:u.next}</button>
  </div>
  {!busy&&!takes.length&&<p className="privacy-hint">{u.local}</p>}
 <Reviews questions={sets[set]} answers={sets[set].map((_,i)=>answers[set+i]||[])} busy={busy}/>
 </ToolFrame></div>
}

export function Sample({u}:{u:UiStrings}){
 const [take,set]=useState<Take>(),[waiting,wait]=useState(false),[error,warn]=useState(false);
 useEffect(()=>()=>{if(take)URL.revokeObjectURL(take.url)},[take]);
 async function toggle(){
  warn(false);
  if(take){set(undefined);return}
  wait(true);
  try{const res=await fetch('/reader.wav');if(!res.ok)throw Error();set(await decodeTake(await res.blob()))}
  catch{warn(true)}finally{wait(false)}
 }
 return <figure className="example" data-shipsite-sample="speech">
  <figcaption><strong>{u.sampleTitle}</strong><br/><a href="https://librosa.org/data/audio/5703-47212-0000.ogg">{u.sampleSource}</a> ({u.sampleCredit}, <a href="https://creativecommons.org/licenses/by/4.0/">{u.sampleLicense}</a>)</figcaption>
  <button type="button" className="quiet" disabled={waiting} onClick={toggle}>{waiting?u.loadSample:take?u.removeSample:u.trySample}</button>
  {take&&<Player take={take} second={false} longest={take.seconds} u={u} fail={()=>warn(true)} busy={false}/>}
  {error&&<p role="alert">{u.sampleFailure}</p>}
 </figure>
}
