'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, BadgeCheck, BellRing, Check, CircleCheck, Clock3, FileText, Landmark, Mail, Send, Sparkles } from 'lucide-react';
import styles from './invoice-assistant.module.css';

const total = 124000;
const examples = [
  { title: 'Tähtaja ületanud', received: 0 },
  { title: 'Osaliselt tasutud', received: 40000 },
  { title: 'Tasutud', received: total },
];
const inquiry = 'mailto:tere@invo.ee?subject=' + encodeURIComponent('Soovin proovida AI AGENTi arveassistenti') +
  '&body=' + encodeURIComponent('Tere!\n\nSoovin liituda AI AGENTi arveassistendi pilootprojektiga.\nEttevõte: \nLigikaudne arvete arv kuus: \nPraegune arveldustarkvara: \n');

export function InvoiceAssistant({et=true}:{et?:boolean}) {
  const t = (en:string, local:string) => et?local:en;
  const euro = (cents:number) => new Intl.NumberFormat(et?'et-EE':'en-IE',{style:'currency',currency:'EUR'}).format(cents/100);
  const [selected, select] = useState(0);
  const [showMail, setShowMail] = useState(false);
  const { received } = examples[selected];
  const balance = total - received;
  const paid = balance === 0;
  const StatusIcon = paid ? BadgeCheck : BellRing;
  return <>
    <section className={styles.hero}>
      <div className={`shell ${styles.layout}`}>
        <div className={styles.intro}>
          <div className={styles.brand}><Sparkles size={17} aria-hidden /> AI FINANCE AGENT</div>
          <h1>{et?'Arve eelvaade':<>Invoice <span>preview</span></>}</h1>
          <p>{t('Explore a sample invoice. Switch between example balances to see when a reminder would be due. No email or payment is sent.', 'Proovi näidisarvet. Vali näitlik makseolek ja vaata, millal oleks vaja meeldetuletust. Kirju ega makseid ei saadeta.')}</p>
          <div className="actions">
            <a className="button" href={et ? inquiry : 'mailto:tere@invo.ee?subject=AI%20Finance%20pilot'}>{t('Request pilot access','Soovin piloodiga liituda')} <ArrowUpRight size={17}/></a>
            <a href="#toopohimote">{t('How it works','Kuidas see töötab?')}</a>
          </div>
          <small>{t('Opens your email app.', 'Piloodipäring avaneb sinu e-posti rakenduses.')}</small>
        </div>
        <div className={styles.example}>
          <div className={styles.top}><span><FileText size={19}/>{t('Invoice INV-1048','Arve INV-1048')}</span><small>{t('Sample data','Näidisandmed')}</small></div>
          <div className={styles.amount}>
            <div><small>{t('Balance','Tasumata')}</small><strong>{euro(balance)}</strong></div>
            <div><small>{t('Received','Laekunud')}</small><b>{euro(received)}</b></div>
          </div>
          <div className={styles.rail}><div style={{width: received * 100 / total + '%'}}/></div>
          <div className={styles.timeline} aria-live="polite">
            <div><i><Check/></i><b>{t('Issue date','Arve saadetud')}</b><time>{t('Mar 1','1. märts')}</time></div>
            <div><i><Clock3/></i><b>{t('Due date','Maksetähtaeg')}</b><time>{t('Mar 15','15. märts')}</time></div>
            <div className={paid ? '' : styles.late}><i><StatusIcon/></i><b>{paid ? t('No balance due','Jääk puudub') : t('Reminder due','Meeldetuletus kliendile')}</b><time>{t('Mar 16','16. märts')}</time></div>
          </div>
          <div className={styles.demo}>
            <b>{t('Compare sample balances','Proovi erinevaid makseolekuid')}</b>
            <div className={styles.tabs} role="group" aria-label={t("Example balance","Näidisarve makseolek")}>
              {examples.map(({title}, i) => <button key={title} aria-pressed={selected === i} onClick={() => {select(i); setShowMail(false);}}>{et?title:['Overdue','Partial','Paid'][i]}</button>)}
            </div>
            {paid ? <p role="status"><CircleCheck size={18}/>{t('No reminder needed.','Meeldetuletused on peatatud.')}</p> :
              <button className={styles.mail} aria-expanded={showMail} onClick={() => setShowMail(!showMail)}><Mail size={17}/>{showMail ? t('Hide reminder','Peida meeldetuletus') : t('Preview reminder','Vaata meeldetuletust')}</button>}
            {showMail && !paid && <div className={styles.letter}>{et?<>Tere!<br/><br/>{received > 0 && 'Aitäh osalise makse eest! '}Arve INV-1048 maksetähtaeg oli 15. märtsil. Palume tasuda arve jäägi {euro(balance)}. Kui olete juba tasunud, võite seda teadet eirata.<br/><br/>Heade soovidega<br/>Näidisfirma OÜ</>:<>Hello,<br/><br/>Invoice INV-1048 was due on March 15. The remaining balance is {euro(balance)}. Please disregard this note if you have already paid.<br/><br/>Sample Company</>}</div>}
            <small>{t('Illustration only. No live banking data.','Näidis ei saada kirju ega kasuta pangaandmeid.')}</small>
          </div>
        </div>
      </div>
    </section>
    <section className={`section ${styles.steps}`} id="toopohimote">
      <div className="shell">
        {!et ? <><div className="eyebrow">Private service</div><h2>How it works</h2>
          <div className="grid">
            <article><Send/><h3>Approve the PDF</h3><p>Schedule an approved invoice on the configured private server.</p></article>
            <article><Landmark/><h3>Reconcile receipts</h3><p>Recorded receipts reduce the balance. Stale data holds reminders for review.</p></article>
            <article><BellRing/><h3>Follow up</h3><p>Reminders apply only to the outstanding amount. The service cannot initiate payments.</p></article>
          </div></>:<><div className="eyebrow">Teenuse tööpõhimõte</div>
        <h2>Arve saatmisest viimase makseni</h2>
        <div className="grid">
          <article><Send/><h3>Kinnita arve</h3><p>Anna AI AGENTile kinnitatud PDF-arve, kliendi e-posti aadress ja saatmisaeg. Assistent saadab arve sinu ettevõtte nimel.</p></article>
          <article><Landmark/><h3>Jälgi laekumisi</h3><p>AI AGENT võrdleb makseandmeid arve summaga. Osamakse vähendab jääki. Kui värskeid makseandmeid pole, jääb meeldetuletus ootele.</p></article>
          <article><BellRing/><h3>Tuleta makset meelde</h3><p>AI aitab valida sobiva sõnastuse. Summad ja kuupäevad tulevad arvest. Täielik laekumine lõpetab meeldetuletused automaatselt.</p></article>
        </div>
        <div className={styles.faq}>
          <h2>Enne alustamist</h2>
          <details><summary>Kuidas teenus minu ettevõttes tööle hakkab?</summary><p>Piloodis ühendame sinu arveldustarkvara, laekumiste andmeallika ja e-posti teenuse. Enne saatmise avamist kontrollime koos näidisarvet ja kirja sisu. Päringusse pole vaja lisada kliendi- ega pangaandmeid.</p></details>
          <details><summary>Millal klient teavituse saab?</summary><p>Vaikimisi on esimene meeldetuletus päev pärast maksetähtaega ja järgmine seitsmendal päeval pärast tähtaega. Iga kord kontrollib AI AGENT esmalt tasumata jääki.</p></details>
          <details><summary>Kas assistent saab raha üle kanda?</summary><p>Ei. Assistent jälgib laekumisi ja saadab teavitusi. Teenus ei algata makseid.</p></details>
          <Link href="/kontakt">Küsi teenuse kohta →</Link>
        </div></>}
      </div>
    </section>
  </>;
}
