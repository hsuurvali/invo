import {
  ArrowDownLeft, ArrowUpRight, Bell, ChartNoAxesCombined, Check, CircleCheck,
  FileText, LayoutDashboard, Send, Settings, Sparkles, Users,
} from 'lucide-react';
import { HomeLogo } from './home-logo';

const sales = [
  ['Põhja Stuudio OÜ', '1 240,00 €', 'Tasutud'],
  ['Tamme Disain OÜ', '860,00 €', 'Ootel'],
  ['Merelahe OÜ', '450,00 €', 'Tasutud'],
];

function ReceiptGraph() {
  const curve = 'M0 94 C22 94 26 67 49 69 S77 90 104 73 S140 21 170 42 S204 75 228 56 S256 11 277 24 S308 53 330 37 S361 -4 387 15 S421 51 452 13';
  return <div className="receipt-graph">
    <div><small>Laekunud märtsis</small><span>Märts 2026</span></div>
    <strong>24 860,00 €</strong><em><ArrowUpRight/> 18,4%</em>
    <svg viewBox="0 0 452 120" preserveAspectRatio="none">
      <defs>
        <linearGradient id="receipts-fill" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#31d59f" stopOpacity=".4"/>
          <stop offset="1" stopColor="#31d59f" stopOpacity=".02"/>
        </linearGradient>
      </defs>
      {[20, 55, 90].map(y => <path key={y} d={`M0 ${y}H452`} stroke="#e5e9f4" strokeDasharray="4 4"/>)}
      <path d={curve+' V120H0Z'} fill="url(#receipts-fill)"/>
      <path d={curve} stroke="#14bd87" fill="none" strokeWidth="3.5" strokeLinecap="round"/>
      <path d="M277 24V120" stroke="#27bd92" strokeDasharray="4 4"/>
      <circle cx="277" cy="24" r="6" stroke="white" strokeWidth="3" fill="#13b581"/>
    </svg>
    <div>{['1. märts','7. märts','14. märts','21. märts','28. märts'].map(x => <span key={x}>{x}</span>)}</div>
  </div>;
}

export function HomeDashboard() {
  return <div className="home-preview" role="img" aria-label="INVO näidisvaade. Põhja Stuudio arve saadeti 1. märtsil. Pärast meeldetuletust laekus 1240 eurot ja arve märgiti tasutuks.">
    <div className="preview-stage" aria-hidden="true">
      <svg className="preview-decor" viewBox="0 0 620 540" fill="none">
        <circle cx="339" cy="249" r="238" fill="#fff" opacity=".055"/>
        <circle cx="339" cy="249" r="270" stroke="#d3d4ff" strokeOpacity=".22"/>
        <path d="M-19 383C-79 445 18 545 162 481S259 389 216 404C169 419 201 522 336 507" stroke="#b3aaff" strokeWidth="2" strokeDasharray="6 8" strokeLinecap="round"/>
        <path d="m345 506-15-9m15 9-12 12" stroke="#b3aaff" strokeWidth="3" strokeLinecap="round"/>
        <path d="M36 58Q38 33 60 32Q39 31 36 7Q34 31 12 32Q34 34 36 58Z" fill="#61f7c1"/>
        <path d="M66 20Q67 10 77 9Q67 8 66-3Q65 8 55 9Q65 10 66 20Z" fill="white"/>
        <path d="M597 209Q598 190 615 189Q598 188 597 169Q595 188 579 189Q595 190 597 209Z" fill="white"/>
      </svg>
      <div className="preview-desk">
        <div className="preview-top">
          <HomeLogo/><span>Ülevaade</span><Bell/><b>MK</b>
        </div>
        <div className="preview-body">
          <div className="preview-side"><LayoutDashboard/><FileText/><Users/><ChartNoAxesCombined/><Settings/></div>
          <div className="preview-data">
            <ReceiptGraph/>
            <div className="preview-table">
              <strong>Viimased arved</strong>
              {sales.map(([name,total,stage]) => <div key={name}>
                <FileText/><b>{name}</b><span>{total}</span><small>{stage}</small>
              </div>)}
            </div>
          </div>
        </div>
      </div>
      <div className="preview-phone">
        <div className="phone-speaker"/>
        <HomeLogo/>
        <div className="phone-amount"><span><Check/></span><b>1 240,00 €</b><small>Arve INV-1048</small></div>
        <div className="phone-step"><Send/><div>Arve saadetud<small>1. märts</small></div></div>
        <div className="phone-step"><Bell/><div>Meeldetuletus<small>16. märts</small></div></div>
        <div className="phone-step"><CircleCheck/><div>Arve tasutud<small>17. märts</small></div></div>
      </div>
      <div className="preview-payment"><i><ArrowDownLeft/></i><div><small>Makse laekus</small><strong>+1 240,00 €</strong></div></div>
      <div className="preview-note"><i><Sparkles/></i><div><strong>AI-arveassistent</strong><small>Meeldetuletus saadetud</small></div><CircleCheck/></div>
    </div>
  </div>;
}
