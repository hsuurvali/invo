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
const euro = (cents: number) => new Intl.NumberFormat('et-EE', { style: 'currency', currency: 'EUR' }).format(cents / 100);
const inquiry = 'mailto:tere@invo.ee?subject=' + encodeURIComponent('Soovin proovida INVO AI-arveassistenti') +
  '&body=' + encodeURIComponent('Tere!\n\nSoovin liituda INVO AI-arveassistendi pilootprojektiga.\nEttevõte: \nLigikaudne arvete arv kuus: \nPraegune arveldustarkvara: \n');

export function InvoiceAssistant() {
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
          <div className={styles.brand}><Sparkles size={17} aria-hidden /> INVO AI-arveassistent</div>
          <h1>Arve teele.<br/>Laekumised <span>kontrolli alla.</span></h1>
          <p>INVO saadab kinnitatud arved klientidele ja jälgib laekumisi. Kui tähtaeg möödub, saab klient automaatselt viisaka meeldetuletuse ainult tasumata summa kohta.</p>
          <div className="actions">
            <a className="button" href={inquiry}>Soovin piloodiga liituda <ArrowUpRight size={17}/></a>
            <a href="#toopohimote">Kuidas see töötab?</a>
          </div>
          <small>Piloodipäring avaneb sinu e-posti rakenduses.</small>
        </div>
        <div className={styles.example}>
          <div className={styles.top}><span><FileText size={19}/>Arve INV-1048</span><small>Näidisandmed</small></div>
          <div className={styles.amount}>
            <div><small>Tasumata</small><strong>{euro(balance)}</strong></div>
            <div><small>Laekunud</small><b>{euro(received)}</b></div>
          </div>
          <div className={styles.rail}><div style={{width: received * 100 / total + '%'}}/></div>
          <div className={styles.timeline} aria-live="polite">
            <div><i><Check/></i><b>Arve saadetud</b><time>1. märts</time></div>
            <div><i><Clock3/></i><b>Maksetähtaeg</b><time>15. märts</time></div>
            <div className={paid ? '' : styles.late}><i><StatusIcon/></i><b>{paid ? 'Laekunud täies mahus' : 'Meeldetuletus kliendile'}</b><time>16. märts</time></div>
          </div>
          <div className={styles.demo}>
            <b>Proovi erinevaid makseolekuid</b>
            <div className={styles.tabs} role="group" aria-label="Näidisarve makseolek">
              {examples.map(({title}, i) => <button key={title} aria-pressed={selected === i} onClick={() => {select(i); setShowMail(false);}}>{title}</button>)}
            </div>
            {paid ? <p role="status"><CircleCheck size={18}/>Meeldetuletused on peatatud.</p> :
              <button className={styles.mail} aria-expanded={showMail} onClick={() => setShowMail(!showMail)}><Mail size={17}/>{showMail ? 'Peida meeldetuletus' : 'Vaata meeldetuletust'}</button>}
            {showMail && !paid && <div className={styles.letter}>Tere!<br/><br/>{received > 0 && 'Aitäh osalise makse eest! '}Arve INV-1048 maksetähtaeg oli 15. märtsil. Palume tasuda arve jäägi {euro(balance)}. Kui olete juba tasunud, võite seda teadet eirata.<br/><br/>Heade soovidega<br/>Näidisfirma OÜ</div>}
            <small>Näidis ei saada kirju ega kasuta pangaandmeid.</small>
          </div>
        </div>
      </div>
    </section>
    <section className={`section ${styles.steps}`} id="toopohimote">
      <div className="shell">
        <div className="eyebrow">Teenuse tööpõhimõte</div>
        <h2>Arve saatmisest viimase makseni</h2>
        <div className="grid">
          <article><Send/><h3>Kinnita arve</h3><p>Anna INVO-le kinnitatud PDF-arve, kliendi e-posti aadress ja saatmisaeg. Assistent saadab arve sinu ettevõtte nimel.</p></article>
          <article><Landmark/><h3>Jälgi laekumisi</h3><p>INVO võrdleb makseandmeid arve summaga. Osamakse vähendab jääki. Kui värskeid makseandmeid pole, jääb meeldetuletus ootele.</p></article>
          <article><BellRing/><h3>Tuleta makset meelde</h3><p>AI aitab valida sobiva sõnastuse. Summad ja kuupäevad tulevad arvest. Täielik laekumine lõpetab meeldetuletused automaatselt.</p></article>
        </div>
        <div className={styles.faq}>
          <h2>Enne alustamist</h2>
          <details><summary>Kuidas teenus minu ettevõttes tööle hakkab?</summary><p>Piloodis ühendame sinu arveldustarkvara, laekumiste andmeallika ja e-posti teenuse. Enne saatmise avamist kontrollime koos näidisarvet ja kirja sisu. Päringusse pole vaja lisada kliendi- ega pangaandmeid.</p></details>
          <details><summary>Millal klient teavituse saab?</summary><p>Vaikimisi on esimene meeldetuletus päev pärast maksetähtaega ja järgmine seitsmendal päeval pärast tähtaega. Iga kord kontrollib INVO esmalt tasumata jääki.</p></details>
          <details><summary>Kas assistent saab raha üle kanda?</summary><p>Ei. Assistent jälgib laekumisi ja saadab teavitusi. Teenus ei algata makseid.</p></details>
          <Link href="/kontakt">Küsi teenuse kohta →</Link>
        </div>
      </div>
    </section>
  </>;
}
