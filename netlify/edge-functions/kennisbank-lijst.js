// Kennisbankartikelen uit het dashboard toevoegen aan het kennisbankoverzicht en aan sitemap.xml,
// zodat ze zonder deploy vindbaar zijn. De vaste artikelen blijven gewoon in de HTML staan.
import { getStore } from "@netlify/blobs";
import { LIJST, SITE, kaart } from "../../assets/kennisbank-kern.js";

export default async (request, context) => {
  const res = await context.next();
  if (!res.ok) return res;
  let lijst = [];
  try { lijst = ((await getStore({ name: "intern", consistency: "strong" }).get(LIJST, { type: "json" })) || []).filter((x) => x.status === "gepubliceerd"); } catch (e) { console.error("Kennisbanklijst:", e.message); }
  if (!lijst.length) return res;
  lijst.sort((a, b) => ((a.gepubliceerd || "") < (b.gepubliceerd || "") ? 1 : -1));
  const tekst = await res.text();
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  headers.set("Cache-Control", "public, max-age=0, must-revalidate");

  if (new URL(request.url).pathname === "/sitemap.xml") {
    const urls = lijst.filter((x) => !x.noindex).map((x) => `  <url><loc>${SITE}/kennisbank/${x.slug}</loc><lastmod>${String(x.bijgewerkt || x.gepubliceerd || "").slice(0, 10)}</lastmod><priority>0.6</priority></url>`).join("\n");
    return new Response(tekst.replace("</urlset>", urls + "\n</urlset>"), { status: res.status, headers });
  }
  const plek = '<div class="article-list m-slider" aria-label="Schuif voor meer artikelen">';
  if (!tekst.includes(plek)) return new Response(tekst, { status: res.status, headers });
  return new Response(tekst.replace(plek, plek + "\n      " + lijst.map(kaart).join("\n      ")), { status: res.status, headers });
};

export const config = { path: ["/kennisbank", "/kennisbank/", "/kennisbank/index.html", "/sitemap.xml"] };
