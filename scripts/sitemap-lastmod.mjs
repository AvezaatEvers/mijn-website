// Zet <lastmod> in sitemap.xml per pagina op de datum van de laatste echte inhoudswijziging.
//
// "Echt" = de zichtbare tekst in <main> (of <body> als er geen <main> is) is veranderd.
// Wijzigingen aan alleen header, footer, scripts, stijlen of versienummers (?v=N) tellen niet mee,
// zodat niet elke pagina dezelfde datum krijgt bij een sitebrede aanpassing.
// Google negeert lastmod als alle data gelijk zijn; met echte data kijkt hij gerichter.
//
// Gebruik (na het committen van je wijzigingen):  node scripts/sitemap-lastmod.mjs
// Controleren zonder te schrijven:                  node scripts/sitemap-lastmod.mjs --check
// Een pagina waarvan de tekst anders is dan op main krijgt de datum van vandaag.
// Draai het script daarom ook vlak voor het live zetten nog een keer.
// Nodig: genoeg git-geschiedenis (bij een shallow clone eerst: git fetch --depth=500).

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const SITE = "https://avezaatenevers.nl";
const check = process.argv.includes("--check");
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });

function bestandVoor(loc) {
  let pad = loc.replace(SITE, "").replace(/^\//, "");
  if (pad === "" ) return "index.html";
  if (pad.endsWith("/")) return pad + "index.html";
  return pad + ".html";
}

function inhoud(html) {
  const m = html.match(/<main[\s\S]*?<\/main>/i) || html.match(/<body[\s\S]*?<\/body>/i);
  return (m ? m[0] : html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\?v=\d+/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function vandaag() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date());
}

// Live = wat op main staat. Een pagina telt pas als gewijzigd op de dag dat de wijziging op main kwam,
// anders slaat de IndexNow-melding na het live zetten hem over (die meldt alleen lastmod >= vorige keer).
const LIVE = (() => { for (const r of ["origin/main", "main"]) { try { git("rev-parse", "--verify", "-q", r); return r; } catch {} } return "HEAD"; })();

function versie(ref, bestand) {
  try { return git("show", `${ref}:${bestand}`); } catch { return null; }
}

function laatsteWijziging(bestand) {
  // Tekst anders dan op main (concept, of nog niet gecommit)? Dan vandaag: hij wordt de volgende keer live gezet.
  const live = versie(LIVE, bestand);
  if (live === null || inhoud(live) !== inhoud(readFileSync(bestand, "utf8"))) return vandaag();
  const commits = git("log", "--first-parent", "--format=%H %ad", "--date=format-local:%Y-%m-%d", LIVE, "--", bestand)
    .trim().split("\n").filter(Boolean).map((r) => r.split(" "));
  for (let i = 0; i < commits.length; i++) {
    const [sha, datum] = commits[i];
    const ouder = commits[i + 1] && versie(commits[i + 1][0], bestand);
    if (!ouder) return datum; // eerste versie die we kennen
    if (inhoud(versie(sha, bestand)) !== inhoud(ouder)) return datum;
  }
  return null;
}

process.env.TZ = "Europe/Amsterdam";
const sitemap = readFileSync("sitemap.xml", "utf8");
const gewijzigd = [];
const nieuw = sitemap.replace(/<url>([\s\S]*?)<\/url>/g, (blok, binnen) => {
  const loc = (binnen.match(/<loc>\s*([^<\s]+)\s*<\/loc>/) || [])[1];
  if (!loc) return blok;
  const bestand = bestandVoor(loc);
  if (!existsSync(bestand)) { console.warn(`! geen bestand voor ${loc} (${bestand})`); return blok; }
  const datum = laatsteWijziging(bestand);
  if (!datum) return blok;
  const oud = (binnen.match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/) || [])[1];
  if (oud === datum) return blok;
  gewijzigd.push(`${loc.replace(SITE, "") || "/"}: ${oud || "-"} -> ${datum}`);
  return oud ? blok.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${datum}</lastmod>`) : blok.replace(/(<\/loc>)/, `$1\n    <lastmod>${datum}</lastmod>`);
});

console.log(gewijzigd.length ? gewijzigd.join("\n") : "Alle lastmod-data kloppen al.");
if (check) process.exit(gewijzigd.length ? 1 : 0);
if (gewijzigd.length) writeFileSync("sitemap.xml", nieuw);
