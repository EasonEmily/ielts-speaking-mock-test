'use client';
import {useState} from 'react';
import {Field, Fields, ToolFrame} from '@/components/Layout';

const labels = ['Place', 'Event', 'Feeling', 'Replay evidence'];
const example = [
  ['Saturday market by the river', 'Stallholder showed me how to smell a mango', 'Surprised? Guessed from the story', 'After “smell the stem”: “I bought two.” No reaction given.'],
  ['Market by the river', 'Learnt to choose a mango by smell', 'Surprised by the colour', '“I was surprised the green one smelled sweeter.”']
];
const blank = () => labels.map(() => '');

export default function ListeningSheet(){
  const [notes,setNotes] = useState([blank(),blank()]);
  const [sample,setSample] = useState(example);
  const [demo,setDemo] = useState(false);
  const [view,setView] = useState(0);
  const [confirm,setConfirm] = useState(false);
  const rows = demo ? sample : notes;
  const update = demo ? setSample : setNotes;
  function take(index:number){
    return <Fields key={index} columns={2}>{labels.map((label,i)=>{
      const id = `take-${index+1}-${i}`;
      return <Field key={id} htmlFor={id} label={`Take ${index+1} · ${label}`}>
        <textarea id={id} rows={2} value={rows[index][i]} onChange={event=>{
          const value = event.target.value;
          setConfirm(false);
          update(rows.map((row,n)=> n===index ? row.map((cell,j)=>j===i?value:cell) : row));
        }}/>
      </Field>;
    })}</Fields>;
  }
  return <ToolFrame id="sheet" label="Partner listening sheet">
    <div><div className="ss-tool-part">
      <div className="ss-action" role="group" aria-label="Sheet view">{['Take 1','Take 2','Compare'].map((name,i)=>
        <button key={name} type="button" aria-pressed={view===i} className={view===i?'ss-primary':'quiet'} onClick={()=>{setView(i);setConfirm(false)}}>{name}</button>
      )}</div>
      {demo && <strong>Market example · separate from your notes</strong>}
      {view===2 ? <>{take(0)}{take(1)}</> : take(view)}
      <a href="/#tool" target="_blank" rel="noopener">Open the speaking mock in a new tab ↗</a>
      <p>Keep both tabs open. Reloading clears this sheet.</p>
      <div className="ss-action"><button type="button" className="quiet" data-shipsite-sample="" onClick={()=>{setDemo(!demo);setView(demo?0:2);setConfirm(false)}}>{demo?'Return to my notes':'Try the market example'}</button>
      {demo ? <button type="button" onClick={()=>setSample(example)}>Reset example</button> : confirm ? <><button type="button" onClick={()=>{setNotes([blank(),blank()]);setView(0);setConfirm(false)}}>Clear both takes</button><button type="button" onClick={()=>setConfirm(false)}>Cancel</button></> : notes.some(row=>row.some(Boolean)) && <button type="button" onClick={()=>setConfirm(true)}>Clear notes…</button>}</div>
    </div></div>
  </ToolFrame>;
}
