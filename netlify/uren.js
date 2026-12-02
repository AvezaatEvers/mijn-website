// Urenregistratie van Koen en Daan (/intern/ en /intern/uren.html).
// Opslag in Blobs (store "intern"), sleutel "uren":
//   { open: { koen: { start, notitie, gecheckt, gevraagd } | null, daan: … }, regels: [{ id, wie, start, eind, notitie, bron, gewijzigd }] }
// Tijden zijn ISO-tijdstempels (UTC); de browser rekent om naar Nederlandse tijd.
// Adressen (alleen ingelogd, via netlify/functions/uren.mjs):
//   GET    /intern/api/uren                  { wie, open, regels }
//   POST   /intern/api/uren/in               { notitie }               inklokken
//   POST   /intern/api/uren/uit              { eind?, notitie? }       uitklokken (eind = ander tijdstip, bijv. vergeten)
//   POST   /intern/api/uren/door             {}                        "ik werk nog": de volgende melding pas over 2 uur
//   PATCH  /intern/api/uren/open             { notitie }               notitie van de lopende sessie
//   POST   /intern/api/uren/regel            { start, eind, notitie, klant? }  handmatig toevoegen (ook vooruit plannen); klant = { id, naam }
//   PUT    /intern/api/uren/regel            { id, start, eind, notitie, klant? }
//   DELETE /intern/api/uren/regel?id=
export const SLEUTEL = "uren";
export const MENSEN = ["koen", "daan"];
export const VRAAG_NA = 2 * 3600e3; // na 2 uur: "ben je nog aan het werk?"
const MAX_DUUR = 24 * 3600e3;

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const notitie = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, 500);
const tijd = (s) => { const d = new Date(s); return isNaN(d) ? null : d; };
// Optioneel gekoppelde klant (alleen bij handmatig toevoegen of aanpassen): id en naam zoals op dat moment
const klantVan = (k) => (k && typeof k.id === "string" && k.id ? { id: k.id.slice(0, 80), naam: String(k.naam || "").slice(0, 160) } : null);

export async function leesUren(store) {
  const d = (await store.get(SLEUTEL, { type: "json" }).catch(() => null)) || {};
  d.open = d.open || {};
  d.regels = d.regels || [];
  return d;
}

// Lezen, aanpassen en alleen opslaan als niemand er intussen iets aan veranderde (etag); anders opnieuw.
export async function wijzigUren(store, fn) {
  for (let poging = 0; poging < 6; poging++) {
    const oud = typeof store.getWithMetadata === "function" ? await store.getWithMetadata(SLEUTEL, { type: "json" }).catch(() => null) : null;
    const d = (oud && oud.data) || (oud ? {} : await leesUren(store));
    d.open = d.open || {}; d.regels = d.regels || [];
    const uit = await fn(d);
    if (uit && uit.fout) return uit;
    if (typeof store.getWithMetadata !== "function") { await store.setJSON(SLEUTEL, d); return { d, uit }; }
    const r = await store.setJSON(SLEUTEL, d, oud ? { onlyIfMatch: oud.etag } : { onlyIfNew: true });
    if (!r || r.modified !== false) return { d, uit };
    await new Promise((res) => setTimeout(res, 20 + Math.random() * 40 * poging));
  }
  throw new Error("Opslaan lukte niet, probeer het opnieuw");
}

// Overlapt een periode met een andere regel (of de lopende sessie) van dezelfde persoon?
function overlap(d, wie, start, eind, behalve) {
  const s = start.getTime(), e = eind.getTime();
  const r = d.regels.find((x) => x.wie === wie && x.id !== behalve && new Date(x.start).getTime() < e && new Date(x.eind).getTime() > s);
  if (r) return r;
  const o = d.open[wie];
  // De lopende sessie loopt van het inklokken tot nu; geplande uren daarna mogen gewoon
  if (o && new Date(o.start).getTime() < e && Date.now() > s) return { start: o.start, eind: new Date().toISOString(), open: true };
  return null;
}
const tekstTijd = (iso) => new Date(iso).toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function controleer(d, wie, start, eind, behalve) {
  if (!start || !eind) return "Vul een geldige datum en tijd in.";
  if (eind <= start) return "De eindtijd moet na de begintijd liggen.";
  if (eind - start > MAX_DUUR) return "Eén regel mag hooguit 24 uur zijn.";
  const o = overlap(d, wie, start, eind, behalve);
  if (o) return o.open ? "Dit valt samen met je lopende sessie. Klok eerst uit." : `Dit overlapt met uren die je al hebt staan (${tekstTijd(o.start)} tot ${tekstTijd(o.eind).split(" ").pop()}).`;
  return null;
}

export async function urenApi(req, wie, store) {
  const url = new URL(req.url);
  const pad = url.pathname.replace(/\/+$/, "");
  const body = req.method === "GET" || req.method === "DELETE" ? {} : await req.json().catch(() => ({}));
  const nu = new Date();

  if (pad === "/intern/api/uren" && req.method === "GET") {
    const d = await leesUren(store);
    return json({ wie, open: d.open, regels: d.regels });
  }

  if (pad === "/intern/api/uren/in" && req.method === "POST") {
    const r = await wijzigUren(store, (d) => {
      if (d.open[wie]) return { fout: "Je bent al ingeklokt." };
      // Geplande uren in de toekomst mogen; alleen uren die nu al lopen blokkeren het inklokken
      const nuBezig = d.regels.find((x) => x.wie === wie && new Date(x.start) <= nu && new Date(x.eind) > nu);
      if (nuBezig) return { fout: "Je hebt nu al uren staan (" + tekstTijd(nuBezig.start) + " tot " + tekstTijd(nuBezig.eind).split(" ").pop() + ")." };
      d.open[wie] = { start: nu.toISOString(), notitie: notitie(body.notitie), gecheckt: nu.toISOString(), gevraagd: null };
    });
    return r.fout ? json(r, 400) : json({ ok: true, open: r.d.open });
  }

  if (pad === "/intern/api/uren/uit" && req.method === "POST") {
    const r = await wijzigUren(store, (d) => {
      const o = d.open[wie];
      if (!o) return { fout: "Je bent niet ingeklokt." };
      const start = new Date(o.start);
      const eind = body.eind ? tijd(body.eind) : nu;
      if (!eind || eind <= start) return { fout: "De eindtijd moet na het inklokken liggen (" + tekstTijd(o.start) + ")." };
      if (eind > new Date(nu.getTime() + 60e3)) return { fout: "De eindtijd kan niet in de toekomst liggen." };
      if (eind - start < 60e3) { d.open[wie] = null; return { kort: true }; }
      const regels = [];
      // Langer dan 24 uur kan alleen als iemand vergat uit te klokken: dan moet hij zelf een eindtijd kiezen
      if (eind - start > MAX_DUUR) return { fout: "Je bent al langer dan 24 uur ingeklokt. Kies het tijdstip waarop je stopte.", teLang: true };
      regels.push({ id: id(), wie, start: o.start, eind: eind.toISOString(), notitie: body.notitie != null ? notitie(body.notitie) : o.notitie, bron: "klok", gewijzigd: nu.toISOString() });
      d.regels.push(...regels);
      d.open[wie] = null;
      return { regel: regels[0] };
    });
    if (r.fout) return json(r, 400);
    return json({ ok: true, regel: r.uit && r.uit.regel, kort: !!(r.uit && r.uit.kort) });
  }

  if (pad === "/intern/api/uren/door" && req.method === "POST") {
    const r = await wijzigUren(store, (d) => {
      if (!d.open[wie]) return { fout: "Je bent niet ingeklokt." };
      d.open[wie].gecheckt = nu.toISOString(); d.open[wie].gevraagd = null;
    });
    return r.fout ? json(r, 400) : json({ ok: true, open: r.d.open });
  }

  if (pad === "/intern/api/uren/open" && req.method === "PATCH") {
    const r = await wijzigUren(store, (d) => {
      if (!d.open[wie]) return { fout: "Je bent niet ingeklokt." };
      d.open[wie].notitie = notitie(body.notitie);
      if (body.start) {
        const s = tijd(body.start);
        if (!s || s > nu) return { fout: "Kies een begintijd in het verleden." };
        if (nu - s > MAX_DUUR) return { fout: "De begintijd mag hooguit 24 uur geleden zijn." };
        const o = d.regels.find((x) => x.wie === wie && new Date(x.eind) > s);
        if (o) return { fout: "Die begintijd overlapt met uren die je al hebt staan." };
        d.open[wie].start = s.toISOString();
      }
    });
    return r.fout ? json(r, 400) : json({ ok: true, open: r.d.open });
  }

  if (pad === "/intern/api/uren/regel") {
    if (req.method === "POST" || req.method === "PUT") {
      const start = tijd(body.start), eind = tijd(body.eind);
      const r = await wijzigUren(store, (d) => {
        const oud = req.method === "PUT" ? d.regels.find((x) => x.id === body.id) : null;
        if (req.method === "PUT" && !oud) return { fout: "Regel niet gevonden." };
        if (oud && oud.wie !== wie) return { fout: "Je kunt alleen je eigen uren aanpassen." };
        const f = controleer(d, wie, start, eind, oud && oud.id);
        if (f) return { fout: f };
        const klant = klantVan(body.klant);
        if (oud) { Object.assign(oud, { start: start.toISOString(), eind: eind.toISOString(), notitie: notitie(body.notitie), gewijzigd: nu.toISOString() }); if (klant) oud.klant = klant; else delete oud.klant; }
        else d.regels.push({ id: id(), wie, start: start.toISOString(), eind: eind.toISOString(), notitie: notitie(body.notitie), ...(klant ? { klant } : {}), bron: "handmatig", gewijzigd: nu.toISOString() });
      });
      return r.fout ? json(r, 400) : json({ ok: true });
    }
    if (req.method === "DELETE") {
      const r = await wijzigUren(store, (d) => {
        const i = d.regels.findIndex((x) => x.id === url.searchParams.get("id"));
        if (i < 0) return { fout: "Regel niet gevonden." };
        if (d.regels[i].wie !== wie) return { fout: "Je kunt alleen je eigen uren verwijderen." };
        d.regels.splice(i, 1);
      });
      return r.fout ? json(r, 400) : json({ ok: true });
    }
  }
  return json({ fout: "Onbekend" }, 404);
}

// ---------- Voor de Claude-koppeling (uren_bekijken en uren_toevoegen) ----------
// Datum en tijd in Nederlandse tijd (JJJJ-MM-DD en UU:MM) omzetten naar een Date, met zomer- en wintertijd.
function offsetAmsterdam(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(new Date(ms)).filter((x) => x.type !== "literal").map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}
export function amsterdamNaarDatum(datum, klok) {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(datum || "").trim());
  const k = /^(\d{1,2}):(\d{2})$/.exec(String(klok || "").trim());
  if (!d || !k || Number(k[1]) > 23 || Number(k[2]) > 59) return null;
  const alsUtc = Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(k[1]), Number(k[2]));
  if (new Date(alsUtc).toISOString().slice(0, 10) !== d[0]) return null; // bijv. 31 november of maand 13
  let ms = alsUtc - offsetAmsterdam(alsUtc);
  ms = alsUtc - offsetAmsterdam(ms);
  return new Date(ms);
}
const NL = (iso, opties) => new Date(iso).toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam", ...opties });
const nlDatum = (iso) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const nlKlok = (iso) => NL(iso, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const duurTekst = (min) => Math.floor(min / 60) + ":" + String(Math.round(min % 60)).padStart(2, "0");

// Uren in Nederlandse tijd, per regel datum, van, tot, duur en notitie. Filter op persoon en periode (op begindatum).
export async function urenOverzicht(store, { wie, van, tot } = {}) {
  const d = await leesUren(store);
  const regels = d.regels
    .filter((r) => (!wie || wie === "alle" || r.wie === wie))
    .filter((r) => { const dag = nlDatum(r.start); return (!van || dag >= van) && (!tot || dag <= tot); })
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((r) => {
      const min = (new Date(r.eind) - new Date(r.start)) / 60e3;
      return { id: r.id, wie: r.wie, datum: nlDatum(r.start), van: nlKlok(r.start), tot: nlKlok(r.eind), duur: duurTekst(min), minuten: Math.round(min), notitie: r.notitie || "", klant: r.klant ? r.klant.naam : undefined, bron: r.bron || undefined, gepland: new Date(r.eind) > new Date() || undefined };
    });
  const totaal = regels.reduce((s, r) => s + r.minuten, 0);
  const open = Object.fromEntries(Object.entries(d.open || {}).filter(([w, o]) => o && (!wie || wie === "alle" || w === wie)).map(([w, o]) => [w, { sinds: nlDatum(o.start) + " " + nlKlok(o.start), notitie: o.notitie || "" }]));
  return { aantal: regels.length, totaal: duurTekst(totaal), totaalUren: Math.round(totaal / 6) / 10, regels, ingeklokt: Object.keys(open).length ? open : undefined };
}

// Meerdere regels tegelijk toevoegen voor één persoon. Elke regel wordt los gecontroleerd (ook overlap met
// bestaande uren en met eerdere regels uit dezelfde lijst); regels die niet kunnen, komen terug als afgewezen.
// Een tot-tijd vóór de van-tijd betekent: over middernacht.
export async function urenToevoegen(store, wie, lijst, bron = "claude") {
  const nu = new Date().toISOString();
  const r = await wijzigUren(store, (d) => {
    const toegevoegd = [], afgewezen = [];
    for (const [i, x] of (Array.isArray(lijst) ? lijst : []).slice(0, 200).entries()) {
      const label = { regel: i + 1, datum: x && x.datum, van: x && x.van, tot: x && x.tot };
      const start = amsterdamNaarDatum(x && x.datum, x && x.van);
      let eind = amsterdamNaarDatum(x && x.datum, x && x.tot);
      if (start && eind && eind <= start) { const volgende = new Date(Date.parse(x.datum + "T12:00:00Z") + 864e5).toISOString().slice(0, 10); eind = amsterdamNaarDatum(volgende, x.tot); }
      const f = !start || !eind ? "Gebruik datum JJJJ-MM-DD en tijden UU:MM." : controleer(d, wie, start, eind, null);
      if (f) { afgewezen.push({ ...label, reden: f }); continue; }
      const klant = klantVan(x.klant);
      const regel = { id: id(), wie, start: start.toISOString(), eind: eind.toISOString(), notitie: notitie(x.notitie), ...(klant ? { klant } : {}), bron, gewijzigd: nu };
      d.regels.push(regel);
      toegevoegd.push({ ...label, duur: duurTekst((eind - start) / 60e3), minuten: Math.round((eind - start) / 60e3), notitie: regel.notitie });
    }
    if (!toegevoegd.length) return { fout: "Geen regels toegevoegd.", afgewezen };
    return { toegevoegd, afgewezen };
  });
  if (r.fout) return r;
  const min = r.uit.toegevoegd.reduce((s, x) => s + x.minuten, 0);
  return { ok: true, toegevoegd: r.uit.toegevoegd.length, totaal: duurTekst(min), regels: r.uit.toegevoegd, afgewezen: r.uit.afgewezen.length ? r.uit.afgewezen : undefined };
}

// Eén eigen regel aanpassen. Wat niet is meegegeven, blijft zoals het was (datum, van en tot in Nederlandse tijd).
export async function urenAanpassen(store, wie, x) {
  const r = await wijzigUren(store, (d) => {
    const oud = d.regels.find((y) => y.id === (x && x.id));
    if (!oud) return { fout: "Regel niet gevonden. Gebruik uren_bekijken voor het id." };
    if (oud.wie !== wie) return { fout: "Je kunt alleen je eigen uren aanpassen." };
    const datum = x.datum || nlDatum(oud.start), van = x.van || nlKlok(oud.start), tot = x.tot || nlKlok(oud.eind);
    const start = amsterdamNaarDatum(datum, van);
    let eind = amsterdamNaarDatum(datum, tot);
    if (start && eind && eind <= start) eind = amsterdamNaarDatum(new Date(Date.parse(datum + "T12:00:00Z") + 864e5).toISOString().slice(0, 10), tot);
    const f = !start || !eind ? "Gebruik datum JJJJ-MM-DD en tijden UU:MM." : controleer(d, wie, start, eind, oud.id);
    if (f) return { fout: f };
    const voor = { datum: nlDatum(oud.start), van: nlKlok(oud.start), tot: nlKlok(oud.eind), notitie: oud.notitie || "" };
    oud.start = start.toISOString(); oud.eind = eind.toISOString(); oud.gewijzigd = new Date().toISOString();
    if (x.notitie !== undefined) oud.notitie = notitie(x.notitie);
    if (x.klant !== undefined) { const k = klantVan(x.klant); if (k) oud.klant = k; else delete oud.klant; }
    return { voor, na: { datum: nlDatum(oud.start), van: nlKlok(oud.start), tot: nlKlok(oud.eind), duur: duurTekst((eind - start) / 60e3), notitie: oud.notitie } };
  });
  return r.fout ? r : { ok: true, ...r.uit };
}

// Eigen regels verwijderen (één of meer id's). Regels van de ander of onbekende id's worden overgeslagen en gemeld.
export async function urenVerwijderen(store, wie, ids) {
  const r = await wijzigUren(store, (d) => {
    const weg = [], overgeslagen = [];
    for (const i of [...new Set((Array.isArray(ids) ? ids : [ids]).filter(Boolean))].slice(0, 200)) {
      const n = d.regels.findIndex((y) => y.id === i);
      if (n < 0) { overgeslagen.push({ id: i, reden: "Niet gevonden" }); continue; }
      if (d.regels[n].wie !== wie) { overgeslagen.push({ id: i, reden: "Niet je eigen uren" }); continue; }
      const [y] = d.regels.splice(n, 1);
      weg.push({ datum: nlDatum(y.start), van: nlKlok(y.start), tot: nlKlok(y.eind), minuten: Math.round((new Date(y.eind) - new Date(y.start)) / 60e3), notitie: y.notitie || "" });
    }
    if (!weg.length) return { fout: "Niets verwijderd.", overgeslagen };
    return { weg, overgeslagen };
  });
  if (r.fout) return r;
  return { ok: true, verwijderd: r.uit.weg.length, totaal: duurTekst(r.uit.weg.reduce((s, y) => s + y.minuten, 0)), regels: r.uit.weg, overgeslagen: r.uit.overgeslagen.length ? r.uit.overgeslagen : undefined };
}

// Voor de geplande melding: wie is al 2 uur ingeklokt sinds inklokken of de laatste "ik werk nog"?
// Reageert iemand niet, dan volgt elke 2 uur opnieuw een vraag.
export function teVragen(d, nu = Date.now()) {
  return MENSEN.filter((w) => {
    const o = d.open[w];
    if (!o) return false;
    const sinds = new Date(o.gecheckt || o.start).getTime();
    return nu - sinds >= VRAAG_NA && (!o.gevraagd || nu - new Date(o.gevraagd).getTime() >= VRAAG_NA);
  });
}
