import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronRight, CircuitBoard } from 'lucide-react';
import { agents, product, url } from '@/lib/agents';
import { packages } from '@/lib/packages';
import { Pricing } from './packages';
import { ProductExamples } from './product-examples';
export { Pricing };

export function Cards({et}:{et:boolean}) {
  return <div className="cards">{agents.map(({id,name,icon:Icon,en,et:local}) =>
    <Link className="agent" key={id} href={url(et,'agents/'+id)}>
      <Icon aria-hidden/><ArrowUpRight className="arrow" aria-hidden/>
      <h3>{name}</h3><p>{et?local:en}</p>
    </Link>)}</div>;
}

export function Catalog({et,home=false}:{et:boolean;home?:boolean}) {
  return <section className="wrap section catalog" id="agents">
    <div className="tag">{et?'AI-agendid':'AI Agents'}</div>
    {home?<h2>{et?'Üks nutikas ökosüsteem.':'One intelligent ecosystem.'}</h2>:<h1>{et?'Tutvu AI-agentidega':'Explore AI Agents'}</h1>}
    <Cards et={et}/>
    <p className="note">{et?'Agendid on arendamisel. Finantsagendi näidisarvet saad kohe proovida.':'Agents are in development. The Finance invoice preview is available now.'}</p>
  </section>;
}

export function Home({et}:{et:boolean}) {
  return <>
    <section className="hero"><div className="wrap">
      <div className="pitch">
        <div className="tag"><CircuitBoard size={17}/> {et?'Tehisintellekti platvorm':'Artificial intelligence platform'}</div>
        <h1>{et?'Sinu AI.':'Your AI.'}<br/><span>{et?'Sinu tiim.':'Your workforce.'}</span></h1>
        <p>{et?'Õpi nutikamalt. Tööta kiiremini. Automatiseeri oma ettevõtte tööd AI-agentidega, mis aitavad sind nii igapäevaelus kui ka tööl.':'Learn smarter. Work faster. Automate your business with powerful AI agents built for everyday life and professional work.'}</p>
        <div className="actions">
          <a className="button" href="#agents">{et?'Tutvu AI-agentidega':'Explore AI Agents'} <ArrowRight/></a>
          <Link className="button secondary" href={url(et,'pricing')}>{et?'Vaata pakette':'View Plans'}</Link>
        </div>
      </div>
      <div className="chip" aria-hidden/>
    </div></section>
    <Catalog et={et} home/>
  </>;
}

export function Product({et,id}:{et:boolean;id:string}) {
  const a = product(id)!;
  const finance = id==='finance';
  const copy = packages[a.id][et?'et':'en'];
  return <>
    <section className="hero compact product-hero"><div className="wrap">
      <div className="pitch">
        <Link className="tag" href={url(et,'agents')}>AI AGENT <ChevronRight size={14}/> {et?'Arendamisel':'In development'}</Link>
        <h1>{a.name}</h1><p>{copy.intro}</p>
        <div className="actions">
          {finance && <Link className="button" href={url(et,'agents/finance/invoices')}>{et?'Proovi näidisarvet':'Try invoice preview'} <ArrowRight/></Link>}
          <a href="#plans" className={finance?'button secondary':'button'}>{et?'Vaata pakette':'View Plans'} <ArrowRight/></a>
        </div>
      </div>
      <ProductExamples key={a.id} id={a.id} et={et} examples={copy.examples}/>
    </div></section>
    <section className="wrap roadmap">
      <h2 className="tag">{et?'Kavandatud võimalused':'Product roadmap'}</h2>
      <ol>{(et?a.topics:a.features).map((x,i)=><li key={x}><span>0{i+1}</span>{x}</li>)}</ol>
      <p>{copy.boundary}</p>
      <div className="panel">
        <h3>{et?'Privaatne töölaud':'Private workspace'}</h3>
        <p>{id==='kids'
          ? et?'Seadistatud pere kontol saab lapsevanem valida vanuserühma ja avada valmis harjutused. Avatud vestlus on suletud.'
            :'On a configured family account, parents can select an age group and unlock fixed exercises. Open chat is disabled.'
          : et?'Kui privaatserver ja mudel on ühendatud, saavad liikmed taotleda tekstimustandit. Omanik kinnitab iga päringu ja näeb töölaual selle olekut ning kasutuslimiiti. Agent ei tee väliseid toiminguid.'
            :'With a connected service and model, members can request text drafts. Owners approve each request and track its status and usage. Drafts cannot trigger external actions.'}</p>
        <Link className="textlink" href={url(et,'dashboard')}>{et?'Ava töölaud':'Open dashboard'} <ArrowRight/></Link>
      </div>
    </section>
    {finance && <section className="wrap section"><div className="tag">AI Finance Agent</div>
      <h2>{et?'Arvete automatiseerimine':'Invoice automation'}</h2>
      <p>{et?'Pärast seadistamist saab privaatserver saata kinnitatud PDF-arveid, kontrollida laekumisi ja tuletada meelde tasumata jääki.':'After setup, the private service can deliver approved PDF invoices, reconcile receipts and send reminders for overdue balances.'}</p>
      <div className="actions">
        <Link className="textlink" href="/lahendused">{et?'Arvelduse võimalused':'Invoicing library · ET'} <ArrowRight/></Link>
        <Link className="textlink" href="/lahendused/raamatupidajatele">{et?'Raamatupidajatele':'Accountants · ET'} <ArrowRight/></Link></div>
    </section>}
    <Pricing et={et} id={a.id}/>
  </>;
}
