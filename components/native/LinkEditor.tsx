'use client';
import {useState} from 'react';
import {Field,Fields,ToolFrame} from '@/components/Layout';

const market = ['waited in the queue at the fruit stall while a tour group tasted mangoes', 'residents who shop before work', 'buy fruit elsewhere', 'the queue at the fruit stall could make them late'];
const labels = ['What happened after “I”?', 'Who is affected?', 'What might they do?', 'Why?'];
function clause(value:string){return value.trim().replace(/[.!?]+$/, '') || '…'}

export default function LinkEditor(){
  const [parts,change] = useState(market);
  const [detail,group,effect,reason] = parts.map(clause);
  const answers = [
    ['Part 2 · My visit',`I ${detail}.`],
    ['Pronoun only · Still a story',`They ${detail}.`],
    ['Part 3 · A possible effect',`${group.charAt(0).toUpperCase()+group.slice(1)} might ${effect} because ${reason}.`]
  ];
  return <ToolFrame id="compare" label="Compare linked answers">
    <div className="ss-tool-part">
      <Fields columns={2}>{labels.map((label,i)=><Field key={label} label={label} htmlFor={`link-${i}`}>
        <textarea id={`link-${i}`} rows={2} placeholder={market[i]} value={parts[i]} onChange={e=>change(parts.map((v,j)=>i===j?e.target.value:v))}/>
      </Field>)}</Fields>
      <figure className="ss-flow" aria-live="polite">
        <Fields columns={3}>{answers.map(([title,text])=><div className="ss-flow" key={title}><strong>{title}</strong><p>{text}</p></div>)}</Fields>
      </figure>
      <div className="ss-action"><a className="ss-primary" href="/#tool" target="_blank" rel="noopener">Open the speaking mock ↗</a>
        <button type="button" className="quiet" data-shipsite-sample="market" onClick={()=>change(market)}>Reset market example</button>
      </div>
    </div>
  </ToolFrame>;
}
