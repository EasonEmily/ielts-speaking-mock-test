import {renderCopy} from './Copy';
import {Section} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';

export default function PrivacyPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 const {sections,h1,heroText}=content;
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="paper privacy">
 <header className="paper-title"><h1>{h1}</h1><p>{renderCopy(heroText||'')}</p></header><div className="policy"><nav aria-label={h1}>{sections.map(s=><a key={s.id} href={'#'+s.id}>{s.title}</a>)}<a className="quiet" href="/#tool">{t.returnPractice}</a></nav><article>{sections.map(s=><div key={s.id}><Section id={s.id} title={s.title}><p>{renderCopy(s.body||'')}</p>{s.items?.map(item=><div key={item.title}><h3>{item.title}</h3><p>{renderCopy(item.body)}</p></div>)}</Section></div>)}<p>Contact: {config.contactEmail && <a href={`mailto:${config.contactEmail}`} style={{overflowWrap:"anywhere"}}>{config.contactEmail}</a>}</p></article></div>
 </main><SiteFooter config={config}/></>
}
