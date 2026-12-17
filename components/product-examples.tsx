'use client';
import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { product, type AgentId } from '@/lib/agents';

export function ProductExamples({id,et,examples}:{id:AgentId;et:boolean;examples:[string,string,string][]}) {
  const [index, setIndex] = useState(0);
  const Icon = product(id)!.icon;
  const heading = id==='kids' ? et?'Vali vanuserühm':'Choose an age group' : et?'Näidisülesanded':'Example tasks';
  const [,title,body] = examples[index];
  return <section className="examples" aria-label={heading}>
    <div className="example-head">
      <div className="icon-tile"><Icon size={34} strokeWidth={1.5} aria-hidden/></div>
      <span>{heading}</span>
    </div>
    <div className="example-options" role="group" aria-label={heading}>
      {examples.map(([name],i)=><button type="button" key={name}
        aria-pressed={i===index} onClick={()=>setIndex(i)}>{name}</button>)}
    </div>
    <div className="example-body" aria-live="polite" aria-atomic="true">
      <h2>{title}</h2><p>{body}</p>
    </div>
    <div className="example-foot">
      <span>0{index+1} / 0{examples.length}</span>
      <button type="button" aria-label={et?'Eelmine näide':'Previous example'} onClick={()=>setIndex((index+examples.length-1)%examples.length)}><ArrowLeft/></button>
      <button type="button" aria-label={et?'Järgmine näide':'Next example'} onClick={()=>setIndex((index+1)%examples.length)}><ArrowRight/></button>
    </div>
  </section>;
}
