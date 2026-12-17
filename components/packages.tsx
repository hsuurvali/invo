import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronRight, Layers3 } from 'lucide-react';
import { agents, type AgentId, type Plan, url } from '@/lib/agents';
import { getPlans } from '@/lib/service';
import { offer, tiers } from '@/lib/packages';

function Choices({id, plans, et, detailed}: {id:AgentId; plans:Plan[]; et:boolean; detailed:boolean}) {
  const a = agents.find(item=>item.id===id)!;
  return <div className={detailed?'package-pair':'price-options'}>
    {tiers.map((tier,i)=>{
      const {price,allowance,description,proposed} = offer(id,tier,plans,et);
      const name = a.tiers[i];
      const href = url(et,'start')+'?agent='+id+'&tier='+tier;
      const limit = (proposed ? et?'Kavandatud maht · ':'Proposed · ':'')+allowance;
      if (!detailed) return <Link key={tier} href={href}>
        <span><b>{name}</b><small>{limit}</small></span><strong>{price} <ArrowUpRight size={15}/></strong>
      </Link>;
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
    <p>{et?'Ühenda mitu agenti ühe konto alla. Vali pakett, et küsida ligipääsu e-posti teel. Valikuga ei kaasne makset.':'Combine multiple agents under one account. Choose a package to request access by email. No payment is taken.'}</p>
    {id ? <>
      <Choices id={id} et={et} plans={plans} detailed/>
      <Link className="textlink" href={url(et,'pricing')}>{et?'Võrdle kõigi agentide pakette':'Compare all agent plans'} <ArrowRight/></Link>
    </> : <div className="package-overview">{agents.map(a=><article key={a.id}>
      <Link className="package-title" href={url(et,'agents/'+a.id)}><a.icon/>{a.name}<ChevronRight/></Link>
      <Choices id={a.id} et={et} plans={plans} detailed={false}/>
      <Link className="textlink" href={url(et,'agents/'+a.id)+'#plans'}>{et?'Võrdle pakette':'Compare packages'} <ArrowRight/></Link>
    </article>)}</div>}
  </section>;
}
