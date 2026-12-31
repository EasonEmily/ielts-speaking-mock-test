import {renderCopy} from './Copy';
import {HeroTool,Section,Faq,Field} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
import Recorder,{Sample} from './Recorder';

export default function HomePage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main">
 <HeroTool title={content.h1} id="tool"><p>Record, replay and try again.</p><Recorder u={t}/></HeroTool>
 <p className="home-path">{content.ctas.map((cta,i)=><a key={cta.href} className={i===0||cta.primary?'practice-action':'quiet'} href={cta.href}>{cta.label}</a>)}</p>
 <div className="reading"><Sample u={t}/></div>
 <div className="reading"><p>{renderCopy(content.heroText || '')}</p></div>
 <div className="paper lesson">{content.sections.map((s,i)=><div key={s.id}>
 {i===content.sections.length-1&&<Faq items={content.faq||[]}/>}
 <Section title={s.title} id={s.id}><p>{renderCopy(s.body||'')}</p>
 {s.steps?.length?<ol>{s.steps.map(item=><li key={item.title}><h3>{item.title}</h3><p>{renderCopy(item.body||'')}</p></li>)}</ol>:null}
 {s.items?.map((item,index)=><div key={item.title}><h3>{item.title}</h3><p>{renderCopy(item.body||'')}</p>
 {s.id==="mock-test" && index===0 && <p><a href="/new-page/">Edit a Part 1 answer and practise by topic</a></p>}
 {s.id==="mock-test" && index===2 && <ShopExample/>}</div>)}
 </Section></div>)}</div>
 </main><SiteFooter config={config}/></>
}

function ShopExample(){
 return <figure>
  <figcaption><strong>Short answer</strong></figcaption>
  <p>“When I went there, the streets were packed. I think that’s good for shops.”</p>
  <Field label="Improved answer · Edit this with a shop you know" htmlFor="shop-answer">
   <textarea id="shop-answer" rows={6} defaultValue="On my visit, I saw a queue. The bakery gains customers because visitors buy lunch there. But the hardware shop loses regulars who avoid the crowds."/>
  </Field>
  <p>To try this in a <a href="#tool">free IELTS speaking mock test online</a>, choose <strong>Places and travel</strong>. Work through all three parts. At the Part 3 question about tourism’s effect on residents, record your first answer and stop.</p>
  <p>Stay on that question and choose <strong>Record second take</strong>. Explain who gains and who loses, then stop. Replay each take separately. Can you hear a reason for both outcomes?</p>
 </figure>
}
