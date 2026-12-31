import {HeroTool,Section} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import type {NativeRouteProps} from './registry';
import ListeningNote from './ListeningNote';

export default function RecordingGuide({config,content,route}:NativeRouteProps){
 return <>
  <SiteHeader config={config} currentPath={route.path}/>
  <main id="main" className="paper about">
   <article>
    <HeroTool title={content.h1}><p>Mark when you hear the place.</p><ListeningNote/></HeroTool>
    <div className="session-notes">
     {content.sections.map(s=><Section key={s.id} id={s.id} title={s.title}>
      <p>{s.body}</p>
      {s.items?.map(item=><div key={item.title}><h3>{item.title}</h3><p>{item.body}</p></div>)}
      {s.id==='compare'&&<a className="quiet" href="#listening-note">Return to your listening note</a>}
     </Section>)}
    </div>
   </article>
  </main>
  <SiteFooter config={config}/>
 </>
}
