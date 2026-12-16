# INVO

Premium Estonian invoicing SaaS. Phase 1 is a public marketing site built with Next.js App Router, React, TypeScript and Tailwind CSS.

## Avaleht

Avaleht tutvustab INVO teenust näidisarve, laekumiste ja maksemeeldetuletuste kaudu. Näidistöölaua ja illustratsioonide lähtekood on failides `components/home-dashboard.tsx` ja `components/home-art.tsx`. Avalehe kujundus asub failis `app/home.css`. Plus Jakarta Sans laaditakse kohalikust npm-i paketist. Hinnad pärinevad ühisest seadistusest. Piloodi ajal suunavad avalehe hinnakaardid kontaktivormile.

## INVO AI-arveassistent

The public site includes an interactive Estonian preview at [AI-arveassistent](/app/%5B...slug%5D/page.tsx) on the route `/lahendused/ai-arveassistent`. It uses sample data. Pilot inquiries open an email draft. The private [AI SERVER 001 service](ai-server/README.md) runs separately from Vercel. It supports scheduled PDF delivery, receipt reconciliation and overdue reminders. No client credentials belong in the Next.js app.

## Local development

Node.js 22 or newer. Run `npm ci` then `npm run dev`. Validate with `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.

## Deployment

Import `hsuurvali/invo` into Vercel. Framework Preset: Next.js. Root Directory: `./`. No static export or custom output directory. The public Phase 1 site needs no environment variables. `.env.example` documents future configuration.

## Scope and architecture

Public pages are defined in `lib/content.ts`; shared layout and components live in `components/`. Prices are stored centrally. The dashboard is an illustration with sample data. The contact and demo forms prepare a message in the visitor's email application; there is no server-side submission or booking provider yet. Cookie preferences are saved in browser local storage; analytics and marketing trackers are not installed. The help panel searches curated local links and its messages view states that live chat is unavailable. The public website has no sign-in, customer database, live invoicing, payment processing, e-invoice delivery or connected integrations. Public pages state these limits explicitly. The public preview does not submit user data to the private service.

The accountants page uses an original generated office photograph in `public/accountants-office.jpg`. Its partner inquiry form also opens a prepared email; the privacy link leads to `/privaatsus`. The privacy page describes the current public site's data flow and explicitly identifies information that must be completed and legally reviewed before SaaS accounts launch.

Phase 2 adds PostgreSQL, secure authentication, organizations, membership roles and onboarding. Follow with customer and invoice domain models, server-side financial calculations and PDFs. Legal content requires counsel review before service launch.

