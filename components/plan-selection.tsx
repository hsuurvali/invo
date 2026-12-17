'use client';
import { useState } from 'react';
import { agents, type AgentId, type Plan, type Workspace } from '@/lib/agents';
import { monthlyPrice, tiers } from '@/lib/packages';
import { monthlyTotal, selectedPlans, type Selection } from '@/lib/selection';

type Props = {plans:Plan[]; et:boolean; subscriptions?:Workspace['subscriptions']};

export function PlanSelection({plans,et,subscriptions,selected,choose}:Props & {
  selected:Selection; choose:(id:AgentId,tier:Plan['tier']|undefined)=>void;
}) {
  const t = (en:string,local:string)=>et?local:en;
  const items = selectedPlans(selected,plans);
  const active = subscriptions?.filter(s=>s.state==='active') ?? [];
  const combined = [...active.filter(s=>!selected[s.product as AgentId]), ...items];
  return <fieldset className="bundle">
    <legend>{t('Select one or more agents','Vali üks või mitu agenti')}</legend>
    {agents.map(a=>{
      const current = subscriptions?.find(s=>s.product===a.id && s.state!=='cancelled');
      const available = tiers.filter(tier=>tier!==current?.tier && tier!==current?.requested_tier &&
        (!subscriptions || plans.some(p=>p.product===a.id && p.tier===tier)));
      if (!available.length) return null;
      const chosen = items.find(p=>p.product===a.id);
      return <div key={a.id}>
        <label><input type="checkbox" name="agent" value={a.id} checked={!!chosen}
          onChange={e=>choose(a.id,e.target.checked?available[0]:undefined)}/>{a.name}</label>
        {chosen && <>
          <select name={'tier-'+a.id} aria-label={a.name+t(' plan',' pakett')}
            value={a.tiers[chosen.tier==='core'?0:1]}
            onChange={e=>choose(a.id,e.target.value===a.tiers[0]?'core':'pro')}>
            {available.map(tier=><option key={tier}>{a.tiers[tier==='core'?0:1]}</option>)}
          </select>
          <input type="hidden" name="package" value={a.id+'/'+chosen.tier}/>
          <strong>{monthlyPrice(chosen.monthly_cents,et)}</strong>
        </>}
      </div>;
    })}
    {items.length>0 && <div className="selection-total" aria-live="polite">
      <span>{active.length?t('If approved, including active plans','Kinnitamise järel koos aktiivsete pakettidega'):t('Monthly estimate','Hinnanguline kuutasu')}</span>
      <strong>{monthlyTotal(combined,et)}</strong>
    </div>}
  </fieldset>;
}

export function AccountSelection({plans,et,subscriptions}:Required<Props>) {
  const [selected,setSelected] = useState<Selection>({});
  if (!plans.length) return <p>{et?'Pakette ei õnnestunud laadida.':'Unable to load plans.'}</p>;
  return <form className="panel" method="post" action="/workspace">
    <h3>{et?'Lisa agente või vaheta paketti':'Add agents or switch plans'}</h3>
    <p>{et?'Haldur vaatab iga paketi eraldi üle. Ootel taotlused ei kuulu aktiivse kuutasu sisse.':'An administrator reviews each plan separately. Pending requests are excluded from your active total.'}</p>
    <input type="hidden" name="lang" value={et?'et':'en'}/>
    <PlanSelection plans={plans} et={et} subscriptions={subscriptions} selected={selected}
      choose={(id,tier)=>setSelected(prev=>({...prev,[id]:tier}))}/>
    <button className="button" type="submit" name="action" value="bundle"
      disabled={!Object.values(selected).some(Boolean)}>{et?'Taotle valitud pakette':'Request selected plans'}</button>
  </form>;
}
