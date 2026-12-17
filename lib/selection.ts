import { agents, type AgentId, type Plan } from './agents';
import { monthlyPrice } from './packages';

export type Selection = Partial<Record<AgentId,Plan['tier']>>;

export function readSelection(value?:string):Selection {
  const values = typeof value==='string' ? value.split(',') : [];
  const selected:Selection = {};
  for (const {id} of agents) {
    if (values.includes(id+'.core')) selected[id]='core';
    else if (values.includes(id+'.pro')) selected[id]='pro';
  }
  return selected;
}

export function selectionCode(selection:Selection) {
  return agents.filter(a=>selection[a.id]).map(a=>a.id+'.'+selection[a.id]).join(',');
}

// Persist only the product and tier choices across reloads and language switches.
export function updateSelection(selection:Selection) {
  const page = new URL(window.location.href);
  page.searchParams.delete('agent');
  page.searchParams.delete('tier');
  const code = selectionCode(selection);
  if (code) page.searchParams.set('bundle',code);
  else page.searchParams.delete('bundle');
  window.history.replaceState(null,'',page);
}

export function selectedPlans(selection:Selection, plans:Plan[]) {
  return agents.flatMap(a=>{
    const tier = selection[a.id];
    if (!tier) return [];
    const cents = plans.find(p=>p.product===a.id && p.tier===tier)?.monthly_cents ?? null;
    return [{product:a.id, tier, monthly_cents:cents, name:a.name+' · '+a.tiers[tier==='core'?0:1]}];
  });
}

export function monthlyTotal(plans:Pick<Plan,'monthly_cents'>[],et:boolean) {
  const priced = plans.filter(p=>p.monthly_cents!=null);
  const quotes = plans.length-priced.length;
  if (!priced.length) return monthlyPrice(null,et);
  const subtotal = monthlyPrice(priced.reduce((sum,p)=>sum+(p.monthly_cents ?? 0),0),et);
  if (!quotes) return subtotal;
  return subtotal+' + '+quotes+(et?' hinnapäringuga':quotes===1?' quote':' quotes');
}
