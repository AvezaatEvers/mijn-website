// Openbare kennisbankartikelen uit het dashboard (zonder deploy), en hun foto's.
//   /kennisbank/<slug>                 artikel (vaste artikelen gaan voor: preferStatic)
//   /media/kennisbank/<id>-<maat>.webp foto
// De pagina wordt kort in het CDN van Netlify bewaard; na publiceren is hij binnen een minuut overal bijgewerkt.
import { getStore } from "@netlify/blobs";
import { LIJST, ART, FOTO, pagina } from "../../assets/kennisbank-kern.js";
import { sjabloon, alleArtikelen } from "../kennisbank-intern.js";

const CACHE = { "Cache-Control": "public, max-age=0, must-revalidate", "Netlify-CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=600" };

async function nietGevonden(origin) {
  const html = await fetch(origin + "/404.html").then((r) => (r.ok ? r.text() : "Pagina niet gevonden")).catch(() => "Pagina niet gevonden");
  return new Response(html, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8", ...CACHE } });
}

export default async (req) => {
  const url = new URL(req.url);
  const origin = url.origin;
  const store = getStore({ name: "intern", consistency: "strong" });

  const f = url.pathname.match(/^\/media\/kennisbank\/([a-z0-9]{6,40})-(800|1600)\.webp$/);
  if (f) {
    const r = await store.getWithMetadata(FOTO + f[1] + "-" + f[2], { type: "arrayBuffer" }).catch(() => null);
    if (!r || !r.data) return new Response("Niet gevonden", { status: 404 });
    return new Response(r.data, { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
  }

  const m = url.pathname.match(/^\/kennisbank\/([^/]+?)\/?$/);
  if (!m) return nietGevonden(origin);
  const slug = decodeURIComponent(m[1]).toLowerCase();
  // Een .html-adres dat hier uitkomt, bestaat niet als vast bestand
  if (/\.html$/.test(slug) || !/^[a-z0-9-]+$/.test(slug)) return nietGevonden(origin);

  const lijst = (await store.get(LIJST, { type: "json" }).catch(() => null)) || [];
  const regel = lijst.find((x) => x.status === "gepubliceerd" && x.slug === slug);
  if (!regel) {
    // Oud webadres van een artikel: doorsturen naar het nieuwe
    for (const x of lijst.filter((x) => x.status === "gepubliceerd")) {
      const a = await store.get(ART + x.id, { type: "json" }).catch(() => null);
      if (a && (a.oudeSlugs || []).includes(slug)) return new Response(null, { status: 301, headers: { Location: `/kennisbank/${x.slug}`, ...CACHE } });
    }
    // Vast artikel dat hier toch uitkomt (zou niet moeten door preferStatic): het .html-bestand doorgeven
    const r = await fetch(`${origin}/kennisbank/${slug}.html`).catch(() => null);
    if (r && r.ok) return new Response(await r.text(), { headers: { "Content-Type": "text/html; charset=utf-8", ...CACHE } });
    return nietGevonden(origin);
  }

  const a = await store.get(ART + regel.id, { type: "json" }).catch(() => null);
  if (!a || !a.live) return nietGevonden(origin);
  if (url.pathname.endsWith("/")) return new Response(null, { status: 301, headers: { Location: `/kennisbank/${slug}`, ...CACHE } });
  const [s, alle] = await Promise.all([sjabloon(origin), alleArtikelen(origin)]);
  const html = pagina(s, { ...a.live, id: a.id }, { gepubliceerd: a.gepubliceerd, bijgewerkt: a.bijgewerkt, alle });
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "X-AE-Kennisbank": "1", ...CACHE } });
};

export const config = { path: ["/kennisbank/*", "/media/kennisbank/*"], preferStatic: true };
