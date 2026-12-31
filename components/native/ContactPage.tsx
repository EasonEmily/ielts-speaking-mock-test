import {renderCopy} from './Copy';
import {Section} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
import Inbox from './Inbox';
export default function ContactPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 const {sections,h1,heroText}=content;
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="paper contact">
 <article><header className="paper-title"><h1>{h1}</h1><p>{renderCopy(heroText||'')}</p><p>{config.contactEmail && <a href={`mailto:${config.contactEmail}`} style={{overflowWrap:"anywhere"}}>{config.contactEmail}</a>}</p></header><div className="correspond"><div>{sections.map(s=><Section id={s.id} key={s.id} title={s.title}><p>{renderCopy(s.body||'')}</p>{s.items?.map(item=><div key={item.title}><h3>{item.title}</h3><p>{renderCopy(item.body)}</p></div>)}</Section>)}</div><Inbox u={t}/></div>
	 </article>
	 <p className="contact-close"><a className="practice-action" href="/#tool">{t.returnPractice}</a></p>
	 </main><SiteFooter config={config}/></>
}
