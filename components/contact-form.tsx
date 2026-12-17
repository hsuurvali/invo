'use client';
import { useState, type FormEvent } from 'react';
import { agents, type AgentId } from '@/lib/agents';

export function ContactForm({ kind, et=true, agent, tier }: { kind:'demo'|'inquiry'|'start'; et?:boolean; agent?:string; tier?:string }) {
  const [prepared, setPrepared] = useState(false);
  const t = (en:string,local:string)=>et?local:en;
  const [selected, setSelected] = useState<Partial<Record<AgentId, string>>>(() => {
    const initial = agents.find(a=>a.id===agent);
    return initial ? {[initial.id]:initial.tiers[tier==='pro'?1:0]} : {};
  });
  const [missing, setMissing] = useState(false);
  function choose(id:AgentId, value:string) {
    setSelected(current=>({...current, [id]:value}));
    setPrepared(false);
    setMissing(false);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const packages = agents.filter(a=>selected[a.id]).map(a=>a.name+' · '+selected[a.id]).join('\n');
    if (kind==='start' && !packages) {
      setMissing(true);
      return;
    }
    const subject = 'AI AGENT · ' + (kind==='demo'?t('Demo','Demoaja soov'):kind==='start'?t('Access request','Ligipääsutaotlus'):t('Inquiry','Päring'));
    const body = [data.get('name'),data.get('email'),data.get('company'),packages,'',data.get('message')].join('\n');
    setPrepared(true);
    window.location.href = 'mailto:tere@invo.ee?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  }
  return <form className="panel contact-form" onSubmit={submit}>
    {kind==='start' && <fieldset className="bundle"><legend>{t('Select one or more agents','Vali üks või mitu agenti')}</legend>
      {agents.map(a=><div key={a.id}>
        <label><input type="checkbox" name="agent" value={a.id} checked={!!selected[a.id]}
          onChange={e=>choose(a.id,e.target.checked?a.tiers[0]:'')}/>{a.name}</label>
        {selected[a.id] && <select name={'tier-'+a.id} aria-label={a.name+t(' plan',' pakett')}
          value={selected[a.id]} onChange={e=>choose(a.id,e.target.value)}>
          {a.tiers.map(name=><option key={name}>{name}</option>)}
        </select>}
      </div>)}
      {missing && <p role="alert">{t('Select at least one agent.','Vali vähemalt üks agent.')}</p>}
    </fieldset>}
    <div className="form-grid">
      <label>{t('Name','Nimi')}<input name="name" autoComplete="name" required maxLength={100}/></label>
      <label>{t('Email','E-post')}<input name="email" type="email" autoComplete="email" required maxLength={200}/></label>
    </div>
    <label>{t('Company (optional)','Ettevõte (valikuline)')}<input name="company" autoComplete="organization" maxLength={150}/></label>
    <label>{kind==='demo'?'Mida soovid demos näha?':t('How can we help?','Kuidas saame aidata?')}<textarea name="message" rows={3} required={kind!=='start'} maxLength={2000}/></label>
    <small>{t('Send the prepared draft in your email app. No account is created or payment taken.','Saada valmis kiri oma e-posti rakenduses. Kontot ei looda ega makset ei tehta.')}</small>
    <button className="button" type="submit">{t('Prepare email','Koosta kiri')}</button>
    {prepared && <p role="status">{t('If your email app did not open, write to','Kui rakendus ei avanenud, kirjuta')} <a href="mailto:tere@invo.ee">tere@invo.ee</a>.</p>}
  </form>;
}
