// Gegevens voor kennisbankpagina's die zowel de edge function (Deno) als de Node-functies gebruiken.
// Alleen pure JavaScript: geen Node-modules. Bewust niets via de eigen site ophalen (op concept zit een Netlify-login voor).
import { LIJST } from "../assets/kennisbank-kern.js";
import { SJABLOON_HTML, VASTE_ARTIKELEN } from "./kennisbank-vast.js";

export const sjabloon = () => SJABLOON_HTML;
export const isVast = (slug) => VASTE_ARTIKELEN.some((v) => v.href === "/kennisbank/" + slug);

// Alle artikelen op de site: gepubliceerde uit het dashboard en de vaste
export async function alleArtikelen(store, lijst) {
  if (!lijst) lijst = store ? (await store.get(LIJST, { type: "json" }).catch(() => null)) || [] : [];
  const dyn = lijst.filter((x) => x.status === "gepubliceerd").map((x) => ({ href: "/kennisbank/" + x.slug, titel: x.titel, samenvatting: x.samenvatting, categorie: x.categorie }));
  return [...dyn, ...VASTE_ARTIKELEN.filter((v) => !dyn.some((d) => d.href === v.href))];
}
