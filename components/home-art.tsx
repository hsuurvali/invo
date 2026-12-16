import { BellRing, Check, Sparkles } from 'lucide-react';

export function SendArt() {
  return <div className="feature-art" aria-hidden="true">
    <svg viewBox="0 0 460 244" fill="none">
      <defs>
        <linearGradient id="fold" x2=".95" y2="1"><stop stopColor="#8072ff"/><stop offset="1" stopColor="#5345ee"/></linearGradient>
        <linearGradient id="page" x2="0" y2="1"><stop stopColor="white"/><stop offset="1" stopColor="#f4f4ff"/></linearGradient>
      </defs>
      <ellipse cx="198" cy="218" rx="131" ry="12" fill="#d9d4fb"/>
      <path d="M64 145C1 81 107 34 108 73S36 83 63 22" stroke="#9e8eea" strokeWidth="2" strokeDasharray="5 6"/>
      <g transform="rotate(-7 200 130)">
        <path d="M90 105 190 32Q198 27 206 32L305 105V196H90Z" fill="#4132bb"/>
        <rect x="114" y="21" width="166" height="164" rx="12" fill="url(#page)" stroke="#d7d1fc" strokeWidth="2"/>
        <rect x="135" y="43" width="60" height="10" rx="5" fill="#5642ec"/>
        <path d="M135 76H250M135 92H231M135 108H250" stroke="#d4d7ed" strokeWidth="6" strokeLinecap="round"/>
        <path d="M90 105 198 174 305 105V202Q305 214 293 214H102Q90 214 90 202Z" fill="url(#fold)"/>
        <path d="M92 210 187 142Q198 135 209 142L303 210Q299 214 294 214H102Q95 214 92 210" fill="#897eff"/>
      </g>
      <path d="M260 180C338 190 395 137 360 121S329 173 388 158C431 147 429 91 415 72" stroke="#8068ee" strokeWidth="2.5" strokeDasharray="5 7" strokeLinecap="round"/>
      <path d="M305 59 419 19 382 112 358 78Z" fill="#13cc92"/>
      <path d="m419 19-61 59-4 28-11-34Z" fill="#06936e"/>
      <path d="m354 106 4-28 14 18Z" fill="#006956"/>
      <circle cx="290" cy="171" r="31" fill="#35deab" stroke="#eeedff" strokeWidth="6"/>
      <path d="m278 171 8 8 16-17" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M73 174h-25m28 17H60" stroke="#a29afa" strokeWidth="5" strokeLinecap="round"/>
    </svg>
  </div>;
}

export function ReminderArt() {
  return <div className="feature-art" aria-hidden="true">
    <svg viewBox="0 0 460 244" fill="none">
      <ellipse cx="123" cy="218" rx="78" ry="11" fill="#c6e8ec"/>
      <g stroke="#252953" strokeWidth="8" strokeLinecap="round">
        <path d="M91 166C55 180 38 139 40 122M24 111Q39 139 57 112M155 161Q193 148 196 175M105 44V20"/>
        <circle cx="105" cy="16" r="6" fill="#6554fa" stroke="#6554fa"/>
      </g>
      <rect x="78" y="118" width="88" height="95" rx="34" fill="white" stroke="#c5e1f3" strokeWidth="2"/>
      <path d="M97 170Q124 195 148 170" stroke="#52dbb0" strokeWidth="5" strokeLinecap="round"/>
      <g transform="rotate(-8 123 90)">
        <rect x="45" y="68" width="155" height="42" rx="20" fill="#7260ff"/>
        <rect x="55" y="39" width="136" height="100" rx="48" fill="white" stroke="#ccdeef" strokeWidth="2"/>
        <rect x="68" y="53" width="110" height="72" rx="35" fill="#252954"/>
        <path d="M93 85Q101 71 108 85M138 85Q146 71 153 85M113 101Q123 112 134 101" stroke="#61f9d1" strokeWidth="5" strokeLinecap="round"/>
      </g>
    </svg>
    <div className="reminder-message"><span><Sparkles/> INVO AI</span>Arve tähtaeg on möödas. Saatsin kliendile meeldetuletuse.</div>
    <div className="reminder-check"><BellRing/> Teavitus saadetud <Check/></div>
  </div>;
}
