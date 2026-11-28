// Schermafbeeldingen van een websitewijziging: oud en nieuw, op de computer en de telefoon.
// Draait in GitHub Actions (.github/workflows/website-beelden.yml) na elke push naar concept, per commit:
//   node scripts/beelden/maak.mjs <commit>
// 1. Kijkt welke bestanden de commit wijzigt en welke pagina's daardoor anders kunnen zijn (hooguit 5).
// 2. Zet de versie van vóór en ná de commit neer en serveert ze lokaal, met vaste voorbeeldgegevens (server.mjs).
// 3. Maakt van elke pagina een schermafbeelding (computer 1280 breed, telefoon 390 breed) en vergelijkt oud en nieuw.
// 4. Stuurt alleen de pagina's die er echt anders uitzien naar het dashboard (/api/website-beelden, met sleutel).
// Buiten GitHub Actions (zonder bewijs of BEELD_SLEUTEL) slaat het script alles op in ./beelden-uit (om lokaal te testen).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { start } from "./server.mjs";

const sha = process.argv[2];
if (!/^[0-9a-f]{7,40}$/.test(sha || "")) { console.error("Gebruik: node scripts/beelden/maak.mjs <commit>"); process.exit(1); }
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }).trim();
const vol = git("rev-parse", sha), ouder = (() => { try { return git("rev-parse", vol + "^"); } catch { return null; } })();
const MAX_PAGINAS = 5, MAX_HOOGTE = 6000;

// ---------- Welke pagina's ----------
const NIET = /^(404|voorstel|handtekening|afspraak|bedankt|welkom|google[0-9a-f]+)\.html$/;
const DASHBOARD_NIET = /^intern\/(klant|kennismaking|maandgesprek|ib-werkblad|overzicht|claude)\.html$/;
function urlVan(f) {
  if (f === "index.html") return "/";
  if (f.startsWith("intern/")) return f === "intern/index.html" ? "/intern/" : "/" + f;
  if (f.endsWith("/index.html")) return "/" + f.slice(0, -10);
  return "/" + f.replace(/\.html$/, "");
}
function naamVan(url) {
  if (url === "/") return "Homepage";
  if (url === "/intern/") return "Dashboard: Vandaag";
  if (url.startsWith("/intern/")) { const n = url.slice(8).replace(/\.html$/, "").replace(/-/g, " "); return "Dashboard: " + n.charAt(0).toUpperCase() + n.slice(1); }
  return "Pagina " + url.replace(/\/$/, "");
}
function htmlBestanden(root) {
  const uit = [];
  (function loop(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith(".") || e.name === "node_modules" || e.name === "netlify" || e.name === "scripts") continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) loop(p); else if (e.name.endsWith(".html")) uit.push(path.relative(root, p));
    }
  })(root);
  return uit;
}
function paginas(bestanden, root) {
  const uit = [];
  const voeg = (f) => { if (uit.length < MAX_PAGINAS && !uit.includes(f)) uit.push(f); };
  const alle = htmlBestanden(root);
  const welke = (zoek) => alle.filter((f) => !f.startsWith("intern/") && !NIET.test(path.basename(f)) && fs.readFileSync(path.join(root, f), "utf8").includes(zoek));
  // Eerst de pagina's die zelf veranderen
  for (const f of bestanden) {
    if (!f.endsWith(".html") || !fs.existsSync(path.join(root, f))) continue;
    if (f.startsWith("intern/")) { if (!DASHBOARD_NIET.test(f) && !f.includes("/mails/")) voeg(f); continue; }
    if (!NIET.test(path.basename(f)) && !f.startsWith("scripts/")) voeg(f);
  }
  // Dan wat ze opmaakt
  for (const f of bestanden) {
    if (f === "assets/style.css") ["index.html", "tarieven.html", "contact.html"].forEach((x) => fs.existsSync(path.join(root, x)) && voeg(x));
    else if (/^intern\/(app|klanten)\.(css|js)$/.test(f) || f === "intern/agent.js") ["intern/index.html", "intern/klanten.html"].forEach(voeg);
    else if (/^assets\/[^/]+\.(js|css)$/.test(f) || f.startsWith("assets/img/")) welke(path.basename(f)).slice(0, 3).forEach(voeg);
  }
  return uit;
}

// ---------- Schermafbeeldingen ----------
const VARIANTEN = {
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
  mobiel: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const STIL = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}";

async function schiet(browser, basis, url, variant) {
  const ctx = await browser.newContext({ ...VARIANTEN[variant], reducedMotion: "reduce", locale: "nl-NL", timezoneId: "Europe/Amsterdam", serviceWorkers: "block" });
  const pg = await ctx.newPage();
  try {
    const r = await pg.goto(basis + url, { waitUntil: "load", timeout: 30000 });
    if (!r || r.status() >= 400) return null;
    await pg.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    await pg.addStyleTag({ content: STIL }).catch(() => {});
    await pg.evaluate(async () => {
      document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = "eager"; });
      // Eén keer door de pagina scrollen, zodat alles wat pas bij scrollen verschijnt er staat
      for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((ok) => setTimeout(ok, 40)); }
      window.scrollTo(0, 0);
      if (document.fonts) await document.fonts.ready;
    }).catch(() => {});
    await pg.waitForTimeout(900);
    const hoogte = await pg.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)).catch(() => 800);
    const breedte = VARIANTEN[variant].viewport.width;
    return await pg.screenshot({ type: "png", fullPage: true, clip: { x: 0, y: 0, width: breedte, height: Math.min(hoogte, MAX_HOOGTE) } });
  } catch (e) {
    console.error("  ", url, variant, e.message.split("\n")[0]);
    return null;
  } finally { await ctx.close(); }
}

async function verschilt(a, b, PNG, pixelmatch) {
  if (!a || !b) return true;
  const A = PNG.sync.read(a), B = PNG.sync.read(b);
  if (A.width !== B.width || A.height !== B.height) return true;
  const n = pixelmatch(A.data, B.data, null, A.width, A.height, { threshold: 0.12 });
  return n > 40; // een paar pixels verschil (randjes, afronding) telt niet
}

// ---------- Versturen ----------
const DOELEN = (process.env.BEELD_URL || "https://avezaatenevers.nl/api/website-beelden,https://concept--preeminent-baklava-40debb.netlify.app/api/website-beelden").split(",").map((x) => x.trim()).filter(Boolean);
const SLEUTEL = process.env.BEELD_SLEUTEL || "";
// In GitHub Actions (met permissions id-token: write) vragen we per verzoek een vers, door GitHub ondertekend bewijs op
const OIDC_URL = process.env.ACTIONS_ID_TOKEN_REQUEST_URL, OIDC_TOKEN = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
async function bewijs() {
  const r = await fetch(OIDC_URL + "&audience=avezaatenevers-beelden", { headers: { Authorization: "bearer " + OIDC_TOKEN } });
  if (!r.ok) throw new Error("GitHub-bewijs niet gekregen (" + r.status + ")");
  return (await r.json()).value;
}
async function stuur(body) {
  if (!SLEUTEL && !OIDC_URL) {
    fs.mkdirSync("beelden-uit", { recursive: true });
    if (body.data) fs.writeFileSync(path.join("beelden-uit", `${body.slug}-${body.variant}-${body.soort}.jpg`), Buffer.from(body.data, "base64"));
    else fs.writeFileSync(path.join("beelden-uit", "index.json"), JSON.stringify(body, null, 2));
    return;
  }
  // Net gepusht: de functie staat er misschien nog niet (deploy loopt nog). Dan even wachten en opnieuw.
  let laatste = null;
  for (let ronde = 0; ronde < 6; ronde++) {
    let wachten = false;
    for (const doel of DOELEN) {
      for (let poging = 0; poging < 3; poging++) {
        try {
          const headers = { "content-type": "application/json" };
          if (OIDC_URL) headers.authorization = "Bearer " + (await bewijs()); else headers["x-beeld-sleutel"] = SLEUTEL;
          const r = await fetch(doel, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
          if (r.ok) return;
          laatste = doel + " " + r.status + " " + (await r.text()).slice(0, 200);
          if (r.status === 401) throw new Error("Verkeerde sleutel: geen toegang tot /api/website-beelden");
          if (r.status === 404 || r.status === 503) { wachten = true; break; } // functie of sleutel nog niet actief: volgend adres
        } catch (e) { if (/Verkeerde sleutel/.test(e.message)) throw e; laatste = doel + " " + e.message; }
        await new Promise((ok) => setTimeout(ok, 2000 * (poging + 1)));
      }
    }
    if (!wachten) break;
    await new Promise((ok) => setTimeout(ok, 30000));
  }
  throw new Error("Versturen mislukt: " + laatste);
}

// ---------- Hoofdlijn ----------
const bestanden = ouder ? git("diff", "--name-only", ouder, vol).split("\n").filter(Boolean) : [];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "beelden-"));
const oudMap = path.join(tmp, "oud"), nieuwMap = path.join(tmp, "nieuw");
git("worktree", "add", "--detach", "--force", nieuwMap, vol);
const lijst = paginas(bestanden, nieuwMap);
console.log(`Commit ${vol.slice(0, 7)}: ${bestanden.length} bestanden, pagina's: ${lijst.join(", ") || "geen"}`);
if (!lijst.length || !ouder) { git("worktree", "remove", "--force", nieuwMap); process.exit(0); }
git("worktree", "add", "--detach", "--force", oudMap, ouder);

const { chromium } = await import("playwright");
const { PNG } = await import("pngjs");
const pixelmatch = (await import("pixelmatch")).default;
const sharp = (await import("sharp")).default;
const [s1, s2] = await Promise.all([start(oudMap, 4101), start(nieuwMap, 4102)]);
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const resultaat = [];
try {
  for (const f of lijst) {
    const url = urlVan(f), slug = f.replace(/\.html$/, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "home";
    const bestondAl = fs.existsSync(path.join(oudMap, f));
    const pagina = { pad: url, naam: naamVan(url), slug, nieuw: !bestondAl, varianten: {} };
    let mini = null;
    for (const variant of Object.keys(VARIANTEN)) {
      const oud = bestondAl ? await schiet(browser, "http://127.0.0.1:4101", url, variant) : null;
      const nieuw = await schiet(browser, "http://127.0.0.1:4102", url, variant);
      if (!nieuw) continue;
      if (!(await verschilt(oud, nieuw, PNG, pixelmatch))) { pagina.varianten[variant] = { verschil: false }; continue; }
      const jpg = (b) => sharp(b).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
      const [oudJ, nieuwJ] = await Promise.all([oud ? jpg(oud) : null, jpg(nieuw)]);
      const meta = await sharp(nieuw).metadata();
      if (oudJ) await stuur({ sha: vol, slug, variant, soort: "oud", data: oudJ.toString("base64") });
      await stuur({ sha: vol, slug, variant, soort: "nieuw", data: nieuwJ.toString("base64") });
      pagina.varianten[variant] = { verschil: true, oud: !!oudJ, breedte: meta.width, hoogte: meta.height };
      if (variant === "desktop") mini = await sharp(nieuw).extract({ left: 0, top: 0, width: meta.width, height: Math.min(meta.height, 800) }).resize(480).jpeg({ quality: 70 }).toBuffer();
    }
    if (Object.values(pagina.varianten).some((v) => v.verschil)) {
      if (mini) { await stuur({ sha: vol, slug, variant: "desktop", soort: "mini", data: mini.toString("base64") }); pagina.mini = true; }
      resultaat.push(pagina);
    }
    console.log(`  ${url}: ${Object.entries(pagina.varianten).map(([k, v]) => k + (v.verschil ? " anders" : " gelijk")).join(", ") || "niet te laden"}`);
  }
  await stuur({ sha: vol, klaar: true, gecontroleerd: lijst.map(urlVan), paginas: resultaat });
} finally {
  await browser.close();
  s1.close(); s2.close();
  git("worktree", "remove", "--force", oudMap); git("worktree", "remove", "--force", nieuwMap);
}
