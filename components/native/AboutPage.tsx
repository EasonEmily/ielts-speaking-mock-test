import {renderCopy} from './Copy';
import {Section} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';

export default function AboutPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 const {sections,h1,heroText}=content;
 return <>
  <SiteHeader config={config} currentPath={route.path}/>
  <main id="main" className="paper about">
   <article>
    <header className="paper-title"><h1>{h1}</h1><p>{renderCopy(heroText||'')}</p></header>
    <div className="session-notes">
     {sections.map(s=><Section key={s.id} id={s.id} title={s.title}>
      <p>{renderCopy(s.body||'')}</p>
      {s.items?.map(item=><figure key={item.title}>
       <figcaption><strong>{item.title}</strong></figcaption>
       <blockquote>{renderCopy(item.body)}</blockquote>
      </figure>)}
      {s.id==='self-review'&&<>
       <a className="quiet" href="/#tool">{t.returnPractice}</a>
       <p>For a longer answer, see how three notes become a story in the <a href="/ielts-speaking-cue-cards/">Part 2 cue card guide</a>.</p>
      </>}
     </Section>)}
    </div>
   </article>
  </main>
  <SiteFooter config={config}/>
 </>
}
