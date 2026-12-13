// Groeiplan in het KPI-dashboard: hetzelfde rekenmodel als de spreadsheet "Financieel plan 2027" (tabblad Basis e.a.),
// maar met de echte klanten als startpunt. Alle aannames en doelen zijn aan te passen op /intern/kpi.html (Plan en doelen)
// en staan in Blobs (store "intern", sleutel "kpi-instellingen"): { scenario, waarden: { sleutel: getal | [12 getallen] }, gewijzigd, door }.
export const SLEUTEL = "kpi-instellingen";
export const MAANDEN = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

// Velden: soort n = aantal, eur = euro, pct = percentage (opgeslagen als fractie), uur, lijst = 12 waarden (jan–dec)
export const VELDEN = [
  { groep: "Start en doel", sleutel: "jaar", label: "Planjaar", soort: "n", min: 2026, max: 2035, stap: 1 },
  { groep: "Start en doel", sleutel: "startKlanten", label: "Klanten op 1 januari", soort: "n", min: 0, max: 5000, stap: 1, leeg: true, uitleg: "Leeg = automatisch: de klanten die actief zijn op 1 januari. Vóór die datum: de klanten van nu, behalve wie pas in januari start (die tellen als overstappers)" },
  { groep: "Start en doel", sleutel: "doelKlanten", label: "Doel klanten eind van het jaar", soort: "n", min: 1, max: 5000, stap: 1, uitleg: "Jullie eigen doel, los van wat het plan berekent" },

  { groep: "Instroom", sleutel: "overstappers", label: "Extra overstappers in januari", soort: "n", min: 0, max: 500, stap: 1, uitleg: "Overstap per 1 januari (actie in december)" },
  { groep: "Instroom", sleutel: "org0", label: "Organisch nieuw in januari", soort: "n", min: 0, max: 200, stap: 0.5, uitleg: "SEO, netwerk, mond-tot-mond, MoneyMonk-vermelding" },
  { groep: "Instroom", sleutel: "orgGroei", label: "Organische groei per maand", soort: "n", min: 0, max: 20, stap: 0.25, uitleg: "Elke maand zoveel klanten meer organische instroom dan de vorige" },
  { groep: "Instroom", sleutel: "refPct", label: "Referral: klanten die per maand iemand aanbrengen", soort: "pct", min: 0, max: 0.5, stap: 0.005 },
  { groep: "Instroom", sleutel: "partnerFactor", label: "Partners en events: factor op het maandprofiel", soort: "n", min: 0, max: 5, stap: 0.25, uitleg: "1 = het profiel per maand hieronder, 0,5 = de helft" },
  { groep: "Instroom", sleutel: "adsVast", label: "Advertenties: budget per maand", soort: "eur", min: 0, max: 50000, stap: 50 },
  { groep: "Instroom", sleutel: "adsPctMrr", label: "Advertenties: extra % van de omzet van vorige maand", soort: "pct", min: 0, max: 1, stap: 0.01 },
  { groep: "Instroom", sleutel: "cac", label: "Kosten per klant via advertenties", soort: "eur", min: 1, max: 5000, stap: 5 },
  { groep: "Instroom", sleutel: "churn", label: "Verloop per maand", soort: "pct", min: 0, max: 0.5, stap: 0.0025 },

  { groep: "Omzet", sleutel: "prijs", label: "Prijs per klant per maand", soort: "eur", min: 0, max: 1000, stap: 1 },
  { groep: "Omzet", sleutel: "extra", label: "Extra omzet per klant per maand", soort: "eur", min: 0, max: 500, stap: 0.5, uitleg: "Meer dan 150 transacties, ICP-opgaaf" },
  { groep: "Omzet", sleutel: "ibPct", label: "Klanten met IB fiscaal partner", soort: "pct", min: 0, max: 1, stap: 0.01, uitleg: "Gefactureerd in mei" },
  { groep: "Omzet", sleutel: "ibTarief", label: "Tarief IB fiscaal partner", soort: "eur", min: 0, max: 2000, stap: 5 },

  { groep: "Kosten", sleutel: "mmPrijs", label: "MoneyMonk per klant per maand", soort: "eur", min: 0, max: 200, stap: 0.5 },
  { groep: "Kosten", sleutel: "refBeloning", label: "Referral-beloning per aangebrachte klant", soort: "eur", min: 0, max: 2000, stap: 5, uitleg: "€150 voor de aanbrenger + 1 maand gratis" },
  { groep: "Kosten", sleutel: "attentie", label: "Eindejaarsattentie per klant (december)", soort: "eur", min: 0, max: 500, stap: 1 },
  { groep: "Kosten", sleutel: "vast", label: "Vaste kosten per maand", soort: "eur", min: 0, max: 50000, stap: 5, uitleg: "Verzekering, software, bank, onvoorzien" },
  { groep: "Kosten", sleutel: "klantappBudget", label: "Klantapp: budget (okt–dec)", soort: "eur", min: 0, max: 100000, stap: 100 },
  { groep: "Kosten", sleutel: "klantappDrempel", label: "Klantapp alleen bij klanten eind september ≥", soort: "n", min: 0, max: 5000, stap: 1 },

  { groep: "Capaciteit en salaris", sleutel: "urenPK", label: "Uren per klant per maand", soort: "uur", min: 0, max: 20, stap: 0.05, uitleg: "Incl. maandgesprek, btw en vragen" },
  { groep: "Capaciteit en salaris", sleutel: "ibUren", label: "Uren IB-aangifte per klant (mrt–mei)", soort: "uur", min: 0, max: 40, stap: 0.5 },
  { groep: "Capaciteit en salaris", sleutel: "urenDeeltijd", label: "Uren klantwerk per maand, deeltijd (samen)", soort: "uur", min: 0, max: 1000, stap: 5 },
  { groep: "Capaciteit en salaris", sleutel: "urenFulltime", label: "Uren klantwerk per maand, fulltime (samen)", soort: "uur", min: 0, max: 1000, stap: 5 },
  { groep: "Capaciteit en salaris", sleutel: "stagUren", label: "Productieve uren per stagiair per maand", soort: "uur", min: 1, max: 200, stap: 1 },
  { groep: "Capaciteit en salaris", sleutel: "stagVergoeding", label: "Stagevergoeding per maand", soort: "eur", min: 0, max: 5000, stap: 25 },
  { groep: "Capaciteit en salaris", sleutel: "stagMax", label: "Max. stagiairs tegelijk", soort: "n", min: 0, max: 10, stap: 1 },
  { groep: "Capaciteit en salaris", sleutel: "flexTarief", label: "Uurtarief flexhulp", soort: "eur", min: 0, max: 500, stap: 1 },
  { groep: "Capaciteit en salaris", sleutel: "winstPP", label: "Benodigde winst per persoon per maand", soort: "eur", min: 0, max: 50000, stap: 50, uitleg: "Voor €2.000 netto per persoon (vof, incl. IB en Zvw). Fulltime zodra de winst dit voor allebei haalt" },
  { groep: "Capaciteit en salaris", sleutel: "buffer", label: "Kas op 1 januari", soort: "eur", min: 0, max: 1000000, stap: 500 },

  { groep: "Per maand", sleutel: "partnersProfiel", label: "Nieuwe klanten uit partners en events", soort: "lijst", min: 0, max: 200, stap: 0.5, uitleg: "Profiel; wordt vermenigvuldigd met de factor bij Instroom" },
  { groep: "Per maand", sleutel: "promotie", label: "Promotie en events (€)", soort: "lijst", min: 0, max: 50000, stap: 10, uitleg: "Drukwerk, banners, shoot, klantavond, startersevents" },

  { groep: "KPI-doelen", sleutel: "minutenPerKlant", label: "Minuten werk per klant per maand", soort: "n", min: 1, max: 600, stap: 5 },
  { groep: "KPI-doelen", sleutel: "reactieUren", label: "Reageren op een aanvraag binnen (uren)", soort: "uur", min: 0.25, max: 48, stap: 0.25 },
  { groep: "KPI-doelen", sleutel: "reactieDoel", label: "Aanvragen op tijd beantwoord", soort: "pct", min: 0, max: 1, stap: 0.05 },
  { groep: "KPI-doelen", sleutel: "conversieDoel", label: "Conversie lead → klant", soort: "pct", min: 0, max: 1, stap: 0.05 },
  { groep: "KPI-doelen", sleutel: "noShowMax", label: "Niet gekomen bij kennismaking, hooguit", soort: "pct", min: 0, max: 1, stap: 0.05 },
  { groep: "KPI-doelen", sleutel: "churnMax", label: "Verloop per jaar, hooguit", soort: "pct", min: 0, max: 1, stap: 0.01 },
  { groep: "KPI-doelen", sleutel: "npsDoel", label: "NPS", soort: "n", min: -100, max: 100, stap: 5 },
  { groep: "KPI-doelen", sleutel: "urencriterium", label: "Urencriterium per persoon per jaar", soort: "uur", min: 0, max: 3000, stap: 5 },
];

const GEDEELD = {
  jaar: 2027, startKlanten: null, doelKlanten: 250,
  prijs: 80, ibPct: 0.15, ibTarief: 150, mmPrijs: 12.5, refBeloning: 230, attentie: 12, vast: 315, klantappDrempel: 150,
  urenPK: 1, ibUren: 3, urenDeeltijd: 100, urenFulltime: 220, stagUren: 48, stagVergoeding: 500, stagMax: 2, flexTarief: 45, winstPP: 2700, buffer: 10000,
  partnersProfiel: [0, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 2],
  promotie: [200, 480, 750, 300, 0, 0, 0, 100, 400, 300, 0, 0],
  minutenPerKlant: 45, reactieUren: 2, reactieDoel: 0.9, conversieDoel: 0.5, noShowMax: 0.15, churnMax: 0.12, npsDoel: 50, urencriterium: 1225,
};
// De drie scenario's uit de spreadsheet (tabblad Aannames). Basis is het realistische plan.
export const SCENARIOS = {
  voorzichtig: { naam: "Voorzichtig", overstappers: 3, org0: 1.5, orgGroei: 0.25, refPct: 0.015, partnerFactor: 0.25, adsVast: 300, adsPctMrr: 0, cac: 450, churn: 0.015, extra: 2, klantappBudget: 0 },
  basis: { naam: "Basis (realistisch)", overstappers: 6, org0: 2, orgGroei: 0.5, refPct: 0.02, partnerFactor: 0.5, adsVast: 600, adsPctMrr: 0, cac: 325, churn: 0.01, extra: 3, klantappBudget: 0 },
  ambitieus: { naam: "Ambitieus", overstappers: 10, org0: 3, orgGroei: 0.75, refPct: 0.025, partnerFactor: 0.75, adsVast: 600, adsPctMrr: 0.1, cac: 225, churn: 0.01, extra: 3, klantappBudget: 4500 },
};

export function standaard(scenario = "basis") {
  const s = SCENARIOS[scenario] || SCENARIOS.basis;
  const { naam, ...waarden } = s;
  return { ...GEDEELD, ...waarden, partnersProfiel: GEDEELD.partnersProfiel.slice(), promotie: GEDEELD.promotie.slice() };
}

function getal(v, veld) {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.min(veld.max, Math.max(veld.min, n));
}

// Alleen bekende velden binnen hun grenzen; de rest valt terug op het scenario
export function schoonWaarden(invoer) {
  const uit = {};
  for (const v of VELDEN) {
    if (!invoer || !(v.sleutel in invoer)) continue;
    const x = invoer[v.sleutel];
    if (v.soort === "lijst") {
      if (Array.isArray(x) && x.length === 12) { const l = x.map((y) => getal(y, v)); if (l.every((y) => y != null)) uit[v.sleutel] = l; }
    } else if (v.leeg && (x === null || x === "")) uit[v.sleutel] = null;
    else { const n = getal(x, v); if (n != null) uit[v.sleutel] = v.sleutel === "jaar" ? Math.round(n) : n; }
  }
  return uit;
}

export function instellingenVan(opgeslagen) {
  const o = opgeslagen || {};
  const scenario = SCENARIOS[o.scenario] ? o.scenario : "basis";
  const basis = standaard(scenario);
  const eigen = schoonWaarden(o.waarden || {});
  const w = { ...basis, ...eigen };
  // Welke velden wijken af van het gekozen scenario (voor "aangepast" in het scherm)
  const afwijkend = Object.keys(eigen).filter((k) => JSON.stringify(eigen[k]) !== JSON.stringify(basis[k]));
  return { scenario, scenarioNaam: SCENARIOS[scenario].naam, waarden: w, afwijkend, gewijzigd: o.gewijzigd || null, door: o.door || null };
}

// Het maandmodel, regel voor regel gelijk aan de spreadsheet
export function berekenPlan(w, start) {
  const m = [];
  let kas = w.buffer, fulltime = 0;
  for (let i = 0; i < 12; i++) {
    const begin = i ? m[i - 1].eind : start;
    if (i && (m[i - 1].fulltime || m[i - 1].resultaat >= 2 * w.winstPP)) fulltime = 1;
    const kanalen = {
      organisch: w.org0 + w.orgGroei * i,
      referral: begin * w.refPct,
      partners: w.partnersProfiel[i] * w.partnerFactor,
      ads: (w.adsVast + w.adsPctMrr * begin * w.prijs) / w.cac,
      overstap: i === 0 ? w.overstappers : 0,
    };
    const adsBudget = w.adsVast + w.adsPctMrr * begin * w.prijs;
    const nieuw = Object.values(kanalen).reduce((s, x) => s + x, 0);
    const verloop = begin * w.churn;
    const eind = begin + nieuw - verloop;
    const gem = (begin + eind) / 2;
    const omzet = gem * w.prijs + gem * w.extra + (i === 4 ? eind * w.ibPct * w.ibTarief : 0);
    const urenNodig = gem * w.urenPK + (i >= 2 && i <= 4 ? (eind * w.ibUren) / 3 : 0);
    const capaciteit = fulltime ? w.urenFulltime : w.urenDeeltijd;
    const stagiairs = Math.min(w.stagMax, Math.floor(Math.max(0, urenNodig - capaciteit) / w.stagUren));
    const flexUren = Math.max(0, urenNodig - capaciteit - stagiairs * w.stagUren);
    const klantapp = i >= 9 && m[8] && m[8].eind >= w.klantappDrempel ? w.klantappBudget / 3 : 0;
    const kosten = {
      moneymonk: eind * w.mmPrijs, promotie: w.promotie[i], advertenties: adsBudget, referral: kanalen.referral * w.refBeloning,
      attentie: i === 11 ? eind * w.attentie : 0, vast: w.vast, stagiairs: stagiairs * w.stagVergoeding, flex: flexUren * w.flexTarief, klantapp,
    };
    const kostenTotaal = Object.values(kosten).reduce((s, x) => s + x, 0);
    const resultaat = omzet - kostenTotaal;
    const opname = fulltime * 2 * w.winstPP;
    kas = kas + resultaat - opname;
    m.push({ maand: MAANDEN[i], begin, kanalen, nieuw, verloop, eind, mrr: eind * (w.prijs + w.extra), omzet, kosten, kostenTotaal, resultaat, fulltime, opname, kas, urenNodig, capaciteit, stagiairs, flexUren });
  }
  const som = (f) => m.reduce((s, x) => s + f(x), 0);
  const ft = m.findIndex((x) => x.fulltime);
  const marketing = som((x) => x.kosten.promotie + x.kosten.advertenties + x.kosten.referral + x.kosten.attentie);
  return {
    maanden: m,
    totaal: {
      start, eind: m[11].eind, nieuw: som((x) => x.nieuw), verloop: som((x) => x.verloop), mrrDec: m[11].mrr,
      omzet: som((x) => x.omzet), kosten: som((x) => x.kostenTotaal), resultaat: som((x) => x.resultaat), opname: som((x) => x.opname),
      kasLaagst: Math.min(...m.map((x) => x.kas)), kasEind: m[11].kas, piekUren: Math.max(...m.map((x) => x.urenNodig)),
      fulltimeVanaf: ft >= 0 ? MAANDEN[ft] : null, marketing, marketingPerKlant: som((x) => x.nieuw) ? marketing / som((x) => x.nieuw) : null,
      maxStagiairs: Math.max(...m.map((x) => x.stagiairs)), flexUren: som((x) => x.flexUren),
      kanalen: Object.fromEntries(["organisch", "referral", "partners", "ads", "overstap"].map((k) => [k, som((x) => x.kanalen[k])])),
    },
  };
}
