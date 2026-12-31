'use client';
import {useState} from 'react';
import {Field, Fields} from '@/components/Layout';

const opening = 'I live near the market.';
const extra = 'I can hear the stalls opening before breakfast.';

export default function AnswerEditor(){
  const [place,setPlace] = useState(opening);
  const [detail,setDetail] = useState(extra);
  return <div className="reading">
    <strong>Where do you live?</strong>
    <Fields columns={2}>
      <Field label="First answer" htmlFor="place"><textarea rows={2} id="place" value={place} onChange={e=>setPlace(e.target.value)}/></Field>
      <Field label="Add a detail" htmlFor="detail"><textarea rows={2} id="detail" value={detail} onChange={e=>setDetail(e.target.value)}/></Field>
    </Fields>
    <p><strong>Second answer: </strong><output htmlFor="place detail">{!place.trim() ? 'Name the place first.' : !detail.trim() ? 'What do you notice there?' : `${place.trim()} ${detail.trim()}`}</output></p>
    {(place!==opening || detail!==extra) && <button type="button" className="quiet" onClick={()=>{setPlace(opening);setDetail(extra)}}>Restore market example</button>}
  </div>;
}
