// Gemaakt door scripts/build-kennisbank.js: niet met de hand aanpassen.
export const SJABLOON_HTML = "<!doctype html>\n<!-- Sjabloon voor kennisbankartikelen uit het dashboard (assets/kennisbank-kern.js vult de KB-plekken). Header, footer en versienummers hier gelijk houden met de andere pagina's. -->\n<html lang=\"nl\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<!--KB:HEAD-->\n<link rel=\"icon\" href=\"/favicon.ico\" sizes=\"48x48\">\n<link rel=\"icon\" href=\"/assets/favicon.svg\" type=\"image/svg+xml\">\n<link rel=\"icon\" href=\"/assets/favicon-96.png\" type=\"image/png\" sizes=\"96x96\">\n<link rel=\"apple-touch-icon\" href=\"/assets/apple-touch-icon.png\">\n<link rel=\"manifest\" href=\"/site.webmanifest\">\n<meta name=\"theme-color\" content=\"#26458F\">\n<link rel=\"preload\" href=\"/assets/fonts/poppins-400.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<link rel=\"preload\" href=\"/assets/fonts/poppins-600.woff2\" as=\"font\" type=\"font/woff2\" crossorigin>\n<link rel=\"stylesheet\" href=\"/assets/style.css?v=205\">\n<!--KB:LD-->\n</head>\n<body>\n<a class=\"skip\" href=\"#main\">Naar de inhoud</a>\n\n<header class=\"site-header\">\n  <div class=\"container nav\">\n    <a class=\"logo\" href=\"/\">Avezaat <span>&amp;</span> Evers</a>\n    <button class=\"menu-toggle\" type=\"button\" aria-expanded=\"false\" aria-controls=\"nav-links\" aria-label=\"Menu openen\">\n      <svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#111827\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M4 7h16M4 12h16M4 17h16\"/></svg>\n    </button>\n    <nav id=\"nav-links\" class=\"nav-links\" aria-label=\"Hoofdmenu\">\n      <a href=\"/diensten\">Diensten</a>\n      <a href=\"/tarieven\">Tarieven</a>\n      <a href=\"/starters\">Starters</a>\n      <a href=\"/overstappen\">Overstappen</a>\n      <a href=\"/contact\" data-no-cal>Contact</a>\n      <a class=\"btn btn-primary\" href=\"/contact#plannen\">Plan een kennismaking</a>\n    </nav>\n  </div>\n</header>\n\n<main id=\"main\">\n<!--KB:MAIN-->\n</main>\n\n<footer class=\"site-footer\">\n  <div class=\"container footer-grid\">\n    <div>\n      <a class=\"logo\" href=\"/\">Avezaat <span>&amp;</span> Evers</a>\n      <p style=\"margin-top:12px\">Jouw vaste boekhouder als zzp’er of eenmanszaak. Voor €80 per maand doen wij je boekhouding, btw-aangiftes en aangifte inkomsten&shy;belasting.</p>\n      <img class=\"footer-badge\" src=\"/assets/img/moneymonk-erkend-adviseur-klein.png\" alt=\"Erkend Adviseur MoneyMonk\" width=\"534\" height=\"160\">\n    </div>\n    <div>\n      <h3>Diensten</h3>\n      <ul>\n        <li><a href=\"/diensten\">Alle diensten</a></li>\n        <li><a href=\"/tarieven\">Tarieven</a></li>\n        <li><a href=\"/starters\">Voor starters</a></li>\n        <li><a href=\"/overstappen\">Overstappen</a></li>\n        <li><a href=\"/moneymonk-boekhouder\">MoneyMonk boekhouder</a></li>\n        <li>\n          <details class=\"footer-dd\">\n            <summary>Branches</summary>\n            <ul>\n            <li><a href=\"/branches/bouw\">Bouw</a></li>\n            <li><a href=\"/branches/maatwerk\">Maatwerk</a></li>\n            <li><a href=\"/branches/hoveniers\">Hoveniers</a></li>\n            <li><a href=\"/branches/kappers-barbers\">Kappers &amp; barbers</a></li>\n            <li><a href=\"/branches/installateurs\">Installateurs</a></li>\n            <li><a href=\"/branches/schilders-stukadoors\">Schilders &amp; stukadoors</a></li>\n            <li><a href=\"/branches/e-commerce\">E-commerce</a></li>\n            <li><a href=\"/branches/zorgverleners\">Zorgverleners</a></li>\n            </ul>\n          </details>\n        </li>\n        <li>\n          <details class=\"footer-dd\">\n            <summary>Locaties</summary>\n            <ul>\n            <li><a href=\"/locaties\">Alle locaties</a></li>\n            <li><a href=\"/boekhouder-delft\">Delft</a></li>\n            <li><a href=\"/boekhouder-dordrecht\">Dordrecht</a></li>\n            <li><a href=\"/boekhouder-gouda\">Gouda</a></li>\n            <li><a href=\"/boekhouder-krimpen-aan-den-ijssel\">Krimpen aan den IJssel</a></li>\n            <li><a href=\"/boekhouder-rotterdam\">Rotterdam</a></li>\n            <li><a href=\"/boekhouder-spijkenisse\">Spijkenisse</a></li>\n            <li><a href=\"/boekhouder-zoetermeer\">Zoetermeer</a></li>\n            </ul>\n          </details>\n        </li>\n      </ul>\n    </div>\n    <div>\n      <h3>Informatie</h3>\n      <ul>\n        <li><a href=\"/kennisbank/\">Kennisbank</a></li>\n        <li><a href=\"/over-ons\">Over ons</a></li>\n        <li><a href=\"/veelgestelde-vragen\">Veelgestelde vragen</a></li>\n        <li><a href=\"/contact\" data-no-cal>Contact</a></li>\n      </ul>\n    </div>\n    <div>\n      <h3>Contact</h3>\n      <ul>\n        <li><a href=\"mailto:info@avezaatenevers.nl\">info@avezaatenevers.nl</a></li>\n        <li><a href=\"tel:+31850604363\">085 060 4363</a></li>\n        <li><a class=\"footer-ig\" href=\"https://www.instagram.com/avezaat.evers/\" target=\"_blank\" rel=\"noopener\"><svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"5\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/><circle cx=\"17.5\" cy=\"6.5\" r=\"1\" fill=\"currentColor\" stroke=\"none\"/></svg>Instagram</a></li>\n        <li><a class=\"footer-cta\" href=\"/contact#plannen\">Plan een kennismaking</a></li>\n      </ul>\n      <a class=\"footer-trustoo\" href=\"https://trustoo.nl/zuid-holland/krimpen-aan-den-ijssel/boekhouder/avezaat-evers-boekhouding/\" target=\"_blank\" rel=\"nofollow noopener\" aria-label=\"Onze beoordeling op Trustoo: 5 van de 5 sterren\"><img src=\"/assets/img/trustoo.svg\" alt=\"\" width=\"334\" height=\"74\"><span aria-hidden=\"true\">★★★★★</span></a>\n      <div class=\"footer-google\" role=\"img\" aria-label=\"Onze beoordeling op Google: 5 van de 5 sterren\"><b aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\" width=\"15\" height=\"15\" aria-hidden=\"true\"><path fill=\"#FFC107\" d=\"M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z\"/><path fill=\"#FF3D00\" d=\"M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z\"/><path fill=\"#4CAF50\" d=\"M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z\"/><path fill=\"#1976D2\" d=\"M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z\"/></svg>Google</b><span aria-hidden=\"true\">★★★★★</span></div>\n    </div>\n  </div>\n  <div class=\"container footer-bottom\">\n    <span>© <span id=\"year\">2026</span> Avezaat &amp; Evers, Rotterdamseweg&nbsp;26, 2921&nbsp;AP Krimpen&nbsp;aan&nbsp;den&nbsp;IJssel. KvK&nbsp;42133742, btw&#8209;id&nbsp;NL869872862B01</span>\n    <span class=\"footer-legal\"><a href=\"/voorwaarden\">Algemene voorwaarden</a><a href=\"/privacy\">Privacyverklaring</a></span>\n  </div>\n</footer>\n\n<a class=\"wa\" href=\"https://wa.me/31850604363\" aria-label=\"Stuur ons een WhatsApp-bericht\">\n  <svg width=\"28\" height=\"28\" viewBox=\"0 0 24 24\" fill=\"#FFFFFF\" aria-hidden=\"true\"><path d=\"M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.5-.3z\"/></svg>\n</a>\n\n<script src=\"/assets/main.js?v=130\" defer></script>\n<script src=\"/assets/analytics.js?v=127\" defer></script>\n</body>\n</html>\n";
export const VASTE_ARTIKELEN = [
 {
  "href": "/kennisbank/wat-kost-een-boekhouder",
  "titel": "Wat kost een boekhouder voor een zzp’er?",
  "samenvatting": "Maandprijs, uurtarief of per aangifte: de marktprijzen op een rij, en waar je op let bij vergelijken.",
  "categorie": "Ondernemen"
 },
 {
  "href": "/kennisbank/mkb-pakket-2026",
  "titel": "Mkb-pakket aangekondigd: wat betekent het voor zzp’ers?",
  "samenvatting": "Ruimere MKB-winstvrijstelling en hogere MIA aangekondigd. Wat staat vast, wat nog niet, en moet je nu iets doen?",
  "categorie": "Inkomstenbelasting"
 },
 {
  "href": "/kennisbank/voorlopige-aanslag",
  "titel": "Voorlopige aanslag inkomstenbelasting: zo voorkom je een naheffing",
  "samenvatting": "Hoe de voorlopige aanslag werkt, wanneer je hem aanpast en hoe je belastingrente voorkomt.",
  "categorie": "Inkomstenbelasting"
 },
 {
  "href": "/kennisbank/schijnzelfstandigheid",
  "titel": "Schijnzelfstandigheid in 2026: wat betekent het voor jou als zzp’er?",
  "samenvatting": "Hoe de Belastingdienst toetst, wat het rechtsvermoeden en de Zelfstandigenwet veranderen, en hoe je laat zien dat je ondernemer bent.",
  "categorie": "Ondernemen"
 },
 {
  "href": "/kennisbank/starten-met-moneymonk",
  "titel": "Van start met MoneyMonk",
  "samenvatting": "Account activeren, app downloaden, bank koppelen en aanleveren: in 20 minuten klaar.",
  "categorie": "Administratie"
 },
 {
  "href": "/kennisbank/hoeveel-opzij-zetten-belasting",
  "titel": "Hoeveel moet je opzijzetten voor belasting?",
  "samenvatting": "Met calculator: zie per factuur hoeveel je apart zet voor btw en inkomstenbelasting.",
  "categorie": "Inkomstenbelasting"
 },
 {
  "href": "/kennisbank/kleineondernemersregeling-kor",
  "titel": "Kleineondernemersregeling (KOR): wel of niet?",
  "samenvatting": "Met KOR-check: zie in een minuut of de KOR jou geld oplevert. Deadline voor 1 januari 2027: begin december.",
  "categorie": "Btw"
 },
 {
  "href": "/kennisbank/jaareinde-checklist-zzp",
  "titel": "Jaareinde-checklist voor zzp’ers: 10 punten om vóór 31 december te regelen",
  "samenvatting": "Urencriterium, investeringen, oninbare facturen en je voorlopige aanslag: wat je vóór 31 december regelt.",
  "categorie": "Administratie"
 },
 {
  "href": "/kennisbank/investeren-voor-jaareinde",
  "titel": "Investeren vóór de jaarwisseling: levert het je wat op?",
  "samenvatting": "De KIA in 2026, wat het je echt oplevert en wanneer een aankoop vóór 31 december slim is.",
  "categorie": "Inkomstenbelasting"
 },
 {
  "href": "/kennisbank/netto-inkomen-berekenen",
  "titel": "Wat houd je netto over als zzp’er?",
  "samenvatting": "Vul je omzet en kosten in en zie direct je netto-inkomen en hoeveel je opzij moet zetten voor de belasting.",
  "categorie": "Inkomstenbelasting"
 },
 {
  "href": "/kennisbank/zelfstandigenaftrek",
  "titel": "Zelfstandigenaftrek 2026 en 2027",
  "samenvatting": "Hoe hoog is de aftrek, wie heeft er recht op en welke uren tellen mee voor het urencriterium?",
  "categorie": "Inkomstenbelasting"
 },
 {
  "href": "/kennisbank/btw-aangifte-deadlines",
  "titel": "Btw-aangifte als zzp’er: deadlines en hoe het werkt",
  "samenvatting": "Wanneer moet je aangifte doen, wanneer moet je betalen en wat gebeurt er als je te laat bent?",
  "categorie": "Btw"
 },
 {
  "href": "/kennisbank/bonnetjes-bewaren",
  "titel": "Welke bonnetjes moet je bewaren, en hoe lang?",
  "samenvatting": "De bewaarplicht uitgelegd, en hoe je het jezelf makkelijk maakt met een foto in de app.",
  "categorie": "Administratie"
 },
 {
  "href": "/kennisbank/overstappen-boekhouder",
  "titel": "Boekhouder opzeggen: wanneer en hoe pak je het aan?",
  "samenvatting": "Het beste moment, je opzegtermijn en welke gegevens je nieuwe boekhouder nodig heeft.",
  "categorie": "Ondernemen"
 }
];
