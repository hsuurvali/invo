// Orthographic board projection. Route is pre-rendered once and cached independently of the page.
export const dynamic = 'force-static';
export function GET() {
  let seed = 817;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const repeat = (count:number, fn:(i:number) => string) => Array.from({length:count}, (_,i) => fn(i)).join('');
  const plane = (height:number, content:string) =>
    `<g transform="translate(520 ${390-height}) scale(1 .60) rotate(-35)">${content}</g>`;
  const sides = (fn:(i:number) => string) => repeat(4, i => `<g transform="rotate(${i*90})">${fn(i)}</g>`);
  const square = (r:number, fill:string, stroke:string, width=1) =>
    `<rect x="-${r}" y="-${r}" width="${2*r}" height="${2*r}" rx="16" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const star = (x:number,y:number,r:number) =>
    `<g transform="translate(${x} ${y})"><circle r="${r}" fill="url(#light)"/><circle r="${r/13}" fill="#ffefb0"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="720" viewBox="0 0 1040 720">
  <defs>
    <linearGradient id="metal" x1="0" x2="1" y2=".2">
      <stop stop-color="#563410"/><stop offset=".12" stop-color="#e39a2e"/><stop offset=".24" stop-color="#ffedaa"/>
      <stop offset=".46" stop-color="#c18122"/><stop offset=".69" stop-color="#fff5c9"/><stop offset=".89" stop-color="#edb64b"/><stop offset="1" stop-color="#7c4c14"/>
    </linearGradient>
    <linearGradient id="glass" x2=".8" y2="1"><stop stop-color="#070707"/><stop offset=".4" stop-color="#292824"/><stop offset=".55" stop-color="#131313"/><stop offset="1" stop-color="#090909"/></linearGradient>
    <radialGradient id="light"><stop stop-color="#fff7d0"/><stop offset=".1" stop-color="#ffca54" stop-opacity=".9"/><stop offset=".4" stop-color="#ffa313" stop-opacity=".29"/><stop offset="1" stop-color="#ff9000" stop-opacity="0"/></radialGradient>
    <radialGradient id="fade"><stop offset=".34" stop-color="white"/><stop offset=".76" stop-color="#888"/><stop offset="1"/></radialGradient>
    <mask id="edge"><ellipse cx="520" cy="360" rx="520" ry="360" fill="url(#fade)"/></mask>
    <filter id="blur" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="7"/></filter>
    <pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 18V0H18" stroke="#afa081" opacity=".23" fill="none"/></pattern>
    <path id="letters" d="M-110 61 -58 -64H-22L32 61H-2L-12 34H-68L-79 61ZM-58 8H-22L-40 -37ZM52 -64H84V61H52Z" fill-rule="evenodd"/>
  </defs>
  <g mask="url(#edge)">
  ${plane(0, `<rect x="-680" y="-680" width="1360" height="1360" fill="#12110f"/><rect x="-680" y="-680" width="1360" height="1360" fill="url(#grid)"/>` +
    sides(() => repeat(37, i => {
      const x = (i-18)*10;
      const end = 330+rand()*520;
      const turn = 252 + rand()*30 + (18-Math.abs(i-18))*3;
      const dx = (x<0 ? -1 : 1)*Math.min(end-turn-20, Math.abs(x)*1.5);
      const path = `M${x} -180 V-${turn} l${dx} -${Math.abs(dx)} V-${end}`;
      const lit = rand()>.76;
      return `<path d="${path}" fill="none" stroke="#050505" stroke-width="7"/>
        ${lit ? `<path d="${path}" fill="none" stroke="#ff9800" stroke-width="7" filter="url(#blur)"/>` : ''}
        <path d="${path}" fill="none" stroke="${lit?'#ffcd68':'#786037'}" stroke-width="${lit?2.3:1.2}"/>
        <circle cx="${x+dx}" cy="-${end}" r="5" stroke="#d4af37" fill="#0b0907" stroke-width="2"/>
        ${lit ? star(x,-turn,32) : ''}`;
    })) + sides(() => repeat(38, () => {
      const x=215+rand()*300, y=225+rand()*260;
      return `<g transform="translate(${x} ${y})"><rect width="17" height="29" fill="#080808" stroke="#705632"/><path d="M1 3h15M1 26h15" stroke="#cda65e" stroke-width="4"/></g>`;
    })) + square(205,'#0c0b09','#df9c27',3) + square(214,'none','#a07022'))}
  ${repeat(20,i=>plane(i,square(187,'#111','#382e21')))}
  ${plane(22,square(187,'url(#glass)','url(#metal)',3)+square(175,'none','#826944')+
    sides(()=>repeat(30,i=>`<path d="M${(i-14.5)*10} -140v-35" stroke="url(#metal)" stroke-width="5"/><rect x="${(i-14.5)*10-3}" y="-174" width="6" height="23" fill="url(#metal)"/>`)))}
  ${repeat(38,i=>plane(23+i,square(149,'#131211',i===4||i===30?'#fff5b4':i<7||i>27?'url(#metal)':'#31291c',2)))}
  ${plane(61, square(149,'url(#glass)','url(#metal)',4)+square(139,'none','#86642b')+
    square(133,'url(#grid)','#3a362a')+square(119,'url(#glass)','#4e4533')+
    '<use href="#letters" fill="#e99312" filter="url(#blur)" opacity=".55"/><use href="#letters" fill="url(#metal)" stroke="#ffecab" stroke-width="2"/><circle cx="-130" cy="-130" r="3" fill="#ffda7d"/>')}
  ${star(317,305,56)}${star(708,339,64)}${star(482,453,42)}
  ${repeat(170,()=>star(30+rand()*980,rand()*680,rand()*6))}
  </g></svg>`;
  return new Response(svg, {headers: {'Content-Type':'image/svg+xml','Cache-Control':'public,max-age=86400'}});
}
