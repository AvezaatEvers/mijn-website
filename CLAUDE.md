# Werkafspraken voor deze repository

Website van Avezaat & Evers (statische HTML, gehost op Netlify).

## Altijd via de conceptversie werken

- Elke publicatie naar `main` kost op Netlify 15 credits (gratis plan: 300 per maand). Branch deploys kosten 0 credits.
- **Commit en push wijzigingen daarom altijd naar de branch `concept`**, nooit rechtstreeks naar `main`.
- Conceptversie: https://concept--preeminent-baklava-40debb.netlify.app
- Live site: https://avezaatenevers.nl (gekoppeld domein; www verwijst door naar zonder www). Ook bereikbaar via preeminent-baklava-40debb.netlify.app
- Pas als de gebruiker expliciet "zet live" (of iets gelijkwaardigs) zegt: `concept` mergen naar `main` en pushen. Bundel wijzigingen; zet niet na elke kleine aanpassing live.
- Na het live zetten `concept` weer gelijk houden met `main`.

## Overig

- Na wijzigingen aan `assets/style.css` of `assets/*.js`: het versienummer (`?v=N`) in alle HTML-bestanden ophogen, anders tonen browsers de oude opmaak.
- De site is sinds 27 oktober 2026 live en open. Alleen `/intern/`, `/voorstel(.html)` en `/handtekening(.html)` zijn afgeschermd (ook zonder .html, want Netlify serveert die adressen ook) via `netlify/edge-functions/intern.js`.

- Pushmeldingen: `url` in het bericht is de pagina die opent bij een klik. `intern/sw.js` bewaart dat doel ook in de cache `ae-melding`, en `intern/app.js` gaat er bij het starten alsnog heen (een webapp die dicht was, start op iPhone altijd op de beginpagina).

## Website-pagina in het dashboard (/intern/website.html)

- Aanpassingen: de commits van de afgelopen maand uit GitHub, met het label Live (op `main`) of Concept (op `concept`, nog niet op `main`). Klik = korte samenvatting in gewone taal, gemaakt door Gemini (`GEMINI_API_KEY`) en per commit bewaard in Blobs (`website-samenvatting/<sha>`); zonder Gemini alleen de onderdelen die veranderen. **Schrijf commitberichten kort en begrijpelijk in het Nederlands: ze staan letterlijk in het dashboard.**
- Schermafbeeldingen: na elke push naar `concept` maakt GitHub Actions (`.github/workflows/website-beelden.yml`, `scripts/beelden/maak.mjs`) per commit schermafbeeldingen van oud en nieuw (computer 1280 breed, telefoon 390 breed) van de pagina's die er anders uit kunnen zien (hooguit 5; dashboardpagina's met voorbeeldgegevens uit `scripts/beelden/server.mjs`). Alleen wat echt verschilt, gaat via `/api/website-beelden` (`netlify/functions/website-beelden.mjs`; de workflow stuurt een door GitHub ondertekend OIDC-bewijs mee dat de functie controleert, dus geen gedeelde sleutel nodig; `WEBSITE_BEELD_SLEUTEL` in Netlify werkt als reserve) naar Blobs (`website-beelden`, `website-beeld/<sha>/…`, laatste 150 commits). Op de Website-pagina: miniatuur in de lijst en in het detail een vergelijking oud/nieuw met schuifje. Opnieuw doen: workflow handmatig starten met de commit.
- Reviews: een aanpassing op review zetten voor de ander; die accepteert of stuurt een notitie ter verbetering. Pushmelding (soort `review`) met een link naar de aanpassing (`#w-<sha>`). Opslag: `website-reviews`.
- Bereikbaarheid: `netlify/functions/website-check.mjs` haalt elke 10 minuten (alleen live) `/` en `/contact` op; een storing en het herstel komen als pushmelding (soort `storing`). Mislukte deploys (live en concept) legt `deploy-failed.mjs` vast. Opslag: `website-status`.
- Code: `netlify/website.js` (logica) en `netlify/functions/website.mjs` (/intern/api/website/*). GitHub-lijst 3 minuten bewaard (`website-wijzigingen`); optioneel `GITHUB_TOKEN` voor een hogere limiet.

## Zoekmachines (IndexNow)

- Na elke geslaagde productiedeploy meldt `netlify/functions/deploy-succeeded.mjs` de gewijzigde pagina's bij Bing via IndexNow. Sleutelbestand: `/f42ea39f717d4a22b4a55ec378b1aa2e.txt` (niet verwijderen).
- Welke pagina's gewijzigd zijn, komt uit `<lastmod>` in `sitemap.xml`. **Werk bij elke wijziging aan een openbare pagina de `lastmod` van die pagina bij** (datum van vandaag), en voeg nieuwe pagina's toe aan de sitemap.

## Kennismakingen (eigen planner, vervangt Cal.com)

- Klanten boeken op /contact#plannen (`assets/planner.js`); verzetten en annuleren via /afspraak met een beveiligde link uit de mail. Regels: 20 minuten, tot 2 weken vooruit (instelbaar in het dashboard, 1 tot 8 weken), minstens 24 uur van tevoren (instelbaar in het dashboard: 2, 4, 8, 12, 24, 36, 48 of 72 uur, `instellingen.minUren`), de afspraak gaat naar wie er vrij is (constanten in `netlify/functions/lib/planner.js`).
- Koen en Daan zetten hun beschikbaarheid in het dashboard: /intern/beschikbaarheid.html (menu: Kennismakingen; op mobiel tabbladen #afspraken, #tijden, #koppelingen). Daar ook de lijst met afspraken (verzetten en annuleren namens ons, de klant krijgt een mail) en het koppelen van Google Agenda. Verzetten door ons mag op elk toekomstig moment, ook buiten de vaste tijden en binnen 24 uur; alleen een andere kennismaking van dezelfde persoon blokkeert, iets in de Apple Agenda geeft een waarschuwing (`verzetDoorOns` in `lib/planner.js`). Met het plusje bij Afspraken plannen we zelf een kennismaking in (na een telefoontje), met dezelfde regels (`planDoorOns`); e-mail is optioneel, zonder e-mail of met het vinkje uit krijgt de klant niets (ook geen herinnering, `stil`). Zonder e-mail wordt de lead op telefoonnummer gekoppeld. In hetzelfde formulier: een persoonlijke boekingslink (`/contact?naam=…&email=…&telefoon=…&bedrijf=…#plannen`, `assets/planner.js` vult het formulier in) kopiëren of via WhatsApp sturen. Na afloop zetten we per kennismaking "Gesprek gehad" of "Niet gekomen" (`zetUitkomst`, `naUitkomst`; komt op de klantkaart en in de teller "Doorgegaan").
- Bezette tijden komen uit Apple Agenda én Google Agenda samen (`lib/bezet.js`). De planner op de site wacht daar niet op: hij toont de laatst bekende bezette tijden (tot 6 uur oud) en ververst ze op de achtergrond als ze ouder zijn dan 5 minuten (`bezetSnel`, via `context.waitUntil`); bij boeken wordt altijd opnieuw gekeken. Google: de primaire agenda van wie zijn eigen account koppelde (gelezen met de bestaande toestemming calendar.events, 5 minuten bewaard in `planner-bezet-google`); items op "Beschikbaar", afgeslagen uitnodigingen en de kennismakingen van de planner zelf tellen niet mee.
- Nederlandse feestdagen gaan automatisch dicht (Nieuwjaarsdag, Pasen, Koningsdag, Hemelvaart, Pinksteren, Kerst; Bevrijdingsdag alleen in lustrumjaren), uit te zetten onder Dichte dagen (`instellingen.feestdagen`, `feestdagen()` in `lib/planner.js`).
- De bedankpagina na een boeking heeft "In mijn agenda" met Google, Outlook en Apple/.ics; `/agenda.ics` (edge function `agenda.js`) gebruikt dezelfde UID als de mailbijlage, dus geen dubbel agenda-item.
- Server: `netlify/functions/planner.mjs` (openbaar, /api/planner/*) en `planner-intern.mjs` (dashboard, /intern/api/planner/*). Na boeken/verzetten/annuleren doet `lib/planner-acties.js` alles: Google-agenda-item met Meet-link (`lib/google.js`), lead en afspraak in het dashboard, mail met agenda-bijlage (sjablonen `afspraak*` in `lib/mails.js`), pushmelding en logboek.
- Google: in Netlify `GOOGLE_CLIENT_ID` en `GOOGLE_CLIENT_SECRET` (OAuth-client in Google Cloud, redirect-URI https://avezaatenevers.nl/intern/api/planner/google/terug). Elk koppelt zijn eigen Google-account in het dashboard (of één account voor allebei: wie niet gekoppeld is, gebruikt het account van de ander); de refresh tokens staan in Blobs (`planner-google`). De Meet wordt via de Meet-API aangemaakt met toegang **Open** (iedereen met de link kan direct meedoen, ook zonder Google-account); daarvoor moet in Google Cloud ook de **Google Meet REST API** aanstaan. Lukt dat niet, dan een gewone Meet via de agenda en staat er "Meet niet open" in het logboek. Lukt Google niet, dan gaat de boeking door en meldt de mail dat de link volgt.
- Apple Agenda (iCloud, CalDAV): elk koppelt in het dashboard zijn Apple ID met een app-specifiek wachtwoord (versleuteld in Blobs, `planner-apple`) en kiest welke agenda's meetellen. `lib/apple.js` leest de bezette tijden (ook herhalingen en hele dagen; afspraken op "vrij" en geannuleerde tellen niet) en bewaart ze 5 minuten in `planner-bezet`; bij boeken wordt opnieuw gekeken als dat meer dan een minuut oud is. Lukt iCloud niet, dan gelden de laatst bekende tijden (tot 24 uur). Afhankelijkheid: `ical.js`.
- `netlify/functions/afspraak-herinnering.mjs` draait elke 10 minuten (alleen live) en stuurt ongeveer 2 uur voor de kennismaking een herinnering (alleen "ander moment kiezen", geen annuleerlink), behalve als er minder dan 3 uur tussen boeken en de afspraak zit.
- `netlify/functions/push-agenda.mjs`: elke maandag om 9:00 (alleen live) een pushmelding per persoon om de beschikbaarheid te controleren, met vrije momenten en kennismakingen van die week (meldingssoort `agenda`, aan/uit onder Meldingen).
- `netlify/functions/cal-webhook.mjs` is alleen nog voor afspraken die nog via Cal.com zijn geboekt; kan weg zodra die voorbij zijn.

## Welkomstmail, welkomstpagina en startformulieren

- Bij de welkomstmail (klantpagina) kiezen we eerst de startsituatie van de klant (`k.startsituatie`): `moneymonk`, `zelf` (ander boekhoudprogramma), `handmatig` (geen boekhoudprogramma), `overstap` of `starter`. Labels en mailteksten: `WELKOM_SITUATIES` in `netlify/functions/lib/mails.js`. Zonder keuze gaat de welkomstmail niet weg.
- `/welkom.html?naam=…&boekhouder=…&situatie=…` toont per situatie andere stappen (`data-voor` in de html). Zonder situatie: de algemene versie.
- Startformulieren (invulbare pdf) per situatie: `downloads/startformulier-<situatie>.pdf`, plus `downloads/startformulier.pdf` (algemeen). Het juiste formulier gaat automatisch als bijlage mee met de welkomstmail; daarvoor staan ze als base64 in `netlify/startformulieren.js` (de interne API draait als edge function en kan geen bestanden lezen). **Na een wijziging aan de formulieren: `python3 scripts/maak-startformulier.py`** (maakt de pdf's én `netlify/startformulieren.js`).

## Contactgegevens

- Telefoon en WhatsApp: 085 060 4363 (links `tel:+31850604363` en `wa.me/31850604363`).

## Linear

- Projectbeheer staat in Linear (team AVE). Klantwerk blijft in het interne dashboard, niet in Linear.
- Hoort een wijziging bij een issue, zet het nummer in de commit, bijvoorbeeld `Fixes AVE-26`. GitHub koppelt de commit dan aan het issue.

## Kennisbank uit het dashboard (zonder deploy)

- Koen en Daan schrijven en publiceren artikelen op /intern/kennisbank.html (menu: Maken › Kennisbank). Publiceren kost geen Netlify-credits: er is geen deploy nodig.
- Opslag in Blobs (store `intern`): `kennisbank/lijst` (korte lijst), `kennisbank/artikel/<id>` (concept, met de gepubliceerde versie in `.live`) en `kennisbank/foto/<id>-800|1600` (webp, in de browser verkleind).
- Gedeelde logica (opmaak van blokken, SEO-controle, JSON-LD, kaart voor het overzicht) staat in `assets/kennisbank-kern.js`; de editor laadt hetzelfde bestand. Paginasjabloon: `assets/sjablonen/kennisbank-artikel.html` (header en footer gelijk houden met de andere pagina's; versienummers ophogen zoals overal).
- Openbaar: de edge function `netlify/edge-functions/kennisbank-site.js` toont een artikel op `/kennisbank/<slug>` als het in het dashboard is gepubliceerd; anders gaat het verzoek gewoon door naar de vaste pagina. Hij zet gepubliceerde artikelen ook bovenaan het kennisbankoverzicht en in `sitemap.xml`. Oude webadressen sturen met een 301 door. Pagina's staan 60 seconden in het CDN. Foto's: `netlify/functions/kennisbank.mjs` (`/media/kennisbank/*`).
- Bij publiceren meldt het dashboard het artikel bij Bing (IndexNow), alleen vanaf het live domein.
- Sjabloon en de lijst met vaste artikelen zitten ingebouwd in `netlify/kennisbank-vast.js` (de functies halen niets via de eigen site op: op de conceptversie zit een Netlify-login voor). **Draai `node scripts/build-kennisbank.js` na elke wijziging aan het sjabloon, aan `kennisbank/index.html`, aan een vast artikel of aan een versienummer (`?v=`).** Het script vult ook leestijd en datum op de kaarten in (uit `dateModified` en "N minuten lezen" van het artikel) en de ItemList (JSON-LD) van het overzicht.
- Overzicht `/kennisbank/`: alle artikelen als `.kb-kaart` met `data-cat` (onderwerp) in `#kb-lijst`, sober gehouden (geen kleurvlakken of icoontjes; onderwerp als kleine accenttekst zoals op de artikelpagina's). Zoeken en filteren in `assets/kennisbank-overzicht.js`: de knoppen komen uit de kaarten zelf, plus "Rekentools" voor kaarten met het label Rekentool (`.kb-label`, ook Nieuws en Voor klanten); deeplink `?onderwerp=btw` of `?onderwerp=rekentools`. Kaarten uit het dashboard maakt `kaart()` in `kennisbank-kern.js`, met de uitgelichte foto en leestijd; een vast artikel met dezelfde slug wordt dan weggelaten.
- Dashboard-API: `netlify/kennisbank-intern.js` via `netlify/functions/kennisbank-intern.mjs` (/intern/api/kennisbank/*).
- Via de Claude-koppeling: `kennisbank_lijst`, `kennisbank_lezen`, `kennisbank_opslaan` (concept, zonder foto's en zonder html-blokken) en `kennisbank_publiceren` (ook offline). `netlify/agent/kennisbank-tools.js` roept dezelfde `kennisbankApi` aan als de editor (met `via` voor het logboek), dus dezelfde controles. Link naar een artikel in de editor: `/intern/kennisbank.html#a-<id>`.
- De vaste artikelen in `kennisbank/*.html` blijven gewoon in de code staan; ze zijn in de editor te kiezen bij "Lees ook", maar niet te bewerken. Let op: artikelen uit het dashboard zitten (nog) niet in de kennis van de agent (`kennis-site.js`).

## Urenregistratie

- Inklokken en uitklokken met een optionele notitie bovenaan de beginpagina van het dashboard (`intern/uren.js`, ook gebruikt door /intern/uren.html). Met het plusje uren handmatig toevoegen of vooruit plannen (datum, van, tot, notitie; over middernacht mag). Geplande uren tellen pas mee in de totalen als die tijd voorbij is. Overzicht per week, maand en jaar op /intern/uren.html (menu: Werk › Uren), met het urencriterium (1.225 uur) en export naar CSV. Bij handmatig toevoegen of achteraf aanpassen kun je de uren optioneel aan een klant koppelen (`klant: { id, naam }` op de regel; de naam zoals hij toen was).
- Opslag in Blobs (store `intern`), sleutel `uren`: `{ open: { koen, daan }, regels: [...] }`. Server: `netlify/uren.js` via `netlify/functions/uren.mjs` (/intern/api/uren/*). Je kunt alleen je eigen uren aanpassen of verwijderen; overlappende uren worden geweigerd.
- Via de Claude-koppeling: `uren_bekijken` (lezen, per regel datum/van/tot/duur/notitie in Nederlandse tijd), `uren_toevoegen` (meerdere regels tegelijk, altijd op naam van wie de sleutel heeft, `bron: "claude"`; overlappende regels worden afgewezen en teruggemeld, de rest wordt toegevoegd), `uren_aanpassen` en `uren_verwijderen` (alleen eigen regels). Logica: `urenOverzicht`, `urenToevoegen`, `urenAanpassen` en `urenVerwijderen` in `netlify/uren.js`.
- `netlify/functions/push-uren.mjs` draait elke 10 minuten (alleen live): wie 2 uur ingeklokt is (sinds inklokken of de laatste "Ja, ik werk nog"), krijgt een pushmelding (soort `uren`, aan/uit onder Meldingen). Geen reactie: elke 2 uur opnieuw. Op de beginpagina staat dan "Ja, ik werk nog" en "Ik vergat uit te klokken" (eindtijd kiezen).

## KPI-dashboard (/intern/kpi.html)

- Menu: Werk › KPI's. Bovenaan "Vraagt nu aandacht" (automatische actiepunten), dan het groeiplan voor het planjaar tegenover de werkelijkheid (per maand, per kanaal, capaciteit en geld), daarna verkoop (trechter, conversie, reactietijd, no-show), efficiëntie, tevredenheid, herkomst en urencriterium.
- Groeiplan: `netlify/plan.js` is het rekenmodel van de spreadsheet "Financieel plan 2027" (tabblad Basis e.a.; uitkomsten gecontroleerd gelijk). Drie scenario's (`SCENARIOS`, standaard Basis = realistisch). Start op 1 januari = automatisch de actieve klanten (vóór het planjaar: de klanten van nu, behalve wie pas in januari start; die tellen als overstappers), of handmatig.
- Alles aanpasbaar via de knop "Plan en doelen" (ook `/intern/kpi.html#plan-aanpassen`): planjaar, start, eigen klantdoel, alle aannames, partners en promotie per maand, en de KPI-doelen. Velden en grenzen: `VELDEN` in `plan.js`. Opslag in Blobs (store `intern`, sleutel `kpi-instellingen`: `{ scenario, waarden, gewijzigd, door }`, alleen afwijkingen tellen als "aangepast"). API: `GET/PUT /intern/api/kpi/instellingen`; `GET /intern/api/kpi?wie=alle|koen|daan&dagen=30|90|365`. Logica: `netlify/kpi.js`.
- Kanalen: de herkomst van een klant telt mee als kanaal van het plan (`KANAAL_VAN` in `kpi.js`): aanbevolen → referral, partner en MoneyMonk → partners en events, advertentie en Trustoo → betaald, de rest → organisch en overstap. Herkomstopties: `HERKOMST` in `intern-logica.js` (ook in klant.html, klanten.html, inzichten.html, logboek.js en de agent).
- Het plan is altijd voor Koen en Daan samen; "Mijn klanten" geldt alleen voor verkoop, efficiëntie en tevredenheid. Resultaat en kas komen alleen uit het plan (de boekhouding zit niet in het dashboard). Voorbeeldgegevens voor de schermafbeeldingen staan in `scripts/beelden/server.mjs` (daar is het planjaar het lopende jaar).

## AI-kantoor (/intern/kantoor.html)

- Menu: Werk › AI-kantoor. Een 3D-kantoor (Three.js 0.170, zelf gehost in `intern/vendor/`, via een importmap; scène en logica in `intern/kantoor3d.js`) met uitzicht op Rotterdam (tijdschuif dag/nacht, zonnestand voor Rotterdam). Draaien, zoomen en klikken: op een agent (camera vliegt erheen), een laptop (het scherm toont waar de agent aan werkt), het planbord (de echte planning: runs per agent en ingeplande stukken op `extra.planDatum`) en het teamscherm aan de wand bij de manager (`intern/kantoor-scherm.js`): werk bekijken, bewerken, goedkeuren, terugsturen met feedback, afwijzen, kennisbankartikelen publiceren, en chatten met Mees (directe antwoorden via de dashboard-agent met `pagina: "AI-kantoor"`; het bericht wordt ook bewaard voor het team). Klik op Mees met openstaande zaken → "Direct naar Claude" opent claude.ai/new met een kant-en-klare opdracht (ook naar het klembord); Claude handelt het af met `team_werk_opslaan` en `agent: "koen"` (alleen op Koens eigen verzoek in een gesprek; dan mag ook goedgekeurd/geplaatst/afgewezen).
- De agents zijn geplande taken in Claude (Koens account). Ze schrijven via de Claude-koppeling met de tools `team_status`, `team_werk_opslaan` en `team_bericht`, en lezen met `team_overzicht`, `team_werk_lijst` en `team_werk_lezen`. Agent-id's, soorten, statussen en grenzen per kanaal: `netlify/team.js` (`AGENTS`, `SOORTEN`, `STATUSSEN`, `LIMIETEN`; de koppeling weigert "klaar voor Koen" boven een grens). De schema's in `TEAM` in `intern/kantoor.html` moeten gelijk blijven met die geplande taken.
- Opslag in Blobs (store `intern`): `team/werk`, `team/status`, `team/berichten`. API: `netlify/functions/team.mjs` (`GET /intern/api/team`, `PUT /intern/api/team/werk`, `POST /intern/api/team/bericht`).
