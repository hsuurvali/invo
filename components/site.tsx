import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronRight, CircuitBoard } from 'lucide-react';
import { agents, product, url } from '@/lib/agents';
import { getPlans } from '@/lib/service';

export function Cards({et}:{et:boolean}) {
  return <div className="cards">{agents.map(({id,name,icon:Icon,en,et:local}) =>
    <Link className="agent" key={id} href={url(et,'agents/'+id)}>
      <Icon aria-hidden/><ArrowUpRight className="arrow" aria-hidden/>
      <h3>{name}</h3><p>{et?local:en}</p>
    </Link>)}</div>;
}

export async function Pricing({et,id}:{et:boolean;id?:string}) {
  const plans = await getPlans();
  const Heading = id ? 'h2' : 'h1';
  return <section className="wrap section" id="plans">
    <div className="tag">{et?'Tellimused':'Subscriptions'}</div>
    <Heading>{et?'Vali oma pakett':'Choose your plan'}</Heading>
    <p>{et?'Ühe konto alla saad koondada mitu agenti. Ligipääsu kinnitame eraldi. Veebis makseid ei võeta.':'Combine multiple agents under one account. Access is approved individually. Online payments are unavailable.'}</p>
    <div className="plans">{agents.filter(a=>!id || id===a.id).map(a=><article key={a.id}>
      <Link href={url(et,'agents/'+a.id)}><a.icon/>{a.name}<ChevronRight/></Link>
      {a.tiers.map((name,i)=>{
        const plan = plans.find(p=>p.product===a.id && p.tier===(i?'pro':'core'));
        return <div key={name}><span>{name}<small>{plan ? plan.monthly_tasks + (et?' ülesannet kuus':' tasks / month') : i ? (et?'Suurem kasutusmaht':'Extended usage') : (et?'Põhimaht':'Base capacity')}</small></span>
          <strong>{plan?.monthly_cents == null ? et?'Küsi hinda':'On request': new Intl.NumberFormat(et?'et-EE':'en-IE',{style:'currency',currency:'EUR'}).format(plan.monthly_cents/100)+(et?' / kuu':' / mo')}</strong></div>;
      })}
      <Link className="textlink" href={url(et,'start')+'?agent='+a.id}>{et?'Küsi ligipääsu':'Request access'} <ArrowRight/></Link>
    </article>)}</div>
  </section>;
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
  return <>
    <section className="hero compact"><div className="wrap">
      <div className="pitch">
        <Link className="tag" href={url(et,'agents')}>AI AGENT <ChevronRight size={14}/> {et?'Arendamisel':'In development'}</Link>
        <h1>{a.name}</h1><p>{et?a.et:a.en}</p>
        <div className="actions">
          {finance && <Link className="button" href={url(et,'agents/finance/invoices')}>{et?'Proovi näidisarvet':'Try invoice preview'} <ArrowRight/></Link>}
          <a href="#plans" className={finance?'button secondary':'button'}>{et?'Vaata pakette':'View Plans'} <ArrowRight/></a>
        </div>
      </div>
      <div className="panel product-panel">
        <a.icon size={42}/><h3>{et?'Kavandatud võimalused':'Product roadmap'}</h3>
        {(et?a.topics:a.features).map(x=><div key={x}><ChevronRight size={16}/>{x}</div>)}
      </div>
    </div></section>
    {finance && <section className="wrap section"><div className="tag">AI Finance Agent</div>
      <h2>{et?'Arvete automatiseerimine':'Invoice automation'}</h2>
      <p>{et?'Privaatserveri teenus toetab kinnitatud PDF-arvete saatmist, laekumiste kontrolli ja meeldetuletusi. Vajab eraldi seadistust. Makseid ega deklaratsioone siin ei esitata.':'The private service supports approved PDF delivery, receipt reconciliation and overdue reminders after setup. Payments and tax filing are unavailable.'}</p>
      <div className="actions"><Link className="button" href={url(et,'dashboard')}>{et?'Töölaud':'Dashboard'}</Link>
        <Link className="textlink" href="/lahendused">{et?'Arvelduse võimalused':'Invoicing library · ET'} <ArrowRight/></Link>
        <Link className="textlink" href="/lahendused/raamatupidajatele">{et?'Raamatupidajatele':'Accountants · ET'} <ArrowRight/></Link></div>
    </section>}
    {id==='kids' && <p className="wrap note">{et?'Perekonto omanik saab privaatsel töölaual lubada eakohaseid harjutusi. Avatud tehisintellekti vestlus on lastele suletud.':'Household owners can enable age-specific exercises in the private workspace. Open AI chat for children remains disabled.'}</p>}
    <Pricing et={et} id={id}/>
  </>;
}
