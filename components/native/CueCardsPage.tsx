import {Fragment} from 'react';
import {renderCopy} from './Copy';
import {Closing,Faq,Points,Section} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import type {NativeRouteProps} from './registry';

export default function CueCardsPage({config,content,route}:NativeRouteProps){
 const {sections,h1,heroText,ctas,faq}=content;
 const action=ctas.find(c=>c.primary) ?? ctas[0];
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="paper cue-guide">
  <article>
   <header className="paper-title"><h1>{h1}</h1><p>{renderCopy(heroText||'')}</p></header>
   {sections.map(s=><Fragment key={s.id}>
   <Section id={s.id} title={s.title}>
    {s.body.split(/\n\n+/).map((p,i)=><p key={i}>{renderCopy(p)}</p>)}
    {s.items?.length ? <Points items={s.items.map(item=>({title:item.title,text:renderCopy(item.body)}))} /> : null}
    {s.steps?.length ? <Points ordered items={s.steps.map(item=>({title:item.title,text:renderCopy(item.body)}))} /> : null}
   </Section>
   {s.id==='replay-and-second-take' && <p><a href="/new-page/">practise linked part 2 and part 3 questions</a></p>}
   </Fragment>)}
   {faq?.length ? <Section id="cue-card-questions" title="Questions about the cue card minute"><Faq items={faq} /></Section> : null}
   {action ? <Closing id="record-this-cue-card" title={action.label} line="Open the free mock, choose Places and travel, and wait until Part 2." action={<a className="ss-primary" href={action.href}>{action.label}</a>} /> : null}
  </article>
 </main><SiteFooter config={config}/></>
}
