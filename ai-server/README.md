# AI SERVER 001 · AI FINANCE AGENT

AI AGENTi näidisarve töötab brauseris aadressidel `/agents/finance/invoices` ja `/et/agents/finance/invoices`. Endine aadress jääb alles. Ühendatud töölaual näeb aktiivse finantspaketi omanik oma ettevõtte arvejääke. Arvete saatmise, laekumiste ja peatamise õigused jäävad eraldi teenusevõtmetele.

Siinne eraldi käivitatav piloot võtab arveldustarkvaralt vastu kinnitatud PDF-i, saadab selle määratud ajal ning võrdleb tasumata jääki usaldatud laekumisallikaga. Ta ei koosta maksuarvestust, ei tee ülekandeid ega saada e-arveid operaatorile. Kasutaja enda n8n ja MariaDB jäävad olemasolevasse keskkonda. Nende andmed ja ühendus puuduvad sellest repost.

## Kohalik proov

Ubuntu Server 24.04 LTS, Docker Engine ja Compose koos GPU-toega profiilide süntaksiga. Käivita käsud kataloogis `ai-server/`. Kõik alltoodud käivitused on privaatses katsekeskkonnas. [Riistvara ja käitamine](OPERATIONS.md).

```bash
bash init-secrets.sh
cp -n .env.example .env
docker compose --profile '*' config --quiet
docker compose up -d --build
docker compose ps
docker compose exec -T api python -c "import httpx; print(httpx.get('http://localhost:8000/health').json())"
```

Skript teeb uued juhuslikud saladused ainult puuduvatele failidele. Kataloog `secrets/` jääb režiimi 0700. Compose seob failid lugemiseks eraldi konteineritele, mille kasutajatunnused erinevad. Kaitse kausta, ära kopeeri seda veebiprojekti ega logidesse. Tootmises kasuta saladuste hoidlat, piiratud teenusekontosid ja võtmete vahetust. PostgreSQL loob pgvectori ja piiratud rolli ainult tühja andmeköite esmakäivitusel. Alglaadimisfailide muutmine ei uuenda olemasolevat andmebaasi.

Caddy kuulab ainult aadressil `https://localhost:8443`. Kasuta administraatori kaudu kontrollitud kohalikku juursertifikaati. Näiteks kopeeri selle avalik osa käsuga `docker compose cp proxy:/data/caddy/pki/authorities/local/root.crt data-root.crt` ja anna kliendile `--cacert data-root.crt`. Saladusi ja privaatvõtmeid ei ekspordita. Caddy lubab ainult /health ja /v1/* päringuid. Sisevõrgus kasutab n8n sama API-t privaatse autentitud ühenduse kaudu. Piira ligipääs konkreetse töövooga.

## Kasutajad ja API võtmed

Kasuta iga organisatsiooni täpset nime. Esimene väljastamine loob ettevõtte. Võtmed kuvatakse ühe korra, andmebaasis hoitakse räsi. Tee seda privaatses terminalis. Sama ettevõtte eri töövoogudele anna erinev võti.

```bash
docker compose run --rm -T api python db.py issue --company "Näidis OÜ" --actor invoices --scope billing
docker compose run --rm -T api python db.py issue --company "Näidis OÜ" --actor reports --scope read
docker compose run --rm -T api python db.py issue --company "Näidis OÜ" --actor bank --scope receipts >secrets/receipts_key
chmod 444 secrets/receipts_key
```

`revoke` samade parameetritega sulgeb selle kasutaja kõik sama rolliga võtmed. `billing` kinnitab, peatab ja loeb, `read` loeb, `receipts` loeb avatud arvenumbreid ja edastab laekumisi, `lab` käivitab ainult sünteetilisi katseid. Vaikimisi on piir 120 päringut võtme kohta minutis. Kasutaja autentimine ja 2FA peavad enne kliendijuurdepääsu toimima eraldi identiteediteenuses. Masinvõti ei ole veebikasutaja konto.

## Arve saatmise töövoog

Kõigil päringutel on `Authorization: Bearer <võti>`. JSON-väljade nimed on allpool. Summad on euro sentides täisarvudena. Ajatempel peab sisaldama ajavööndit. Näide kasutab tulevast kuupäeva. Asenda väärtused kontrollitud katseandmetega.

```http
POST /v1/invoices
Content-Type: application/json

{"number":"INV-1048","recipient":"demo@example.org","total_cents":124000,"send_at":"2030-03-01T09:00:00+02:00","due":"2030-03-15","approved":true,"pdf_base64":"<kinnitatud PDF-i base64>"}
```

n8n-is loe kinnitatud arve ja PDF ühest allikast. Kontrolli enne POST-i, et summa, saaja, number ja tähtaeg vastavad PDF-ile. API kontrollib PDF-i tunnuseid ja kuni 4 miljonit base64 märki. Sisuline kontroll ja pahavarakontroll kuuluvad sisendadapterile. Ära salvesta töövoo täitmislogidesse kliendiandmeid. Organisatsiooni piires peab number olema kordumatu. Kordus tagastab 409. Kontrolli seisu päringuga `GET /v1/invoices/INV-1048`. Vaidluse või paranduse korral kasuta `PUT /v1/invoices/INV-1048/pause`, jätkamiseks lisa `?paused=false`.

### Laekumiste kaks ühendusviisi

1. n8n või teenusepakkuja edastab värske kinnitatud koondseisu. Kasuta `GET /v1/open?after=` ja järgmise lehe jaoks viimast arvenumbrit. Iga leht sisaldab kuni 100 numbrit. Saada ka kinnitatud nullseis. Kui allikas pole kättesaadav, ära leiuta nullseisu ega uut kontrolliaega.

```http
PUT /v1/invoices/INV-1048/receipts
Content-Type: application/json

{"received_cents":40000,"as_of":"2030-03-16T08:59:00+02:00"}
```

2. Profiil `receipts` küsib iga viie minuti järel ühe ettevõtte HTTPS-adapterilt `GET {ACCOUNTING_URL}/invoices/INV-1048/receipts`. Kasuta eraldi teenusevõtit failis `secrets/accounting_key` ja sama ettevõtte võtit failis `secrets/receipts_key`. Failid peavad olema loetavad vastavas konteineris. Käivita `docker compose --profile receipts up -d sync`. Iga ettevõtte jaoks on vaja oma adapterit ja võtmeid. Enne sidumist kontrolli mõlema poole ettevõtet.

```json
{"number":"INV-1048","currency":"EUR","complete":true,"received_cents":40000,"as_of":"2030-03-16T08:59:00+02:00"}
```

Koondsumma tähendab kõiki kinnitatud laekumisi selle arve kohta. Korduval esitamisel on jääk ikka 840 €. Tulevikuaeg, ülemakse, aegunud või vähenev seis vajab kontrolli. Tagasimakse, vaidluse, ebaselge vaste või valuutaerinevuse korral peata arve. Impordi maksed ainult kontrollitud vastenduse järel. Otseühendus pangaga vajab eraldi teenusepakkujat ja testimist.

### Saatmise avamine

Vaikimisi ei käivitu saatja. Katseta eraldi baasis lubatud testpostkastiga ja testi SMTP teenusepakkuja liivakastis. Enne reaalset käivitust vaata üle kõik ootel arved, saatja domeen ja volitused. Seadista `.env` failis MAIL_FROM, SMTP_HOST, SMTP_USER ning MAIL_MODE=live. Failis `secrets/smtp_password` on ainult teenuse parool. SMTP kasutab TLS-i pordil 465. Käsk `docker compose --profile send up -d mail` lubab **kõikide selles baasis olevate ettevõtete** saatmise ühiselt aadressilt. Hoia piloodis iga erineva saatjadomeeniga klient eraldi paigalduses. Peatamine käib käsuga `docker compose stop mail`.

- Teenus vaatab järjekorda iga 20 sekundi järel. Täielikult tasutud ja peatatud arveid ei saadeta. Järelkirjad eeldavad saadetud algarvet ning kuni 15 minuti vanust kontrollitud seisu. Vahepeal laekunud makse võib jõuda järgmisse sünkroniseerimisse.
- Eesti aja järgi saadetakse esimene meeldetuletus päev pärast tähtaega, teine seitsmendal päeval. Kirjade vahe on vähemalt 24 tundi. Katkestuse järel valitakse viimane asjakohane etapp. Mudel võib valida kahe lubatud lause vahel. Kui mudel puudub, kasutatakse malli.
- `accepted` tähendab SMTP vastuvõttu. Tagasipõrkeid tuleb kontrollida teenusepakkuja juures. `review` või pikalt `claimed` seisus saadetise puhul võrdle Message-ID väärtust SMTP logiga ja kontrolli laekumist. Automaatset kordussaatmist ei toimu. Lahenda kinnijäänud kirjad operaatori kontrolliga enne järjekorra taastamist.

## Testid

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements-test.txt
# TEST_DATABASE_URL viitab eraldi PostgreSQL 17 testibaasile
python -m pytest -q
pip install playwright
python -m playwright install chromium
# Veebileht peab töötama kohalikus pordis 3000 või määra PREVIEW_URL
python playwright_check.py
```

Testid kasutavad ajutisi andmebaasiskeeme, Redisemulaatorit, katseliidest ja mälus kogutud e-kirju. [Käitamine, treening, koormustestid ja väljalaske tingimused](OPERATIONS.md).
