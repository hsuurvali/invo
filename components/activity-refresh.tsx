'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useTransition } from 'react';
import { RefreshCw } from 'lucide-react';

export function ActivityRefresh({live, et}:{live:boolean; et:boolean}) {
  const router = useRouter();
  const [busy, start] = useTransition();
  useEffect(() => {
    if (!live || busy) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !document.activeElement?.closest('form')) {
        start(() => router.refresh());
      }
    }, 10000);
    return () => window.clearInterval(timer);
  }, [router, live, busy]);
  return <button type="button" className="textlink" disabled={busy}
    onClick={()=>start(()=>router.refresh())}>
    <RefreshCw size={16}/> {et?'Värskenda':'Refresh'}
  </button>;
}
