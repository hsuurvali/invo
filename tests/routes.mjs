// Run against a started production build with node tests/routes.mjs [origin].
import assert from 'node:assert/strict';
const origin = process.argv[2] || 'http://127.0.0.1:3187';
const paths = new Set(['/','/dashboard','/admin','/et/admin','/et/dashboard']);
const xml = await (await fetch(origin+'/sitemap.xml')).text();
for (const [,uri] of xml.matchAll(/<loc>(.*?)<\/loc>/g)) paths.add(new URL(uri).pathname);
const ids = new Map(), anchors = [], errors = [];
const navigation = ['', 'agents', 'solutions', 'pricing', 'agents/enterprise', 'about', 'login', 'start'];
const paired = new Set([...navigation, 'contact', 'dashboard', 'admin', 'agents/finance/invoices',
  'agents/kids','agents/office','agents/finance','agents/marketing','agents/sales','agents/advanced']);

function checkNavigation(html, path) {
  const et = path==='/et' || path.startsWith('/et/');
  const key = path.slice(et ? 4 : 1);
  if (!paired.has(key)) return;
  const prefix = et ? '/et' : '';
  const menu = html.match(/<nav id="nav"[^>]*>(.*?)<\/nav>/s)?.[1] || '';
  const links = [...menu.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m=>new URL(m[1],origin).pathname);
  assert.deepEqual(links, navigation.map(x=>x ? prefix+'/'+x : prefix || '/'),path);
  const target = (et?'':'/et')+(key?'/'+key:'') || '/';
  const selector = html.match(/<div id="languages"[^>]*>(.*?)<\/div>/s)?.[1] || '';
  assert.ok(selector.includes('English') && selector.includes('Eesti'),path);
  assert.ok(selector.includes('href="'+target+'"'),path);
  assert.ok(html.includes('<html lang="'+(et?'et':'en')+'"'),path);
}
for (const path of paths) {
  const page = await fetch(origin+path);
  const html = await page.text();
  checkNavigation(html, path);
  if (!page.ok || !html.includes('AI AGENT') || /\bINVO\b/.test(html) || (html.match(/<h1[ >]/g)||[]).length!==1) errors.push(path);
  ids.set(path,new Set([...html.matchAll(/ id="(.*?)"/g)].map(m=>m[1])));
  for(const [,href] of html.matchAll(/<a [^>]*?href="([^"]+)"/g)) {
    const link = new URL(href,origin+path);
    if(link.origin!==origin) continue;
    paths.add(link.pathname);
    if(link.hash) anchors.push([path,link.pathname,link.hash.slice(1)]);
  }
}
for(const [source,path,id] of anchors) if(!ids.get(path).has(id)) errors.push({source,path,id});
for(const asset of ['/chip.svg','/ai-agent.png','/icon.svg']) assert.ok((await fetch(origin+asset)).ok,asset);
console.log(paths.size,'pages checked,',anchors.length,'anchors');
assert.ok(paths.size>=70);
assert.deepEqual(errors,[]);

const packages = {
  kids:['Learner','Family'], office:['Personal','Team'], finance:['Billing','Accounting'],
  marketing:['Creator','Studio'], sales:['Sales','Operations'], advanced:['Expert','Research'],
  enterprise:['Business','Custom'],
};
for (const locale of ['', '/et']) {
  const pricing = await (await fetch(origin+locale+'/pricing')).text();
  for (const [agent,names] of Object.entries(packages)) {
    const page = await (await fetch(origin+locale+'/agents/'+agent)).text();
    assert.equal((page.match(/aria-pressed=/g)||[]).length,3,agent);
    for (const [i,tier] of ['core','pro'].entries()) {
      const path = locale+'/start?agent='+agent+'&tier='+tier;
      for (const html of [page,pricing]) {
        assert.ok(html.includes('href="'+path.replace('&','&amp;')+'"'),path);
      }
      const form = await (await fetch(origin+path)).text();
      assert.ok(form.includes('name="tier-'+agent+'"'),path);
      const alternate = (locale ? path.slice(3) : '/et'+path).replace('&','&amp;');
      assert.ok(form.includes('href="'+alternate+'"'),path);
      assert.ok(form.includes('<option selected="">'+names[i]+'</option>'),path);
    }
  }
}
console.log('Verified all 14 package choices in English and Estonian');

for (const locale of ['', '/et']) {
  const combo = '?bundle=office.pro%2Cfinance.core';
  const review = await (await fetch(origin+locale+'/start'+combo)).text();
  assert.ok(review.includes('<option selected="">Team</option>'));
  assert.ok(review.includes('<option selected="">Billing</option>'));
  assert.equal((review.match(/name="tier-/g)||[]).length,2);
  assert.ok(review.includes('href="'+(locale?'':'/et')+'/start'+combo+'"'));
  const chooser = await (await fetch(origin+locale+'/pricing'+combo)).text();
  assert.equal((chooser.match(/aria-pressed="true"/g)||[]).length,2);
  assert.ok(chooser.includes('href="'+locale+'/start'+combo+'"'));
}
console.log('Verified multi-agent selections in both languages');
