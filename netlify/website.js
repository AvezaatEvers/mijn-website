// Alles voor de pagina Website in het dashboard (/intern/website.html):
// - Aanpassingen: de commits uit GitHub (AvezaatEvers/mijn-website). Live = op main (main wordt altijd vooruitgespoeld
//   vanuit concept), Concept = op concept en nog niet op main. De repository is openbaar; staat GITHUB_TOKEN in Netlify,
//   dan gebruiken we die voor een hogere limiet. Lijst 3 minuten bewaard in Blobs; lukt GitHub niet, dan de laatst bekende.
// - Samenvatting per aanpassing: Gemini (GEMINI_API_KEY) leest de wijziging en vat hem in gewone taal samen.
//   Eén keer per aanpassing, daarna bewaard. Zonder sleutel of bij een storing: de onderdelen die veranderen, zonder AI.
// - Reviews: een aanpassing "op review" zetten voor de ander (accepteren, of een notitie ter verbetering).
// - Bereikbaarheid: de geplande check (functions/website-check.mjs) en mislukte deploys (functions/deploy-failed.mjs).
// Alleen voor Node-functies.
const REPO = "AvezaatEvers/mijn-website";
const LIJST = "website-wijzigingen";
const SAMENVATTING = "website-samenvatting/";
export const REVIEWS = "website-reviews";
export const STATUS = "website-status";
const VERS = 3 * 60 * 1000;
const DAGEN = 31;
export const NAMEN = { koen: "Koen", daan: "Daan" };
export const ander = (wie) => (wie === "koen" ? "daan" : "koen");

// ---------- Blobs veilig bijwerken (ETag), zodat Koen en Daan elkaars wijziging niet overschrijven ----------
export async function wijzig(store, sleutel, leeg, fn) {
  for (let poging = 0; poging < 6; poging++) {
    if (poging) await new Promise((r) => setTimeout(r, 15 + Math.random() * 40 * poging));
    if (typeof store.getWithMetadata !== "function") { // testopslag
      const data = (await store.get(sleutel, { type: "json" })) || leeg();
      const uit = await fn(data);
      await store.setJSON(sleutel, data);
      return uit;
    }
    const oud = await store.getWithMetadata(sleutel, { type: "json" });
    const data = oud && oud.data ? oud.data : leeg();
    const uit = await fn(data);
    const r = await store.setJSON(sleutel, data, oud ? { onlyIfMatch: oud.etag } : { onlyIfNew: true });
    if (!r || r.modified !== false) return uit;
  }
  throw new Error("Opslaan lukte niet, probeer het opnieuw");
}

// ---------- GitHub ----------
async function gh(pad, metToken = true) {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "avezaatenevers-dashboard", "X-GitHub-Api-Version": "2022-11-28" };
  const token = metToken && process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = "Bearer " + token;
  const stop = new AbortController(), klok = setTimeout(() => stop.abort(), 6000);
  try {
    const r = await fetch("https://api.github.com/repos/" + REPO + pad, { headers, signal: stop.signal });
    // Verlopen of verkeerd token: zonder token gaat het ook (openbare repository)
    if (r.status === 401 && token) return gh(pad, false);
    if (!r.ok) throw new Error("GitHub " + r.status);
    return await r.json();
  } finally { clearTimeout(klok); }
}

const TRAILER = /^(Co-Authored-By|Claude-Session|Signed-off-by|Refs|Fixes|Closes)\b.*$/gim;
function regel(c, plek) {
  const bericht = (c.commit && c.commit.message) || "";
  const [titel, ...rest] = bericht.split("\n");
  const body = rest.join("\n");
  const naam = (c.commit && c.commit.author && c.commit.author.name) || (c.author && c.author.login) || "";
  return {
    id: c.sha,
    sha: c.sha.slice(0, 7),
    op: (c.commit && c.commit.author && c.commit.author.date) || null,
    tekst: titel.trim().slice(0, 300),
    uitleg: body.replace(TRAILER, "").trim().slice(0, 1500),
    plek, // "live" | "concept"
    via: /^claude$/i.test(naam) || /Co-Authored-By: Claude/i.test(body) ? "claude" : null,
    door: /^claude$/i.test(naam) ? "Claude" : naam,
    issues: [...new Set((titel + " " + body).match(/\bAVE-\d+\b/g) || [])],
    url: c.html_url || `https://github.com/${REPO}/commit/${c.sha}`,
  };
}

async function haalOp() {
  const sinds = new Date(Date.now() - DAGEN * 864e5).toISOString();
  const live = [];
  for (let pagina = 1; pagina <= 3; pagina++) {
    const deel = await gh(`/commits?sha=main&since=${encodeURIComponent(sinds)}&per_page=100&page=${pagina}`);
    live.push(...deel);
    if (deel.length < 100) break;
  }
  let concept = [];
  try {
    const cmp = await gh("/compare/main...concept");
    concept = (cmp.commits || []).slice().reverse();
  } catch (e) {
    // Alleen doorgaan zonder conceptlijst als de branch concept niet bestaat (404); anders (bijv. GitHub-limiet)
    // liever de laatst bekende lijst tonen dan een lijst waarin de conceptwijzigingen ontbreken
    if (!/GitHub 404/.test(e.message)) throw e;
  }
  return [...concept.map((c) => regel(c, "concept")), ...live.map((c) => regel(c, "live"))]
    .filter((x) => x.op)
    .sort((a, b) => (a.op < b.op ? 1 : -1));
}

export async function wijzigingen(store) {
  let bewaard = null;
  try { bewaard = await store.get(LIJST, { type: "json" }); } catch {}
  // Oudere opslag (van het eerste Activiteit-blok) had geen id: dan opnieuw ophalen
  if (bewaard && bewaard.items && bewaard.items.length && !bewaard.items[0].id) bewaard = null;
  let items = bewaard && bewaard.items, fout = (bewaard && bewaard.fout) || null;
  if (!bewaard || Date.now() - bewaard.op > VERS) {
    fout = null;
    try {
      items = await haalOp();
      await store.setJSON(LIJST, { op: Date.now(), items }).catch(() => {});
    } catch (e) {
      console.error("Website-wijzigingen:", e.message);
      const limiet = /GitHub (403|429)/.test(e.message);
      fout = (limiet ? "GitHub laat even geen opvragingen toe (limiet bereikt" + (process.env.GITHUB_TOKEN ? ")" : "; zet GITHUB_TOKEN in Netlify)") : "GitHub is nu niet bereikbaar") +
        (items && items.length ? ". Dit is de laatst bekende lijst." : ". Probeer het later nog eens.");
      // Niet bij elke paginaweergave opnieuw proberen: pas over 3 minuten weer (een limiet wordt anders alleen maar erger)
      await store.setJSON(LIJST, { op: Date.now(), items: items || [], fout }).catch(() => {});
    }
  }
  return { items: items || [], fout };
}

// ---------- Samenvatting ----------
// Welk onderdeel van de site een bestand is, in gewone taal
export function onderdeel(f) {
  const naam = (s) => s.replace(/\.html$/, "").replace(/[-_]/g, " ");
  if (f === "index.html") return "Homepage";
  if (f === "sitemap.xml") return "Sitemap (voor zoekmachines)";
  if (f === "CLAUDE.md" || f === "README.md") return "Werkafspraken voor Claude";
  if (f === "netlify/agent/kennis-site.js") return "Kennis van de agent (automatisch bijgewerkt)";
  if (f === "netlify/functions/lib/mails.js" || f === "netlify/klant-mails.js" || f.startsWith("intern/mails/")) return "E-mails aan klanten";
  if (f === "assets/style.css") return "Opmaak van de site";
  if (f === "assets/planner.js" || f.includes("planner")) return "Planner voor kennismakingen";
  if (/^[^/]+\.html$/.test(f)) return "Pagina /" + f.replace(/\.html$/, "");
  if (f.startsWith("kennisbank/")) return "Kennisbank: " + naam(f.slice(11));
  if (f.startsWith("branches/")) return "Branchepagina: " + naam(f.slice(9));
  if (f.startsWith("intern/")) return f.endsWith(".html") ? "Dashboard: " + (f === "intern/index.html" ? "Vandaag" : naam(f.slice(7))) : "Dashboard (algemeen)";
  if (f.startsWith("netlify/agent/")) return "Agent in het dashboard";
  if (f.startsWith("netlify/edge-functions/") || f === "netlify/intern-logica.js") return "Inlog en achterkant van het dashboard";
  if (f.startsWith("netlify/")) return "Achterkant: " + naam(f.split("/").pop().replace(/\.(m?js)$/, ""));
  if (f.startsWith("assets/img/")) return "Afbeeldingen";
  if (f.startsWith("assets/")) return "Scripts en bestanden van de site";
  if (f === "netlify.toml" || f === "package.json") return "Instellingen van Netlify";
  return f;
}

const GEMINI = "https://generativelanguage.googleapis.com/v1beta/models/";
const MODELLEN = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.6-flash"];
const geminiSleutel = () => String(process.env.GEMINI_API_KEY || "").trim().replace(/^["']|["']$/g, "").trim();
// Bestanden die niets toevoegen aan de samenvatting (automatisch gegenereerd)
const RUIS = /^(netlify\/agent\/kennis-site\.js|sitemap\.xml|package-lock\.json)$/;

async function geminiSamenvatting(w, bestanden) {
  const sleutel = geminiSleutel();
  if (!sleutel) return null;
  let wijziging = "", ruimte = 14000;
  for (const b of bestanden) {
    if (RUIS.test(b.filename) || ruimte <= 0) continue;
    const stuk = `\n### ${b.filename} (${b.status}, +${b.additions} -${b.deletions})\n${(b.patch || "(geen tekstverschil)").slice(0, ruimte)}`;
    wijziging += stuk; ruimte -= stuk.length;
  }
  const vraag = `Vat een wijziging aan de website en het interne dashboard van boekhoudkantoor Avezaat & Evers samen. De lezers zijn de eigenaren zelf (Koen en Daan); ze zijn niet technisch.
Schrijf in het Nederlands, in 2 tot 4 korte zinnen, zonder opsomming. Begin direct met wat er verandert: geen aanhef, geen begroeting en spreek niemand aan (dus niet "Beste Koen en Daan", "Hoi", "Jullie" of hun namen als aanspreking).
Zeg wat er verandert en waar (welke pagina, mail of welk deel van het dashboard), en wat een bezoeker, klant of het team ervan merkt.
Noem geen bestandsnamen, code of technische termen. ${w.plek === "concept" ? "De wijziging staat nog op de conceptversie en is nog niet live: schrijf 'wordt' (wat er gaat veranderen)." : "De wijziging staat live."}

Titel: ${w.tekst}
${w.uitleg ? "Toelichting: " + w.uitleg + "\n" : ""}Wijziging:${wijziging}`;
  const modellen = process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL, ...MODELLEN] : MODELLEN;
  const tot = Date.now() + 7500; // Netlify-functies stoppen na 10 seconden
  for (const model of modellen) {
    const ms = tot - Date.now();
    if (ms < 1500) break;
    const stop = new AbortController(), klok = setTimeout(() => stop.abort(), ms);
    try {
      const r = await fetch(GEMINI + model + ":generateContent", {
        method: "POST", signal: stop.signal,
        headers: { "content-type": "application/json", "x-goog-api-key": sleutel },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: vraag }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 1500 } }),
      });
      if (!r.ok) { console.error("Samenvatting:", model, r.status); continue; }
      const j = await r.json();
      const tekst = ((j.candidates || [])[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
      // Vangnet: een aanhef aan het begin ("Beste Koen en Daan," / "Hoi Daan en Koen!") toch weghalen
      const zonder = tekst.replace(/^\s*(beste|hoi|hallo|hey|dag|goedemorgen|goedemiddag)\b[^,.!:\n]{0,40}[,.!:]\s*/i, "").trim();
      if (zonder) return (zonder.charAt(0).toUpperCase() + zonder.slice(1)).slice(0, 1200);
    } catch (e) {
      console.error("Samenvatting:", model, e.name === "AbortError" ? "te traag" : e.message);
    } finally { clearTimeout(klok); }
  }
  return null;
}

export async function samenvatting(store, id, w) {
  if (!/^[0-9a-f]{40}$/.test(id)) throw new Error("Onbekende aanpassing");
  const bewaard = await store.get(SAMENVATTING + id, { type: "json" }).catch(() => null);
  // Een AI-samenvatting van een conceptwijziging blijft kloppen als hij live gaat, op de werkwoordstijd na: dan opnieuw
  if (bewaard) {
    // versie 2: zonder aanhef; oudere AI-samenvattingen (met "Beste Koen en Daan") opnieuw maken
    if (bewaard.ai && bewaard.versie === 2 && (!w || bewaard.plek === w.plek)) return bewaard;
    if (!bewaard.ai && Date.now() - bewaard.op < 10 * 60 * 1000) return bewaard; // zonder AI: over 10 minuten opnieuw proberen
  }
  const c = await gh("/commits/" + id);
  const info = w || regel(c, "live");
  const bestanden = c.files || [];
  const onderdelen = [...new Set(bestanden.map((b) => onderdeel(b.filename)))];
  const ai = await geminiSamenvatting(info, bestanden);
  const uit = {
    op: Date.now(), plek: info.plek, ai: !!ai, versie: 2,
    tekst: ai || (info.uitleg || ""),
    onderdelen,
    bestanden: bestanden.length,
    plus: (c.stats && c.stats.additions) || 0,
    min: (c.stats && c.stats.deletions) || 0,
  };
  await store.setJSON(SAMENVATTING + id, uit).catch(() => {});
  return uit;
}

// ---------- Bereikbaarheid ----------
export const leegStatus = () => ({ laatste: null, uren: {}, dagen: {}, storingen: [], open: null, live: null });
const dagVan = (iso) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
const uurVan = (iso) => new Date(iso).toISOString().slice(0, 13); // UTC-uur

// Verwerkt één check in de status. Geeft terug wat er veranderde: "storing" (nieuw), "hersteld" of null.
export function verwerkCheck(s, check) {
  const op = check.op;
  s.laatste = check;
  const u = (s.uren[uurVan(op)] = s.uren[uurVan(op)] || { n: 0, ok: 0, ms: 0 });
  u.n++; if (check.ok) { u.ok++; u.ms += check.ms; }
  const d = (s.dagen[dagVan(op)] = s.dagen[dagVan(op)] || { n: 0, ok: 0, ms: 0 });
  d.n++; if (check.ok) { d.ok++; d.ms += check.ms; }
  // Opruimen: uren 48 uur, dagen 60 dagen, storingen 100 stuks
  const grensUur = uurVan(new Date(Date.parse(op) - 48 * 3600e3).toISOString());
  for (const k of Object.keys(s.uren)) if (k < grensUur) delete s.uren[k];
  const grensDag = dagVan(new Date(Date.parse(op) - 60 * 864e5).toISOString());
  for (const k of Object.keys(s.dagen)) if (k < grensDag) delete s.dagen[k];

  const open = s.open && s.storingen.find((x) => x.id === s.open);
  if (!check.ok && !open) {
    const st = { id: "st-" + Date.parse(op), soort: "onbereikbaar", start: op, eind: null, tekst: check.fout || "Site niet bereikbaar" };
    s.storingen.unshift(st);
    s.open = st.id;
    s.storingen = s.storingen.slice(0, 100);
    return { wat: "storing", storing: st };
  }
  if (check.ok && open) {
    open.eind = op;
    s.open = null;
    return { wat: "hersteld", storing: open };
  }
  return null;
}

export function voegStoringToe(s, st) {
  s.storingen.unshift({ id: "st-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6), ...st });
  s.storingen = s.storingen.slice(0, 100);
}

export function duurTekst(ms) {
  const m = Math.max(1, Math.round(ms / 60000));
  if (m < 60) return m + " min";
  const u = Math.floor(m / 60), r = m % 60;
  return u + " uur" + (r ? " " + r + " min" : "");
}

// Samenvatting voor de pagina: uptime per periode, gemiddelde laadtijd, uren voor de balk, storingen
export function statusVoorPagina(s) {
  const nu = Date.now();
  const som = (dagen) => {
    let n = 0, ok = 0, ms = 0;
    for (let i = 0; i < dagen; i++) {
      const d = s.dagen[dagVan(new Date(nu - i * 864e5).toISOString())];
      if (d) { n += d.n; ok += d.ok; ms += d.ms; }
    }
    return { n, uptime: n ? Math.round((ok / n) * 10000) / 100 : null, ms: ok ? Math.round(ms / ok) : null };
  };
  let n24 = 0, ok24 = 0;
  const uren = [];
  for (let i = 23; i >= 0; i--) {
    const k = uurVan(new Date(nu - i * 3600e3).toISOString());
    const u = s.uren[k];
    if (u) { n24 += u.n; ok24 += u.ok; }
    uren.push({ uur: k + ":00:00Z", n: u ? u.n : 0, ok: u ? u.ok : 0 });
  }
  return {
    laatste: s.laatste,
    open: s.open ? s.storingen.find((x) => x.id === s.open) || null : null,
    live: s.live,
    dag: { n: n24, uptime: n24 ? Math.round((ok24 / n24) * 10000) / 100 : null },
    week: som(7), maand: som(30),
    uren,
    storingen: s.storingen.filter((x) => Date.parse(x.start) > nu - 60 * 864e5),
  };
}

// ---------- Schermafbeeldingen van aanpassingen (oud en nieuw) ----------
// Gemaakt door GitHub Actions (scripts/beelden/maak.mjs) en hierheen gestuurd via functions/website-beelden.mjs.
// Per aanpassing een overzicht in BEELDEN ({ sha: { op, gecontroleerd, paginas } }) en de afbeeldingen zelf onder
// BEELD + sha + "/" + slug-variant-soort.jpg. We bewaren de laatste 150 aanpassingen.
export const BEELDEN = "website-beelden";
export const BEELD = "website-beeld/";
const MAX_BEELDEN = 150;
export const geldigBeeld = (sha, slug, variant, soort) =>
  /^[0-9a-f]{40}$/.test(sha) && /^[a-z0-9-]{1,80}$/.test(slug) && ["desktop", "mobiel"].includes(variant) && ["oud", "nieuw", "mini"].includes(soort);

export async function bewaarOverzicht(store, sha, body) {
  const schoonPad = (p) => String(p || "").slice(0, 200);
  const paginas = (Array.isArray(body.paginas) ? body.paginas : []).slice(0, 8).map((p) => ({
    pad: schoonPad(p.pad), naam: String(p.naam || "").slice(0, 120), slug: /^[a-z0-9-]{1,80}$/.test(p.slug) ? p.slug : "pagina",
    nieuw: !!p.nieuw, mini: !!p.mini,
    varianten: Object.fromEntries(["desktop", "mobiel"].filter((v) => p.varianten && p.varianten[v]).map((v) => {
      const x = p.varianten[v];
      return [v, { verschil: !!x.verschil, oud: !!x.oud, breedte: Number(x.breedte) || 0, hoogte: Number(x.hoogte) || 0 }];
    })),
  }));
  let weg = [];
  await wijzig(store, BEELDEN, () => ({}), (m) => {
    m[sha] = { op: Date.now(), gecontroleerd: (Array.isArray(body.gecontroleerd) ? body.gecontroleerd : []).slice(0, 8).map(schoonPad), paginas };
    const oud = Object.keys(m).sort((a, b) => m[b].op - m[a].op).slice(MAX_BEELDEN);
    oud.forEach((k) => delete m[k]);
    weg = oud;
  });
  // Afbeeldingen van verwijderde aanpassingen opruimen
  for (const k of weg) {
    try {
      const { blobs } = await store.list({ prefix: BEELD + k + "/" });
      await Promise.all(blobs.map((b) => store.delete(b.key)));
    } catch (e) { console.error("Beelden opruimen:", e.message); }
  }
}
