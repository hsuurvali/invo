import { NextRequest, NextResponse } from 'next/server';
import { service, sessionName } from '@/lib/service';

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  // Next normalizes loopback addresses in nextUrl. Compare the browser's exact Host.
  const expected = request.nextUrl.protocol + '//' + request.headers.get('host');
  if (!origin || origin !== expected || !request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) {
    return new Response(null, {status: 403});
  }
  const form = await request.formData();
  const field = (name:string) => String(form.get(name) || '').trim();
  const lang = field('lang') === 'et' ? '/et' : '';
  const go = (path:string) => NextResponse.redirect(new URL(lang + path, origin), 303);
  const action = field('action');
  const session = request.cookies.get(sessionName)?.value;
  if (action === 'logout') {
    if (session) await service('logout', session, {});
    const response = go('/login');
    response.cookies.delete(sessionName);
    return response;
  }
  if (action === 'login') {
    const key = field('key');
    if (!/^[\w-]{30,100}$/.test(key)) return go('/login?error=1');
    const login = await service('login', key, {});
    const auth = login?.ok && await login.json().catch(() => null);
    if (!auth?.token) return go('/login?error=1');
    const response = go('/dashboard');
    response.cookies.set(sessionName, auth.token, { httpOnly:true, secure:request.nextUrl.protocol === 'https:', sameSite:'lax', path:'/', maxAge:3600 });
    return response;
  }
  if (!session) return go('/login');
  const item = {product: field('product'), tier: field('tier')};
  let body: object = item;
  let path = action;
  switch (action) {
    case 'learning': body = {band:field('band'),enabled:field('enabled')==='on'}; break;
    case 'price':
      if (field('price') && !/^\d+(\.\d{1,2})?$/.test(field('price'))) return go('/admin?error=1');
      body = {...item, monthly_cents: field('price') ? Math.round(Number(field('price')) * 100) : null, monthly_tasks: Number(field('limit'))};
      break;
    case 'decline':
    case 'activate': body = {...item, tenant:field('tenant')}; break;
    case 'cancel': break;
    case 'bundle': {
      const plans = form.getAll('package').map(value => {
        const [product,tier] = String(value).split('/');
        return {product,tier};
      });
      body = {plans};
      break;
    }
    case 'request': {
      const [product,tier] = field('package').split('/');
      body = {product,tier}; break;
    }
    case 'draft': body = {product:item.product, prompt:field('prompt')}; break;
    case 'approve':
    case 'reject':
      if (!/^[\da-f-]{36}$/.test(field('task'))) return go('/dashboard?error=1');
      path += '/' + field('task');
      body = {};
      break;
    default: return new Response(null, {status:400});
  }
  const res = await service(path, session, body);
  if (action==='price') {
    const target = /^[a-z]+$/.test(item.product) ? '#price-'+item.product : '';
    return go('/admin' + (res?.ok ? target : '?error=1'));
  }
  return go('/dashboard' + (res?.ok ? '' : '?error=1'));
}
