import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('invoice assistant is discoverable and listed in the page registry', () => {
  const source = file => readFileSync(new URL('../' + file,import.meta.url), 'utf8');
  assert.match(source('app/[...slug]/page.tsx'), /lahendused\/ai-arveassistent/);
  assert.match(source('lib/content.ts'), /lahendused\/ai-arveassistent/);
  for (const file of ['components/site.tsx','lib/agents.ts','app/[...slug]/page.tsx']) {
    assert.match(source(file), /agents\/finance\/invoices/, file);
  }
  for (const id of ['kids','office','finance','marketing','sales','advanced','enterprise']) {
    assert.ok(source('lib/agents.ts').includes("id: '" + id + "'"));
  }
});

test('public demo is local and uses an explicit pilot mail draft', () => {
  const view = readFileSync(new URL('../components/invoice-assistant.tsx',import.meta.url),'utf8');
  assert.match(view, /mailto:tere@invo.ee/);
  assert.doesNotMatch(view,/fetch\(|localStorage|SMTP_|API_KEY/);
});
