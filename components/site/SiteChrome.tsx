'use client';
import { AccountArea } from '@/components/AccountArea';
import { Header, Footer } from '@/components/Layout';
import { usePathname } from 'next/navigation';
import { uiStringsFor } from '@/lib/ui-strings';
import type { SiteConfig } from '@/lib/site-config';

type Props={config:SiteConfig;currentPath?:string};
export function SiteHeader({config}:Props){
 const currentPath=usePathname();
 const t=uiStringsFor(config.language);
 return <><a className="skip" href="#main">{t.skip}</a>
 <Header actions={<AccountArea labels={{upgrade:'View pricing'}} />} menuLabel={t.menu} brand={<a href="/" className="wordmark">{config.brandLogo&&<img alt="" width={42} height={42} src={config.brandLogo}/>}{config.brandName}</a>}
 links={config.nav.map(link=><a key={link.href} href={link.href} aria-current={link.href===currentPath?'page':undefined}>{link.label}</a>)}
 /></>
}
export function SiteFooter({config}:Props){
 const t=uiStringsFor(config.language);
 return <Footer smallprint={<>{config.contactEmail && <a href={`mailto:${config.contactEmail}`} style={{overflowWrap:"anywhere"}}>{config.contactEmail}</a>} {config.footerNote} <a href="https://shipsite.ai/">{t.credit}</a></>}>
 {config.footerGroups?.map(group=><div key={group.title}><h2>{group.title}</h2>{group.links.map(link=><a key={link.href} href={link.href}>{link.label}</a>)}</div>)}
 </Footer>
}
