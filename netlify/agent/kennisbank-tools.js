// Kennisbank via de Claude-koppeling (en de agent). Alles loopt via dezelfde API als de editor in het dashboard
// (netlify/kennisbank-intern.js), dus dezelfde opschoning, webadrescontrole, conflictcontrole en SEO-controle.
import { kennisbankApi } from "../kennisbank-intern.js";
import { seoCheck, woorden, BLOKKEN, SITE } from "../../assets/kennisbank-kern.js";

const BASIS = "https://intern.invalid";
const VELDEN = ["titel", "slug", "kruimel", "intro", "seoTitel", "ogTitel", "metaBeschrijving", "focus", "samenvatting", "categorie", "fotoAlt", "auteurs", "leesOok", "voetTitel", "voetTekst", "noindex"];

async function api(method, pad, body, wie, store, c) {
  // Live (productie) mag het dashboard bij publiceren IndexNow melden; op concept niet
  const live = c.env && c.env("CONTEXT") === "production";
  const req = new Request(BASIS + pad, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const r = await kennisbankApi(req, wie, store, { origin: live ? SITE : BASIS, via: c.via || "agent" });
  const data = await r.json().catch(() => ({}));
  return r.ok ? data : { fout: data.fout || "Mislukt (" + r.status + ")", ...(data.conflict ? { conflict: true } : {}) };
}

const link = (id) => SITE + "/intern/kennisbank.html#a-" + id;
const seo = (a) => {
  const s = seoCheck(a);
  return { fouten: s.filter((x) => x.niveau === "fout").map((x) => x.tekst), verbeterpunten: s.filter((x) => x.niveau === "let").map((x) => x.tekst), tips: s.filter((x) => x.niveau === "tip").map((x) => x.tekst), woorden: woorden(a) };
};

export const KENNISBANK_TOOLS = [
  { name: "kennisbank_lijst", description: "Alle kennisbankartikelen: die uit het dashboard (met id, status concept of gepubliceerd, en of er onopgeslagen wijzigingen t.o.v. de site zijn) en de vaste artikelen op de site (alleen webadres en titel). Gebruik dit vóór het schrijven, om dubbele onderwerpen te voorkomen en om intern te linken.",
    input_schema: { type: "object", properties: {} } },
  { name: "kennisbank_lezen", description: "Eén kennisbankartikel uit het dashboard helemaal lezen (alle velden en blokken van het concept), met de SEO-controle en of het op de site staat.",
    input_schema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
  { name: "kennisbank_opslaan", description: "Schrijf of wijzig een kennisbankartikel als CONCEPT in het dashboard (nog niet op de site). Zonder id: nieuw artikel. Met id: alleen de velden die je meegeeft veranderen; geef je blokken mee, dan vervangen die alle blokken. Tekstopmaak in tekstvelden: **vet**, *cursief*, [linktekst](/pagina of https://…), lege regel = nieuwe alinea. Bloksoorten: alinea {tekst}; kop {tekst, niveau 2 of 3}; lijst {items: één per regel, stijl: punten|nummers|check}; tip en letop {titel?, tekst}; tabel {rijen: één rij per regel, cellen gescheiden door |, eerste rij is de kop; bijschrift?}; citaat {tekst, bron?}; faq {vraag, antwoord}; knop {tekst, url, stijl: vol|rand}; inhoud {titel?} (inhoudsopgave van de H2's); cta {titel?, tekst?} (kennismakingsblok). Foto's voeg je niet toe; die zet de gebruiker zelf in de editor. Na opslaan krijg je de SEO-controle terug: los fouten en verbeterpunten op waar dat kan.",
    input_schema: { type: "object", properties: {
      id: { type: "string", description: "Leeg = nieuw artikel" },
      titel: { type: "string", description: "H1 op de pagina" }, slug: { type: "string", description: "Webadres na /kennisbank/, kleine letters en streepjes" },
      intro: { type: "string", description: "Inleiding onder de titel" }, focus: { type: "string", description: "Zoekwoord" },
      seoTitel: { type: "string", description: "Paginatitel voor Google (40 tot 60 tekens); leeg = titel" }, metaBeschrijving: { type: "string", description: "120 tot 155 tekens" },
      samenvatting: { type: "string", description: "Korte tekst voor de kaart in het overzicht" }, categorie: { type: "string" }, kruimel: { type: "string", description: "Korte naam in het kruimelpad" },
      auteurs: { type: "array", items: { type: "string", enum: ["koen", "daan"] } },
      leesOok: { type: "array", items: { type: "string" }, description: "Hooguit 3 webadressen als /kennisbank/slug" },
      voetTitel: { type: "string" }, voetTekst: { type: "string" }, noindex: { type: "boolean" },
      blokken: { type: "array", items: { type: "object", properties: {
        type: { type: "string", enum: BLOKKEN.filter((b) => b !== "foto" && b !== "html") },
        tekst: { type: "string" }, titel: { type: "string" }, niveau: { type: "number", enum: [2, 3] }, items: { type: "string" }, stijl: { type: "string" },
        rijen: { type: "string" }, bijschrift: { type: "string" }, vraag: { type: "string" }, antwoord: { type: "string" }, url: { type: "string" }, bron: { type: "string" } }, required: ["type"] } },
    } } },
  { name: "kennisbank_publiceren", description: "Zet het concept van een kennisbankartikel live op de site (of haal het met offline=true van de site; het concept blijft). Kost geen deploy. Alleen doen als de gebruiker het artikel heeft goedgekeurd en daar expliciet om vraagt. Weigert als de SEO-controle fouten geeft.",
    input_schema: { type: "object", properties: { id: { type: "string" }, offline: { type: "boolean" } }, required: ["id"] } },
];
export const KENNISBANK_LEZEN = ["kennisbank_lijst", "kennisbank_lezen"];
export const KENNISBANK_LABELS = { kennisbank_lijst: "Bekijkt de kennisbank", kennisbank_lezen: "Leest een artikel", kennisbank_opslaan: "Schrijft een artikel", kennisbank_publiceren: "Publiceert een artikel" };

export async function kennisbankTool(naam, input, c) {
  const { store, wie } = c;
  input = input || {};
  switch (naam) {
    case "kennisbank_lijst": {
      const r = await api("GET", "/intern/api/kennisbank", null, wie, store, c);
      if (r.fout) return r;
      const eigen = new Set((r.items || []).map((x) => "/kennisbank/" + x.slug));
      return {
        dashboard: (r.items || []).map((x) => ({ id: x.id, titel: x.conceptTitel || x.titel, webadres: "/kennisbank/" + x.slug, status: x.status, nietGepubliceerdeWijzigingen: x.wijzigingen || undefined, categorie: x.categorie || undefined, gewijzigd: (x.gewijzigd || "").slice(0, 10), door: x.door })),
        vast: (r.alle || []).filter((x) => !eigen.has(x.href)).map((x) => ({ webadres: x.href, titel: x.titel, categorie: x.categorie || undefined })),
        categorieen: r.categorieen,
      };
    }
    case "kennisbank_lezen": {
      const a = await api("GET", "/intern/api/kennisbank/artikel?id=" + encodeURIComponent(input.id || ""), null, wie, store, c);
      if (a.fout) return a;
      const { live, oudeSlugs, ...concept } = a;
      return { ...concept, opSite: live ? { webadres: SITE + "/kennisbank/" + live.slug, sinds: a.gepubliceerd } : null, seo: seo(a), link: link(a.id) };
    }
    case "kennisbank_opslaan": {
      let oud;
      if (input.id) {
        oud = await api("GET", "/intern/api/kennisbank/artikel?id=" + encodeURIComponent(input.id), null, wie, store, c);
        if (oud.fout) return oud;
      } else {
        if (!String(input.titel || "").trim()) return { fout: "Een nieuw artikel heeft een titel nodig" };
        oud = await api("POST", "/intern/api/kennisbank/artikel", { titel: input.titel }, wie, store, c);
        if (oud.fout) return oud;
      }
      const artikel = { ...oud };
      for (const v of VELDEN) if (input[v] !== undefined) artikel[v] = input[v];
      if (Array.isArray(input.blokken)) artikel.blokken = input.blokken.filter((b) => b && b.type !== "foto" && b.type !== "html").map((b) => ({ ...b, items: Array.isArray(b.items) ? b.items.join("\n") : b.items, rijen: Array.isArray(b.rijen) ? b.rijen.join("\n") : b.rijen }));
      const r = await api("PUT", "/intern/api/kennisbank/artikel", { artikel, basis: oud.gewijzigd }, wie, store, c);
      if (r.fout) return { ...r, id: oud.id, link: link(oud.id), ...(r.conflict ? { uitleg: "Iemand anders paste het artikel net aan. Lees het opnieuw met kennisbank_lezen en probeer het daarna nog eens." } : {}) };
      const nieuw = await api("GET", "/intern/api/kennisbank/artikel?id=" + encodeURIComponent(oud.id), null, wie, store, c);
      return { ok: true, id: oud.id, nieuw: !input.id, titel: nieuw.titel, webadres: "/kennisbank/" + nieuw.slug, status: nieuw.live ? "gepubliceerd (wijzigingen nog niet op de site)" : "concept", seo: seo(nieuw), link: link(oud.id) };
    }
    case "kennisbank_publiceren": {
      const r = await api("POST", input.offline ? "/intern/api/kennisbank/offline" : "/intern/api/kennisbank/publiceer", { id: input.id }, wie, store, c);
      if (r.fout) return r;
      const a = r.artikel || {};
      return input.offline ? { ok: true, gedaan: "Van de site gehaald; het concept staat nog in het dashboard", link: link(a.id) }
        : { ok: true, gedaan: "Op de site gezet", webadres: SITE + "/kennisbank/" + a.slug, gemeldBijBing: r.gemeld || false, link: link(a.id) };
    }
  }
  return null;
}
