import { HeroTool, Section } from '@/components/Layout';
import { SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import type { NativeRouteProps } from './registry';
import {renderCopy} from './Copy';
import AnswerEditor from './AnswerEditor';

export default function PartOnePage({config,content,route}: NativeRouteProps) {
  const action = content.ctas[0];
  return <><SiteHeader config={config} currentPath={route.path}/>
    <main id="main">
      <HeroTool id="tool" title={content.h1}>
        <p>{renderCopy(content.heroText||'')}</p>
        <AnswerEditor/>
        <a className="ss-primary" href={action.href} target="_blank" rel="noopener">{action.label}</a>
        <p>Choose Places and travel in the new tab. Keep this draft here for reference.</p>
      </HeroTool>
      <article className="paper cue-guide">
        {content.sections.map(s=><Section key={s.id} id={s.id} title={s.title}>
          <p>{renderCopy(s.body)}</p>
          {s.items?.map(item=><div key={item.title}><h3>{item.title}</h3>
            {item.body?.split('\n\n').map(line=><p key={line}>{line.startsWith('“') ? <em>{renderCopy(line)}</em> : renderCopy(line)}</p>)}
          </div>)}
        </Section>)}
        <p><a href="#tool">Return to your editable answer</a></p>
      </article>
    </main><SiteFooter config={config}/></>;
}
