// Run against a started production build with node tests/routes.mjs [origin].
import assert from 'node:assert/strict';
const origin = process.argv[2] || 'http://127.0.0.1:3187';
const paths = new Set(['/','/dashboard','/admin','/et/admin','/et/dashboard']);
const xml = await (await fetch(origin+'/sitemap.xml')).text();
for (const [,uri] of xml.matchAll(/<loc>(.*?)<\/loc>/g)) paths.add(new URL(uri).pathname);
const ids = new Map(), anchors = [], errors = [];
for (const path of paths) {
  const page = await fetch(origin+path);
  const html = await page.text();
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
