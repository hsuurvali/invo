import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { pages, type Page } from '@/lib/content';
import { ContactForm } from './contact-form';

export function FinanceLibrary({path,page}:{path:string;page:Page}) {
  const links = Object.keys(pages).filter(k=>k!==path && (
    path==='lahendused' ? k.startsWith('lahendused/') :
    path==='blogi' ? k.startsWith('blogi/') :
    path==='abi' ? k.startsWith('abi/') :
    path==='ressursid' ? ['juhendid','blogi','abi'].includes(k) :
    path==='arendajatele' ? k.startsWith('arendajatele/') :
    ['lahendused','lahendused/ai-arveassistent','abi','ressursid'].includes(k)));
  const contact = path==='demo' || path==='kontakt';
  return <>
    <section className="hero compact"><div className="wrap">
      <div className="pitch">
        <Link className="tag" href="/et/agents/finance">AI FINANCE AGENT <ChevronRight size={14}/>{page.eyebrow}</Link>
        <h1>{page.title}</h1><p>{page.description}</p>
        {!contact && <div className="actions"><Link className="button" href="/kontakt">Võta ühendust <ArrowRight/></Link>
          <Link className="button secondary" href="/et/agents/finance">Finantsagent</Link></div>}
      </div>
      {contact?<ContactForm kind={path==='demo'?'demo':'inquiry'}/>:<div className="panel product-panel">
        <h3>{page.eyebrow}</h3>{page.points.map(x=><div key={x}><ChevronRight size={16}/>{x}</div>)}
      </div>}
    </div></section>
    {!contact && <section className="wrap section"><h2>{path==='lahendused'?'Arvelduse võimalused':'Seotud teemad'}</h2>
      <div className="grid">{links.map(k=><Link className="agent" key={k} href={'/'+k}>
        <ArrowRight/><h3>{pages[k].title}</h3><p>{pages[k].description}</p>
      </Link>)}</div>
    </section>}
  </>;
}
