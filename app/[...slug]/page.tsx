import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { pages } from '@/lib/content';
import { language, product, url } from '@/lib/agents';
import { InvoiceAssistant } from '@/components/invoice-assistant';
import { SalesInvoicesPage } from '@/components/sales-invoices-page';
import { AccountantsPage } from '@/components/accountants-page';
import { PrivacyPage } from '@/components/privacy-page';
import { getPlans } from '@/lib/service';
import { ContactForm } from '@/components/contact-form';
import { FinanceLibrary } from '@/components/inner-page';
import { Cards, Catalog, Home, Pricing, Product } from '@/components/site';
import { WorkspacePage } from '@/components/workspace';

type Props = { params: Promise<{slug:string[]}>; searchParams: Promise<{agent?:string;tier?:string;bundle?:string;error?:string;page?:string}> };
const names:Record<string,string[]> = {
  '':['Home','Avaleht'], agents:['AI Agents','AI-agendid'], pricing:['Pricing','Hinnad'], login:['Login','Logi sisse'],
  start:['Get Started','Alusta'], solutions:['Solutions','Lahendused'], about:['About','Meist'], contact:['Contact','Kontakt'],
  dashboard:['Dashboard','Töölaud'],admin:['Administration','Haldus'],'agents/finance/invoices':['Invoice preview','Näidisarve'],
};
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {key,et} = language((await params).slug.join('/'));
  if (Object.hasOwn(names,key)) return {title:names[key][Number(et)]};
  const item = product(key.split('/')[1]);
  if (key.startsWith('agents/') && item) return {title:item.name,description:et?item.et:item.en};
  if (Object.hasOwn(pages,key)) return {title:pages[key].title, description:pages[key].description};
  return {};
}
export default async function ContentPage({params,searchParams}:Props){
  const path = (await params).slug.join('/');
  const {key,et} = language(path);
  const t = (en:string,local:string)=>et?local:en;
  if (!key) return <Home et/>;
  if (key==='agents') return <Catalog et={et}/>;
  if (key==='pricing') return <Pricing et={et}/>;
  if (key==='hinnad') redirect('/et/pricing');
  if (['admin','login','dashboard'].includes(key)) return <WorkspacePage et={et} page={Number((await searchParams).page)} error={!!(await searchParams).error}/>;
  if (key==='agents/finance/invoices' || key==='lahendused/ai-arveassistent') return <InvoiceAssistant et={et || path.startsWith('lahendused')}/>;
  if (key.startsWith('agents/') && product(key.slice(7))) return <Product id={key.slice(7)} et={et}/>;
  if (key==='start' || key==='contact') return <section className="hero compact"><div className="wrap">
    <div className="pitch"><div className="tag">AI AGENT</div>
      <h1>{key==='start'?t('Build your AI team.','Loo oma AI-tiim.'):t('Get in touch.','Võta ühendust.')}</h1>
      <p>{t('Tell us what you need. We’ll discuss availability and pricing by email. Please leave out customer and financial data.','Kirjuta oma soovidest. Arutame võimalusi ja hindu e-posti teel. Ära lisa kliendi- ega finantsandmeid.')}</p>
      <a className="textlink" href="mailto:tere@invo.ee">tere@invo.ee</a>
    </div><ContactForm kind={key==='start'?'start':'inquiry'} et={et} agent={(await searchParams).agent} tier={(await searchParams).tier}
      bundle={(await searchParams).bundle} plans={key==='start'?await getPlans():[]}/>
  </div></section>;
  if (key==='solutions' || key==='about') return <section className="wrap section">
    <div className="tag">{names[key][Number(et)]}</div>
    <h1>{key==='solutions'?t('From learning to logistics.','Õppimisest logistikani.'):t('One account. Seven agents.','Üks konto. Seitse agenti.')}</h1>
    <p>{t('AI AGENT is building specialized assistants for families, individuals and businesses. Each agent has its own tools, permissions and usage limits.','AI AGENT arendab perele, üksikisikutele ja ettevõtetele mõeldud assistente. Igal agendil on oma tööriistad, õigused ja kasutuslimiidid.')}</p>
    <div className="actions"><Link className="button" href={url(et,'agents/finance/invoices')}>{t('Try invoice preview','Proovi näidisarvet')}</Link>
      <Link className="button secondary" href={url(et,'contact')}>{t('Contact us','Võta ühendust')}</Link></div>
    {key==='solutions'?<Cards et={et}/>:<div className="panel"><h3>{t('Available today','Praegu saadaval')}</h3>
      <p>{t('Explore the products, try a sample invoice or request pilot access. Agent integrations are in development. Live payments and tax submissions are unavailable.','Tutvu toodetega, proovi näidisarvet või küsi piloodis osalemise võimalust. Liidesed on arendamisel. Makseid ei tehta ega deklaratsioone ei esitata.')}</p></div>}
  </section>;
  if (path==='lahendused/muegiarved') return <SalesInvoicesPage/>;
  if (path==='lahendused/raamatupidajatele') return <AccountantsPage/>;
  if (path==='privaatsus') return <PrivacyPage/>;
  if (!Object.hasOwn(pages,path)) notFound();
  return <FinanceLibrary path={path} page={pages[path]}/>;
}
