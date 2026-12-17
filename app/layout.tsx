import type { Metadata } from 'next';
import { headers } from 'next/headers';
import '@fontsource-variable/plus-jakarta-sans';
import './globals.css';
import './refresh.css';
import './sales-invoices.css';
import './accountants-privacy.css';
import './home.css';
import './products.css';
import { Header, Footer } from '@/components/header';
import { EngagementWidgets } from '@/components/engagement';

export const metadata: Metadata = {
  title: {default:'AI AGENT — Your AI. Your workforce.', template:'%s | AI AGENT'},
  description:'Learn smarter. Work faster. Automate your business with powerful AI agents built for everyday life and professional work.',
};
export default async function RootLayout({children}: {children: React.ReactNode}) {
  const et = (await headers()).get('x-site-lang') === 'et';
  return <html lang={et?'et':'en'}><body>
    <Header/><main>{children}</main><Footer/><EngagementWidgets/>
  </body></html>;
}
