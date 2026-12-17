import { History, timestamp } from './agent-history';
import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { connected, getPlans, getWorkspace } from '@/lib/service';
import { AccountSelection } from './plan-selection';
import { monthlyPrice } from '@/lib/packages';
import { monthlyTotal } from '@/lib/selection';
import { agents, product, url, type Plan } from '@/lib/agents';

function Item({plan}:{plan:Pick<Plan,'product'|'tier'>}) {
  return <><input type="hidden" name="product" value={plan.product}/><input type="hidden" name="tier" value={plan.tier}/></>;
}

export async function WorkspacePage({et,error,page}:{et:boolean;error:boolean;page:number}) {
  const current = Number.isSafeInteger(page) && page>0 && page<=1000000 ? page : 1;
  const account = await getWorkspace(current);
  const t = (en:string,local:string)=>et?local:en;
  const lang = <input type="hidden" name="lang" value={et?'et':'en'}/>;
  const warning = error && <p role="alert">{t('Request failed. Check your access, quota and connection.', 'Päring ebaõnnestus. Kontrolli ligipääsu, kasutuslimiiti ja ühendust.')}</p>;
  if (!account) return <section className="wrap section narrow">
    <div className="panel"><LockKeyhole/><h1>{t('Login','Logi sisse')}</h1>{warning}
      {connected ? <form method="post" action="/workspace">{lang}
        <label>{t('Personal access key','Isiklik ligipääsuvõti')}<input type="password" autoComplete="current-password" name="key" required/></label>
        <button className="button" name="action" value="login">{t('Open dashboard','Ava töölaud')}</button>
      </form>: <p>{t('The private workspace is not connected on this site. Login is unavailable.', 'Privaatne töölaud pole selle lehega ühendatud. Sisselogimine pole saadaval.')}</p>}
      <Link className="textlink" href={url(et,'start')}>{t('Request access','Küsi ligipääsu')} →</Link>
      <Link className="textlink" href={url(et,'agents/finance/invoices')}>{t('Try the invoice preview','Proovi näidisarvet')} →</Link>
    </div>
  </section>;
  const plans = await getPlans();
  const admin = account.scope === 'admin';
  const owner = account.scope === 'owner';
  const currentPlans = account.subscriptions?.filter(s=>s.state==='active') ?? [];
  const active = currentPlans.filter(s=>s.deployment);
  const title = (p:Plan)=>product(p.product)?.name+' · '+product(p.product)?.tiers[p.tier==='core'?0:1];
  const delivery:Record<string,string> = {
    accepted:t('Accepted by mail server','Postiserver võttis vastu'),
    review:t('Needs review','Vajab kontrolli'), claimed:t('Reserved for sending','Saatmiseks broneeritud'),
    cancelled:t('Cancelled','Tühistatud'),
  };
  const states: Record<string,string> = {pending:'Ootab kinnitust', running:'Töös', failed:'Tõrge', returned:'Vastus saadud', rejected:'Tagasi lükatud', active:'Aktiivne',requested:'Taotletud',cancelled:'Lõpetatud',owner:'Omanik',member:'Liige',admin:'Haldur'};
  const state = (key:string)=>et ? states[key] || key : key;
  return <section className="wrap section workspace">
    <div className="tag">{account.actor} · {state(account.scope)}</div>
    <h1>{admin?t('Administration','Haldus'):t('Dashboard','Töölaud')}</h1>
    <form method="post" action="/workspace">{lang}<button className="textlink" name="action" value="logout">{t('Sign out','Logi välja')}</button></form>
    {warning}
    {admin ? <>
      <h2>{t('Access requests','Ligipääsutaotlused')}</h2>
      <p>{t('Grant access manually. No payment is processed.', 'Ligipääsu kinnitamine on käsitsi. Makset ei tehta.')}</p>
      {account.requests.map(r=><form key={r.tenant+r.product} method="post" action="/workspace" className="panel">
        {lang}<Item plan={r}/><input type="hidden" name="tenant" value={r.tenant}/>
        <strong>{r.name} · {title(r)}</strong>
        <button name="action" value="activate" className="button">{t('Grant access','Anna ligipääs')}</button>
        <button name="action" value="decline" className="textlink">{t('Decline request','Lükka taotlus tagasi')}</button>
      </form>)}
      <h2>{t('Subscription packages','Tellimuste paketid')}</h2>
      <p>{t('Set a monthly EUR price for each plan. Leave it blank for a quote or enter 0 for a free plan. Prices and limits apply to all accounts on the plan.', 'Määra igale paketile kuutasu eurodes. Jäta hinnapäringu jaoks väli tühjaks või sisesta tasuta paketi jaoks 0. Hind ja limiit kehtivad kõigile paketi kasutajatele.')}</p>
      {!plans.length && <p role="alert">{t('Unable to load prices.','Hindu ei õnnestunud laadida.')}</p>}
      {plans.length>0 && agents.map(a=><section className="panel" key={a.id} id={'price-'+a.id}>
        <h3>{a.name}</h3>
        <div className="plan-editors">{plans.filter(p=>p.product===a.id).map(p=>
          <form method="post" action="/workspace" key={p.tier}>
        {lang}<Item plan={p}/>
        <div className="history-head"><b>{a.tiers[p.tier==='core'?0:1]}</b>
          <strong>{monthlyPrice(p.monthly_cents,et)}</strong></div>
        <label>{t('EUR per month','Eurot kuus')}<input name="price" type="number" step=".01" min="0" max="1000000" defaultValue={p.monthly_cents==null?'':p.monthly_cents/100}/></label>
        <label>{t('Monthly task limit','Kuulimiit')}<input name="limit" type="number" required min="1" max="1000000" defaultValue={p.monthly_tasks}/></label>
        <button name="action" value="price" className="button">{t('Save','Salvesta')}</button>
          </form>)}</div>
      </section>)}
    </> : <>
      <h2>{t('Subscriptions & usage','Tellimused ja kasutus')}</h2>
      <p>{t('Manual access only. No charges. Each approval uses one monthly request, including failures and cancellations. Limits reset each UTC month.', 'Käsitsi kinnitamine, makseid ei tehta. Kõik kinnitused, ka ebaõnnestunud ja tühistatud päringud, lähevad arvesse. Limiit uueneb iga kuu UTC järgi.')}</p>
      {currentPlans.length>0 && <div className="selection-total">
        <span>{t('Active plans','Aktiivsed paketid')} · {currentPlans.length}</span>
        <strong>{monthlyTotal(currentPlans,et)}</strong>
      </div>}
      {owner && <AccountSelection et={et} plans={plans} subscriptions={account.subscriptions}/>}
      {!account.subscriptions.length && <p>{t('No subscriptions yet.','Tellimusi veel pole.')}</p>}
      {account.subscriptions.map(s=><div key={s.product} className="panel">
        <h3>{title(s)} · {state(s.state)}</h3>
        {s.state!=='cancelled' && <strong>{monthlyPrice(s.monthly_cents,et)}</strong>}
        {s.requested_tier && <p>{t('Change requested','Taotletud muudatus')} · {title({...s,tier:s.requested_tier})}</p>}
        {s.product!=='kids' && <>
          <p>{s.deployment ? <>{s.deployment} · {s.pool} · {s.max_tokens} {t('max output tokens','väljundtokeni piir')}</> :
            t('Text model unconfigured','Tekstimudel seadistamata')}</p>
          <div className="usage">
            <div><strong>{s.used} / {s.monthly_tasks}</strong>{t('Monthly requests','Kuupäringud')}</div>
            <div><strong>{s.tokens}</strong>{t('Reported tokens','Teadaolevad tokenid')}</div>
            <div><strong>{s.pending}</strong>{t('Awaiting approval','Ootab kinnitust')}</div>
            <div><strong>{s.queued}</strong>{t('Queued','Järjekorras')}</div>
            <div><strong>{s.running}</strong>{t('Running','Töös')}</div>
            <div><strong>{s.errors}</strong>{t('Errors this month','Tõrkeid sel kuul')}</div>
          </div>
        </>}
        {owner && s.state!=='cancelled' && <form method="post" action="/workspace">
          {lang}<Item plan={s}/>
          {s.product==='finance' && <p>{t('Existing invoice schedules will continue. Pause them separately through the billing service.', 'Arvete saatmisgraafik jääb kehtima. Peata saatmine eraldi arveldusteenuses.')}</p>}
          <label><input type="checkbox" required/> {t('Stop access and reject pending and queued tasks','Lõpeta ligipääs ja lükka ootel ning järjekorras tööd tagasi')}</label>
          <button name="action" value="cancel" className="textlink">{t('Cancel plan','Lõpeta tellimus')}</button>
        </form>}
      </div>)}
      {account.learning && <section className="panel">
        <h3>AI KIDS · {t('Family learning','Pereõpe')}</h3>
        <p>{t('Fixed exercises only. Open chat and personal profiles are disabled.', 'Ainult ettevalmistatud ülesanded. Avatud vestlus ja isikuprofiilid on suletud.')}</p>
        {owner && <form method="post" action="/workspace">
          {lang}<label>{t('Age group','Vanuserühm')}
            <select name="band" defaultValue={account.learning.band}>
              {['6-9','10-12','13-17'].map(b=><option key={b}>{b}</option>)}
            </select>
          </label>
          <label><input type="checkbox" name="enabled" defaultChecked={account.learning.enabled}/>
            {t('Allow this household to view exercises','Luba perele harjutused')}</label>
          <button className="button" name="action" value="learning">{t('Save parental controls','Salvesta vanemlikud seaded')}</button>
        </form>}
        {account.learning.enabled ? <details key={account.learning.band}>
          <summary>{account.learning.band} · {t('Practice together','Harjutame koos')}</summary>
          <p>{{
            '6-9':t('Draw three stars. Add two more. Count the stars aloud.', 'Joonista kolm tähte. Lisa veel kaks. Loenda tähed valjusti.'),
            '10-12':t('A recipe for four uses 300 g of flour. How much for six? Explain your reasoning.', 'Nelja portsjoni jaoks kulub 300 g jahu. Kui palju kulub kuue jaoks? Selgita arvutust.'),
            '13-17':t('Compare two accounts of the same event. Identify a claim, evidence and an assumption in each.', 'Võrdle kaht kirjeldust samast sündmusest. Leia mõlemast väide, tõend ja eeldus.'),
          }[account.learning.band]}</p>
        </details>:<p>{t('Exercises locked','Harjutused lukus')}</p>}
      </section>}
      {owner && account.subscriptions.some(s=>s.product==='finance' && s.state==='active') && <>
        <h2>AI FINANCE AGENT</h2>
        <p>{t('Recent invoices and recorded balances. Payments and tax filing are unavailable.',
          'Viimased arved ja teadaolevad jäägid. Maksed ja deklaratsioonide esitamine pole saadaval.')}</p>
        {!account.invoices.length && <p>{t('No invoices recorded.','Registreeritud arveid pole.')}</p>}
        {account.invoices.map(i=><article className="panel" key={i.number}>
          <div className="history-head"><strong>{i.number} · {t('Due','Tähtaeg')} {i.due}</strong>
            <span className="tag">{((i.total-i.paid)/100).toFixed(2)} €</span></div>
          <p>{i.checked ? t('Receipts checked','Laekumised kontrollitud')+' · '+timestamp(i.checked,et) :
            t('Receipts not checked','Laekumised kontrollimata')}</p>
          <p>{t('Scheduled','Ajastatud')} · {i.scheduled && timestamp(i.scheduled,et)} {i.paused && t('Paused','Peatatud')}</p>
          {i.deliveries?.map(d=><p key={d.stage}>{d.stage===0?t('Invoice','Arve'):t('Reminder','Meeldetuletus')+' +'+d.stage}
            {' · '}{delivery[d.state]} · {timestamp(d.updated,et)}</p>)}
        </article>)}
      </>}
      <h2>{t('Agent activity','Agentide tegevus')}</h2>
      <p>{t('Text drafts only. Approval sends the prompt to the configured model. Do not include personal or sensitive data.', 'Ainult tekstimustandid. Kinnitus saadab ülesande seadistatud mudelile. Ära sisesta isikuandmeid ega tundlikku teavet.')}</p>
      {active.length>0 && <form method="post" action="/workspace" className="panel">{lang}
        <select name="product" aria-label="Agent">{active.map(s=><option key={s.product} value={s.product}>{product(s.product)?.name}</option>)}</select>
        <label>{t('Task','Ülesanne')}<textarea name="prompt" required maxLength={4000}/></label>
        <button className="button" name="action" value="draft">{t('Request owner approval','Küsi omaniku kinnitust')}</button>
      </form>}
      <History account={account} et={et} page={current}/>
    </>}
  </section>;
}
