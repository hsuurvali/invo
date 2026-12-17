import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const en = /^\/(?:$|agents(?:\/|$)|solutions$|pricing$|about$|login$|start$|contact$|dashboard$|admin$)/.test(path);
  const headers = new Headers(request.headers);
  headers.set('x-site-lang', en ? 'en' : 'et');
  return NextResponse.next({request:{headers}});
}
export const config = {matcher:['/((?!_next|workspace|.*\\..*).*)']};
