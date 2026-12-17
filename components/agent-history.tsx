import Link from 'next/link';
import { product, url, type Workspace } from '@/lib/agents';
import { ActivityRefresh } from './activity-refresh';

export function timestamp(value:string, et:boolean) {
  return new Intl.DateTimeFormat(et?'et-EE':'en-GB',{
    timeZone:'UTC', dateStyle:'medium', timeStyle:'medium',
  }).format(new Date(value))+' UTC';
}

export function History({account,et,page}:{account:Workspace;et:boolean;page:number}) {
  const t = (en:string,local:string)=>et?local:en;
  const labels:Record<string,string> = {
    pending:t('Awaiting approval','Ootab kinnitust'), queued:t('Queued','Järjekorras'),
    running:t('Running','Töös'), failed:t('Failed','Tõrge'), rejected:t('Rejected','Tagasi lükatud'),
    returned:t('Draft received','Mustand saadud'), unknown:t('Outcome unknown','Tulemus teadmata'),
    route_changed:t('Model configuration changed','Mudeli seaded muutusid'),
    interrupted:t('Worker interrupted','Töötlus katkes'), timeout:t('Timed out','Aegus'),
    provider_unavailable:t('Provider unavailable','Teenusepakkuja pole saadaval'),
    invalid_response:t('Invalid model response','Vigane mudeli vastus'),
  };
  const path = (n:number)=>url(et,'dashboard')+'?page='+n+'#history';
  const live = account.subscriptions.some(s=>s.queued || s.running);
  return <section id="history">
    <div className="history-head">
      <h3>{t('Task history','Tööde ajalugu')}</h3>
      <ActivityRefresh live={live} et={et}/>
    </div>
    {live && <p>{t('Checking for updates every 10 seconds while idle.', 'Tegevuseta vaadet värskendatakse iga 10 sekundi järel.')}</p>}
    {!account.tasks.length && <p>{t('No tasks on this page.','Sellel lehel pole ülesandeid.')}</p>}
    {account.tasks.map(task=><article key={task.id} className="panel">
      <div className="history-head"><strong>{product(task.product)?.name}</strong>
        <span className="tag">{labels[task.state] || task.state}</span></div>
      <p>{task.actor} · {timestamp(task.created,et)}</p>
      {task.model && <p>{task.model} {task.destination && <> · {task.destination}</>}</p>}
      <pre>{task.prompt}</pre>
      {task.approved_at && <p>{t('Approved by','Kinnitas')} {task.approved_by} · {timestamp(task.approved_at,et)}</p>}
      {task.started && <p>{t('Started','Alustatud')} · {timestamp(task.started,et)}</p>}
      {task.finished && <p>{t('Ended','Lõppenud')} · {timestamp(task.finished,et)}
        {task.tokens!=null && <> · {task.tokens} {t('tokens','tokenit')}</>}</p>}
      {task.failure && <p role="status">{labels[task.failure] || t('Request failed','Päring ebaõnnestus')}</p>}
      {task.result && <><strong>{t('Model draft for review. No external actions taken.', 'Mudeli mustand ülevaatamiseks. Väliseid toiminguid ei tehtud.')}</strong>
        <pre>{task.result}</pre></>}
      {account.scope==='owner' && (task.state==='pending'||task.state==='queued') && <form method="post" action="/workspace">
        <input type="hidden" name="lang" value={et?'et':'en'}/>
        <input name="task" type="hidden" value={task.id}/>
        {task.state==='pending' && !task.approvable && <p>{t('Configuration changed or unavailable. Reject and submit a new request.', 'Seadistus on muutunud või puudub. Lükka taotlus tagasi ja esita uus.')}</p>}
        <div className="actions">
          {task.approvable && <button name="action" value="approve" className="button">{t('Approve model request','Kinnita mudelipäring')}</button>}
          <button name="action" value="reject" className="button secondary">{task.state==='queued'?t('Remove from queue','Eemalda järjekorrast'):t('Reject','Lükka tagasi')}</button>
        </div>
      </form>}
    </article>)}
    <div className="actions">
      {page>1 && <Link className="textlink" href={path(page-1)}>← {t('Newer tasks','Uuemad tööd')}</Link>}
      {account.has_more && <Link className="textlink" href={path(page+1)}>{t('Older tasks','Vanemad tööd')} →</Link>}
    </div>
  </section>;
}
