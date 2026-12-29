import {renderCopy} from './Copy';
import {HeroTool,Section,Faq} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
import Recorder,{Sample} from './Recorder';

export default function HomePage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main">
 <HeroTool title={content.h1} id="tool"><Recorder u={t}/></HeroTool>
 <p className="home-path">{content.ctas.map((cta,i)=><a key={cta.href} className={i===0||cta.primary?'practice-action':'quiet'} href={cta.href}>{cta.label}</a>)}</p>
 <div className="reading"><Sample u={t}/></div>
 <div className="reading"><p>{renderCopy(content.heroText || '')}</p></div>
 <div className="paper lesson">{content.sections.map((s,i)=><div key={s.id}>
 {i===content.sections.length-1&&<Faq items={content.faq||[]}/>}
 <Section title={s.title} id={s.id}><p>{renderCopy(s.body||'')}</p>
 {s.steps?.length?<ol>{s.steps.map(item=><li key={item.title}><h3>{item.title}</h3><p>{renderCopy(item.body||'')}</p></li>)}</ol>:null}
 {s.items?.map(item=><div key={item.title}><h3>{item.title}</h3><p>{renderCopy(item.body||'')}</p></div>)}
 </Section></div>)}</div>
 </main><SiteFooter config={config}/></>
}
