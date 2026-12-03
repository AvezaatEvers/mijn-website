// Zet het paginasjabloon en de lijst met vaste kennisbankartikelen in netlify/kennisbank-vast.js,
// zodat de kennisbankfuncties ze niet via de eigen site hoeven op te halen (op de conceptversie zit een Netlify-login voor).
// Werkt ook kennisbank/index.html bij: leestijd en datum op elke kaart (uit het artikel zelf) en de ItemList (JSON-LD).
// Draai na het aanpassen van assets/sjablonen/kennisbank-artikel.html, kennisbank/index.html, een vast artikel of een versienummer:
//   node scripts/build-kennisbank.js
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { kaartenUit, kaartMeta, overzichtLd } from "../assets/kennisbank-kern.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sjabloon = readFileSync(join(root, "assets/sjablonen/kennisbank-artikel.html"), "utf8");
const overzichtPad = join(root, "kennisbank/index.html");
let overzicht = readFileSync(overzichtPad, "utf8");

// Leestijd en datum per vast artikel
function info(href) {
  const pad = join(root, href.replace(/^\//, "") + ".html");
  if (!existsSync(pad)) return null;
  const html = readFileSync(pad, "utf8");
  const datum = (html.match(/"dateModified":\s*"([^"]+)"/) || [])[1] || (html.match(/"datePublished":\s*"([^"]+)"/) || [])[1];
  let min = Number((html.match(/(\d+) minuten? lezen/) || [])[1]) || 0;
  if (!min) {
    const main = (html.match(/<main[\s\S]*?<\/main>/) || [html])[0].replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ");
    min = Math.max(1, Math.round(main.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 200));
  }
  return { min, datum };
}
overzicht = overzicht.replace(/(<a class="kb-kaart[^"]*" href="([^"]+)"[^>]*>[\s\S]*?<span class="kb-meta">)[\s\S]*?(<\/span>\s*<\/a>)/g, (m, voor, href, na) => {
  const i = info(href);
  return voor + (i ? kaartMeta(i.min, i.datum) : "") + na;
});

const vast = kaartenUit(overzicht);
overzicht = overzicht.replace(/<script type="application\/ld\+json" id="kb-lijst-ld">[\s\S]*?<\/script>/, () => overzichtLd(vast));
writeFileSync(overzichtPad, overzicht);

writeFileSync(join(root, "netlify/kennisbank-vast.js"),
  "// Gemaakt door scripts/build-kennisbank.js: niet met de hand aanpassen.\n" +
  "export const SJABLOON_HTML = " + JSON.stringify(sjabloon) + ";\n" +
  "export const VASTE_ARTIKELEN = " + JSON.stringify(vast, null, 1) + ";\n");
console.log(`kennisbank-vast.js: sjabloon en ${vast.length} vaste artikelen; overzicht bijgewerkt`);
