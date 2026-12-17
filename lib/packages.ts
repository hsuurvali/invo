import type { AgentId, Plan } from './agents';

type Example = [label: string, title: string, detail: string];
type Copy = {
  intro: string;
  examples: [Example, Example, Example];
  core: string;
  pro: string;
  boundary: string;
};
type PackageDetails = { base: number; en: Copy; et: Copy };

// Public pilot limits mirror the database seed. A connected service overrides them.
export const packages: Record<AgentId, PackageDetails> = {
  kids: {
    base: 60,
    en: {
      intro: 'Explore a question together, from counting stars to weighing evidence. Parents choose the age group and control access to exercises.',
      examples: [
        ['6–9', 'Count the stars', 'Draw three stars in the night sky. Add two more. How many stars can you count now?'],
        ['10–12', 'Scale a recipe', 'A recipe for four uses 300 g of flour. How much will you need for six? Find the amount for one person first.'],
        ['13–17', 'Check the evidence', 'Compare two accounts of the same event. What does each author claim? Identify one piece of evidence and one assumption in each.'],
      ],
      core: 'Learner is designed for short, parent-guided exercises in a selected age group.',
      pro: 'Family is designed for more frequent practice together, with the same parent-controlled age setting.',
      boundary: 'The private pilot offers fixed exercises with parental controls. Open AI chat for children is disabled.',
    },
    et: {
      intro: 'Alustage koos tähtede loendamisest või õppige hindama tõendeid. Vanem valib vanuserühma ja otsustab, kas harjutused on avatud.',
      examples: [
        ['6–9', 'Loenda tähti', 'Joonista öötaevasse kolm tähte. Lisa veel kaks. Mitu tähte on nüüd taevas?'],
        ['10–12', 'Kohanda retsepti', 'Nelja portsjoni jaoks kulub 300 g jahu. Kui palju on vaja kuue jaoks? Leia esmalt ühe portsjoni kogus.'],
        ['13–17', 'Kontrolli tõendeid', 'Võrdle kaht kirjeldust samast sündmusest. Mida autorid väidavad? Leia mõlemast tekstist üks tõend ja üks eeldus.'],
      ],
      core: 'Learner sobib lühikesteks harjutusteks koos vanemaga ühes valitud vanuserühmas.',
      pro: 'Family sobib sagedasemaks ühiseks harjutamiseks. Vanuserühma määrab ka siin vanem.',
      boundary: 'Privaatses piloodis on vanema juhitavad ettevalmistatud harjutused. Avatud AI-vestlus on lastele suletud.',
    },
  },
  office: {
    base: 150,
    en: {
      intro: 'Turn an email thread into a reply, a meeting brief and a follow-up list. Bring the same clarity to spreadsheets, documents and calendars.',
      examples: [
        ['Email', 'Reply with a clear next step', 'Draft a reply to a supplier who needs a revised deadline. Keep the agreed price intact and ask for confirmation by Friday.'],
        ['Sheets', 'Explain a change in spending', 'Compare two months of project expenses. Highlight the three categories that changed most and flag missing entries for review.'],
        ['Calendar', 'Plan a project handover', 'Turn meeting notes into a calendar proposal, a handover document and a list of decisions for the next call.'],
      ],
      core: 'For individual correspondence, document summaries and occasional spreadsheet questions.',
      pro: 'For teams preparing recurring reports, meeting notes and follow-ups across several projects.',
      boundary: 'Connected pilots can prepare text drafts. Mailbox access, calendar updates and automatic file editing are planned.',
    },
    et: {
      intro: 'Koosta kirjavahetusest vastus, koosoleku ülevaade ja järgmised sammud. Korrasta ka tabelid, dokumendid ja kalender.',
      examples: [
        ['E-post', 'Lepi kokku järgmine samm', 'Koosta vastus tarnijale, kes vajab uut tähtaega. Jäta hind muutmata ja palu reedeks kinnitust.'],
        ['Tabelid', 'Selgita kulude muutust', 'Võrdle kahe kuu projektikulusid. Too välja kolm suurima muutusega kategooriat ja märgi puuduvad kirjed.'],
        ['Kalender', 'Kavanda projekti üleandmine', 'Koosta märkmetest kohtumise ajakava, üleandmisdokument ja nimekiri otsustest, mida järgmisel kõnel arutada.'],
      ],
      core: 'Isiklikuks kirjavahetuseks, dokumentide kokkuvõteteks ja üksikuteks tabeliküsimusteks.',
      pro: 'Tiimidele, kes koostavad mitme projekti aruandeid, protokolle ja järelkirju.',
      boundary: 'Ühendatud piloot toetab tekstimustandeid. Postkasti ligipääs, kalendri uuendamine ja failide automaatne muutmine on kavandamisel.',
    },
  },
  finance: {
    base: 100,
    en: {
      intro: 'Follow an invoice from approval to receipt. Plan payroll reviews, tax declarations and annual reporting around clear owner decisions.',
      examples: [
        ['Invoices', 'Follow up on a partial payment', 'Compare the approved invoice with verified receipts. A reminder should cover only the remaining balance and wait if payment data is stale.'],
        ['Reports', 'Prepare for year-end', 'Gather open invoices, payroll records and tax summaries into a checklist. Flag missing documents for the accountant before preparing the annual report.'],
        ['Payments', 'Keep the owner in control', 'Review the beneficiary, amount and reference before any payment. Execution would require explicit owner approval and a connected payment provider.'],
      ],
      core: 'For approved invoice delivery, receipt tracking and overdue reminders on a configured finance server.',
      pro: 'For higher invoice volumes and recurring accounting reviews. Payroll and filing workflows are on the roadmap.',
      boundary: 'The sample invoice is interactive. The private server handles configured billing workflows. Payments and tax submissions are unavailable.',
    },
    et: {
      intro: 'Jälgi arvet kinnitamisest laekumiseni. Planeeri palgaarvestuse kontroll, maksudeklaratsioonid ja aastaaruanded koos omanikuga.',
      examples: [
        ['Arved', 'Arvesta osalise maksega', 'Võrdle kinnitatud arvet kontrollitud laekumistega. Meeldetuletus puudutab ainult tasumata jääki ja ootab vajadusel värskeid makseandmeid.'],
        ['Aruanded', 'Valmistu aasta lõpuks', 'Koonda avatud arved, palgaarvestus ja maksukokkuvõtted kontrollnimekirja. Märgi raamatupidajale enne aastaaruande koostamist puuduvad dokumendid.'],
        ['Maksed', 'Otsuse teeb omanik', 'Kontrolli makse saajat, summat ja viitenumbrit. Makse täitmiseks oleks vaja omaniku selget kinnitust ja ühendatud makseteenust.'],
      ],
      core: 'Kinnitatud arvete saatmiseks, laekumiste jälgimiseks ja meeldetuletusteks seadistatud finantsserveris.',
      pro: 'Suurema arvemahu ja regulaarse raamatupidamiskontrolli jaoks. Palgaarvestus ja deklaratsioonide esitamine on kavandamisel.',
      boundary: 'Näidisarvet saad kohe proovida. Privaatserver toetab seadistatud arveldust. Makseid ei tehta ega deklaratsioone ei esitata.',
    },
  },
  marketing: {
    base: 120,
    en: {
      intro: 'Shape one brief into a coordinated launch across email, search, social media and advertising. Decide what to measure before you publish.',
      examples: [
        ['Campaign', 'Introduce a new product', 'Write an email for existing customers, a short social post and two ad headlines. Keep the offer and dates consistent across channels.'],
        ['SEO', 'Build a search brief', 'Group related customer questions by search intent. Propose a page title, headings and internal links for each topic.'],
        ['Analytics', 'Compare two campaigns', 'Review clicks, sign-ups and spend side by side. Identify where the conversion rate changed and suggest one test for the next campaign.'],
      ],
      core: 'For creators planning newsletters, search content and social posts for one brand.',
      pro: 'For studios iterating on ad variants, multi-channel launches and performance reports.',
      boundary: 'Drafting requires a configured model. Publishing, ad spending and live analytics connections are in development.',
    },
    et: {
      intro: 'Koosta ühest lähteülesandest e-kirjad, otsingusisu, sotsiaalmeediapostitused ja reklaamid. Otsusta juba enne avaldamist, mida mõõta.',
      examples: [
        ['Kampaania', 'Tutvusta uut toodet', 'Koosta püsiklientidele e-kiri, lühike postitus ja kaks reklaamipealkirja. Hoia pakkumine ja kuupäevad kõigis kanalites ühesugused.'],
        ['SEO', 'Koosta otsingusisu kava', 'Rühmita kliendiküsimused otsingu eesmärgi järgi. Paku iga teema jaoks välja pealkiri, alapealkirjad ja siselingid.'],
        ['Analüüs', 'Võrdle kaht kampaaniat', 'Kõrvuta klikke, registreerumisi ja kulusid. Leia, kus muutus konversioonimäär, ja paku järgmiseks kampaaniaks üks katse.'],
      ],
      core: 'Ühe brändi uudiskirjade, otsingusisu ja sotsiaalmeedia kavandamiseks.',
      pro: 'Stuudiotele, kes loovad reklaamiversioone ning haldavad mitme kanali kampaaniaid ja aruandeid.',
      boundary: 'Mustandid vajavad seadistatud mudelit. Avaldamine, reklaamikulude haldus ja reaalajas analüütika on arendamisel.',
    },
  },
  sales: {
    base: 130,
    en: {
      intro: 'Connect customer conversations with orders, stock and delivery planning. Give sales and warehouse teams a shared view of what needs attention.',
      examples: [
        ['Sales', 'Turn an inquiry into a quote', 'Extract product codes, quantities and delivery preferences. Draft a customer reply asking for missing details before pricing the order.'],
        ['Stock', 'Spot a stock shortfall', 'Compare ordered quantities with available inventory and reservations. List items that need replenishment or a substitute.'],
        ['Delivery', 'Respond to a shipping delay', 'Compare the promised date with the carrier update. Propose a revised delivery window and an ERP note for a manager to review.'],
      ],
      core: 'For customer replies, sales proposals and individual order reviews.',
      pro: 'For operations teams coordinating more orders, inventory exceptions and shipment updates.',
      boundary: 'Pilot drafts require a configured model. Live ERP updates, stock reservations and shipment bookings are planned.',
    },
    et: {
      intro: 'Seo kliendivestlused tellimuste, laoseisu ja tarnetega. Anna müügi- ja laotiimile ühine ülevaade sellest, mis vajab tähelepanu.',
      examples: [
        ['Müük', 'Koosta päringust pakkumine', 'Leia tootekoodid, kogused ja tarne-eelistused. Koosta kliendile kiri, mis täpsustab puuduvaid andmeid enne hinna määramist.'],
        ['Ladu', 'Märka kaubapuudust', 'Võrdle tellitud koguseid laoseisu ja broneeringutega. Loetle tooted, mis vajavad täiendamist või asendamist.'],
        ['Tarne', 'Reageeri hilinemisele', 'Võrdle lubatud kuupäeva vedaja teatega. Paku juhile läbivaatamiseks uus tarneaeg ja ERP märkus.'],
      ],
      core: 'Kliendikirjadeks, müügipakkumisteks ja üksikute tellimuste kontrolliks.',
      pro: 'Suurema tellimusmahu, laoseisu erandite ja tarnete muudatuste koordineerimiseks.',
      boundary: 'Piloodi mustandid vajavad seadistatud mudelit. ERP uuendused, kaupade broneerimine ja vedude tellimine on kavandamisel.',
    },
  },
  advanced: {
    base: 40,
    en: {
      intro: 'Break a complex problem into testable questions. Compare explanations, inspect code and turn research into a decision you can defend.',
      examples: [
        ['Reasoning', 'Test a decision', 'Compare two rollout strategies under a fixed budget. List the assumptions behind each estimate and which change would reverse the recommendation.'],
        ['Code', 'Review a proposed change', 'Inspect a function that groups orders by day. Identify time-zone edge cases and propose tests for midnight and daylight saving changes.'],
        ['Research', 'Reconcile conflicting evidence', 'Compare two papers that report different outcomes. Check the samples, methods and definitions before drawing a conclusion.'],
      ],
      core: 'For focused technical questions, debugging plans and structured comparisons.',
      pro: 'For longer research projects with frequent code reviews and multiple rounds of analysis.',
      boundary: 'Model access requires configuration. Code execution and autonomous research tools are in development.',
    },
    et: {
      intro: 'Jaga keeruline probleem kontrollitavateks küsimusteks. Võrdle selgitusi, vaata üle kood ja põhjenda otsuseid uuringute abil.',
      examples: [
        ['Analüüs', 'Kontrolli otsuse aluseid', 'Võrdle kaht juurutusviisi kindla eelarve piires. Loetle hinnangute eeldused ja leia muutus, mis soovituse ümber pööraks.'],
        ['Kood', 'Vaata muudatus üle', 'Kontrolli funktsiooni, mis rühmitab tellimusi päeva järgi. Paku teste kesköö ja suveajale ülemineku jaoks.'],
        ['Uuringud', 'Võrdle vastukäivaid tulemusi', 'Kõrvuta kaht erinevate tulemustega uuringut. Enne järelduste tegemist kontrolli valimeid, meetodeid ja mõisteid.'],
      ],
      core: 'Tehniliste küsimuste, veaotsingu plaanide ja süstemaatiliste võrdluste jaoks.',
      pro: 'Pikemateks uurimisprojektideks, kus on vaja sagedast koodiülevaatust ja korduvat analüüsi.',
      boundary: 'Mudel vajab seadistamist. Koodi käivitamine ja autonoomsed uurimistööriistad on arendamisel.',
    },
  },
  enterprise: {
    base: 500,
    en: {
      intro: 'Design custom agents around your internal processes. Define which systems each agent may access and which decisions stay with your team.',
      examples: [
        ['Agents', 'Scope an autonomous agent', 'Map how a support request should be classified, routed and escalated. Set the confidence threshold at which a person takes over.'],
        ['Integrations', 'Connect two systems', 'Map fields between the CRM and ERP. Define read and write permissions, retry rules and the owner of each exception.'],
        ['Automation', 'Plan a controlled rollout', 'Start with a single business process. Agree on review points, audit requirements and criteria for expanding access to more teams.'],
      ],
      core: 'For a first department pilot with a defined process, usage budget and approval flow.',
      pro: 'For higher-volume teams planning custom integrations, private models and cross-department workflows.',
      boundary: 'Deployments require scoping and setup. Autonomous actions and third-party integrations are agreed separately.',
    },
    et: {
      intro: 'Kujunda agendid oma ettevõtte protsesside järgi. Määra iga agendi ligipääs süsteemidele ja otsused, mis jäävad meeskonnale.',
      examples: [
        ['Agendid', 'Määra agendi ülesanne', 'Kirjelda, kuidas tugipäringut liigitada ja edasi suunata. Lepi kokku, millal võtab töö üle inimene.'],
        ['Liidesed', 'Ühenda kaks süsteemi', 'Seosta CRM-i ja ERP väljad. Määra lugemis- ja kirjutamisõigused, korduskatsete reeglid ja erandite eest vastutajad.'],
        ['Automaatika', 'Kavanda juurutus', 'Alusta ühest äriprotsessist. Määra kontrollikohad, auditi nõuded ja tingimused ligipääsu laiendamiseks teistele tiimidele.'],
      ],
      core: 'Ühe osakonna piloodiks, kus on kokku lepitud tööprotsess, kasutusmaht ja kinnituste kord.',
      pro: 'Suurema mahuga tiimidele, kes kavandavad eriliideseid, privaatseid mudeleid ja osakondadevahelist koostööd.',
      boundary: 'Juurutamine vajab kaardistamist ja seadistamist. Autonoomsete tegevuste ja välisliideste ulatus lepitakse kokku eraldi.',
    },
  },
};

export const tiers = ['core', 'pro'] as const;

export function monthlyPrice(cents:number | null | undefined, et:boolean) {
  if (cents == null) return et ? 'Küsi hinda' : 'On request';
  const amount = new Intl.NumberFormat(et ? 'et-EE' : 'en-IE', {style:'currency',currency:'EUR'}).format(cents / 100);
  return amount + (et ? ' / kuu' : ' / mo');
}

export function offer(id: AgentId, tier: Plan['tier'], plans: Plan[], et: boolean) {
  const plan = plans.find(p => p.product === id && p.tier === tier);
  const limit = plan?.monthly_tasks ?? packages[id].base * (tier === 'pro' ? 4 : 1);
  const price = monthlyPrice(plan?.monthly_cents, et);
  return {
    price,
    allowance: limit + (et ? ' ülesannet kuus' : ' tasks / month'),
    description: packages[id][et ? 'et' : 'en'][tier],
    proposed: !plan || id === 'kids',
  };
}
