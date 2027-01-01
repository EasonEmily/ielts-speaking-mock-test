import {Section} from '@/components/Layout';
import {SiteHeader, SiteFooter} from '@/components/site/SiteChrome';
import {renderCopy} from './Copy';
import type {NativeRouteProps} from './registry';
import ListeningSheet from './ListeningSheet';

export default function PartnerPage({config,route,content}:NativeRouteProps) {
  return <><SiteHeader config={config} currentPath={route.path}/>
    <main id="main" className="paper cue-guide"><article>
      <header className="paper-title"><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p></header>
      <ListeningSheet/>
      {content.sections.map(section => <Section key={section.id} id={section.id} title={section.title}>
        {section.body?.split('\n\n').map((text,i) => <p key={i}>{renderCopy(text)}</p>)}
      </Section>)}
      <a className="ss-primary" href="#sheet">Back to the listening sheet</a>
    </article></main>
    <SiteFooter config={config}/></>;
}
