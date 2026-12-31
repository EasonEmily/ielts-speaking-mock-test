import {renderCopy} from './Copy';
import {Section} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';

export default function RefundPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 const {sections,h1,heroText}=content;
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="paper refund">
 <header className="paper-title"><h1>{h1}</h1><p>{renderCopy(heroText||'')}</p></header><article className="billing">{sections.map((s,i)=><Section key={s.id} id={s.id} title={s.title}><p>{renderCopy(s.body||'')}</p>{s.items?.map(item=><div key={item.title}><h3>{item.title}</h3><p>{renderCopy(item.body)}</p></div>)}{i===0?<a className="practice-action" href="/contact/">{t.askCharge}</a>:<a className="quiet" href="/#tool">{t.returnPractice}</a>}</Section>)}<p>Contact: {config.contactEmail && <a href={`mailto:${config.contactEmail}`} style={{overflowWrap:"anywhere"}}>{config.contactEmail}</a>}</p></article>
 </main><SiteFooter config={config}/></>
}
