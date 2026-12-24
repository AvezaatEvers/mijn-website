# Website Avezaat & Evers

Statische website (HTML + CSS), gehost op Netlify vanuit GitHub. Geen build-stap nodig.

## Pagina's

| Bestand | Pagina |
|---|---|
| `index.html` | Homepage |
| `tarieven.html` | Tarieven met vergelijkingstabel en extra's |
| `starters.html` | Landingspagina voor startende zzp'ers |
| `overstappen.html` | Landingspagina voor overstappers |
| `contact.html` | Kennismakingsformulier |
| `bedankt.html` | Bedankpagina na formulier |
| `kennisbank/` | Overzicht + 3 artikelen |
| `voorwaarden.html` | Algemene voorwaarden |
| `privacy.html` | Privacyverklaring |
| `404.html` | Foutpagina |

Huisstijl: `assets/style.css` (kleuren bovenaan als variabelen). Menu en formulier-hulp: `assets/main.js`.

## Lancering

De site is op 27 oktober 2026 gelanceerd en voor iedereen open. Alleen `/intern/`, `/voorstel.html` en `/handtekening.html` zijn nog afgeschermd (zie hieronder).

## Vóór livegang invullen

Zoek in alle bestanden op `[` om de placeholders te vinden:

- Privacy en voorwaarden: datum, termijnen – en laat ze controleren (rechtsvorm VOF en adres zijn ingevuld)
- Domein: overal staat `https://avezaatenevers.nl` – aanpassen als het domein anders wordt

## Foto's

Zet foto's in `assets/img/` en vervang de placeholderblokken (zie het commentaar `<!-- FOTO: ... -->` in `index.html`):

- `koen-daan.webp` – hero (± 1200 px breed, plus `-800`-versie voor mobiel)
- `koen.webp` en `daan` – vierkant, ± 800 px (lever gerust een jpg aan, Claude zet hem om naar webp)

## Kennismaking plannen (Cal.com)

Alle knoppen "Plan een kennismaking" openen de Cal.com-agenda als pop-up; op `contact.html` staat de agenda in de pagina. De link staat in `assets/cal.js` (`CAL_LINK`). Laadt Cal.com niet, dan gaan de knoppen gewoon naar de contactpagina.

## Formulier

Werkt via **Netlify Forms** (`data-netlify="true"`). Aanvragen verschijnen in Netlify onder *Forms*. Stel daar een e-mailmelding in (*Forms → Form notifications*).

## Wijzigen

Vraag Claude: "werk aan de Avezaat & Evers-site in GitHub" en beschrijf de wijziging. Header en footer staan op elke pagina; een wijziging daarin moet op alle pagina's.

## Stockfoto's branchepagina's

Gratis foto's van Pexels (Pexels-licentie: vrij te gebruiken, ook commercieel, naamsvermelding niet verplicht). Bron-ID's:

| Bestand | Pexels-foto |
|---|---|
| `branches/bouw-1.webp` | pexels.com/photo/10202865 |
| `branches/bouw-2.webp` | pexels.com/photo/32913797 |
| `branches/maatwerk-1.webp` | pexels.com/photo/28513061 |
| `branches/maatwerk-2.webp` | pexels.com/photo/6790078 |
| `branches/hoveniers-1.webp` | pexels.com/photo/24595771 |
| `branches/hoveniers-2.webp` | pexels.com/photo/5231138 |
| `branches/kappers-barbers-1.webp` | pexels.com/photo/7518731 |
| `branches/kappers-barbers-2.webp` | pexels.com/photo/4625648 |
| `branches/installateurs-1.webp` | pexels.com/photo/17842832 |
| `branches/installateurs-2.webp` | pexels.com/photo/6419128 |
| `branches/schilders-stukadoors-1.webp` | pexels.com/photo/6474471 |
| `branches/schilders-stukadoors-2.webp` | pexels.com/photo/7218011 |
| `branches/e-commerce-1.webp` | pexels.com/photo/7289707 |
| `branches/e-commerce-2.webp` | pexels.com/photo/7857523 |
| `branches/zorgverleners-1.webp` | pexels.com/photo/20860592 |
| `branches/zorgverleners-2.webp` | pexels.com/photo/15319035 |

## E-mailhandtekening

Open `/handtekening.html` (niet gelinkt, noindex) en klik op "Kopieer handtekening". Afbeeldingen staan in `assets/email/`. Het domein avezaatenevers.nl is gekoppeld; de handtekening gebruikt dat adres.

## Voorstel-mail

Open `/voorstel.html` (niet gelinkt, noindex). Vul de klantgegevens en extra's in, controleer de mail rechts en klik op "Kopieer mail". Plak in een nieuwe mail in Outlook en zet het onderwerp erboven. Bedragen en extra's staan in het script onderaan de pagina.

## Welkomstpagina

Stuur nieuwe klanten na hun akkoord een persoonlijke link: `https://avezaatenevers.nl/welkom.html?naam=Sanne&boekhouder=Daan` (boekhouder: Daan of Koen). Niet gelinkt, noindex. De checklist bewaart de voortgang in de browser van de klant.

## Intern dashboard

`/intern/` is het dashboard voor Koen en Daan: gedeelde takenlijst met deadlines (wie heeft afgevinkt), kalender met vaste deadlines en taken, snelkoppelingen, welkomstlink maken en alle pagina's. Ieder logt in met een eigen wachtwoord. Afgeschermd via `netlify/edge-functions/intern.js` (logica in `netlify/intern-logica.js`), samen met `/voorstel.html` en `/handtekening.html`. Taken staan in Netlify Blobs (store `intern`), daarvoor is `package.json` met `@netlify/blobs` nodig. Wachtwoorden en hashes staan niet in de code. De hashes staan in Netlify als `INTERN_WW_KOEN` en `INTERN_WW_DAAN` (logica in `netlify/inlog.js`); zonder die waarden kan niemand inloggen. Een nieuw wachtwoord logt alle apparaten uit. Bewaar wachtwoorden in een wachtwoordmanager.

## Agenda met deadlines (btw-deadlines.ics)

`/btw-deadlines.ics` is een openbare agenda waarop bezoekers zich abonneren (knoppen in het btw-artikel, de jaareinde-checklist en de starterspagina). Hij bevat de btw-deadlines, de IB-deadline, de KOR-aanmelddatum en de jaareinde-herinnering tot en met april 2028. Vul hem elk najaar aan met een nieuw jaar; abonnees krijgen de wijziging vanzelf binnen een week.
