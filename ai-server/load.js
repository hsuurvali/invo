/* global open, __ENV */
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const token = open('/run/secrets/lab_key').trim();
const params = { headers: { Authorization: 'Bearer ' + token }, timeout: '100s' };
const base = 'http://api:8000/lab/';
const duration = new Trend('workflow_ms', true);
const scenario = __ENV.CASE || 'chat';
export const options = {
  vus: Number(__ENV.USERS || 1), duration: '2m', gracefulStop: '4m',
  thresholds: { checks: ['rate==1'], http_req_failed: ['rate==0'] },
};

export default function run() {
  const started = Date.now();
  let response = http.post(base + scenario, null, params);
  let ok = response.status === 200;
  if (ok && scenario === 'agent') {
    const url = base + 'jobs/' + response.json('id');
    ok = false;
    while (Date.now() - started < 200000) {
      sleep(2);
      response = http.get(url, params);
      if (response.status !== 200 || response.json('state') === 'error') break;
      if (response.json('state') === 'done') { ok = true; break; }
    }
  }
  duration.add(Date.now() - started);
  check(ok, { completed: value => value });
  sleep(1);
}
