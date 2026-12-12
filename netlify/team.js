// Het AI-team (AI-kantoor): werk, status en berichten van de agents die als geplande taken in Claude draaien.
// Opslag in Blobs (store `intern`): team/werk, team/status, team/berichten.
// Gebruikt door: /intern/api/team* (het kantoor in het dashboard) en de Claude-koppeling (tools team_*).

const WERK = "team/werk", STATUS = "team/status", BERICHTEN = "team/berichten";

export const AGENTS = {
  bedenker: "Mila (marketing-bedenker)", schrijver: "Sem (kennisbank en webteksten)", social: "Isa (LinkedIn en Instagram)",
  seo: "Bo (SEO en Google Ads)", mcontrole: "Noor (marketing-controleur)", sales: "Finn (LinkedIn-prospects)",
  partners: "Jesse (partnerships)", scontrole: "Lotte (sales-controleur)", manager: "Mees (manager)",
};
export const SOORTEN = {
  kennisbank: "Kennisbankartikel", webtekst: "Webtekst", seo: "SEO-verbetering", linkedin: "LinkedIn-post", instagram: "Instagram-post",
  ads: "Google Ads", nieuwsbrief: "Nieuwsbrief", marketing: "Overig marketing", prospects: "LinkedIn-prospects", opvolging: "Opvolging leads", partner: "Partnership",
};
export const STATUSSEN = ["idee", "in uitvoering", "in review", "terug naar maker", "klaar voor Koen", "goedgekeurd", "geplaatst", "afgewezen", "bewust niet"];
// Grenzen die de controleurs bewaken: zo blijft het werk goed en stromen er niet te veel stukken naar Koen.
export const LIMIETEN = {
  kennisbank: { perWeek: 2, perDag: 1, uitleg: "Hooguit 2 nieuwe kennisbankartikelen per week klaar voor Koen, nooit meer dan 1 per dag" },
  webtekst: { perWeek: 3, uitleg: "Hooguit 3 webtekst-verbeteringen per week" },
  seo: { perWeek: 5, uitleg: "Hooguit 5 SEO-verbeteringen per week" },
  linkedin: { perWeek: 5, perDag: 1, uitleg: "Hooguit 1 LinkedIn-post per werkdag" },
  instagram: { perWeek: 3, perDag: 1, uitleg: "Hooguit 3 Instagram-posts per week" },
  ads: { perWeek: 1, uitleg: "Hooguit 1 Google Ads-voorstel per week" },
  nieuwsbrief: { perWeek: 1, uitleg: "Hooguit 1 nieuwsbrief per maand (dus per week hooguit 1 voorstel)" },
  prospects: { perDag: 1, uitleg: "Eén lijst per werkdag met hooguit 20 profielen" },
  partner: { perWeek: 2, uitleg: "Hooguit 2 nieuwe partnershipvoorstellen per week" },
  wachtrijKoen: 12,
};

function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }); }
const nu = () => new Date().toISOString();
const id = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const tekst = (s, n) => String(s == null ? "" : s).slice(0, n || 20000);

async function lees(store, k, leeg) { const v = await store.get(k, { type: "json" }); return v == null ? leeg : v; }
export const leesWerk = (s) => lees(s, WERK, []);
export const leesStatus = (s) => lees(s, STATUS, {});
export const leesBerichten = (s) => lees(s, BERICHTEN, []);
function snoei(werk) {
  const grens = Date.now() - 120 * 864e5;
  return werk.filter((w) => !["geplaatst", "afgewezen", "bewust niet"].includes(w.status) || Date.parse(w.gewijzigd) > grens).slice(-600);
}

// Tellingen per soort voor de grenzen: wat de afgelopen 7 dagen (en vandaag) klaar voor Koen kwam of verder
function tellingen(werk) {
  const ams = (d) => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
  const week = Date.now() - 7 * 864e5, dag = ams(Date.now()), uit = {};
  for (const w of werk) {
    const t = (w.geschiedenis || []).find((g) => g.naar === "klaar voor Koen");
    if (!t) continue;
    const s = uit[w.soort] || (uit[w.soort] = { week: 0, vandaag: 0 });
    if (Date.parse(t.tijd) > week) s.week++;
    if (ams(t.tijd) === dag) s.vandaag++;
  }
  return uit;
}
function kort(w, lang) {
  return { id: w.id, soort: w.soort, afd: w.afd, titel: w.titel, status: w.status, door: w.door, gewijzigd: w.gewijzigd,
    inhoud: lang ? w.inhoud : tekst(w.inhoud, 280), extra: lang ? w.extra : undefined, notitieKoen: w.notitieKoen || undefined,
    laatste: (w.geschiedenis || []).slice(-1)[0] };
}

export async function teamOverzicht(store) {
  const [werk, status, berichten] = await Promise.all([leesWerk(store), leesStatus(store), leesBerichten(store)]);
  const perStatus = {};
  for (const w of werk) perStatus[w.status] = (perStatus[w.status] || 0) + 1;
  return {
    agents: Object.fromEntries(Object.keys(AGENTS).map((a) => [a, { wie: AGENTS[a], ...(status[a] || { status: "rust" }) }])),
    perStatus, klaarVoorKoenAfgelopenWeek: tellingen(werk), limieten: LIMIETEN,
    wachtOpKoen: werk.filter((w) => w.status === "klaar voor Koen").map((w) => kort(w)),
    feedbackVanKoen: werk.filter((w) => w.notitieKoen && ["terug naar maker", "afgewezen"].includes(w.status) && Date.parse(w.gewijzigd) > Date.now() - 14 * 864e5).map((w) => ({ id: w.id, soort: w.soort, titel: w.titel, status: w.status, notitieKoen: w.notitieKoen })),
    berichtenVanKoen: berichten.filter((b) => b.van === "koen" && !b.gelezen).map((b) => ({ id: b.id, tekst: b.tekst, tijd: b.tijd })),
  };
}

// ===== Tools voor de agents (Claude-koppeling) =====
const agentEnum = { type: "string", enum: Object.keys(AGENTS) };
export const TEAM_LEES_TOOLS = [
  { name: "team_overzicht", description: "AI-team: status van alle agents, hoeveel werk er per status ligt, wat er de afgelopen week klaar voor Koen kwam per soort (voor de grenzen), de grenzen zelf, wat er op Koen wacht, feedback van Koen en ongelezen berichten van Koen. Begin elke run hiermee.",
    input_schema: { type: "object", properties: {} } },
  { name: "team_werk_lijst", description: "Werk van het AI-team, nieuwste eerst, met een ingekorte inhoud. Filter op status, soort of afdeling.",
    input_schema: { type: "object", properties: { status: { type: "string", enum: STATUSSEN }, soort: { type: "string", enum: Object.keys(SOORTEN) }, afd: { type: "string", enum: ["Marketing", "Sales"] }, max: { type: "number" } } } },
  { name: "team_werk_lezen", description: "Eén werkstuk van het AI-team helemaal lezen, met de volledige inhoud, extra velden en geschiedenis (wie wat deed, notities van Koen en de controleur).",
    input_schema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] } },
];
export const TEAM_SCHRIJF_TOOLS = [
  { name: "team_status", description: "Meld wat je als agent nu doet; het kantoor laat het live zien. Zet status 'bezig' met een korte taak aan het begin van je run en 'klaar' (met wat je deed) aan het eind.",
    input_schema: { type: "object", properties: { agent: agentEnum, status: { type: "string", enum: ["bezig", "klaar", "rust"] }, taak: { type: "string", description: "Kort, bijvoorbeeld: Schrijft LinkedIn-post over de KOR" } }, required: ["agent", "status"] } },
  { name: "team_werk_opslaan", description: "Maak een werkstuk aan of werk het bij (zonder id: nieuw). Alles wat het team maakt komt hierin: ideeën, kennisbankartikelen (verwijs met extra.kennisbankId naar het concept), webteksten, SEO-verbeteringen, LinkedIn- en Instagram-posts (volledige tekst, hashtags en beeldidee), Google Ads-voorstellen, prospectlijsten (extra.profielen) en partnershipvoorstellen. Zet de status zoals de werkstroom zegt: idee → in uitvoering → in review → (terug naar maker) → klaar voor Koen. Alleen een controleur zet iets op 'klaar voor Koen' of 'bewust niet'. Goedgekeurd, geplaatst en afgewezen zet Koen zelf. Inhoud in markdown.",
    input_schema: { type: "object", properties: {
      id: { type: "string", description: "Leeg = nieuw werkstuk" },
      agent: { type: "string", enum: [...Object.keys(AGENTS), "koen"], description: "Je eigen agent-id. Alleen in een gesprek met Koen zelf, op zijn uitdrukkelijke verzoek: \"koen\" (dan mag ook goedgekeurd, geplaatst of afgewezen, met zijn notitie)." },
      soort: { type: "string", enum: Object.keys(SOORTEN) }, titel: { type: "string" },
      inhoud: { type: "string", description: "De volledige tekst of uitwerking (markdown). Bij een post precies de tekst zoals hij geplaatst wordt." },
      status: { type: "string", enum: STATUSSEN.filter((s) => !["goedgekeurd", "geplaatst", "afgewezen"].includes(s)) },
      notitie: { type: "string", description: "Korte toelichting voor de geschiedenis: wat je deed of waarom (verplicht bij terugsturen of bewust niet)" },
      extra: { type: "object", description: "Extra velden: kennisbankId, link, hashtags, beeld (beeldidee of tekst op de afbeelding), planDatum (JJJJ-MM-DD), zoekwoord, zoekvolume, bron, profielen (lijst met {naam, link, waarom, bericht}), contact, voorstel",
        properties: { kennisbankId: { type: "string" }, link: { type: "string" }, hashtags: { type: "string" }, beeld: { type: "string" }, planDatum: { type: "string" }, zoekwoord: { type: "string" }, zoekvolume: { type: "number" }, bron: { type: "string" }, contact: { type: "string" },
          profielen: { type: "array", items: { type: "object", properties: { naam: { type: "string" }, link: { type: "string" }, waarom: { type: "string" }, bericht: { type: "string" } } } } } },
    }, required: ["agent"] } },
  { name: "team_bericht", description: "Stuur Koen een bericht in de chat van het AI-kantoor (als manager: antwoorden, dagstart, dagrapport, vragen). Geef met gelezen de ids van berichten van Koen die je hebt verwerkt, dan staan ze niet meer open.",
    input_schema: { type: "object", properties: { agent: agentEnum, tekst: { type: "string" }, gelezen: { type: "array", items: { type: "string" } } }, required: ["agent"] } },
];
export const TEAM_LABELS = { team_overzicht: "Bekijkt het AI-team", team_werk_lijst: "Bekijkt het werk van het AI-team", team_werk_lezen: "Leest een werkstuk", team_status: "Meldt status", team_werk_opslaan: "Slaat werk op", team_bericht: "Stuurt bericht" };
export const TEAM_TOOL_NAMEN = new Set([...TEAM_LEES_TOOLS, ...TEAM_SCHRIJF_TOOLS].map((t) => t.name));

export async function teamTool(naam, input, store) {
  input = input || {};
  switch (naam) {
    case "team_overzicht": return teamOverzicht(store);
    case "team_werk_lijst": {
      let w = (await leesWerk(store)).slice().reverse();
      if (input.status) w = w.filter((x) => x.status === input.status);
      if (input.soort) w = w.filter((x) => x.soort === input.soort);
      if (input.afd) w = w.filter((x) => x.afd === input.afd);
      return w.slice(0, Math.min(60, input.max || 25)).map((x) => kort(x));
    }
    case "team_werk_lezen": { const w = (await leesWerk(store)).find((x) => x.id === input.id); return w || { fout: "Onbekend werkstuk" }; }
    case "team_status": {
      if (!AGENTS[input.agent]) return { fout: "Onbekende agent" };
      const s = await leesStatus(store);
      s[input.agent] = { status: ["bezig", "klaar", "rust"].includes(input.status) ? input.status : "rust", taak: tekst(input.taak, 140), sinds: nu() };
      await store.setJSON(STATUS, s);
      return { ok: true };
    }
    case "team_werk_opslaan": return input.agent === "koen" ? werkOpslaan(store, input, "koen", true) : werkOpslaan(store, input, input.agent);
    case "team_bericht": {
      if (!AGENTS[input.agent]) return { fout: "Onbekende agent" };
      const b = await leesBerichten(store), ids = new Set(input.gelezen || []);
      b.forEach((x) => { if (ids.has(x.id)) x.gelezen = true; });
      if (String(input.tekst || "").trim()) b.push({ id: id("b"), van: input.agent, tekst: tekst(input.tekst, 8000), tijd: nu() });
      await store.setJSON(BERICHTEN, b.slice(-300));
      return { ok: true };
    }
  }
  return { fout: "Onbekende tool" };
}

async function werkOpslaan(store, input, door, koen) {
  const werk = await leesWerk(store);
  let w = input.id ? werk.find((x) => x.id === input.id) : null;
  if (input.id && !w) return { fout: "Onbekend werkstuk" };
  const oudStatus = w ? w.status : null;
  if (!w) {
    if (!SOORTEN[input.soort]) return { fout: "Kies een soort: " + Object.keys(SOORTEN).join(", ") };
    if (!String(input.titel || "").trim()) return { fout: "Een nieuw werkstuk heeft een titel nodig" };
    w = { id: id("w"), soort: input.soort, afd: ["prospects", "opvolging", "partner"].includes(input.soort) ? "Sales" : "Marketing", titel: "", inhoud: "", status: "idee", door, extra: {}, geschiedenis: [], gemaakt: nu() };
    werk.push(w);
  }
  if (!koen && input.status && ["goedgekeurd", "geplaatst", "afgewezen"].includes(input.status)) return { fout: "Die status zet Koen zelf" };
  if (!koen && input.status === "klaar voor Koen" && !["mcontrole", "scontrole", "manager"].includes(door)) return { fout: "Alleen een controleur zet werk op 'klaar voor Koen'" };
  // Grens bewaken op het moment dat iets naar Koen gaat
  if (!koen && input.status === "klaar voor Koen" && oudStatus !== "klaar voor Koen") {
    const t = tellingen(werk)[w.soort] || { week: 0, vandaag: 0 }, g = LIMIETEN[w.soort] || {};
    const wachtrij = werk.filter((x) => x.status === "klaar voor Koen").length;
    if ((g.perWeek && t.week >= g.perWeek) || (g.perDag && t.vandaag >= g.perDag)) return { fout: "Grens bereikt: " + g.uitleg + ". Laat het op 'in review' staan of zet planDatum later.", grens: true };
    if (wachtrij >= LIMIETEN.wachtrijKoen) return { fout: "Er wachten al " + wachtrij + " stukken op Koen (grens " + LIMIETEN.wachtrijKoen + "). Wacht tot hij die heeft bekeken.", grens: true };
  }
  if (input.soort && SOORTEN[input.soort]) w.soort = input.soort;
  if (input.titel !== undefined) w.titel = tekst(input.titel, 200);
  if (input.inhoud !== undefined) w.inhoud = tekst(input.inhoud, 30000);
  if (input.extra && typeof input.extra === "object") w.extra = { ...(w.extra || {}), ...input.extra };
  if (input.status && STATUSSEN.includes(input.status)) w.status = input.status;
  if (koen && input.notitie !== undefined) w.notitieKoen = tekst(input.notitie, 2000);
  w.gewijzigd = nu();
  const stap = { tijd: w.gewijzigd, wie: door };
  if (w.status !== oudStatus) { stap.van = oudStatus; stap.naar = w.status; }
  if (input.notitie) stap.notitie = tekst(input.notitie, 2000);
  if (input.inhoud !== undefined || input.titel !== undefined) stap.bewerkt = true;
  w.geschiedenis = [...(w.geschiedenis || []), stap].slice(-40);
  await store.setJSON(WERK, snoei(werk));
  return { ok: true, id: w.id, status: w.status, titel: w.titel };
}

// ===== API voor het kantoor in het dashboard =====
export async function teamApi(request, wie, store) {
  const url = new URL(request.url), pad = url.pathname.replace(/\/$/, "");
  if (pad === "/intern/api/team" && request.method === "GET") {
    const [werk, status, berichten] = await Promise.all([leesWerk(store), leesStatus(store), leesBerichten(store)]);
    return json({ werk: werk.slice(-300), status, berichten: berichten.slice(-120), soorten: SOORTEN, agents: AGENTS, limieten: LIMIETEN, tellingen: tellingen(werk) });
  }
  if (pad === "/intern/api/team/werk" && request.method === "PUT") {
    const b = await request.json().catch(() => ({}));
    if (!b.id) return json({ fout: "id ontbreekt" }, 400);
    const r = await werkOpslaan(store, { id: b.id, titel: b.titel, inhoud: b.inhoud, status: b.status, notitie: b.notitie, extra: b.extra }, wie, true);
    return json(r, r.fout ? 400 : 200);
  }
  if (pad === "/intern/api/team/bericht" && request.method === "POST") {
    const b = await request.json().catch(() => ({}));
    const t = String(b.tekst || "").trim();
    if (!t) return json({ fout: "Leeg bericht" }, 400);
    const lijst = await leesBerichten(store);
    lijst.push({ id: id("b"), van: "koen", door: wie, tekst: tekst(t, 4000), tijd: nu(), gelezen: false });
    if (b.antwoord && String(b.antwoord).trim()) lijst.push({ id: id("b"), van: "manager", direct: true, tekst: tekst(b.antwoord, 8000), tijd: nu() });
    await store.setJSON(BERICHTEN, lijst.slice(-300));
    return json({ ok: true, berichten: lijst.slice(-120) });
  }
  return json({ fout: "Onbekende route" }, 404);
}
