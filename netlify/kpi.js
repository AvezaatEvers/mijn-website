// KPI-dashboard (/intern/kpi.html): het groeiplan tegenover de werkelijkheid, plus verkoop, efficiëntie en tevredenheid.
// Alles wordt berekend uit de klantgegevens, de urenregistratie en de instellingen (netlify/plan.js); er wordt niets opgeslagen.
import { vandaag, plusDagen } from "./klant-mails.js";
import { maandbedrag } from "./overzicht.js";
import { npsScore } from "./inzichten.js";
import { berekenPlan, MAANDEN } from "./plan.js";

const DAG = 864e5;
const CONTACT = ["gebeld", "geappt", "gemaild", "gesprek"];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const r1 = (n) => Math.round(n * 10) / 10;
const dagStr = (iso) => String(iso || "").slice(0, 10);
const maandVan = (iso) => String(iso || "").slice(0, 7);
const laatsteDag = (j, m) => new Date(Date.UTC(j, m + 1, 0)).toISOString().slice(0, 10);

export const HERKOMST = { google: "Google (zelf gevonden)", website: "Website", netwerk: "Eigen netwerk", aanbevolen: "Aanbevolen door klant", partner: "Partner of event", moneymonk: "MoneyMonk", advertentie: "Advertentie", trustoo: "Trustoo", anders: "Anders", onbekend: "Onbekend" };
// Hoe de herkomst van een klant meetelt bij de kanalen van het plan
export const KANAAL_VAN = { google: "organisch", website: "organisch", netwerk: "organisch", anders: "organisch", onbekend: "organisch", aanbevolen: "referral", partner: "partners", moneymonk: "partners", advertentie: "ads", trustoo: "ads" };
export const KANALEN = { organisch: "Organisch en overstap", referral: "Referral", partners: "Partners en events", ads: "Betaald (ads, Trustoo)" };

// Wanneer werd iemand klant, en wanneer stopte hij?
const klantSinds = (k) => dagStr(k.klantOp || k.start || k.aangemaakt);
const gestoptOp = (k) => (k.status === "gestopt" ? dagStr(k.gestoptOp || k.gewijzigd || "") : "");
const ooitKlant = (k) => k.status === "klant" || k.status === "gestopt";
function actiefOp(k, dag) {
  if (!ooitKlant(k)) return false;
  const s = klantSinds(k);
  if (!s || s > dag) return false;
  const g = gestoptOp(k);
  return !(k.status === "gestopt" && (!g || g <= dag));
}

// Leads: alles wat via een aanvraag, voorstel of als lead binnenkwam (direct als klant ingevoerd telt niet)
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

const duurUren = (r) => Math.max(0, (Date.parse(r.eind) - Date.parse(r.start)) / 36e5);
function mediaan(l) { if (!l.length) return null; const s = l.slice().sort((a, b) => a - b), h = Math.floor(s.length / 2); return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }
const naamVan = (k) => k.bedrijf || k.naam;

export function kpi(klanten, uren, inst, opties = {}) {
  const w = inst.waarden;
  const nu = opties.nu || vandaag();
  const wie = ["koen", "daan"].includes(opties.wie) ? opties.wie : "alle";
  const dagen = [30, 90, 365].includes(Number(opties.dagen)) ? Number(opties.dagen) : 90;
  const nuMs = opties.nuMs || Date.now();
  const alleRegels = (uren && uren.regels ? uren.regels : []).filter((r) => r.eind && Date.parse(r.eind) <= nuMs);
  const mijn = klanten.filter((k) => wie === "alle" || k.boekhouder === wie);
  const urenRegels = alleRegels.filter((r) => wie === "alle" || r.wie === wie);
  const actief = mijn.filter((k) => actiefOp(k, nu));
  const mrr = actief.reduce((s, k) => s + maandbedrag(k), 0);

  // ---------- Groeiplan (altijd voor Koen en Daan samen) ----------
  const jaar = w.jaar, jStr = String(jaar);
  const jaarBegin = jStr + "-01-01", vorigJaarEind = (jaar - 1) + "-12-31";
  const voorStart = nu < jaarBegin;
  // Vóór het planjaar: de klanten van nu, behalve wie pas in het planjaar start (die vallen onder de overstapactie in januari)
  const startAuto = klanten.filter((k) => actiefOp(k, voorStart ? nu : vorigJaarEind) && !(voorStart && dagStr(k.start) >= jaarBegin)).length;
  const start = w.startKlanten == null ? startAuto : w.startKlanten;
  const plan = berekenPlan(w, start);
  const huidigIdx = nu.slice(0, 4) === jStr ? Number(nu.slice(5, 7)) - 1 : nu > jStr + "-12-31" ? 11 : -1;
  const werkelijk = MAANDEN.map((_, i) => {
    if (i > huidigIdx) return null;
    const m = jStr + "-" + String(i + 1).padStart(2, "0");
    const eindDag = i === huidigIdx && nu.slice(0, 7) === m ? nu : laatsteDag(jaar, i);
    const act = klanten.filter((k) => actiefOp(k, eindDag));
    const nieuwL = klanten.filter((k) => ooitKlant(k) && maandVan(klantSinds(k)) === m);
    return {
      eind: act.length, mrr: act.reduce((s, k) => s + maandbedrag(k), 0), nieuw: nieuwL.length,
      gestopt: klanten.filter((k) => maandVan(gestoptOp(k)) === m).length,
      leads: klanten.filter((k) => isLead(k) && maandVan(leadOp(k)) === m).length,
      uren: r1(alleRegels.filter((r) => maandVan(r.start) === m).reduce((s, r) => s + duurUren(r), 0)),
      kanalen: Object.fromEntries(Object.keys(KANALEN).map((c) => [c, nieuwL.filter((k) => (KANAAL_VAN[k.herkomst || "onbekend"] || "organisch") === c).length])),
    };
  });
  const ytd = (f) => werkelijk.reduce((s, x) => s + (x ? f(x) : 0), 0);
  const planYtd = (f) => plan.maanden.slice(0, huidigIdx + 1).reduce((s, x) => s + f(x), 0);
  const nuPlan = huidigIdx >= 0 ? plan.maanden[huidigIdx] : null;
  // Doel: hoeveel netto per maand nodig om het eigen doel te halen
  const restMnd = huidigIdx >= 11 ? 0 : 12 - Math.max(0, huidigIdx + 1);
  const klantenNu = klanten.filter((k) => actiefOp(k, nu)).length;
  const laatste3 = [];
  for (let i = 2; i >= 0; i--) { const d = new Date(Date.parse(nu.slice(0, 7) + "-01T12:00:00Z")); d.setUTCMonth(d.getUTCMonth() - i); laatste3.push(d.toISOString().slice(0, 7)); }
  const tempo = laatste3.reduce((s, m) => s + klanten.filter((k) => ooitKlant(k) && maandVan(klantSinds(k)) === m).length - klanten.filter((k) => maandVan(gestoptOp(k)) === m).length, 0) / 3;
  const groeiplan = {
    jaar, scenario: inst.scenarioNaam, start, startAuto, startHandmatig: w.startKlanten != null, voorStart, huidigIdx,
    plan: plan.maanden.map((x) => ({ maand: x.maand, begin: x.begin, nieuw: x.nieuw, kanalen: x.kanalen, verloop: x.verloop, eind: x.eind, mrr: x.mrr, omzet: x.omzet, kosten: x.kostenTotaal, resultaat: x.resultaat, kas: x.kas, fulltime: x.fulltime, urenNodig: x.urenNodig, capaciteit: x.capaciteit, stagiairs: x.stagiairs, flexUren: x.flexUren, marketing: x.kosten.promotie + x.kosten.advertenties + x.kosten.referral + x.kosten.attentie })),
    totaal: plan.totaal, werkelijk,
    stand: {
      klanten: klantenNu, planKlanten: nuPlan ? nuPlan.eind : start, verschil: nuPlan ? klantenNu - Math.round(nuPlan.eind) : null,
      nieuwYtd: ytd((x) => x.nieuw), planNieuwYtd: planYtd((x) => x.nieuw), gestoptYtd: ytd((x) => x.gestopt), planVerloopYtd: planYtd((x) => x.verloop),
      mrr: klanten.filter((k) => actiefOp(k, nu)).reduce((s, k) => s + maandbedrag(k), 0), planMrr: nuPlan ? nuPlan.mrr : null,
      omzetYtd: ytd((x) => x.mrr), planOmzetYtd: planYtd((x) => x.omzet),
      kanalenYtd: Object.fromEntries(Object.keys(KANALEN).map((c) => [c, ytd((x) => x.kanalen[c])])),
      planKanalenYtd: { organisch: planYtd((x) => x.kanalen.organisch + x.kanalen.overstap), referral: planYtd((x) => x.kanalen.referral), partners: planYtd((x) => x.kanalen.partners), ads: planYtd((x) => x.kanalen.ads) },
    },
    doel: { aantal: w.doelKlanten, nodigPerMaand: restMnd ? Math.max(0, Math.ceil((w.doelKlanten - klantenNu) / restMnd)) : null, restMnd, tempo: r1(tempo), prognose: Math.round(klantenNu + tempo * restMnd), planEind: plan.totaal.eind },
    kanaalNamen: KANALEN,
  };

  // ---------- Verkoop (gekozen periode) ----------
  const vanaf = plusDagen(nu, -dagen);
  const leads = mijn.filter((k) => isLead(k) && dagStr(leadOp(k)) >= vanaf);
  const gewonnen = leads.filter(ooitKlant);
  const verloren = leads.filter((k) => k.status === "verloren");
  const doorloop = gewonnen.map((k) => (Date.parse(klantSinds(k)) - Date.parse(dagStr(leadOp(k)))) / DAG).filter((d) => d >= 0);
  const reactie = leads.filter(vraagtReactie);
  const snel = reactie.filter((k) => { const c = eersteContact(k); return c && Date.parse(c) - Date.parse(leadOp(k)) <= w.reactieUren * 36e5; });
  const metUitkomst = leads.filter((k) => k.afspraak && k.afspraak.uitkomst);
  const noShow = metUitkomst.filter((k) => k.afspraak.uitkomst === "noshow").length;
  const open = mijn.filter((k) => k.status === "prospect");
  const verkoop = {
    funnel: {
      leads: leads.length,
      contact: leads.filter((k) => eersteContact(k) || hadGesprek(k) || k.voorstel || ooitKlant(k)).length,
      gesprek: leads.filter((k) => hadGesprek(k) || ooitKlant(k)).length,
      voorstel: leads.filter((k) => k.voorstel || ooitKlant(k)).length,
      klant: gewonnen.length, verloren: verloren.length, open: leads.filter((k) => k.status === "prospect").length,
    },
    conversie: pct(gewonnen.length, gewonnen.length + verloren.length),
    doorloopDagen: doorloop.length ? Math.round(mediaan(doorloop)) : null,
    reactie: { binnen: snel.length, totaal: reactie.length, pct: pct(snel.length, reactie.length) },
    noShow: { aantal: noShow, totaal: metUitkomst.length, pct: pct(noShow, metUitkomst.length) },
    pijplijn: open.filter((k) => k.voorstel).reduce((s, k) => s + maandbedrag(k), 0),
    pijplijnAantal: open.filter((k) => k.voorstel).length,
    openLeads: open.length,
  };

  // ---------- Efficiëntie (laatste 30 dagen) ----------
  const grens30 = nuMs - 30 * DAG;
  const uren30 = urenRegels.filter((r) => Date.parse(r.start) >= grens30).reduce((s, r) => s + duurUren(r), 0);
  const ditJaar = nu.slice(0, 4);
  const urenJaar = {};
  for (const p of ["koen", "daan"]) {
    if (wie !== "alle" && wie !== p) continue;
    urenJaar[p] = Math.round(alleRegels.filter((r) => r.wie === p && r.start.slice(0, 4) === ditJaar).reduce((s, r) => s + duurUren(r), 0));
  }
  const dagInJaar = Math.round((Date.parse(nu) - Date.parse(ditJaar + "-01-01")) / DAG) + 1;
  const gestopt12 = mijn.filter((k) => gestoptOp(k) && gestoptOp(k) > plusDagen(nu, -365)).length;
  let somActief = 0;
  for (let i = 0; i < 12; i++) somActief += mijn.filter((k) => actiefOp(k, plusDagen(nu, -30 * i))).length;
  const efficientie = {
    uren30: r1(uren30),
    minutenPerKlant: actief.length && uren30 ? Math.round((uren30 * 60) / actief.length) : null,
    omzetPerUur: uren30 ? Math.round(mrr / uren30) : null,
    omzetPerUurDoel: Math.round((w.prijs + w.extra) / (w.minutenPerKlant / 60)),
    urenJaar, urencriteriumOpSchema: Math.round((w.urencriterium * dagInJaar) / 365),
    churn: somActief ? r1((gestopt12 / (somActief / 12)) * 100) : null, gestopt12,
  };

  // ---------- Tevredenheid ----------
  const npsLijst = Object.values(mijn.flatMap((k) => (k.nps || []).map((x) => ({ ...x, klantId: k.id })))
    .filter((x) => dagStr(x.op) >= plusDagen(nu, -365))
    .reduce((acc, x) => { if (!acc[x.klantId] || acc[x.klantId].op < x.op) acc[x.klantId] = x; return acc; }, {}));
  const contacten30 = mijn.flatMap((k) => k.contacten || []).filter((c) => dagStr(c.op) >= plusDagen(nu, -30));
  const tevredenheid = {
    nps: npsScore(npsLijst),
    contactPerKlant: actief.length ? r1(contacten30.length / actief.length) : null,
    klachten30: contacten30.filter((c) => ["klacht", "probleem"].includes(c.soort)).length,
  };

  const herkomst = Object.entries(actief.reduce((acc, k) => { const h = HERKOMST[k.herkomst] ? k.herkomst : "onbekend"; acc[h] = (acc[h] || 0) + 1; return acc; }, {}))
    .map(([s, n]) => ({ sleutel: s, label: HERKOMST[s], aantal: n })).sort((a, b) => b.aantal - a.aantal);
  const perBoekhouder = ["koen", "daan"].map((p) => {
    const l = klanten.filter((k) => k.boekhouder === p && actiefOp(k, nu));
    return { wie: p, klanten: l.length, mrr: l.reduce((s, k) => s + maandbedrag(k), 0) };
  });

  // ---------- Actiepunten: alleen wat nu aandacht vraagt ----------
  const acties = [];
  const voeg = (ernst, titel, tekst, link) => acties.push({ ernst, titel, tekst, link });
  const nuIso = new Date(nuMs).toISOString();
  const teLaat = open.filter((k) => vraagtReactie(k) && !eersteContact(k) && nuMs - Date.parse(leadOp(k)) > w.reactieUren * 36e5);
  if (teLaat.length) voeg(3, `${teLaat.length} ${teLaat.length === 1 ? "aanvraag wacht" : "aanvragen wachten"} langer dan ${String(w.reactieUren).replace(".", ",")} uur op contact`, teLaat.slice(0, 3).map(naamVan).join(", ") + (teLaat.length > 3 ? " en meer" : ""), teLaat.length === 1 ? "/intern/klant.html?id=" + encodeURIComponent(teLaat[0].id) : "/intern/klanten.html");
  const geenUitkomst = mijn.filter((k) => k.afspraak && k.afspraak.start && k.afspraak.status !== "geannuleerd" && !k.afspraak.uitkomst && k.afspraak.start < nuIso && k.status === "prospect");
  if (geenUitkomst.length) voeg(2, `${geenUitkomst.length} ${geenUitkomst.length === 1 ? "kennismaking" : "kennismakingen"} zonder uitkomst`, "Zet 'Gesprek gehad' of 'Niet gekomen', anders kloppen trechter en no-show niet.", "/intern/beschikbaarheid.html#afspraken");
  const oudVoorstel = open.filter((k) => k.voorstel && nuMs - Date.parse(k.voorstel.op) > 7 * DAG);
  if (oudVoorstel.length) voeg(2, `${oudVoorstel.length} ${oudVoorstel.length === 1 ? "voorstel staat" : "voorstellen staan"} langer dan een week open`, "Samen €" + Math.round(oudVoorstel.reduce((s, k) => s + maandbedrag(k), 0)) + " per maand. Bel na, of zet op verloren.", "/intern/klanten.html");
  if (voorStart) {
    const perJan = klanten.filter((k) => ooitKlant(k) && dagStr(k.start) >= jaarBegin && dagStr(k.start) <= jStr + "-01-31").length;
    if (perJan < w.overstappers) voeg(2, `Overstapactie: ${perJan} van de ${Math.round(w.overstappers)} overstappers per 1 januari binnen`, "Het plan rekent op deze extra klanten in januari. Telt klanten met een startdatum in januari " + jaar + ".", "/intern/klanten.html");
  } else if (nuPlan && klantenNu < Math.round(nuPlan.eind) - 1) {
    voeg(nuPlan.eind - klantenNu > 5 ? 3 : 2, `${Math.round(nuPlan.eind) - klantenNu} klanten achter op het plan`, `Plan voor eind ${nuPlan.maand}: ${Math.round(nuPlan.eind)}, nu ${klantenNu}. Kijk bij Kanalen welk kanaal achterblijft.`, "#plan");
  }
  // Capaciteit de komende 3 maanden volgens plan
  const komend = plan.maanden.slice(Math.max(0, huidigIdx + 1), Math.max(0, huidigIdx + 1) + 3).find((x) => x.urenNodig > x.capaciteit);
  if (komend) voeg(2, `Capaciteit: in ${komend.maand} ongeveer ${Math.round(komend.urenNodig)} uur klantwerk nodig`, `Jullie hebben er ${Math.round(komend.capaciteit)}. Regel op tijd een stagiair of flexhulp.`, "#plan");
  const zonderHerkomst = klanten.filter((k) => (ooitKlant(k) || k.status === "prospect") && !k.herkomst).length;
  if (zonderHerkomst) voeg(1, `${zonderHerkomst} ${zonderHerkomst === 1 ? "klant of lead" : "klanten en leads"} zonder herkomst`, "Vul 'Hoe kwam deze binnen?' in, anders tellen ze als organisch en klopt de vergelijking per kanaal niet.", "/intern/klanten.html");
  if (verkoop.reactie.pct != null && verkoop.reactie.pct < w.reactieDoel * 100 && verkoop.reactie.totaal >= 3) voeg(2, `Reactie op aanvragen: ${verkoop.reactie.pct}% op tijd`, `Doel ${Math.round(w.reactieDoel * 100)}% binnen ${String(w.reactieUren).replace(".", ",")} uur. Leg contact meteen vast, anders telt het niet.`, null);
  const minPK = efficientie.minutenPerKlant;
  if (minPK != null && actief.length >= 10 && minPK > w.minutenPerKlant * 1.5) voeg(1, `${minPK} minuten werk per klant per maand`, `Doel ${w.minutenPerKlant}. Kijk welk werk te automatiseren of te standaardiseren is.`, "/intern/uren.html");
  for (const [p, u] of Object.entries(efficientie.urenJaar)) {
    if (dagInJaar > 60 && u < efficientie.urencriteriumOpSchema * 0.8) voeg(1, `Urencriterium ${p === "koen" ? "Koen" : "Daan"}: ${u} uur, op schema is ${efficientie.urencriteriumOpSchema}`, "Klok ook sales, marketing en administratie: dat telt mee.", "/intern/uren.html");
  }
  acties.sort((a, b) => b.ernst - a.ernst);

  return {
    nu, wie, dagen, doelen: { minutenPerKlant: w.minutenPerKlant, reactieUren: w.reactieUren, reactieDoel: w.reactieDoel, conversieDoel: w.conversieDoel, noShowMax: w.noShowMax, churnMax: w.churnMax, npsDoel: w.npsDoel, urencriterium: w.urencriterium },
    groei: { klanten: actief.length, mrr, arr: mrr * 12, gemiddeld: actief.length ? Math.round(mrr / actief.length) : null },
    groeiplan, verkoop, efficientie, tevredenheid, herkomst, perBoekhouder, acties: acties.slice(0, 8),
  };
}
