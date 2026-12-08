// Kleine webserver voor de schermafbeeldingen van websitewijzigingen (zie scripts/beelden/maak.mjs).
// Serveert één versie van de site uit een map, zoals Netlify dat doet (/contact -> contact.html), en geeft
// vaste voorbeeldgegevens voor de planner en het dashboard. Zo zien de oude en de nieuwe versie er met
// precies dezelfde gegevens uit en is alleen de wijziging zelf zichtbaar. Er gaat niets naar buiten.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".woff2": "font/woff2", ".woff": "font/woff", ".ico": "image/x-icon",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".txt": "text/plain", ".xml": "application/xml", ".pdf": "application/pdf" };

// Vaste "nu" per dag, zodat beide versies dezelfde datums tonen
const nu = new Date(new Date().toISOString().slice(0, 10) + "T09:00:00Z").getTime(), dag = 864e5;
const s = (n) => new Date(nu + n * dag).toISOString();
const json = (res, d) => { res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(d)); };

function plannerDagen() {
  const uit = [];
  for (let i = 2; i < 16; i++) {
    const d = new Date(nu + i * dag);
    if ([0, 6].includes(d.getUTCDay())) continue;
    const datum = d.toISOString().slice(0, 10);
    uit.push({ datum, label: d.toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Amsterdam" }),
      tijden: ["09:00", "09:30", "10:00", "11:00", "13:30", "14:00", "15:30"].filter((_, j) => (i + j) % 3).map((t) => ({ tijd: t, start: datum + "T" + String(+t.slice(0, 2) - 1).padStart(2, "0") + t.slice(2) + ":00.000Z" })) });
  }
  return uit;
}

const KLANTEN = [
  { id: "k1", naam: "Sanne de Vries", bedrijf: "Bakkerij Sanne", telefoon: "06 12345678", email: "sanne@voorbeeld.nl", status: "klant", boekhouder: "koen" },
  { id: "k2", naam: "Piet Jansen", bedrijf: "Jansen Schilderwerken", telefoon: "06 23456789", email: "piet@voorbeeld.nl", status: "prospect", boekhouder: "daan" },
  { id: "k3", naam: "Eva Smit", bedrijf: "Fotostudio Lens", telefoon: "06 34567890", email: "eva@voorbeeld.nl", status: "klant", boekhouder: "daan" },
  { id: "k4", naam: "Tom Bos", bedrijf: "Tuin & Zo", telefoon: "06 45678901", email: "tom@voorbeeld.nl", status: "klant", boekhouder: "koen" },
];

async function demoApi(root, u, res) {
  const p = u.pathname;
  if (p === "/api/planner/tijden") return json(res, { dagen: plannerDagen() });
  if (p === "/api/planner/afspraak") return json(res, { status: "gepland", start: s(3), eind: s(3.014), voornaam: "Sanne", voorbij: false, meet: "https://meet.google.com/abc-defg-hij" });
  if (p === "/intern/api/ik") return json(res, { wie: "koen", naam: "Koen Avezaat" });
  if (p === "/intern/api/zoek") return json(res, KLANTEN);
  if (p === "/intern/api/taken") return json(res, [
    { id: "t1", titel: "Btw-aangifte Jansen nakijken", deadline: s(0).slice(0, 10), voor: "koen", klaar: false, op: s(-1) },
    { id: "t2", titel: "Offerte terugbellen", deadline: s(1).slice(0, 10), voor: "samen", klaar: false, op: s(-2) },
  ]);
  if (p === "/intern/api/werkstromen") {
    let GROEPEN = [], PROCESSEN = [];
    try { ({ GROEPEN, PROCESSEN } = await import(pathToFileURL(path.join(root, "netlify/agent/processen.js")).href)); } catch { /* oudere versie zonder processen */ }
    const t = (id) => PROCESSEN.find((x) => x.id === id);
    const run = (id, proces, klant, wie, gestart, klaar, klaarOp) => {
      const pr = t(proces); if (!pr) return null;
      return { id, proces, klant: klant ? klant.id : null, klantNaam: klant ? klant.bedrijf : null, wie, gestart: s(gestart), klaarOp: klaarOp ? s(klaarOp) : null,
        stappen: Object.fromEntries([...Array(Math.min(klaar, pr.stappen.length)).keys()].map((i) => [i, { door: i % 2 ? "daan" : "koen", op: s(gestart + i * 0.5) }])),
        titel: pr.titel, totaal: pr.stappen.length, klaar: Math.min(klaar, pr.stappen.length) };
    };
    return json(res, { groepen: GROEPEN, processen: PROCESSEN,
      lopend: [run("1", "onboarding", KLANTEN[0], "koen", -3, 4), run("2", "voorstel-opvolgen", KLANTEN[1], "daan", -2, 1), run("3", "jaareinde", null, "samen", -12, 2)].filter(Boolean),
      afgerond: [run("5", "nieuwe-lead", KLANTEN[3], "koen", -9, 99, -6)].filter(Boolean) });
  }
  if (p === "/intern/api/planner") return json(res, {
    wie: "koen", regels: { duur: 20, vooruitWeken: 2, minUren: 24 }, feestdagen: [], suggesties: [],
    vrij: { totaal: 18, koen: 12, daan: 6 },
    beschikbaarheid: { instellingen: { vooruitWeken: 2, feestdagen: true }, koen: { week: { 1: [["09:00", "12:00"]], 3: [["09:00", "12:00"], ["14:00", "16:00"]] }, dicht: [] }, daan: { week: { 2: [["10:00", "12:00"]], 4: [["13:00", "16:00"]] }, dicht: [] } },
    afspraken: [
      { id: "a1", start: s(1.1), eind: s(1.114), wie: "koen", naam: "Sanne de Vries", bedrijf: "Bakkerij Sanne", email: "sanne@voorbeeld.nl", status: "gepland", meet: "https://meet.google.com/abc-defg-hij" },
      { id: "a2", start: s(2.2), eind: s(2.214), wie: "daan", naam: "Piet Jansen", email: "piet@voorbeeld.nl", status: "verzet", meet: "" },
    ],
    google: { ingesteld: true, koen: { email: "koen@voorbeeld.nl", ae: false }, daan: null }, apple: { koen: null, daan: null },
  });
  if (p === "/intern/api/website") return json(res, { wie: "koen", fout: null, items: [], reviews: [], status: { laatste: null, uren: [], storingen: [], open: null, live: null } });
  if (p === "/intern/api/kpi/instellingen") {
    try {
      const pl = await import(pathToFileURL(path.join(root, "netlify/plan.js")).href);
      const scenarios = Object.fromEntries(Object.entries(pl.SCENARIOS).map(([k, v]) => [k, { naam: v.naam, waarden: pl.standaard(k) }]));
      return json(res, { velden: pl.VELDEN, scenarios, instellingen: pl.instellingenVan({ waarden: { jaar: new Date(nu).getUTCFullYear() } }) });
    } catch { return json(res, {}); }
  }
  if (p === "/intern/api/kpi") {
    // Rekent met de echte KPI-logica van deze versie, op vaste voorbeeldklanten en -uren.
    // Het planjaar is het lopende jaar, zodat plan en werkelijk allebei in beeld zijn.
    try {
      const { kpi } = await import(pathToFileURL(path.join(root, "netlify/kpi.js")).href);
      const { instellingenVan } = await import(pathToFileURL(path.join(root, "netlify/plan.js")).href);
      const kl = [], regels = [], vandaag = s(0).slice(0, 10);
      for (let i = 0; i < 46; i++) {
        const status = i < 36 ? "klant" : i < 38 ? "gestopt" : i < 42 ? "prospect" : "verloren";
        kl.push({ id: "d" + i, naam: "Klant " + i, boekhouder: i % 2 ? "koen" : "daan", status, klantOp: s(-i * 8), gestoptOp: status === "gestopt" ? s(-i) : undefined, aangemaakt: s(-i * 8 - 4),
          herkomst: ["google", "aanbevolen", "netwerk", "partner", "website", "advertentie", "trustoo"][i % 7], lead: i % 3 ? { bron: "prijscheck", op: s(-i * 8 - 4) } : undefined,
          tijdlijn: [{ soort: "gebeld", op: s(-i * 8 - 4 + (i % 4 ? 0.04 : 0.3)) }], voorstel: i % 2 ? { op: s(-i * 8 - 2), data: { pakket: i % 7 ? 80 : 115 } } : undefined,
          afspraak: i % 4 === 0 ? { uitkomst: i % 12 ? "gehouden" : "noshow" } : undefined, nps: i % 4 ? [] : [{ score: 7 + (i % 4 === 0 ? i % 4 + (i % 3) : 0), op: s(-30) }], contacten: [] });
      }
      for (let i = 1; i < 120; i++) for (const wie of ["koen", "daan"]) regels.push({ wie, start: s(-i - 0.2), eind: s(-i - 0.2 + (wie === "koen" ? 0.17 : 0.14)) });
      const inst = instellingenVan({ waarden: { jaar: new Date(nu).getUTCFullYear() } });
      return json(res, kpi(kl, { regels }, inst, { wie: u.searchParams.get("wie") || "alle", dagen: u.searchParams.get("dagen"), nu: vandaag, nuMs: nu }));
    } catch { return json(res, {}); }
  }
  // Onbekend: leeg antwoord, zodat de pagina in elk geval zijn opbouw laat zien
  return json(res, {});
}

export function start(root, poort) {
  const server = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, "http://lokaal");
      if (u.pathname.startsWith("/api/") || u.pathname.startsWith("/intern/api/")) return await demoApi(root, u, res);
      let p = decodeURIComponent(u.pathname);
      if (p.endsWith("/")) p += "index.html";
      let f = path.join(root, p);
      if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
      if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f += ".html";
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
      if (!fs.existsSync(f)) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Niet gevonden"); }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(f).toLowerCase()] || "application/octet-stream" });
      fs.createReadStream(f).pipe(res);
    } catch (e) { res.writeHead(500); res.end(String(e.message)); }
  });
  return new Promise((ok) => server.listen(poort, "127.0.0.1", () => ok(server)));
}
