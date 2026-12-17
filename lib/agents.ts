import { BrainCircuit, BriefcaseBusiness, ChartNoAxesCombined, GraduationCap, Megaphone, Network, PackageOpen } from 'lucide-react';

export const agents = [
  { id: 'kids', name: 'AI KIDS', icon: GraduationCap,
    en: 'Guided learning for curious minds, ages 6–17.',
    et: 'Juhendatud õpe uudishimulikele lastele vanuses 6–17.',
    features: ['6–9 · Stories and discovery', '10–12 · Guided practice', '13–17 · Independent study', 'Parental controls and age filters'],
    topics: ['6–9 · Lood ja avastamine', '10–12 · Juhendatud harjutused', '13–17 · Iseseisev õpe', 'Vanemlik kontroll ja vanusefiltrid'],
    tiers: ['Learner', 'Family'] },
  { id: 'office', name: 'AI OFFICE', icon: BriefcaseBusiness,
    en: 'Organize your inbox, documents and calendar.',
    et: 'Hoia korras oma postkast, dokumendid ja kalender.',
    features: ['Email drafts', 'Spreadsheet analysis', 'Documents and summaries', 'Calendars and office automation'],
    topics: ['E-kirjade mustandid', 'Tabelite analüüs', 'Dokumendid ja kokkuvõtted', 'Kalender ja kontoritöö automatiseerimine'],
    tiers: ['Personal', 'Team'] },
  { id: 'finance', name: 'AI FINANCE AGENT', icon: ChartNoAxesCombined,
    en: 'Manage invoices, track receipts and follow up on payments.',
    et: 'Saada arveid, jälgi laekumisi ja tuleta makseid meelde.',
    features: ['Accounting and payroll', 'Invoicing and reminders', 'Tax declarations and annual reports', 'Owner-approved payment workflows'],
    topics: ['Raamatupidamine ja palgaarvestus', 'Arved ja meeldetuletused', 'Maksudeklaratsioonid ja aastaaruanded', 'Omaniku kinnitusega maksed'],
    tiers: ['Billing', 'Accounting'] },
  { id: 'marketing', name: 'AI MARKETING AGENT', icon: Megaphone,
    en: 'Plan campaigns and create content across channels.',
    et: 'Planeeri kampaaniaid ja loo sisu eri kanalites.',
    features: ['Email campaigns', 'SEO and content creation', 'Social media and advertising', 'Performance analytics'],
    topics: ['E-posti kampaaniad', 'SEO ja sisuloome', 'Sotsiaalmeedia ja reklaam', 'Tulemuste analüüs'],
    tiers: ['Creator', 'Studio'] },
  { id: 'sales', name: 'AI SALES & LOGISTICS', icon: PackageOpen,
    en: 'Connect your sales pipeline, orders and inventory.',
    et: 'Ühenda müük, tellimused ja laovarud.',
    features: ['Sales and customer communication', 'Orders and stock management', 'ERP integration', 'Logistics automation'],
    topics: ['Müük ja kliendisuhtlus', 'Tellimused ja laohaldus', 'ERP liidesed', 'Logistika automatiseerimine'],
    tiers: ['Sales', 'Operations'] },
  { id: 'advanced', name: 'AI ADVANCED', icon: BrainCircuit,
    en: 'Tackle complex research, reasoning and code.',
    et: 'Lahenda keerukaid uurimis-, analüüsi- ja programmeerimisülesandeid.',
    features: ['Advanced reasoning', 'Programming and code review', 'Research synthesis', 'Multi-step problem solving'],
    topics: ['Süvaanalüüs', 'Programmeerimine ja koodi ülevaatus', 'Uuringute kokkuvõtted', 'Mitmeosalised ülesanded'],
    tiers: ['Expert', 'Research'] },
  { id: 'enterprise', name: 'AI ENTERPRISE', icon: Network,
    en: 'Build custom agents around your business systems.',
    et: 'Loo oma ettevõtte süsteemidega töötavad AI-agendid.',
    features: ['Custom autonomous agents', 'Business automation', 'Private model deployments', 'API integrations and approvals'],
    topics: ['Kohandatud autonoomsed agendid', 'Äriprotsesside automatiseerimine', 'Privaatsed mudelid', 'API liidesed ja kinnitused'],
    tiers: ['Business', 'Custom'] },
] as const;

export type AgentId = typeof agents[number]['id'];
export const platformPaths = ['', 'agents', 'solutions', 'pricing', 'about', 'login', 'start', 'contact', 'dashboard', 'admin', 'agents/finance/invoices',
  ...agents.map(a => 'agents/' + a.id)];
export const url = (et: boolean, path = '') => et ? '/et' + (path ? '/' + path : '') : '/' + path;
export const product = (id: string) => agents.find(agent => agent.id === id);
export function language(path: string) {
  const et = path === 'et' || path.startsWith('et/');
  return { et, key: et ? path.slice(3) : path };
}
export type Plan = { product: string; tier: 'core' | 'pro'; monthly_cents: number | null; monthly_tasks: number };
export type Workspace = {
  scope: 'owner' | 'admin' | 'member'; actor: string;
  learning?: {band:"6-9"|"10-12"|"13-17"; enabled:boolean};
  subscriptions: (Plan & {state:string; requested_tier:'core'|'pro'|null; used:number; tokens:number;
    deployment:string|null; pool:string|null; max_tokens:number|null;
    pending:number; queued:number; running:number; errors:number})[];
  tasks: {id:string; product:string; actor:string; prompt:string; state:string; created:string; result:string|null; model:string|null;
    destination:string|null; approved_by:string|null; approved_at:string|null; started:string|null; finished:string|null;
    tokens:number|null; approvable:boolean; failure:string|null}[];
  has_more:boolean;
  invoices: {number:string; due:string; total:number; paid:number; checked:string|null; paused:boolean; scheduled:string;
    deliveries:{stage:number; state:string; updated:string}[]}[];
  requests: (Plan & {tenant:string; name:string})[];
};
