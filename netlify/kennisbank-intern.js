// Kennisbank in het dashboard (/intern/kennisbank.html). Alleen ingelogd; netlify/functions/kennisbank-intern.mjs controleert de inlog.
//   GET    /intern/api/kennisbank                    lijst met artikelen, categorieën en alle artikelen voor "Lees ook"
//   GET    /intern/api/kennisbank/artikel?id=        één artikel (concept, met de gepubliceerde versie in .live)
//   POST   /intern/api/kennisbank/artikel            { titel }  nieuw concept
//   PUT    /intern/api/kennisbank/artikel            { artikel, basis }  concept opslaan (basis = .gewijzigd bij openen; anders conflict)
//   DELETE /intern/api/kennisbank/artikel?id=        verwijderen (ook van de site)
//   POST   /intern/api/kennisbank/publiceer          { id }  concept wordt de versie op de site
//   POST   /intern/api/kennisbank/offline            { id }  van de site halen, concept blijft
//   POST   /intern/api/kennisbank/voorbeeld          { artikel }  volledige pagina als HTML
//   POST   /intern/api/kennisbank/foto?maat=800|1600&id=   webp-bestand als body; geeft { id }
import { LIJST, ART, FOTO, SJABLOON, SITE, nieuwId, maakSlug, geldigeSlug, lijstRegel, momentopname, pagina, seoCheck, BLOKKEN } from "../assets/kennisbank-kern.js";
import { log } from "./logboek.js";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const NAMEN = { koen: "Koen", daan: "Daan" };
const STR = (v, max) => String(v == null ? "" : v).replace(/\r/g, "").slice(0, max);

async function leesLijst(store) { return (await store.get(LIJST, { type: "json" }).catch(() => null)) || []; }
async function schrijfRegel(store, artikel, weg = false) {
  for (let poging = 0; poging < 6; poging++) {
    const oud = typeof store.getWithMetadata === "function" ? await store.getWithMetadata(LIJST, { type: "json" }).catch(() => null) : null;
    const lijst = oud ? oud.data || [] : await leesLijst(store);
    const i = lijst.findIndex((x) => x.id === artikel.id);
    if (weg) { if (i >= 0) lijst.splice(i, 1); } else if (i >= 0) lijst[i] = lijstRegel(artikel); else lijst.unshift(lijstRegel(artikel));
    if (typeof store.getWithMetadata !== "function") { await store.setJSON(LIJST, lijst); return lijst; }
    const r = await store.setJSON(LIJST, lijst, oud ? { onlyIfMatch: oud.etag } : { onlyIfNew: true });
    if (!r || r.modified !== false) return lijst;
    await new Promise((r) => setTimeout(r, 20 + Math.random() * 40 * poging));
  }
  throw new Error("Opslaan lukte niet, probeer het opnieuw");
}

// Opschonen van wat de editor stuurt: alleen bekende velden en bloksoorten
function schoon(a, oud) {
  const blok = (b) => {
    if (!b || !BLOKKEN.includes(b.type)) return null;
    const x = { id: STR(b.id || nieuwId(), 40), type: b.type };
    for (const k of ["tekst", "titel", "items", "rijen", "bijschrift", "vraag", "antwoord", "url", "bron", "alt", "stijl"]) if (b[k] != null) x[k] = STR(b[k], k === "tekst" || k === "antwoord" || k === "rijen" ? 20000 : 2000);
    if (b.type === "html" && b.html != null) x.html = STR(b.html, 50000);
    if (b.type === "kop") x.niveau = b.niveau === 3 ? 3 : 2;
    if (b.type === "tabel") x.kopRij = b.kopRij !== false;
    if (b.type === "foto") { x.foto = b.foto && /^[a-z0-9]{6,40}$/.test(b.foto.id) ? { id: b.foto.id, b: +b.foto.b || 1600, h: +b.foto.h || 1000 } : null; x.breed = !!b.breed; }
    return x;
  };
  return {
    ...oud,
    slug: maakSlug(a.slug || "") || oud.slug,
    titel: STR(a.titel, 200), kruimel: STR(a.kruimel, 80), intro: STR(a.intro, 2000),
    seoTitel: STR(a.seoTitel, 120), ogTitel: STR(a.ogTitel, 120), metaBeschrijving: STR(a.metaBeschrijving, 300), focus: STR(a.focus, 80),
    samenvatting: STR(a.samenvatting, 300), categorie: STR(a.categorie, 40),
    foto: a.foto && /^[a-z0-9]{6,40}$/.test(a.foto.id) ? { id: a.foto.id, b: +a.foto.b || 1600, h: +a.foto.h || 1000 } : null,
    fotoAlt: STR(a.fotoAlt, 300),
    auteurs: (Array.isArray(a.auteurs) ? a.auteurs : []).filter((x) => x === "koen" || x === "daan"),
    blokken: (Array.isArray(a.blokken) ? a.blokken : []).slice(0, 400).map(blok).filter(Boolean),
    leesOok: (Array.isArray(a.leesOok) ? a.leesOok : []).filter((h) => /^\/kennisbank\/[a-z0-9-]+$/.test(h)).slice(0, 3),
    voetTitel: STR(a.voetTitel, 120), voetTekst: STR(a.voetTekst, 300),
    noindex: !!a.noindex,
  };
}

// Alle artikelen op de site (vaste en uit het dashboard), uit het kennisbankoverzicht
let alleCache = null;
export async function alleArtikelen(origin) {
  if (alleCache && Date.now() - alleCache.op < 5 * 60e3 && alleCache.origin === origin) return alleCache.lijst;
  const html = await fetch(origin + "/kennisbank/", { headers: { "Cache-Control": "no-cache" } }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
  const lijst = [];
  for (const m of html.matchAll(/<a class="card article-card" href="([^"]+)">([\s\S]*?)<\/a>/g)) {
    const t = (re) => ((m[2].match(re) || [])[1] || "").replace(/<[^>]+>/g, "").replace(/&shy;/g, "").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();
    lijst.push({ href: m[1].replace(/\.html$/, ""), titel: t(/<h2[^>]*>([\s\S]*?)<\/h2>/), samenvatting: t(/<p>([\s\S]*?)<\/p>/), categorie: t(/<span class="pill">([\s\S]*?)<\/span>/).replace(/ · .*/, "") });
  }
  alleCache = { op: Date.now(), origin, lijst };
  return lijst;
}

let sjabloonCache = null;
export async function sjabloon(origin) {
  if (sjabloonCache && Date.now() - sjabloonCache.op < 10 * 60e3 && sjabloonCache.origin === origin) return sjabloonCache.html;
  const r = await fetch(origin + SJABLOON);
  if (!r.ok) throw new Error("Sjabloon niet gevonden (" + r.status + ")");
  const html = await r.text();
  sjabloonCache = { op: Date.now(), origin, html };
  return html;
}

async function meldIndexNow(urls) {
  const SLEUTEL = "f42ea39f717d4a22b4a55ec378b1aa2e";
  const r = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: SLEUTEL, keyLocation: `${SITE}/${SLEUTEL}.txt`, urlList: urls }),
  });
  return r.status === 200 || r.status === 202;
}

export async function kennisbankApi(req, wie, store, opties = {}) {
  const url = new URL(req.url);
  const pad = url.pathname.replace(/\/+$/, "");
  const origin = opties.origin || url.origin;
  const live = new URL(origin).host === new URL(SITE).host;

  if (pad === "/intern/api/kennisbank" && req.method === "GET") {
    const [lijst, alle] = await Promise.all([leesLijst(store), alleArtikelen(origin)]);
    const cats = [...new Set([...alle.map((x) => x.categorie), ...lijst.map((x) => x.categorie)].filter(Boolean))].sort();
    return json({ wie, items: lijst, categorieen: cats, alle });
  }

  if (pad === "/intern/api/kennisbank/artikel") {
    if (req.method === "GET") {
      const a = await store.get(ART + url.searchParams.get("id"), { type: "json" }).catch(() => null);
      return a ? json(a) : json({ fout: "Artikel niet gevonden" }, 404);
    }
    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      const titel = STR(body.titel, 200).trim() || "Nieuw artikel";
      const lijst = await leesLijst(store);
      let slug = maakSlug(titel) || "artikel", n = 1;
      while (lijst.some((x) => x.slug === slug)) slug = maakSlug(titel) + "-" + ++n;
      const nu = new Date().toISOString();
      const a = {
        id: nieuwId(), slug, titel, intro: "", seoTitel: "", metaBeschrijving: "", focus: "", samenvatting: "", categorie: "", foto: null, fotoAlt: "",
        auteurs: [wie], leesOok: [], voetTitel: "", voetTekst: "", noindex: false,
        blokken: [
          { id: nieuwId(), type: "alinea", tekst: "" },
          { id: nieuwId(), type: "kop", niveau: 2, tekst: "" },
          { id: nieuwId(), type: "alinea", tekst: "" },
          { id: nieuwId(), type: "cta" },
        ],
        live: null, oudeSlugs: [], aangemaakt: nu, gewijzigd: nu, door: wie, gepubliceerd: null, bijgewerkt: null,
      };
      await store.setJSON(ART + a.id, a);
      await schrijfRegel(store, a);
      await log(store, { wie, soort: "site", tekst: `Kennisbankartikel gestart: ${titel}` }).catch(() => {});
      return json(a);
    }
    if (req.method === "PUT") {
      const body = await req.json().catch(() => ({}));
      const id = body.artikel && body.artikel.id;
      const oud = id && (await store.get(ART + id, { type: "json" }).catch(() => null));
      if (!oud) return json({ fout: "Artikel niet gevonden" }, 404);
      if (body.basis && oud.gewijzigd !== body.basis && oud.door !== wie && !body.forceer) return json({ fout: `${NAMEN[oud.door] || "Iemand anders"} heeft dit artikel intussen ook aangepast.`, conflict: true, door: oud.door, gewijzigd: oud.gewijzigd }, 409);
      const a = schoon(body.artikel, oud);
      if (!geldigeSlug(a.slug)) return json({ fout: "Ongeldig webadres" }, 400);
      const lijst = await leesLijst(store);
      if (lijst.some((x) => x.id !== a.id && x.slug === a.slug)) return json({ fout: "Dit webadres is al in gebruik door een ander artikel" }, 400);
      a.gewijzigd = new Date().toISOString(); a.door = wie;
      await store.setJSON(ART + a.id, a);
      await schrijfRegel(store, a);
      return json({ ok: true, gewijzigd: a.gewijzigd, regel: lijstRegel(a) });
    }
    if (req.method === "DELETE") {
      const id = url.searchParams.get("id");
      const a = await store.get(ART + id, { type: "json" }).catch(() => null);
      if (!a) return json({ fout: "Artikel niet gevonden" }, 404);
      await store.delete(ART + id);
      await schrijfRegel(store, a, true);
      await log(store, { wie, soort: "site", tekst: `Kennisbankartikel verwijderd: ${a.titel}` }).catch(() => {});
      return json({ ok: true });
    }
  }

  if ((pad === "/intern/api/kennisbank/publiceer" || pad === "/intern/api/kennisbank/offline") && req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    const a = await store.get(ART + body.id, { type: "json" }).catch(() => null);
    if (!a) return json({ fout: "Artikel niet gevonden" }, 404);
    const nu = new Date().toISOString();
    if (pad.endsWith("/offline")) {
      a.live = null; a.gewijzigd = nu; a.door = wie;
      await store.setJSON(ART + a.id, a);
      await schrijfRegel(store, a);
      await log(store, { wie, soort: "site", tekst: `Kennisbankartikel offline gehaald: ${a.titel}` }).catch(() => {});
      return json({ ok: true, artikel: a });
    }
    const fouten = seoCheck(a).filter((x) => x.niveau === "fout");
    if (fouten.length) return json({ fout: fouten.map((x) => x.tekst).join(" ") }, 400);
    // Webadres mag niet botsen met een vast artikel
    if (!a.live || a.live.slug !== a.slug) {
      const r = await fetch(`${origin}/kennisbank/${a.slug}`, { method: "HEAD", redirect: "manual" }).catch(() => null);
      if (r && r.status === 200 && !r.headers.get("x-ae-kennisbank")) return json({ fout: "Er staat al een vaste pagina op dit webadres. Kies een ander webadres." }, 400);
    }
    if (a.live && a.live.slug !== a.slug) a.oudeSlugs = [...new Set([...(a.oudeSlugs || []), a.live.slug])].filter((s) => s !== a.slug);
    const eerste = !a.gepubliceerd;
    a.live = momentopname(a);
    a.gepubliceerd = a.gepubliceerd || nu; a.bijgewerkt = nu; a.gewijzigd = nu; a.door = wie;
    await store.setJSON(ART + a.id, a);
    await schrijfRegel(store, a);
    let gemeld = null;
    if (live && !a.noindex) gemeld = await meldIndexNow([`${SITE}/kennisbank/${a.slug}`, `${SITE}/kennisbank/`]).catch(() => false);
    await log(store, { wie, soort: "site", tekst: `Kennisbankartikel ${eerste ? "gepubliceerd" : "bijgewerkt op de site"}: ${a.titel}${gemeld ? " (gemeld bij Bing)" : ""}` }).catch(() => {});
    return json({ ok: true, artikel: a, gemeld });
  }

  if (pad === "/intern/api/kennisbank/voorbeeld" && req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    const oud = (body.artikel && (await store.get(ART + body.artikel.id, { type: "json" }).catch(() => null))) || {};
    const a = schoon(body.artikel || {}, oud);
    const [s, alle] = await Promise.all([sjabloon(origin), alleArtikelen(origin)]);
    const nu = new Date().toISOString();
    const html = pagina(s, a, { voorbeeld: true, gepubliceerd: oud.gepubliceerd || nu, bijgewerkt: nu, alle });
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }

  if (pad === "/intern/api/kennisbank/foto" && req.method === "POST") {
    const maat = url.searchParams.get("maat");
    if (maat !== "800" && maat !== "1600") return json({ fout: "Onbekende maat" }, 400);
    const id = /^[a-z0-9]{6,40}$/.test(url.searchParams.get("id") || "") ? url.searchParams.get("id") : nieuwId();
    const data = await req.arrayBuffer();
    if (!data.byteLength || data.byteLength > 4 * 1024 * 1024) return json({ fout: "Foto is te groot (max 4 MB na verkleinen)" }, 400);
    const kop = new Uint8Array(data.slice(0, 12));
    if (String.fromCharCode(...kop.slice(0, 4)) !== "RIFF" || String.fromCharCode(...kop.slice(8, 12)) !== "WEBP") return json({ fout: "Alleen webp" }, 400);
    await store.set(FOTO + id + "-" + maat, data, { metadata: { b: +url.searchParams.get("b") || 0, h: +url.searchParams.get("h") || 0, door: wie } });
    return json({ id });
  }

  return json({ fout: "Onbekend" }, 404);
}
