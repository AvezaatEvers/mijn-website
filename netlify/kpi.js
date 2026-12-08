// KPI-dashboard (/intern/kpi.html): groei, omzet, verkoop, efficiëntie en tevredenheid.
// Alles wordt berekend uit de klantgegevens en de urenregistratie; er wordt niets opgeslagen.
// Doelen komen uit het groeiplan 2027: 250 klanten eind 2027 en ongeveer 45 minuten werk per klant per maand.
import { vandaag, plusDagen } from "./klant-mails.js";
import { maandbedrag } from "./overzicht.js";
import { npsScore } from "./inzichten.js";

export const DOELEN = { klanten: 250, klantenDatum: "2027-12-31", minutenPerKlant: 45, reactieUren: 2, urencriterium: 1225 };

const DAG = 864e5;
const CONTACT = ["gebeld", "geappt", "gemaild", "gesprek"];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const dagStr = (iso) => String(iso || "").slice(0, 10);
const maandVan = (iso) => String(iso || "").slice(0, 7);

function maandenTerug(nu, n) {
  const [j, m] = nu.split("-").map(Number), uit = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(j, m - 1 - i, 1));
    uit.push(d.toISOString().slice(0, 7));
  }
  return uit;
}
function laatsteDag(maand) { const [j, m] = maand.split("-").map(Number); return new Date(Date.UTC(j, m, 0)).toISOString().slice(0, 10); }
function maandenTot(nu, datum) {
  const [j1, m1] = nu.split("-").map(Number), [j2, m2] = datum.split("-").map(Number);
  return Math.max(1, (j2 - j1) * 12 + (m2 - m1) + 1);
}

// Wanneer werd iemand klant, en wanneer stopte hij?
const klantSinds = (k) => dagStr(k.klantOp || k.start || k.aangemaakt);
const gestoptOp = (k) => (k.status === "gestopt" ? dagStr(k.gestoptOp || k.gewijzigd || "") : "");
function actiefOp(k, dag) {
  if (k.status !== "klant" && k.status !== "gestopt") return false;
  const s = klantSinds(k);
  if (!s || s > dag) return false;
  const g = gestoptOp(k);
  return !(k.status === "gestopt" && (!g || g <= dag));
}

// Leads: alles wat via een aanvraag, voorstel of als lead binnenkwam (klanten die direct als klant zijn ingevoerd tellen niet mee)
const isLead = (k) => !!(k.lead || k.voorstel || k.status === "prospect" || k.status === "verloren");
const leadOp = (k) => (k.lead && k.lead.op) || (k.voorstel && k.voorstel.op) || k.aangemaakt || "";
function eersteContact(k) {
  const a = (k.tijdlijn || []).filter((t) => CONTACT.includes(t.soort)).map((t) => t.op);
  const b = (k.contacten || []).map((c) => c.op);
  return a.concat(b).sort()[0] || null;
}
const hadGesprek = (k) => (k.afspraak && k.afspraak.uitkomst === "gehouden") || (k.tijdlijn || []).some((t) => t.soort === "gesprek") || (k.contacten || []).some((c) => c.kanaal === "gesprek");
// Alleen aanvragen waarop wij moesten reageren (formulier, prijscheck, Trustoo); wie zelf een kennismaking boekte niet
const vraagtReactie = (k) => k.lead && (["kennismaking", "prijscheck"].includes(k.lead.bron) || k.herkomst === "trustoo");

function duurUren(r) { return Math.max(0, (Date.parse(r.eind) - Date.parse(r.start)) / 36e5); }
function mediaan(l) { if (!l.length) return null; const s = l.slice().sort((a, b) => a - b), h = Math.floor(s.length / 2); return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }

const HERKOMST = { moneymonk: "MoneyMonk", trustoo: "Trustoo", netwerk: "Eigen netwerk", google: "Google", website: "Website", anders: "Anders" };

export function kpi(klanten, uren, wie = "alle", dagen = 90, nu = vandaag()) {
  const van = (k) => wie === "alle" || k.boekhouder === wie;
  const mijn = klanten.filter(van);
  const urenRegels = (uren && uren.regels ? uren.regels : []).filter((r) => (wie === "alle" || r.wie === wie) && r.eind && Date.parse(r.eind) <= Date.now());

  // ---------- Klanten en omzet ----------
  const actief = mijn.filter((k) => actiefOp(k, nu));
  const mrr = actief.reduce((s, k) => s + maandbedrag(k), 0);
  const maanden = maandenTerug(nu, 12).map((m) => {
    const eind = m === maandVan(nu) ? nu : laatsteDag(m);
    const act = mijn.filter((k) => actiefOp(k, eind));
    return {
      maand: m,
      actief: act.length,
      mrr: act.reduce((s, k) => s + maandbedrag(k), 0),
      nieuw: mijn.filter((k) => (k.status === "klant" || k.status === "gestopt") && maandVan(klantSinds(k)) === m).length,
      gestopt: mijn.filter((k) => maandVan(gestoptOp(k)) === m).length,
      leads: mijn.filter((k) => isLead(k) && maandVan(leadOp(k)) === m).length,
      uren: Math.round(urenRegels.filter((r) => maandVan(r.start) === m).reduce((s, r) => s + duurUren(r), 0) * 10) / 10,
    };
  });
  const vorigeMaand = maanden[maanden.length - 2] || { actief: 0, mrr: 0 };
  const jaarGeleden = mijn.filter((k) => actiefOp(k, plusDagen(nu, -365)));

  // Churn: gestopte klanten in de laatste 12 maanden, gedeeld door het gemiddeld aantal klanten
  const gestopt12 = mijn.filter((k) => gestoptOp(k) && gestoptOp(k) > plusDagen(nu, -365)).length;
  const gemActief = maanden.reduce((s, m) => s + m.actief, 0) / maanden.length;
  const churn = gemActief ? Math.round((gestopt12 / gemActief) * 1000) / 10 : null;

  // Doel 250 klanten (de doelen gelden voor Koen en Daan samen; per persoon de helft)
  const doelAantal = wie === "alle" ? DOELEN.klanten : Math.round(DOELEN.klanten / 2);
  const restMaanden = maandenTot(nu, DOELEN.klantenDatum);
  const nieuw3 = maanden.slice(-3).reduce((s, m) => s + m.nieuw - m.gestopt, 0) / 3;
  const nodigPerMaand = Math.max(0, Math.ceil((doelAantal - actief.length) / restMaanden));
  const prognose = Math.round(actief.length + nieuw3 * restMaanden);

  // ---------- Verkoop (gekozen periode) ----------
  const vanaf = plusDagen(nu, -dagen);
  const leads = mijn.filter((k) => isLead(k) && dagStr(leadOp(k)) >= vanaf);
  const gewonnen = leads.filter((k) => k.status === "klant" || k.status === "gestopt");
  const verloren = leads.filter((k) => k.status === "verloren");
  const doorloop = gewonnen.map((k) => (Date.parse(klantSinds(k)) - Date.parse(dagStr(leadOp(k)))) / DAG).filter((d) => d >= 0);
  const reactie = leads.filter(vraagtReactie);
  const snel = reactie.filter((k) => { const c = eersteContact(k); return c && Date.parse(c) - Date.parse(leadOp(k)) <= DOELEN.reactieUren * 36e5; });
  const funnel = {
    leads: leads.length,
    contact: leads.filter((k) => eersteContact(k) || hadGesprek(k) || k.voorstel || gewonnen.includes(k)).length,
    gesprek: leads.filter((k) => hadGesprek(k) || gewonnen.includes(k)).length,
    voorstel: leads.filter((k) => k.voorstel || gewonnen.includes(k)).length,
    klant: gewonnen.length,
    verloren: verloren.length,
    open: leads.filter((k) => k.status === "prospect").length,
  };
  const verkoop = {
    funnel,
    conversie: pct(gewonnen.length, gewonnen.length + verloren.length),
    doorloopDagen: doorloop.length ? Math.round(mediaan(doorloop)) : null,
    reactie: { binnen: snel.length, totaal: reactie.length, pct: pct(snel.length, reactie.length) },
    noShow: (() => {
      const a = leads.filter((k) => k.afspraak && k.afspraak.uitkomst);
      return { aantal: a.filter((k) => k.afspraak.uitkomst === "noshow").length, totaal: a.length, pct: pct(a.filter((k) => k.afspraak.uitkomst === "noshow").length, a.length) };
    })(),
    pijplijn: mijn.filter((k) => k.status === "prospect" && k.voorstel).reduce((s, k) => s + maandbedrag(k), 0),
    pijplijnAantal: mijn.filter((k) => k.status === "prospect" && k.voorstel).length,
  };

  // ---------- Efficiëntie (laatste 30 dagen) ----------
  const grens30 = Date.now() - 30 * DAG;
  const uren30 = urenRegels.filter((r) => Date.parse(r.start) >= grens30).reduce((s, r) => s + duurUren(r), 0);
  const jaar = nu.slice(0, 4);
  const urenJaar = {};
  for (const p of ["koen", "daan"]) {
    if (wie !== "alle" && wie !== p) continue;
    urenJaar[p] = Math.round((uren && uren.regels ? uren.regels : []).filter((r) => r.wie === p && r.start.slice(0, 4) === jaar && Date.parse(r.eind) <= Date.now()).reduce((s, r) => s + duurUren(r), 0));
  }
  const dagInJaar = Math.round((Date.parse(nu) - Date.parse(jaar + "-01-01")) / DAG) + 1;
  const efficientie = {
    uren30: Math.round(uren30 * 10) / 10,
    minutenPerKlant: actief.length && uren30 ? Math.round((uren30 * 60) / actief.length) : null,
    omzetPerUur: uren30 ? Math.round(mrr / uren30) : null,
    urenJaar,
    urencriteriumOpSchema: Math.round((DOELEN.urencriterium * dagInJaar) / 365),
  };

  // ---------- Tevredenheid ----------
  const npsLijst = Object.values(mijn.flatMap((k) => (k.nps || []).map((x) => ({ ...x, klantId: k.id })))
    .filter((x) => dagStr(x.op) >= plusDagen(nu, -365))
    .reduce((acc, x) => { if (!acc[x.klantId] || acc[x.klantId].op < x.op) acc[x.klantId] = x; return acc; }, {}));
  const contacten30 = mijn.flatMap((k) => k.contacten || []).filter((c) => dagStr(c.op) >= plusDagen(nu, -30));
  const tevredenheid = {
    nps: npsScore(npsLijst),
    contactPerKlant: actief.length ? Math.round((contacten30.length / actief.length) * 10) / 10 : null,
    klachten30: contacten30.filter((c) => ["klacht", "probleem"].includes(c.soort)).length,
  };

  // ---------- Mix ----------
  const herkomst = Object.entries(actief.reduce((acc, k) => { const h = k.herkomst || "onbekend"; acc[h] = (acc[h] || 0) + 1; return acc; }, {}))
    .map(([s, n]) => ({ sleutel: s, label: HERKOMST[s] || "Onbekend", aantal: n })).sort((a, b) => b.aantal - a.aantal);
  const perBoekhouder = ["koen", "daan"].map((p) => {
    const l = klanten.filter((k) => k.boekhouder === p && actiefOp(k, nu));
    return { wie: p, klanten: l.length, mrr: l.reduce((s, k) => s + maandbedrag(k), 0) };
  });

  return {
    nu, wie, dagen, doelen: DOELEN,
    groei: {
      klanten: actief.length, klantenVorigeMaand: vorigeMaand.actief, klantenJaarGeleden: jaarGeleden.length,
      mrr, mrrVorigeMaand: vorigeMaand.mrr, arr: mrr * 12, gemiddeld: actief.length ? Math.round(mrr / actief.length) : null,
      churn, gestopt12,
      doel: { aantal: doelAantal, datum: DOELEN.klantenDatum, pct: pct(actief.length, doelAantal), restMaanden, nodigPerMaand, tempo: Math.round(nieuw3 * 10) / 10, prognose },
    },
    maanden, verkoop, efficientie, tevredenheid, herkomst, perBoekhouder,
  };
}
