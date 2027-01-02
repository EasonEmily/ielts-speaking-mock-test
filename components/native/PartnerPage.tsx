import {HeroTool,Section} from '@/components/Layout';
import {SiteHeader, SiteFooter} from '@/components/site/SiteChrome';
import {renderCopy} from './Copy';
import type {NativeRouteProps} from './registry';
import ListeningSheet from './ListeningSheet';
import LinkEditor from './LinkEditor';

export default function PartnerPage({config,route,content}:NativeRouteProps) {
  return <><SiteHeader config={config} currentPath={route.path}/>
    <main id="main">
      <HeroTool id="linked" title={content.h1}><p>{renderCopy(content.heroText)}</p><LinkEditor/></HeroTool>
      {content.sections.map(({id,title,body,table,items}) => <Section key={id} id={id} title={title}>
        <div className="ss-detail ss-flow">
        {body.split('\n\n').map(text => <p key={text}>{renderCopy(text)}</p>)}
        {table && <div className="ss-scroll"><table>
          <caption>{table.caption}</caption>
          <thead><tr>{table.columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{table.rows.map(({cells})=><tr key={cells[0]}><th scope="row">{cells[0]}</th><td>{cells[1]}</td></tr>)}</tbody>
        </table></div>}
        {items?.map(item=><p key={item.title}><strong>{item.title}</strong> {renderCopy(item.body)}</p>)}
        </div>
        {id==='listen' && <details><summary>Practising with a partner? Open the two-take listening sheet</summary><ListeningSheet/></details>}
        {id==='retry' && <a className="ss-primary" href="#compare">Try another detail</a>}
      </Section>)}
    </main>
    <SiteFooter config={config}/></>;
}
