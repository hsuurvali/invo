import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight, BadgeCheck, CalendarClock, Check, ChevronRight, CircleCheck,
  FileCheck2, Files, Landmark, MailCheck, Sparkles,
} from 'lucide-react';
import { HomeDashboard } from '@/components/home-dashboard';
import { ReminderArt, SendArt } from '@/components/home-art';
import { Pricing } from '@/components/site';

const assistant = '/lahendused/ai-arveassistent';
const title = 'INVO – arvete saatmine ja laekumiste jälgimine';
const description = 'INVO AI-arveassistent saadab kinnitatud arved, jälgib laekumisi ja tuletab klientidele automaatselt meelde tähtaja ületanud makseid.';

export const metadata: Metadata = {
  title: { absolute: title }, description,
  openGraph: { title, description, url: 'https://invo.ee', locale: 'et_EE', type: 'website' },
};

const tools = [
  { icon: Files, name: 'Müügiarved', href: '/lahendused/muegiarved', text: 'Vaata näidisarvet ja tutvu eri arveliikidega.' },
  { icon: FileCheck2, name: 'Arvete kinnitamine', href: '/lahendused/arvete-kinnitamine', text: 'Lepi kokku, kes arved enne tasumist üle vaatab.' },
  { icon: CalendarClock, name: 'Korduv arveldus', href: '/lahendused/korduv-arveldus', text: 'Planeeri igakuised teenustasud ja üüriarved.' },
  { icon: Landmark, name: 'Integratsioonid', href: '/integratsioonid', text: 'Vaata, kuidas siduda INVO oma tarkvaraga.' },
];

const questions = [
  ['Kuidas saan INVO-t proovida?', 'Näidisarvet saad proovida kohe, ilma kontota. Päris arvete saatmiseks pakume pilootprojekti, kus ühendame esmalt sinu arveldustarkvara, laekumiste andmeallika ja e-posti teenuse.'],
  ['Mis juhtub, kui klient maksab ainult osa arvest?', 'INVO arvestab laekunud summa arve kogusummast maha. Meeldetuletusse läheb ainult tasumata jääk. Kui värskeid makseandmeid pole, jääb kiri ootele.'],
  ['Millal saadab INVO meeldetuletuse?', 'Esimene meeldetuletus läheb vaikimisi välja päev pärast maksetähtaega ja teine seitsmendal päeval pärast tähtaega. Kui arve on tasutud või teavitused peatatud, kirja ei saadeta.'],
  ['Mida teeb AI ja kes kontrollib summasid?', 'AI aitab valida kirjale sobiva sõnastuse. Arve summa ja tähtaeg tulevad kinnitatud arvelt. Tasumata jäägi arvutab INVO kontrollitud laekumiste alusel. Assistent ei tee ülekandeid.'],
];

export default function Home() {
  return <div className="invo-home">
    <section className="home-hero">
      <div className="home-wrap home-hero-inner">
        <div className="home-intro">
          <h1>Arved teele. <br/>Laekumised <br/><span>kontrolli alla.
            <svg viewBox="0 0 450 20" fill="none" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 16Q179 -5 376 6Q416 7 447 13Q239 2 3 19Z" fill="currentColor"/>
            </svg>
          </span></h1>
          <p>INVO AI-arveassistent saadab kinnitatud arved klientidele ja jälgib laekumisi. Kui arve jääb tähtajaks tasumata, saab klient automaatse meeldetuletuse.</p>
          <div className="home-links">
            <Link className="home-button" href={assistant}>Proovi näidisarvet <ArrowRight/></Link>
            <Link className="home-button pale" href="/demo">Broneeri demo</Link>
          </div>
          <div className="home-note"><CircleCheck size={17}/> Näidisarvet saad proovida ilma kontota.</div>
        </div>
        <HomeDashboard/>
      </div>
    </section>

    <section className="home-wrap home-features" id="voimalused">
      <div className="home-heading">
        <span className="home-label">INVO võimalused</span>
        <h2>Arve saatmisest viimase makseni</h2>
      </div>
      <div className="feature-pair">
        <article>
          <SendArt/>
          <span className="home-label">Arvete saatmine</span>
          <h3>Kinnita arve ja vali saatmisaeg</h3>
          <p>INVO saadab kinnitatud PDF-arve sinu ettevõtte nimel otse kliendi e-posti aadressile.</p>
          <Link className="home-button" href="/lahendused/muegiarved#naidisarve">Vaata näidisarvet <ChevronRight/></Link>
        </article>
        <article>
          <ReminderArt/>
          <span className="home-label">AI-arveassistent</span>
          <h3>Tuleta makset meelde õigel ajal</h3>
          <p>Enne iga meeldetuletust kontrollib INVO laekumisi. Kui klient on maksnud osa arvest, näeb ta kirjas ainult tasumata jääki.</p>
          <Link className="home-button" href={assistant}>Proovi assistenti <ChevronRight/></Link>
        </article>
      </div>
      <div className="feature-trio">
        <article>
          <CalendarClock aria-hidden/><h3>Korduvad arved</h3>
          <p>Planeeri regulaarsed arved rendi, hoolduse ja teiste püsiteenuste eest.</p>
          <Link href="/lahendused/korduv-arveldus">Tutvu lahendusega <ArrowRight/></Link>
        </article>
        <article>
          <BadgeCheck aria-hidden/><h3>Arvete kinnitamine</h3>
          <p>Pane paika, kes kontrollib ostuarvet ja kes annab tasumiseks loa.</p>
          <Link href="/lahendused/arvete-kinnitamine">Vaata kinnitusringi <ArrowRight/></Link>
        </article>
        <Link className="feature-all" href="/lahendused">Kõik lahendused <ArrowRight/></Link>
      </div>
    </section>

    <section className="home-wrap home-accounting">
      <div>
        <span className="home-label">Raamatupidamisbüroodele</span>
        <h2>INVO raamatupidajatele</h2>
        <p>Hoia iga ettevõtte arved ja laekumised eraldi. Nii näed, millised arved on tasutud ja kellele on meeldetuletus juba saadetud.</p>
        <div className="home-tools">
          {tools.map(({ name, text, href, icon: Icon }) => <Link key={href} href={href}>
            <Icon aria-hidden/><span><b>{name}</b>{text}</span>
          </Link>)}
        </div>
        <Link className="home-button" href="/lahendused/raamatupidajatele">Tutvu büroo võimalustega <ArrowRight/></Link>
      </div>
      <div className="home-photo">
        <div>
          <span><Sparkles size={18}/> Näidisarve INV-1048</span>
          <strong>1 240,00 €</strong>
          <p><MailCheck/> Arve saadetud <b>1. märts</b></p>
          <p><Check/> Makse laekunud <b>17. märts</b></p>
        </div>
      </div>
    </section>

    <section className="home-plans">
      <div className="home-wrap">
        <div className="home-heading">
          <span className="home-label">Hinnad</span><h2>Vali oma ettevõttele sobiv plaan</h2>
          <p>Siin näed kavandatud kuutasusid. Praegu saad liituda AI-arveassistendi pilootprojektiga.</p>
        </div>
        <Pricing pilot/>
        <Link className="plans-link" href="/hinnad">Vaata hinnastust <ArrowRight/></Link>
      </div>
    </section>
    <section className="home-wrap home-questions">
      <div>
        <span className="home-label">Hea teada</span><h2>Korduvad küsimused</h2>
        <Link href="/turvalisus">Kuidas INVO andmeid kaitseb? <ArrowRight/></Link>
      </div>
      <div>{questions.map(([question, answer]) => <details key={question}>
        <summary>{question}</summary><p>{answer}</p>
      </details>)}</div>
    </section>
    <section className="home-contact"><div className="home-wrap">
      <h2>Proovi INVO-t oma ettevõttes</h2>
      <p>Räägi, kuidas sa praegu arveid saadad. Leiame koos sobiva viisi laekumiste jälgimiseks.</p>
      <div className="home-links">
        <Link className="home-button" href="/kontakt">Võta ühendust <ArrowRight/></Link>
        <Link className="home-button pale" href="/demo">Broneeri demo</Link>
      </div>
    </div></section>
  </div>;
}
