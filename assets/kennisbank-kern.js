// Kennisbankartikelen uit het dashboard: opslag in Netlify Blobs en het omzetten naar een volledige pagina.
// Staat in assets/ zodat ook het dashboard (de editor) dezelfde opmaak en SEO-controle gebruikt.
// Gebruikt door netlify/functions/kennisbank.mjs (openbare pagina's en foto's), kennisbank-intern.mjs (dashboard)
// en de edge function kennisbank-lijst.js (overzicht en sitemap). Geen deploy nodig om te publiceren.
//
// Blobs (store "intern"):
//   kennisbank/lijst            [{ id, slug, titel, status, ... }]  korte lijst, ook voor overzicht en sitemap
//   kennisbank/artikel/<id>     { ...concept, live: { ...gepubliceerde versie } | null }
//   kennisbank/foto/<id>-<maat> webp (maat 800 of 1600), metadata { b, h }
//
// Opbouw van een artikel: velden (titel, slug, SEO) plus een lijst blokken. Zie BLOKKEN voor de soorten.

export const SITE = "https://avezaatenevers.nl";
export const LIJST = "kennisbank/lijst";
export const ART = "kennisbank/artikel/";
export const FOTO = "kennisbank/foto/";
export const SJABLOON = "/assets/sjablonen/kennisbank-artikel.html";

export const AUTEURS = {
  koen: { naam: "Koen Avezaat", foto: "/assets/img/koen-160.webp?v=4" },
  daan: { naam: "Daan Evers", foto: "/assets/img/daan-160.webp?v=4" },
};

export const BLOKKEN = ["alinea", "kop", "lijst", "foto", "tip", "letop", "cta", "tabel", "citaat", "faq", "knop", "inhoud", "html"];

// ---------- Hulpjes ----------
export const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const escAttr = esc;
export const kaal = (s) => String(s || "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

export function maakSlug(t) {
  return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
}
export const geldigeSlug = (s) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s || "") && s.length <= 80;
export const nieuwId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// Eenvoudige opmaak in tekstvelden: **vet**, *cursief*, [tekst](https://…) en enters.
export function inline(t) {
  let s = esc(t);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, tekst, url) => {
    const u = url.replace(/&amp;/g, "&");
    if (!/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(u)) return tekst;
    const extern = /^https?:\/\//i.test(u) && !u.startsWith(SITE);
    return `<a href="${escAttr(u)}"${extern ? ' target="_blank" rel="noopener"' : ""}>${tekst}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
  return s.replace(/\n/g, "<br>");
}
const alineas = (t) => String(t || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${inline(p)}</p>`).join("\n");

export function ankers(blokken) {
  const gezien = {};
  return (blokken || []).map((b) => {
    if (b.type !== "kop" || !b.tekst) return null;
    let a = maakSlug(b.tekst) || "kop";
    if (gezien[a]) a += "-" + ++gezien[a]; else gezien[a] = 1;
    return a;
  });
}

export function woorden(a) {
  const t = [a.titel, a.intro, ...(a.blokken || []).map((b) => [b.tekst, b.titel, b.vraag, b.antwoord, b.items, b.rijen].filter(Boolean).join(" "))].join(" ");
  return kaal(t).split(/\s+/).filter(Boolean).length;
}
export const leestijd = (a) => Math.max(1, Math.round(woorden(a) / 200));

const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const maandJaar = (iso) => { const d = new Date(iso); return `${MAANDEN[d.getMonth()]} ${d.getFullYear()}`; };
const dag = (iso) => String(iso || "").slice(0, 10);

const fotoUrl = (id, maat = 1600) => `/media/kennisbank/${id}-${maat}.webp`;

// ---------- Blokken naar HTML ----------
function blokHtml(b, anker, a) {
  switch (b.type) {
    case "alinea": return alineas(b.tekst);
    case "kop": {
      const n = b.niveau === 3 ? 3 : 2;
      return `<h${n} id="${anker}">${inline(b.tekst)}</h${n}>`;
    }
    case "lijst": {
      const items = String(b.items || "").split("\n").map((x) => x.trim()).filter(Boolean);
      if (!items.length) return "";
      if (b.stijl === "check") return `<ul class="kb-check">\n${items.map((x) => `<li>${inline(x)}</li>`).join("\n")}\n</ul>`;
      const tag = b.stijl === "nummers" ? "ol" : "ul";
      return `<${tag}>\n${items.map((x) => `<li>${inline(x)}</li>`).join("\n")}\n</${tag}>`;
    }
    case "foto": {
      if (!b.foto) return "";
      const f = b.foto;
      return `<figure class="kb-foto${b.breed ? " is-breed" : ""}"><img src="${fotoUrl(f.id, 1600)}" srcset="${fotoUrl(f.id, 800)} 800w, ${fotoUrl(f.id, 1600)} 1600w" sizes="(max-width: 760px) 100vw, 720px" alt="${escAttr(b.alt || "")}" width="${f.b || 1600}" height="${f.h || 1000}" loading="lazy" decoding="async">${b.bijschrift ? `<figcaption>${inline(b.bijschrift)}</figcaption>` : ""}</figure>`;
    }
    case "tip": return `<div class="note">${b.titel ? `<strong>${inline(b.titel)}</strong> ` : ""}${inline(b.tekst)}</div>`;
    case "letop": return `<div class="note kb-letop">${b.titel ? `<strong>${inline(b.titel)}</strong> ` : ""}${inline(b.tekst)}</div>`;
    case "cta": return `<aside class="art-cta" aria-label="Kennismaken">
        <div><strong>${inline(b.titel || "Liever je administratie uit handen?")}</strong><p>${inline(b.tekst || "Wij doen je boekhouding en aangiftes voor €80 per maand, met een vaste boekhouder.")}</p><span class="art-cta-gar">Niet tevreden na de eerste maand? Geld terug.</span></div>
        <a class="btn btn-primary" href="/contact#plannen"><span>Plan een <span class="btn-opt">gratis </span>kennismaking</span></a>
      </aside>`;
    case "tabel": {
      const rijen = String(b.rijen || "").split("\n").map((r) => r.trim()).filter(Boolean).map((r) => r.split("|").map((c) => c.trim()));
      if (!rijen.length) return "";
      const [kop, ...rest] = b.kopRij === false ? [null, ...rijen] : rijen;
      return `<div class="table-wrap" style="margin-bottom:16px"><table class="compare">${kop ? `<thead><tr>${kop.map((c) => `<th scope="col">${inline(c)}</th>`).join("")}</tr></thead>` : ""}<tbody>${rest.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${b.bijschrift ? `<p class="meta">${inline(b.bijschrift)}</p>` : ""}`;
    }
    case "citaat": return `<blockquote class="kb-citaat"><p>${inline(b.tekst)}</p>${b.bron ? `<cite>${inline(b.bron)}</cite>` : ""}</blockquote>`;
    case "faq": return b.vraag ? `<details><summary>${inline(b.vraag)}</summary>${alineas(b.antwoord)}</details>` : "";
    case "knop": return b.url && b.tekst ? `<p class="kb-knop"><a class="btn ${b.stijl === "rand" ? "btn-ghost" : "btn-primary"}" href="${escAttr(b.url)}">${esc(b.tekst)}</a></p>` : "";
    case "inhoud": {
      const ank = ankers(a.blokken);
      const items = a.blokken.map((x, i) => (x.type === "kop" && x.niveau !== 3 && x.tekst ? `<li><a href="#${ank[i]}">${esc(kaal(x.tekst))}</a></li>` : "")).filter(Boolean);
      return items.length ? `<nav class="kb-inhoud" aria-label="Inhoud"><strong>${esc(b.titel || "In dit artikel")}</strong><ol>${items.join("")}</ol></nav>` : "";
    }
    case "html": return String(b.html || "");
    default: return "";
  }
}

// ---------- Volledige pagina ----------
export function auteursVan(a) {
  const ids = (a.auteurs && a.auteurs.length ? a.auteurs : ["koen", "daan"]).filter((x) => AUTEURS[x]);
  return ids.length ? ids : ["koen", "daan"];
}

export function paginaTitel(a) {
  const t = (a.seoTitel || a.titel || "").trim();
  return /avezaat/i.test(t) ? t : `${t} | Avezaat & Evers`;
}

export function jsonLd(a, opties = {}) {
  const url = `${SITE}/kennisbank/${a.slug}`;
  const beeld = a.foto ? SITE + fotoUrl(a.foto.id, 1600) : `${SITE}/assets/img/og-image.jpg`;
  const graph = [
    {
      "@type": "Article",
      headline: a.titel,
      description: a.metaBeschrijving || kaal(a.intro).slice(0, 160),
      url, mainEntityOfPage: url, image: beeld, inLanguage: "nl-NL",
      datePublished: dag(opties.gepubliceerd || a.gepubliceerd || new Date().toISOString()),
      dateModified: dag(opties.bijgewerkt || a.bijgewerkt || new Date().toISOString()),
      wordCount: woorden(a),
      ...(a.categorie ? { articleSection: a.categorie } : {}),
      ...(a.focus ? { keywords: a.focus } : {}),
      author: auteursVan(a).map((x) => ({ "@type": "Person", name: AUTEURS[x].naam, url: `${SITE}/over-ons`, jobTitle: "Mede-oprichter en boekhouder", worksFor: { "@id": `${SITE}/#organisatie` } })),
      publisher: { "@type": "Organization", "@id": `${SITE}/#organisatie`, name: "Avezaat & Evers", url: `${SITE}/`, logo: { "@type": "ImageObject", url: `${SITE}/assets/email/logo.png` } },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Kennisbank", item: `${SITE}/kennisbank/` },
        { "@type": "ListItem", position: 3, name: a.kruimel || kaal(a.titel), item: url },
      ],
    },
  ];
  const faq = (a.blokken || []).filter((b) => b.type === "faq" && b.vraag && b.antwoord);
  if (faq.length) graph.push({ "@type": "FAQPage", mainEntity: faq.map((b) => ({ "@type": "Question", name: kaal(b.vraag), acceptedAnswer: { "@type": "Answer", text: kaal(b.antwoord) } })) });
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 1).replace(/</g, "\\u003c");
}

function headHtml(a, opties) {
  const url = `${SITE}/kennisbank/${a.slug}`;
  const titel = paginaTitel(a);
  const beschr = a.metaBeschrijving || kaal(a.intro).slice(0, 155);
  const beeld = a.foto ? SITE + fotoUrl(a.foto.id, 1600) : `${SITE}/assets/img/og-image.jpg`;
  const bw = a.foto ? a.foto.b || 1600 : 1200, bh = a.foto ? a.foto.h || 1000 : 630;
  const robots = opties.voorbeeld || a.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large";
  return [
    `<title>${esc(titel)}</title>`,
    `<meta name="description" content="${escAttr(beschr)}">`,
    `<meta name="robots" content="${robots}">`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:site_name" content="Avezaat &amp; Evers">`,
    `<meta property="og:locale" content="nl_NL">`,
    `<meta property="og:title" content="${escAttr(a.ogTitel || titel)}">`,
    `<meta property="og:description" content="${escAttr(beschr)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${beeld}">`,
    `<meta property="og:image:width" content="${bw}">`,
    `<meta property="og:image:height" content="${bh}">`,
    `<meta property="og:image:alt" content="${escAttr(a.foto ? a.fotoAlt || a.titel : "Avezaat & Evers – jouw vaste boekhouder als zzp'er of eenmanszaak")}">`,
    `<meta property="article:published_time" content="${dag(opties.gepubliceerd)}">`,
    `<meta property="article:modified_time" content="${dag(opties.bijgewerkt)}">`,
    a.categorie ? `<meta property="article:section" content="${escAttr(a.categorie)}">` : "",
    `<meta name="twitter:card" content="summary_large_image">`,
    a.foto ? `<link rel="preload" as="image" href="${fotoUrl(a.foto.id, 1600)}" imagesrcset="${fotoUrl(a.foto.id, 800)} 800w, ${fotoUrl(a.foto.id, 1600)} 1600w" imagesizes="(max-width: 760px) 100vw, 960px">` : "",
  ].filter(Boolean).join("\n");
}

const CTA_VOET = (titel, tekst) => `<section class="section" style="padding-top:0">
  <div class="container">
    <div class="cta">
      <div class="stack" style="gap:16px">
        <h2>${inline(titel)}</h2>
        <p>${inline(tekst)}</p>
      </div>
      <div class="stack cta-options" style="align-self:center;gap:14px">
        <a class="btn btn-white" href="/contact#plannen"><span>Plan een <span class="btn-opt">gratis </span>kennismaking</span></a>
        <p class="cta-alt"><span class="cta-alt-label">Of neem contact op:</span>
          <a href="mailto:info@avezaatenevers.nl"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>Mail</a>
          <a href="tel:+31850604363"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>Bel</a>
          <a href="https://wa.me/31850604363"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/></svg>WhatsApp</a>
        </p>
      </div>
    </div>
  </div>
</section>`;

// a: de te tonen versie (live of concept). opties: { gepubliceerd, bijgewerkt, alle: [{ href, titel, samenvatting }], voorbeeld }
export function mainHtml(a, opties = {}) {
  const ank = ankers(a.blokken);
  const auteurs = auteursVan(a);
  const namen = auteurs.map((x) => AUTEURS[x].naam);
  const door = namen.length > 1 ? namen.slice(0, -1).join(", ") + " en " + namen[namen.length - 1] : namen[0];
  const bijgewerkt = opties.bijgewerkt || new Date().toISOString();
  // Opeenvolgende vragen samen in één .faq-blok, net als op de rest van de site (zelfde opmaak en openklap-animatie)
  const delen = [];
  (a.blokken || []).forEach((b, i) => {
    const h = blokHtml(b, ank[i], a);
    if (!h) return;
    if (b.type === "faq") {
      const vorige = delen[delen.length - 1];
      if (vorige && vorige.faq) vorige.items.push(h); else delen.push({ faq: true, items: [h] });
    } else delen.push({ html: h });
  });
  const body = delen.map((d) => (d.faq ? `<div class="faq">${d.items.join("")}</div>` : d.html)).join("\n");
  const kruimel = esc(a.kruimel || kaal(a.titel));

  // Lees ook: de gekozen artikelen, aangevuld met andere uit dezelfde categorie
  const alle = (opties.alle || []).filter((x) => x.href !== `/kennisbank/${a.slug}`);
  const gekozen = (a.leesOok || []).map((h) => alle.find((x) => x.href === h)).filter(Boolean);
  for (const x of alle) { if (gekozen.length >= 3) break; if (!gekozen.includes(x) && a.categorie && x.categorie === a.categorie) gekozen.push(x); }
  for (const x of alle) { if (gekozen.length >= 3) break; if (!gekozen.includes(x)) gekozen.push(x); }

  return `<article>
<section class="page-head kb-head">
  <div class="container stack">
    <p class="crumbs"><a href="/">Home</a> / <a href="/kennisbank/">Kennisbank</a> / ${kruimel}</p>
    ${a.categorie ? `<span class="kb-cat">${esc(a.categorie)}</span>` : ""}
    <h1 style="font-size:clamp(32px,4.4vw,52px)">${esc(a.titel)}</h1>
    ${a.intro ? `<p class="lead kb-intro">${inline(a.intro)}</p>` : ""}
    <p class="meta">Door ${esc(door)}. ${opties.gepubliceerd && dag(opties.gepubliceerd) !== dag(bijgewerkt) ? "Bijgewerkt" : "Gepubliceerd"} in ${maandJaar(bijgewerkt)}, ${leestijd(a)} ${leestijd(a) === 1 ? "minuut" : "minuten"} lezen.</p>
  </div>
</section>
${a.foto ? `<div class="container kb-held"><img src="${fotoUrl(a.foto.id, 1600)}" srcset="${fotoUrl(a.foto.id, 800)} 800w, ${fotoUrl(a.foto.id, 1600)} 1600w" sizes="(max-width: 760px) 100vw, 960px" alt="${escAttr(a.fotoAlt || "")}" width="${a.foto.b || 1600}" height="${a.foto.h || 1000}" fetchpriority="high"></div>` : ""}
<section class="section kb-body">
  <div class="container">
    <div class="prose">
${body}
      <div class="art-auteur">
        <span class="ph-av">${auteurs.map((x) => `<img src="${AUTEURS[x].foto}" alt="${esc(AUTEURS[x].naam)}" width="44" height="44">`).join("")}</span>
        <p><strong>Geschreven door ${esc(door)}</strong>${auteurs.length > 1 ? "Boekhouders en oprichters" : "Boekhouder en mede-oprichter"} van Avezaat &amp; Evers. Dagelijks bezig met de administratie en aangiftes van zzp’ers. <a href="/over-ons">Over ons</a></p>
      </div>
      <p class="meta">Dit artikel geeft algemene informatie. Voor je eigen situatie kun je het beste even contact met ons opnemen, of kijken op de website van de Belastingdienst.</p>
    </div>
  </div>
</section>
</article>
${gekozen.length ? `<section class="section lees-ook-sec" style="padding-top:0">
  <div class="container">
    <h2 class="lees-ook-kop">Lees ook</h2>
    <div class="lees-ook">
${gekozen.map((x) => `        <a href="${escAttr(x.href)}"><strong>${esc(x.titel)}</strong><span>${esc(x.samenvatting || "")}</span></a>`).join("\n")}
    </div>
  </div>
</section>` : ""}
${CTA_VOET(a.voetTitel || "Je administratie uit handen?", a.voetTekst || "Een vaste boekhouder voor €80 per maand. Wij doen je boekhouding, btw en inkomstenbelasting.")}`;
}

export function pagina(sjabloon, a, opties = {}) {
  return sjabloon
    .replace("<!--KB:HEAD-->", headHtml(a, opties))
    .replace("<!--KB:LD-->", `<script type="application/ld+json">\n${jsonLd(a, opties)}\n</script>`)
    .replace("<!--KB:MAIN-->", mainHtml(a, opties) + (opties.voorbeeld ? '\n<div class="kb-voorbeeld-balk">Voorbeeld, nog niet gepubliceerd</div>' : ""));
}

// Kaart voor het kennisbankoverzicht (zelfde opbouw als de vaste artikelen)
// Onderwerp als korte sleutel voor filter en kleur: "Inkomsten­belasting" -> "inkomstenbelasting"
export const onderwerpSleutel = (s) => String(s || "kennisbank").replace(/\u00ad|&shy;/g, "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kennisbank";
const MAAND_KORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
export const maandKort = (iso) => { const d = new Date(iso); return isNaN(d) ? "" : `${MAAND_KORT[d.getMonth()]} ${d.getFullYear()}`; };
// "4 min lezen · nov 2026" (leestijd en datum zijn allebei optioneel)
export const kaartMeta = (min, iso) => [min ? `${min} min lezen` : "", iso ? `<time datetime="${dag(iso)}">${maandKort(iso)}</time>` : ""].filter(Boolean).join(" · ");

// Kaart voor het kennisbankoverzicht (zelfde opbouw als de vaste artikelen in kennisbank/index.html).
// x: regel uit de lijst, eventueel aangevuld met leestijd, foto en fotoAlt uit het artikel.
export function kaart(x) {
  const cat = x.categorie || "Kennisbank";
  const beeld = x.foto && x.foto.id
    ? `<img class="kb-beeld" src="${fotoUrl(x.foto.id, 800)}" alt="${escAttr(x.fotoAlt || "")}" width="${x.foto.b || 1600}" height="${x.foto.h || 1000}" loading="lazy" decoding="async">`
    : "";
  return `<a class="kb-kaart${beeld ? " met-beeld" : ""}" href="/kennisbank/${escAttr(x.slug)}" data-cat="${onderwerpSleutel(cat)}">${beeld}
        <span class="kb-top"><span class="kb-onderwerp kb-onderwerp-${onderwerpSleutel(cat)}">${esc(cat)}</span></span>
        <h3>${esc(x.titel)}</h3>
        <p>${esc(x.samenvatting || "")}</p>
        <span class="kb-meta">${kaartMeta(x.leestijd, x.bijgewerkt || x.gepubliceerd)}</span>
      </a>`;
}

// Alle kaarten uit de html van het overzicht halen (voor buildscript, edge function en JSON-LD)
export function kaartenUit(html) {
  const t = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/&shy;|\u00ad/g, "").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, " ").trim();
  const uit = [];
  for (const m of String(html).matchAll(/<a class="kb-kaart[^"]*" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const g = (re) => t((m[2].match(re) || [])[1]);
    uit.push({ href: m[1].replace(/\.html$/, ""), titel: g(/<h3[^>]*>([\s\S]*?)<\/h3>/), samenvatting: g(/<p>([\s\S]*?)<\/p>/), categorie: g(/<span class="kb-onderwerp[^"]*">([\s\S]*?)<\/span>/) });
  }
  return uit;
}

// JSON-LD voor het overzicht: een ItemList met alle artikelen, in de volgorde van de pagina
export function overzichtLd(kaarten) {
  const ld = {
    "@context": "https://schema.org", "@type": "ItemList", name: "Kennisbank voor zzp'ers",
    itemListElement: kaarten.map((k, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + k.href, name: k.titel })),
  };
  return `<script type="application/ld+json" id="kb-lijst-ld">\n${JSON.stringify(ld, null, 1).replace(/</g, "\\u003c")}\n</script>`;
}

// Velden die naar de gepubliceerde versie gaan
export const LIVE_VELDEN = ["slug", "titel", "kruimel", "intro", "seoTitel", "ogTitel", "metaBeschrijving", "focus", "samenvatting", "categorie", "foto", "fotoAlt", "auteurs", "blokken", "leesOok", "voetTitel", "voetTekst", "noindex"];
export const momentopname = (a) => Object.fromEntries(LIVE_VELDEN.map((k) => [k, a[k] === undefined ? null : JSON.parse(JSON.stringify(a[k]))]));

// Korte regel voor de lijst (overzicht, sitemap, dashboard)
export function lijstRegel(a) {
  const l = a.live;
  return {
    id: a.id, slug: (l && l.slug) || a.slug, titel: (l && l.titel) || a.titel || "Zonder titel",
    samenvatting: (l && (l.samenvatting || kaal(l.intro).slice(0, 140))) || "", categorie: (l && l.categorie) || a.categorie || "",
    status: l ? "gepubliceerd" : "concept", noindex: !!(l && l.noindex),
    gepubliceerd: a.gepubliceerd || null, bijgewerkt: a.bijgewerkt || null, gewijzigd: a.gewijzigd || null, door: a.door || null,
    wijzigingen: !!l && JSON.stringify(momentopname(a)) !== JSON.stringify(momentopname(l)),
    conceptTitel: a.titel || "Zonder titel",
  };
}

// SEO-controle, gebruikt in het dashboard en bij publiceren (alleen de fouten blokkeren)
export function seoCheck(a) {
  const uit = [];
  const add = (niveau, tekst) => uit.push({ niveau, tekst });
  const titel = paginaTitel(a);
  const focus = (a.focus || "").trim().toLowerCase();
  const tekst = kaal([a.intro, ...(a.blokken || []).map((b) => b.tekst || b.items || "")].join(" ")).toLowerCase();
  const eerste = kaal(a.intro || ((a.blokken || []).find((b) => b.type === "alinea") || {}).tekst || "").toLowerCase();
  const w = woorden(a);
  const koppen = (a.blokken || []).filter((b) => b.type === "kop");
  const fotos = (a.blokken || []).filter((b) => b.type === "foto" && b.foto);
  const links = [a.intro, ...(a.blokken || []).map((b) => [b.tekst, b.items, b.antwoord, b.url].join(" "))].join(" ");
  const intern = (links.match(/\]\((\/[^)]*|https:\/\/avezaatenevers\.nl[^)]*)\)/g) || []).length + (a.blokken || []).filter((b) => b.type === "knop" && /^\//.test(b.url || "")).length;
  const extern = (links.match(/\]\(https?:\/\/(?!avezaatenevers\.nl)[^)]*\)/g) || []).length;

  if (!a.titel) add("fout", "Geef het artikel een titel.");
  if (!geldigeSlug(a.slug)) add("fout", "Het webadres mag alleen kleine letters, cijfers en streepjes bevatten.");
  if (titel.length > 65) add("let", `De paginatitel is ${titel.length} tekens. Google toont er ongeveer 60.`);
  else if (titel.length < 30) add("let", "De paginatitel is kort. Gebruik 40 tot 60 tekens.");
  else add("goed", "Paginatitel heeft een goede lengte.");
  const ml = (a.metaBeschrijving || "").length;
  if (!ml) add("let", "Vul een metabeschrijving in. Anders kiest Google zelf een stuk tekst.");
  else if (ml < 110 || ml > 160) add("let", `De metabeschrijving is ${ml} tekens. Mik op 120 tot 155.`);
  else add("goed", "Metabeschrijving heeft een goede lengte.");
  if (!focus) add("let", "Kies een zoekwoord waarop je gevonden wilt worden.");
  else {
    (titel.toLowerCase().includes(focus) ? add("goed", "Zoekwoord staat in de paginatitel.") : add("let", "Zet het zoekwoord in de paginatitel."));
    ((a.metaBeschrijving || "").toLowerCase().includes(focus) ? add("goed", "Zoekwoord staat in de metabeschrijving.") : add("let", "Zet het zoekwoord in de metabeschrijving."));
    (eerste.includes(focus) ? add("goed", "Zoekwoord staat in de eerste alinea.") : add("let", "Noem het zoekwoord in de inleiding of eerste alinea."));
    (koppen.some((k) => (k.tekst || "").toLowerCase().includes(focus)) ? add("goed", "Zoekwoord staat in een tussenkop.") : add("let", "Gebruik het zoekwoord in minstens één tussenkop."));
    (a.slug && a.slug.includes(maakSlug(focus)) ? add("goed", "Zoekwoord staat in het webadres.") : add("let", "Zet het zoekwoord in het webadres."));
  }
  if (w < 300) add("let", `Het artikel heeft ${w} woorden. Voor een goede vindbaarheid zijn 600 of meer beter.`);
  else add("goed", `${w} woorden.`);
  if (koppen.length < 2) add("let", "Gebruik tussenkoppen (minstens twee) om de tekst te structureren.");
  else add("goed", `${koppen.length} tussenkoppen.`);
  if ((a.blokken || []).some((b, i, arr) => b.type === "kop" && b.niveau === 3 && !arr.slice(0, i).some((x) => x.type === "kop" && x.niveau !== 3))) add("let", "Er staat een kleine kop (H3) vóór de eerste grote kop (H2).");
  if (fotos.some((f) => !(f.alt || "").trim()) || (a.foto && !(a.fotoAlt || "").trim())) add("let", "Geef elke foto een omschrijving (alt-tekst).");
  if (!a.foto) add("let", "Kies een uitgelichte foto: die verschijnt ook bij delen op sociale media.");
  if (intern < 2) add("let", "Link naar minstens twee andere pagina's van onze site.");
  else add("goed", `${intern} interne links.`);
  if (!extern) add("tip", "Een link naar een betrouwbare bron, zoals de Belastingdienst, maakt het artikel sterker.");
  if (!(a.blokken || []).some((b) => b.type === "faq")) add("tip", "Veelgestelde vragen onderaan kunnen in Google als extra regels verschijnen.");
  if (!(a.samenvatting || "").trim()) add("let", "Vul een korte samenvatting in voor de kaart in het kennisbankoverzicht.");
  if (a.noindex) add("let", "Dit artikel staat op 'niet tonen in Google'.");
  return uit;
}
