# AI SERVER 001 · paigaldus ja vastuvõtt

## Enne ostu

Säilita i7-9700K ja MSI Z390-A PRO. Kontrolli enne ostu olemasolevat BIOS-i, mälupaigutust ning NVMe- ja SATA-ketaste ühendusi. Korpuse, toiteploki, mälumoodulite ja kettapesade füüsiline kontroll on tegemata.

[MSI spetsifikatsioon](https://www.msi.com/Motherboard/Z390-A-PRO/Specification) loetleb neli DDR4 pesa, kuni 128 GB mälu ja ühe M-võtmega M.2 salvestuspesa. [MSI tugi ja ühilduvus](https://www.msi.com/Motherboard/Z390-A-PRO/support) võimaldab kontrollida BIOS-i ning konkreetset mälukomplekti.

| Etapp | Ostueelne tingimus | Planeerimise piir, € |
|---|---|---:|
| 1. Sõltumatu varukoopia ja UPS | Mõõda kogu serveri koormus. Vali UPS pideva väljundvõimsuse ja turvalise seiskamise aja järgi. Taasta proovikoopia. | 350 |
| 2. 64 GB DDR4 | Kontrolli 2 × 32 GB komplekti tuge BIOS-i ja emaplaadi mäluloendi järgi. Jäta kaks pesa vabaks. Hiljem kontrolli nelja mooduli koos töötamist. | 170 |
| 3. 4 TB SSD | Kontrolli praeguse NVMe asukohta. Kui M.2 on hõivatud, vali vaba SATA ühendus või planeeri vahetus pärast taastamistesti. | 330 |
| 4. Toide ja jahutus | Kontrolli kaardi täpset mudelit, mõõte koos kaablitega, toestust, õhuvoolu ja pistikuid. Vajadusel kvaliteetne 1000 W toiteplokk. Kasuta ainult uue ploki originaalkaableid. | 250 |
| 5. RTX 3090 24 GB | Proovi enne ostu kogu VRAM-i veatesti, kestvat mudelikoormust ja temperatuure tootja piirides. Katkesta vigade, ülekuumenemise või ebastabiilsuse korral. | 900 |
| **Kokku** | **Kõva ülempiir koos transpordi ja lisatarvikutega** | **2000** |

Need on eelarve jaotusettepanekud. Turuhindu ega konkreetsete toodete sobivust pole kinnitatud. Kui kogusumma ületab piiri, lükka mittekriitiline etapp edasi. Järgmine investeering on mõõdetud vajaduse ja tulu alusel eraldi server.

## Migreerimine ja varundus

1. Kaardista olemasolev n8n-i andmebaas, töövood, mandaadid, krüpteerimisvõti, failid, keskkond ja täpsed versioonid. Ära eelda, et n8n ise kasutab MariaDB-d. Pane kirja MariaDB skeemid, kasutajad ja õigused. Tee eraldi süsteemipilt.
2. Peata muudatuste vastuvõtt kokkulepitud hooldusaknas. Tee n8n-i täielik koopia koos selle tegeliku andmebaasi ja võtmega ning MariaDB kooskõlaline eksport koos protseduuride, sündmuste ja päästikutega. Hoia neid krüpteeritud kettal. Kontrolli taastamist eraldi võrgus, kus väljuvad kirjad, ajastused ja maksed on keelatud. Võrdle ridu, arvesummasid ja töövooge. **Ära asenda operatsioonisüsteemi enne kontrollitud taastamist ja teises füüsilises asukohas asuvat koopiat.**
3. Uues keskkonnas tee igapäevane värske eksport failidesse `$PROTOTYPE_EXPORT/mariadb.sql` ja `$PROTOTYPE_EXPORT/n8n.tar`. Kaasa eraldi vajalikud võtmed ja konfiguratsioon samasse kaitstud kausta. Käivita pärast eksporti kataloogis `ai-server/` käsk `bash backup.sh` iga päev näiteks systemd taimerist. Sea RESTIC_REPOSITORY teise asukoha hoidlale ja RESTIC_PASSWORD_FILE eraldi kaitstud failile. Initsialiseeri hoidla enne esimest käivitust. Skript lisab AI AGENTi PostgreSQL-i ekspordi ja saladused ning kontrollib hoidlat. Ta ei tee prototüübi eksporti ega paigalda ise taimerit. Valva ekspordi vanust ja teavita ebaõnnestumisest. Hoia ka taastamisparooli eraldiseisvalt.
4. Iga kuu taasta eraldi proovikeskkonda. Loo esmalt rollid, taasta dump käsuga pg_restore ja võrdle kontrolle. Ära käivita saatjat enne saatmisajaloo ja värskete laekumiste võrdlust. [Resticu kontrollid](https://restic.readthedocs.io/en/stable/045_working_with_repos.html).

## Sihtmasin

- Ubuntu Server 24.04 LTS krüpteeritud kettaga. Turvauuendused, eraldi administraatorid, ainult SSH võtmed, teise teguriga haldus ja vaikimisi suletud tulemüür. Kontrolli uut haldusühendust enne eelmise sulgemist. Ära avalda PostgreSQL-i, MariaDB, Redis-e, mudeli, Grafana ega n8n-i porte. [Docker ja avaldatud pordid](https://docs.docker.com/engine/network/port-publishing/).
- Git, NVIDIA draiver, CUDA, [Docker Engine ning Compose](https://docs.docker.com/engine/install/ubuntu/) ja [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html). Kontrolli hostis nvidia-smi väljundit ja GPU nähtavust konteineris. Kasuta usaldatud, testitud ning räsi järgi kinnitatud konteineripilte. Praegused muutuvad pildisildid on mõeldud piloodile.
- Käivita [baasteenus](README.md). Enne kliendiliiklust seadista päris domeen ja TLS, 2FA, organisatsioonide õiguste ülevaatus, logide säilitus ning anonüümne väline tervisekontroll. Käivituvatele teenustele on määratud taaskäivituspoliitika. Ebatervete protsesside avastamine, taastamisharjutus ja välised häired tuleb seadistada sihtmasinas.
- Auditis on ettevõte, kasutaja, arvenumber, sündmus ja aeg. Piira ligipääsu, väldi saladusi ja kirjade sisu logides. Ära kasuta kliendiandmeid treenimiseks ilma õigusliku aluse ja kokkuleppeta. Treeningukeskkonnale ei anta tootmisbaasi ega varukoopiate ligipääsu.

## Mudelid

Üks GPU-taust korraga. Puuduv mudel ei peata arvetöövoogu. Vali ainult oma sisevõrgu teenus. Muuda `.env` väärtused ja käivita vastav profiil käsuga `docker compose --profile gpu --profile lab up -d`, asendades vajadusel gpu sobiva nimega. Teenused kasutavad OpenAI-ühilduvat API-t.

| Profiil | MODEL_URL | MODEL_NAME ja failid |
|---|---|---|
| gpu | http://ollama:11434/v1 | Kontrollitud mudeli täpne nimi. Laadi see käsuga `docker compose exec ollama ollama pull MUDEL`, talleta mudeli ID ja litsents. |
| llama | http://llama:8080/v1 | invo, kontrollitud fail data/models/model.gguf |
| vllm | http://vllm:8000/v1 | invo, täielik lokaalne mudel data/models/hf/ |

- Nullist treenimine käib käsuga `python train/tiny.py`. Vajab PyTorchi. Lähteandmed on sünteetilised. Skript jätab osa tekstist valideerimiseks. Test kinnitab tehnilist teostatavust, mudel ei sobi klienditööks.
- Eraldi virtuaalkeskkonnas paigalda ühilduv CUDA PyTorch ning `pip install -r train/requirements.txt`. Käivita `python train/adapt.py MUDELI_ID 40_KOHALINE_COMMIT_SHA`. Lisa 4-bitise QLoRA jaoks `--qlora`. Alusta väikesest mudelist, kontrolli valideerimiskvaliteeti, VRAM-i ja litsentsi, seejärel proovi 3B ja 7–8B mudelit. Kohandusskript on katse, enne tootmist vajab see sõltumatut hindamisandmestikku.
- Hoia kood, sünteetilised andmed ja seaded Gitis. Salvesta iga jooksu manifest, lähtekoodi commit, sõltuvuste täpsed versioonid, MLflow ajalugu, mudel ja andmestiku räsi versioonitud privaatsesse artefaktihoidlasse. `runs/` ja `data/` jäävad Gitist välja. Kontrolli enne teenindamist räsi ja säilita tagasipööratav eelmine versioon.

## Mõõtmised

`docker compose --profile monitor up -d` käivitab Prometheuse, node_exporteri, Grafana (localhost:3001) ja Uptime Kuma (localhost:3002). NVIDIA exporter käivitub profiiliga gpu. Sea Kuma esimesel käivitusel administraator ja 2FA. Lisa jälgimiseks http://api:8000/health ja eraldi asukohast HTTPS. Väljalülitatud profiilide sihtmärgid kuvatakse Prometheuses maas olevana.

Grafanas on AI AGENTi andmeallikas. Jälgi päringuid `invo_active`, `invo_queue`, `sum(rate(invo_tokens_total[1m]))`, `histogram_quantile(0.95,sum by(le)(rate(invo_seconds_bucket[5m])))` ning vigade osakaalu `sum(rate(invo_requests_total{status=~"[45].."}[5m])) / sum(rate(invo_requests_total[5m]))`. Aktiivsus loeb viie minuti eri API-kasutajaid. Tokenid kajastavad laborit. Jälgi serveri CPU-d, RAM-i ja andurite temperatuure node_exporterist, GPU kasutust, VRAM-i, temperatuuri ja võimsust NVIDIA exporterist. Kogu masina elektritarve vajab UPS-i või mõõturit.

Loo eraldi katsekeskkonnas lab-võti faili secrets/lab_key. Vali katses piisav RPM, et ühe võtme limiit tulemust ei moonutaks. Käivita mudel ja agent, seejärel `bash bench.sh`. k6 proovib 1, 2, 5, 10 ja 20 samaaegset kasutajat. Iga astme koormus on vestlus, sünteetilise teksti kokkuvõte ja kahe mudelikutsega agent. Veal test peatub. Salvesta mudeli versioon, kontekst, p50/p95, vead, järjekorra pikkus, VRAM, tokenid/s ja seinast mõõdetud võimsus. Vali lubatud klientide arv alles pärast korduskatseid ja kokkulepitud teenustaseme kontrolli. Sellele serverile pole veel kliendilimiiti määratud.

## Toodete piirid ja kasv

| Toode | Lubatav tööriist ja mudeli roll | Väljalaske tingimus |
|---|---|---|
| AI Finance | Arveassistent, piiratud teksti valik | Summad täisarvudes, makse algatamine puudub. Tulevane makseteenus vajab omaniku kinnitust ja makselahendust. |
| AI Office | Dokumendikokkuvõtted | Organisatsiooni dokumendiõigus ja eraldatud indeks |
| AI Kids | Eraldi eakohane mudel | Vaikimisi suletud kuni vanusekontrolli, eestkostja õiguste ja sõltumatu sisukontrolli valmimiseni |
| AI Advanced | Mitmeetapilised katsed | Isoleeritud tööriistad, aja- ja ressursipiirid |
| AI Sales & Logistics | Päringud tellimuste kohta | Ainult oma ettevõtte lugemisõigus, muudatused kinnitusega |
| AI Marketing | Tekstimustandid | Eraldi brändiandmed ja avaldamise kinnitus |

Praegu on ainult Finance'i piloot ja sünteetiline labor. Ülejäänud tooted on kavandatud. Lisa uued mudeliserverid privaatse ruuteri taha, hoia sama API lepingut ning eralda treening teenindamisest. Töötlust saab jagada PostgreSQL-i lukustusega mitme töötaja vahel. Automaatne skaleerimine, eraldi tootemudelid ja mitme masina turvaline võrk vajavad edasist ehitust.
