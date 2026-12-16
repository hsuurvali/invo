import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('invoice assistant is discoverable and listed in the page registry', () => {
  for (const file of ['app/page.tsx','components/header.tsx','components/site.tsx','lib/content.ts','app/[...slug]/page.tsx']) {
    assert.match(readFileSync(new URL('../' + file,import.meta.url), 'utf8'), /lahendused\/ai-arveassistent/, file);
  }
});

test('public demo is local and uses an explicit pilot mail draft', () => {
  const view = readFileSync(new URL('../components/invoice-assistant.tsx',import.meta.url),'utf8');
  assert.match(view, /mailto:tere@invo.ee/);
  assert.doesNotMatch(view,/fetch\(|localStorage|SMTP_|API_KEY/);
});
