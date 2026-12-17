import { cookies } from 'next/headers';
import type { Plan, Workspace } from './agents';

export const sessionName = 'agent_session';
export const connected = Boolean(process.env.AGENT_SERVICE_URL);

export async function service(path: string, token?: string, body?: object) {
  const origin = process.env.AGENT_SERVICE_URL;
  if (!origin) return null;
  try {
    const target = new URL('/v1/platform/' + path, origin);
    if (target.protocol !== 'https:' && !['localhost','127.0.0.1'].includes(target.hostname)) return null;
    return await fetch(target, {
      method: body ? ['price','learning'].includes(path) ? 'PUT' : 'POST' : 'GET',
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(25000),
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: body && JSON.stringify(body),
    });
  } catch { return null; }
}

export async function getPlans(): Promise<Plan[]> {
  const res = await service('plans');
  const plans = res?.ok && await res.json().catch(() => null);
  return Array.isArray(plans) ? plans : [];
}

export async function getWorkspace(page=1): Promise<Workspace | null> {
  const token = (await cookies()).get(sessionName)?.value;
  if (!token) return null;
  const res = await service('me?page='+page, token);
  return res?.ok ? res.json().catch(() => null) : null;
}
