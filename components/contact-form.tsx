'use client';
import { useState, type FormEvent } from 'react';
import { agents } from '@/lib/agents';

export function ContactForm({ kind, et=true, agent }: { kind:'demo'|'inquiry'|'start'; et?:boolean; agent?:string }) {
  const [prepared, setPrepared] = useState(false);
  const t = (en:string,local:string)=>et?local:en;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const selected = data.getAll('agent').join(', ');
    const subject = 'AI AGENT · ' + (kind==='demo'?t('Demo','Demoaja soov'):kind==='start'?t('Access request','Ligipääsutaotlus'):t('Inquiry','Päring'));
    const body = [data.get('name'),data.get('email'),data.get('company'),selected,'',data.get('message')].join('\n');
    setPrepared(true);
    window.location.href = 'mailto:tere@invo.ee?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  }
  return <form className="panel contact-form" onSubmit={submit}>
    {kind==='start' && <fieldset><legend>{t('Select one or more agents','Vali üks või mitu agenti')}</legend>
      {agents.map(a=><label key={a.id}><input type="checkbox" name="agent" value={a.name} defaultChecked={a.id===agent}/> {a.name}</label>)}</fieldset>}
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
