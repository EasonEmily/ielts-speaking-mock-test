'use client';
import {useRef,useState} from 'react';
import {Field} from '@/components/Layout';

export default function ListeningNote(){
 const player=useRef<HTMLAudioElement>(null);
 const [src,setSrc]=useState('');
 const [marks,setMarks]=useState(['','']);
 const [checks,setChecks]=useState([false,false]);
 const [note,setNote]=useState('I heard York and the walk to the station. On the retry, keep the walking time clear.');
 const [error,setError]=useState(false);
 function change(){setChecks([false,false]);}
 return <figure id="listening-note">
 <figcaption><strong>Where do you live?</strong> · First listen</figcaption>
 <Field label="Your original recording" htmlFor="original"><input id="original" type="file" accept="audio/*" onChange={e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(src)URL.revokeObjectURL(src);setSrc(URL.createObjectURL(file));setError(false);setMarks(['','']);setNote('');change();
 }}/></Field>
 {!src&&<p>Synthetic example · York</p>}
 {!error&&<audio ref={player} controls preload="metadata" src={src||"/york.wav"} aria-label={src?"Original answer":"Synthetic example"} onError={()=>setError(true)}/>}
 {error&&<p role="alert">This browser couldn’t play the file. Try a WAV or MP3 copy.</p>}
 {!error&&<><p>Pause as each point becomes clear, then mark the time.</p>{['Place','Detail'].map((label,i)=><p key={label}><button className="quiet" type="button" onClick={()=>{const audio=player.current;if(!audio)return;audio.pause();setMarks(m=>m.map((value,j)=>i===j?audio.currentTime.toFixed(2)+' s':value));change()}}>Mark {label.toLowerCase()}</button> <output>{marks[i]||'Not marked'}</output></p>)}</>}
 <Field label={src?'One change to try':'Example note · edit for your answer'} htmlFor="note"><textarea id="note" rows={4} value={note} onChange={e=>{setNote(e.target.value);change()}}/></Field>
 <p><a href="/#tool" target="_blank" rel="noopener">Open the recorder in a new tab</a></p>
 <strong>On the replay of my retry, I heard:</strong>
 {['A clear place','A specific detail about it'].map((label,i)=><p key={label}><label><input type="checkbox" checked={checks[i]} onChange={()=>setChecks(prev=>prev.map((v,j)=>j===i?!v:v))}/> {label}</label></p>)}
 <output>{checks.every(Boolean)?'Both points heard. Compare the words with your note.':checks[0]?'Listen for the detail next.':checks[1]?'Can you name the place?':'Check each point as you hear it.'}</output>
 </figure>
}
