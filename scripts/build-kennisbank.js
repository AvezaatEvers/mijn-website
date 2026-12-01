// Zet het paginasjabloon en de lijst met vaste kennisbankartikelen in netlify/kennisbank-vast.js,
// zodat de kennisbankfuncties ze niet via de eigen site hoeven op te halen (op de conceptversie zit een Netlify-login voor).
// Draai na het aanpassen van assets/sjablonen/kennisbank-artikel.html, kennisbank/index.html of een versienummer:
//   node scripts/build-kennisbank.js
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sjabloon = readFileSync(join(root, "assets/sjablonen/kennisbank-artikel.html"), "utf8");
const overzicht = readFileSync(join(root, "kennisbank/index.html"), "utf8");
const t = (s) => (s || "").replace(/<[^>]+>/g, "").replace(/&shy;/g, "").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();
const vast = [];
for (const m of overzicht.matchAll(/<a class="card article-card" href="([^"]+)">([\s\S]*?)<\/a>/g)) {
  const g = (re) => t((m[2].match(re) || [])[1]);
  vast.push({ href: m[1].replace(/\.html$/, ""), titel: g(/<h2[^>]*>([\s\S]*?)<\/h2>/), samenvatting: g(/<p>([\s\S]*?)<\/p>/), categorie: g(/<span class="pill">([\s\S]*?)<\/span>/).replace(/ · .*/, "") });
}
writeFileSync(join(root, "netlify/kennisbank-vast.js"),
  "// Gemaakt door scripts/build-kennisbank.js: niet met de hand aanpassen.\n" +
  "export const SJABLOON_HTML = " + JSON.stringify(sjabloon) + ";\n" +
  "export const VASTE_ARTIKELEN = " + JSON.stringify(vast, null, 1) + ";\n");
console.log(`kennisbank-vast.js: sjabloon en ${vast.length} vaste artikelen`);
