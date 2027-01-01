import {renderCopy} from './Copy';
import {PreviewControls} from "@/components/PreviewControls";
import {Section} from '@/components/Layout';
import {SiteHeader,SiteFooter} from '@/components/site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';
import type {NativeRouteProps} from './registry';
import {Plans,Faq} from '@/components/Layout';
export default function PricingPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 const {sections,h1,heroText}=content;
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="paper pricing">
 <header className="paper-title"><h1>{h1}</h1><p>{renderCopy(heroText||'')}</p></header>{sections.map(s=><Section key={s.id} id={s.id} title={s.title}>
 {s.body&&<p>{renderCopy(s.body)}</p>}
 {s.items&&<Plans>{s.items.map((item,i)=>{
   const tier=i===1?'review':i===2?'review-year':undefined;
   // Mark the priced plan, never the availability notice or the free card.
   const offer=s.id==='plans' && tier && item.body.includes('$') ? tier : undefined;
   return <article key={i} className="rate" data-shipsite-paywall={offer ? '' : undefined}
     data-shipsite-moment={offer ? 'page' : undefined} data-shipsite-offer={offer}>
     <h3>{item.title}</h3><p>{renderCopy(item.body)}</p>
     {i===0?<a className="practice-action" href="/#tool">{content.ctas?.[0]?.label||t.returnPractice}</a>:<PreviewControls tier={i===1?"review":"review-year"} fallback={<strong>{t.upcomingReview}</strong>}/>}
   </article>;
 })}</Plans>}
 {s.table&&<div className="ss-scroll"><table><caption>{s.table.caption}</caption><thead><tr>{s.table.columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{s.table.rows.map((r,i)=><tr key={i}>{r.cells.map((v,j)=>j?<td key={j}>{v}</td>:<th scope="row" key={j}>{v}</th>)}</tr>)}</tbody></table></div>}
 {s.id==='faq'&&<Faq items={content.faq||[]}/>}
 </Section>)}
 </main><SiteFooter config={config}/></>
}
