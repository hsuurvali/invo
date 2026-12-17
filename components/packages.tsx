import Link from 'next/link';
import { ArrowRight, Layers3 } from 'lucide-react';
import { agents, type AgentId, type Plan, url } from '@/lib/agents';
import { PricingGrid } from './pricing-grid';
import { getPlans } from '@/lib/service';
import { offer, tiers } from '@/lib/packages';

function Choices({id, plans, et}: {id:AgentId; plans:Plan[]; et:boolean}) {
  const a = agents.find(item=>item.id===id)!;
  return <div className="package-pair">
    {tiers.map((tier,i)=>{
      const {price,allowance,description,proposed} = offer(id,tier,plans,et);
      const name = a.tiers[i];
      const href = url(et,'start')+'?agent='+id+'&tier='+tier;
      const limit = (proposed ? et?'Kavandatud maht · ':'Proposed · ':'')+allowance;
      return <article className="package" key={tier}>
        <div className="tag"><a.icon size={18}/>{a.name}</div>
        <h3>{name}</h3>
        <p>{description}</p>
        <div className="allowance"><Layers3 size={18}/>{limit}</div>
        <div className="package-foot">
          <strong>{price}</strong>
          <Link className={i?'button':'button secondary'} href={href}>
            {et?'Vali':'Choose'} {name} <ArrowRight/>
          </Link>
        </div>
      </article>;
    })}
  </div>;
}

export async function Pricing({et,id}:{et:boolean;id?:AgentId}) {
  const plans = await getPlans();
  const Heading = id ? 'h2' : 'h1';
  return <section className="wrap section" id="plans">
    <div className="tag">{et?'Tellimused':'Subscriptions'}</div>
    <Heading>{et?'Vali oma pakett':'Choose your plan'}</Heading>
    {id ? <p>{et?'Ühenda mitu agenti ühe konto alla. Vali pakett, et küsida ligipääsu e-posti teel. Valikuga ei kaasne makset.':'Combine multiple agents under one account. Choose a package to request access by email. No payment is taken.'}</p>
      : <p>{et?'Vali iga agendi jaoks üks pakett. Ühenda valikud ühele kontole ja vaata kuutasu enne hinnapäringu saatmist.':'Select one plan per agent. Combine them under one account and review your monthly estimate before requesting access.'}</p>}
    {id ? <>
      <Choices id={id} et={et} plans={plans}/>
      <Link className="textlink" href={url(et,'pricing')}>{et?'Võrdle kõigi agentide pakette':'Compare all agent plans'} <ArrowRight/></Link>
    </> : <PricingGrid plans={plans} et={et}/>}
  </section>;
}
