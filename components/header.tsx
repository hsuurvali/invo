'use client';
import Link from 'next/link';
import { ArrowUpRight, Check, ChevronDown, Globe2, Menu, X } from 'lucide-react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { HomeLogo } from './home-logo';
import { agents, language, platformPaths, url } from '@/lib/agents';

const links = [
  ['', 'Home', 'Avaleht'],
  ['agents', 'AI Agents', 'AI-agendid'],
  ['solutions', 'Solutions', 'Lahendused'],
  ['pricing', 'Pricing', 'Hinnad'],
  ['agents/enterprise', 'Enterprise', 'Ettevõtetele'],
  ['about', 'About', 'Meist'],
] as const;

const languages = [
  {code:'en', name:'English'},
  {code:'et', name:'Eesti'},
] as const;

// Only the original finance library has Estonian-only routes.
const equivalents = new Map([
  ['lahendused/ai-arveassistent','agents/finance/invoices'],
  ['kontakt','contact'], ['meist','about'], ['register','start'],
  ['demo','contact'], ['forgot-password','login'], ['hinnad','pricing'],
]);

export function Header() {
  const path = usePathname().slice(1);
  const {key, et:localized} = language(path);
  const legacy = !platformPaths.includes(key);
  const et = localized || legacy;
  const locale = et ? 'et' : 'en';
  const query = useSearchParams();
  const selected = new URLSearchParams();
  if (key==='start' || key==='pricing') {
    for (const field of ['agent','tier','bundle']) {
      const value = query.get(field);
      if (value) selected.set(field,value);
    }
  }
  const counterpart = legacy ? equivalents.get(key) : key;
  const other = url(!et, counterpart ?? 'agents/finance') + (selected.size ? '?' + selected : '');
  const start = url(et,'start') + (key.startsWith('agents/') ? '?agent='+key.split('/')[1]
    : selected.size ? '?'+selected : '');
  const [panel,setPanel] = useState<'navigation'|'languages'|null>(null);
  const mast = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const languageButton = useRef<HTMLButtonElement>(null);
  const open = panel==='navigation';
  const choosing = panel==='languages';
  const close = () => setPanel(null);

  useEffect(() => {document.documentElement.lang = locale}, [locale]);
  useEffect(() => {
    if (!panel) return;
    if (panel==='navigation') mast.current?.querySelector<HTMLAnchorElement>('#nav a')?.focus();
    function outside(event:PointerEvent) {
      if (!mast.current?.contains(event.target as Node)) setPanel(null);
    }
    function escape(event:KeyboardEvent) {
      if (event.key!=='Escape') return;
      setPanel(null);
      (panel==='languages' ? languageButton : menuButton).current?.focus();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  },[panel]);

  return <header className="mast" ref={mast} onBlur={event=>{
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
  }}>
    <div className="wrap">
      <Link href={url(et)} onClick={close} aria-label={et?'AI AGENT avaleht':'AI AGENT home'}><HomeLogo/></Link>
      <nav id="nav" className={open?'open':''} aria-label={et?'Peamenüü':'Navigation'}>
        {links.map(([href,en,local]) => <Link key={href} href={url(et,href)}
          aria-current={key===href?'page':undefined}
          className={href==='agents' && key.startsWith('agents/') && key!=='agents/enterprise' ? 'current-section' : undefined}
          onClick={close}>{et?local:en}</Link>)}
        <Link className="mobile-action" aria-current={key==='login'?'page':undefined} href={url(et,'login')} onClick={close}>{et?'Logi sisse':'Login'}</Link>
        <Link className="mobile-action" aria-current={key==='start'?'page':undefined} href={start} onClick={close}>{et?'Alusta':'Get Started'} <ArrowUpRight size={16} aria-hidden/></Link>
      </nav>
      <div className="controls">
        <div className="language-picker" onBlur={event=>{
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && choosing) close();
        }}>
          <button type="button" ref={languageButton} className="language" aria-controls="languages" aria-expanded={choosing}
            aria-label={et?'Vali keel, praegu eesti':'Select language, currently English'}
            onClick={()=>setPanel(choosing?null:'languages')}>
            <Globe2 size={16} aria-hidden/>{locale.toUpperCase()}<ChevronDown size={13} aria-hidden/>
          </button>
          <div id="languages" hidden={!choosing} role="group" aria-label={et?'Keel':'Language'}>
            {languages.map(({code,name})=>code===locale ?
              <span key={code} lang={code} aria-current="true">{name}<Check size={16} aria-hidden/></span> :
              <a key={code} href={other} hrefLang={code} lang={code} onClick={event=>{
                const hash = window.location.hash;
                if (!legacy && (hash==='#agents' || hash==='#plans' || hash==='#toopohimote')) event.currentTarget.hash = hash;
                close();
              }}>{name}{!counterpart && legacy && <small>Finance overview</small>}</a>)}
          </div>
        </div>
        <Link className="login-link" aria-current={key==='login'?'page':undefined} href={url(et,'login')} onClick={close}>{et?'Logi sisse':'Login'}</Link>
        <Link href={start} className="button" aria-current={key==='start'?'page':undefined} onClick={close}>{et?'Alusta':'Get Started'} <ArrowUpRight aria-hidden/></Link>
        <button type="button" ref={menuButton} className="hamburger" onClick={()=>setPanel(open?null:'navigation')}
          aria-controls="nav" aria-expanded={open} aria-label={et?'Menüü':'Menu'}>{open?<X/>:<Menu/>}</button>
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
