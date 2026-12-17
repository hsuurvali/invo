'use client';
import Link from 'next/link';
import { ArrowUpRight, Globe2, Menu, X } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { HomeLogo } from './home-logo';
import { agents, language, platformPaths, url } from '@/lib/agents';

export function Header() {
  const path = usePathname().slice(1);
  const {key, et: localized} = language(path);
  const legacy = !platformPaths.includes(key);
  const et = localized || legacy;
  useEffect(() => {document.documentElement.lang = et?'et':'en'}, [et]);
  const [open, toggle] = useState(false);
  const links = [
    ['', 'Home','Avaleht'], ['agents','AI Agents','AI-agendid'], ['solutions','Solutions','Lahendused'],
    ['pricing','Pricing','Hinnad'], ['agents/enterprise','Enterprise','Ettevõtetele'], ['about','About','Meist'],
  ];
  const query = useSearchParams();
  const selected = new URLSearchParams();
  if (key==='start') {
    for (const field of ['agent','tier']) {
      const value = query.get(field);
      if (value) selected.set(field,value);
    }
  }
  const other = legacy ? key === 'lahendused/ai-arveassistent' ? 'agents/finance/invoices' : 'agents/finance' : key;
  return <header className="mast" onKeyDown={e=>{if(e.key==='Escape') toggle(false)}}>
    <div className="wrap">
      <Link href={url(et)} onClick={()=>toggle(false)} aria-label={et?'AI AGENT avaleht':'AI AGENT home'}><HomeLogo/></Link>
      <nav id="nav" className={open?'open':''} aria-label={et?'Peamenüü':'Navigation'}>
        {links.map(([href,en,local]) => <Link key={href} href={url(et,href)} aria-current={key===href?'page':undefined} onClick={()=>toggle(false)}>{et?local:en}</Link>)}
        <Link className="mobile-login" href={url(et,'login')} onClick={()=>toggle(false)}>{et?'Logi sisse':'Login'}</Link>
      </nav>
      <div className="controls">
        <a href={url(!et,other)+(selected.size?'?'+selected:'')} className="language" aria-label={et?'English':'Eesti keeles'} title={et?'English':'Eesti keeles'} onClick={()=>toggle(false)}><Globe2 size={16}/>{et?'EN':'ET'}</a>
        <Link className="login-link" href={url(et,'login')}>{et?'Logi sisse':'Login'}</Link>
        <Link href={url(et,'start')+(key.startsWith('agents/')?'?agent='+key.split('/')[1]:'')} className="button" onClick={()=>toggle(false)}>{et?'Alusta':'Get Started'} <ArrowUpRight/></Link>
        <button className="hamburger" onClick={()=>toggle(!open)} aria-controls="nav" aria-expanded={open} aria-label={et?'Menüü':'Menu'}>{open?<X/>:<Menu/>}</button>
      </div>
    </div>
  </header>;
}

export function Footer() {
  const {key,et:localized} = language(usePathname().slice(1));
  const et = localized || !platformPaths.includes(key);
  return <footer><div className="wrap">
    <div><HomeLogo/><p>{et?'Üks nutikas ökosüsteem.':'One intelligent ecosystem.'}</p><a href="mailto:tere@invo.ee">tere@invo.ee</a></div>
    <div><b>{et?'AI-agendid':'AI Agents'}</b>{agents.slice(0,4).map(a=><Link key={a.id} href={url(et,'agents/'+a.id)}>{a.name}</Link>)}</div>
    <div><b>{et?'Platvorm':'Platform'}</b>
      <Link href={url(et,'agents')}>{et?'Kõik agendid':'All agents'}</Link>
      <Link href={url(et,'agents/finance/invoices')}>{et?'Näidisarve':'Invoice preview'}</Link>
      <Link href={url(et,'pricing')}>{et?'Hinnad':'Pricing'}</Link>
      <Link href={url(et,'dashboard')}>{et?'Töölaud':'Dashboard'}</Link>
    </div>
    <div><b>AI AGENT</b><Link href={url(et,'about')}>{et?'Meist':'About'}</Link>
      <Link href={url(et,'contact')}>{et?'Kontakt':'Contact'}</Link>
      <Link href="/abi">{et?'Finantsabi':'Finance help · ET'}</Link>
      <Link href="/privaatsus">{et?'Privaatsus':'Privacy · ET'}</Link>
      <Link href="/kasutustingimused">{et?'Tingimused':'Terms · ET'}</Link></div>
    <small>© {new Date().getFullYear()} AI AGENT</small>
  </div></footer>;
}
