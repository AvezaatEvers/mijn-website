// Kennisbankartikelen uit het dashboard op de site, zonder deploy:
//   /kennisbank/<slug>   het artikel (alleen als het in het dashboard is gepubliceerd; anders gewoon de vaste pagina)
//   /kennisbank/         gepubliceerde artikelen bovenaan het overzicht
//   /sitemap.xml         gepubliceerde artikelen erbij
// Oude webadressen van een artikel sturen met een 301 door. Pagina's staan 60 seconden in het CDN.
import { getStore } from "@netlify/blobs";
import { LIJST, ART, SITE, kaart, pagina, leestijd, kaartenUit, overzichtLd } from "../../assets/kennisbank-kern.js";
import { sjabloon, alleArtikelen } from "../kennisbank-data.js";

const CDN = { "Cache-Control": "public, max-age=0, must-revalidate", "Netlify-CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=600" };

export default async (request, context) => {
  const pad = new URL(request.url).pathname;
  let store, lijst = [];
  try {
    store = getStore({ name: "intern", consistency: "strong" });
    lijst = ((await store.get(LIJST, { type: "json" })) || []).filter((x) => x.status === "gepubliceerd");
  } catch (e) { console.error("Kennisbank:", e.message); }

  // Losse artikelpagina
  const m = pad.match(/^\/kennisbank\/([a-z0-9-]+)\/?$/);
  if (m && m[1] !== "index") {
    const slug = m[1];
    const regel = lijst.find((x) => x.slug === slug);
    if (!regel) {
      for (const x of lijst) {
        const a = await store.get(ART + x.id, { type: "json" }).catch(() => null);
        if (a && (a.oudeSlugs || []).includes(slug)) return new Response(null, { status: 301, headers: { Location: `/kennisbank/${x.slug}`, ...CDN } });
      }
      return context.next();
    }
    if (pad.endsWith("/")) return new Response(null, { status: 301, headers: { Location: `/kennisbank/${slug}`, ...CDN } });
    const a = await store.get(ART + regel.id, { type: "json" }).catch(() => null);
    if (!a || !a.live) return context.next();
    const html = pagina(sjabloon(), { ...a.live, id: a.id }, { gepubliceerd: a.gepubliceerd, bijgewerkt: a.bijgewerkt, alle: await alleArtikelen(null, lijst) });
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "X-AE-Kennisbank": "1", ...CDN } });
  }

  const res = await context.next();
  if (!res.ok || !lijst.length) return res;
  lijst.sort((a, b) => ((a.gepubliceerd || "") < (b.gepubliceerd || "") ? 1 : -1));
  const tekst = await res.text();
  const headers = new Headers(res.headers);
  headers.delete("content-length");
  for (const [k, v] of Object.entries(CDN)) headers.set(k, v);

  if (pad === "/sitemap.xml") {
    const urls = lijst.filter((x) => !x.noindex).map((x) => `  <url><loc>${SITE}/kennisbank/${x.slug}</loc><lastmod>${String(x.bijgewerkt || x.gepubliceerd || "").slice(0, 10)}</lastmod><priority>0.6</priority></url>`).join("\n");
    return new Response(tekst.replace("</urlset>", urls + "\n</urlset>"), { status: res.status, headers });
  }
  const plek = '<div class="kb-lijst" id="kb-lijst">';
  if (!tekst.includes(plek)) return new Response(tekst, { status: res.status, headers });
  // Leestijd en uitgelichte foto staan in het artikel zelf, niet in de korte lijst
  const vol = await Promise.all(lijst.map((x) => store.get(ART + x.id, { type: "json" }).catch(() => null)));
  const kaarten = lijst.map((x, i) => {
    const l = vol[i] && vol[i].live;
    return kaart(l ? { ...x, leestijd: leestijd(l), foto: l.foto, fotoAlt: l.fotoAlt } : x);
  });
  // Een vast artikel dat ook in het dashboard is gepubliceerd, maar één keer tonen
  let html = tekst;
  for (const x of lijst) html = html.replace(new RegExp(`\\s*<a class="kb-kaart[^"]*" href="/kennisbank/${x.slug}"[^>]*>[\\s\\S]*?</a>`), "");
  html = html.replace(plek,plek + "\n      " + kaarten.join("\n      "));
  html = html.replace(/<script type="application\/ld\+json" id="kb-lijst-ld">[\s\S]*?<\/script>/, () => overzichtLd(kaartenUit(html)));
  return new Response(html, { status: res.status, headers });
};

export const config = { path: ["/kennisbank", "/kennisbank/*", "/sitemap.xml"], excludedPath: ["/kennisbank/*.html"], cache: "manual" };
