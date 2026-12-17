'use client';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Check, ChevronRight, Plus } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { agents, type Plan, url } from '@/lib/agents';
import { offer, tiers } from '@/lib/packages';
import { monthlyTotal, selectedPlans, selectionCode, readSelection, updateSelection } from '@/lib/selection';

export function PricingGrid({et,plans}:{et:boolean;plans:Plan[]}) {
  const selected = readSelection(useSearchParams().get('bundle') ?? '');
  const items = selectedPlans(selected,plans);
  const t = (en:string,local:string)=>et?local:en;
  return <>
    <div className="package-overview">{agents.map(a=><article key={a.id}>
      <Link className="package-title" href={url(et,'agents/'+a.id)}><a.icon/>{a.name}<ChevronRight/></Link>
      <div className="price-options">{tiers.map((tier,i)=>{
        const {price,proposed,allowance} = offer(a.id,tier,plans,et);
        const name = a.tiers[i];
        const chosen = selected[a.id]===tier;
        const label = a.name+' · '+name;
        return <div key={tier} className="tier-row">
          <button type="button" aria-pressed={chosen} aria-label={label+' · '+price+' · '+allowance}
            onClick={()=>updateSelection({...selected,[a.id]:chosen?undefined:tier})}>
            <span className="pick-icon">{chosen?<Check size={16}/>:<Plus size={16}/>}</span>
            <span><b>{name}</b><small>{proposed && t('Proposed · ','Kavandatud maht · ')}{allowance}</small></span>
            <strong>{price}</strong>
          </button>
          <Link href={url(et,'start')+'?agent='+a.id+'&tier='+tier}
            aria-label={t('Request only ','Taotle ainult ')+label} title={t('Request this plan','Taotle seda paketti')}>
            <ArrowUpRight size={17}/>
          </Link>
        </div>;
      })}</div>
      <Link className="textlink" href={url(et,'agents/'+a.id)+'#plans'}>{t('Compare packages','Võrdle pakette')} <ArrowRight/></Link>
    </article>)}</div>
    {items.length>0 && <div className="selection-bar">
      <div aria-live="polite">
        <span>{t('Selected plans','Valitud pakette')} · {items.length}</span>
        <strong>{monthlyTotal(items,et)}</strong>
      </div>
      <button className="textlink" type="button" onClick={()=>updateSelection({})}>{t('Clear','Tühjenda')}</button>
      <Link className="button" href={url(et,'start')+'?bundle='+encodeURIComponent(selectionCode(selected))}>
        {t('Review plans','Vaata valikut')} <ArrowRight/>
      </Link>
    </div>}
  </>;
}
