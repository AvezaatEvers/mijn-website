// Pagina Website in het dashboard (alleen ingelogd; de edge function laat /intern/api/website/* door naar deze functie):
//   GET  /intern/api/website                       aanpassingen (met review), reviews, bereikbaarheid en storingen
//   GET  /intern/api/website/telling              aantal reviews dat op jou wacht, en of er nu een storing is (voor het menu)
//   GET  /intern/api/website/samenvatting?id=SHA  korte samenvatting van één aanpassing
//   GET  /intern/api/website/beeld?id=SHA&b=slug-variant-soort    schermafbeelding van een aanpassing (oud, nieuw of mini)
//   POST /intern/api/website/review               { id, notitie }  op review zetten voor de ander
//   POST /intern/api/website/review/reactie       { id, actie: akkoord | notitie | opnieuw | intrekken, tekst }
import { getStore } from "@netlify/blobs";
import { ingelogd, COOKIE } from "../intern-logica.js";
import { log } from "../logboek.js";
import { stuur } from "../push.js";
import { wijzigingen, samenvatting, wijzig, REVIEWS, STATUS, leegStatus, statusVoorPagina, NAMEN, ander, BEELDEN, BEELD } from "../website.js";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
function cookie(request, naam) {
  const c = request.headers.get("cookie") || "";
  const m = c.split(/;\s*/).find((x) => x.startsWith(naam + "="));
  return m ? decodeURIComponent(m.slice(naam.length + 1)) : null;
}
const schoon = (t, max = 1000) => String(t || "").replace(/\r/g, "").trim().slice(0, max);
const link = (sha) => "/intern/website.html#w-" + sha;
const kort = (t) => (t.length > 70 ? t.slice(0, 67) + "…" : t);

export async function websiteApi(req, wie, store) {
  const url = new URL(req.url);
  const pad = url.pathname.replace(/\/+$/, "");

  if (pad === "/intern/api/website" && req.method === "GET") {
    const [{ items, fout }, reviews, status, beelden] = await Promise.all([
      wijzigingen(store),
      store.get(REVIEWS, { type: "json" }).then((r) => r || {}).catch(() => ({})),
      store.get(STATUS, { type: "json" }).then((s) => s || leegStatus()).catch(() => leegStatus()),
      store.get(BEELDEN, { type: "json" }).then((b) => b || {}).catch(() => ({})),
    ]);
    const plekVan = Object.fromEntries(items.map((w) => [w.id, w.plek]));
    return json({
      wie, fout,
      items: items.map((w) => ({ ...w, review: reviews[w.id] || null, beelden: beelden[w.id] || null })),
      // Ook reviews van aanpassingen die buiten de lijst vallen (ouder dan een maand)
      reviews: Object.values(reviews).map((r) => ({ ...r, plek: plekVan[r.id] || r.plek })).sort((a, b) => (a.bijgewerkt < b.bijgewerkt ? 1 : -1)),
      status: statusVoorPagina(status),
    });
  }

  if (pad === "/intern/api/website/telling" && req.method === "GET") {
    const [reviews, status] = await Promise.all([
      store.get(REVIEWS, { type: "json" }).catch(() => null),
      store.get(STATUS, { type: "json" }).catch(() => null),
    ]);
    const r = Object.values(reviews || {});
    return json({
      review: r.filter((x) => (x.status === "open" && x.voor === wie) || (x.status === "aanpassen" && x.door === wie)).length,
      storing: !!(status && status.open),
    });
  }

  if (pad === "/intern/api/website/beeld" && req.method === "GET") {
    const id = url.searchParams.get("id") || "", b = url.searchParams.get("b") || "";
    if (!/^[0-9a-f]{40}$/.test(id) || !/^[a-z0-9-]{1,80}-(desktop|mobiel)-(oud|nieuw|mini)$/.test(b)) return json({ fout: "Onbekende afbeelding" }, 400);
    const data = await store.get(BEELD + id + "/" + b + ".jpg", { type: "arrayBuffer" }).catch(() => null);
    if (!data) return json({ fout: "Afbeelding niet gevonden" }, 404);
    return new Response(data, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=604800, immutable" } });
  }

  if (pad === "/intern/api/website/samenvatting" && req.method === "GET") {
    const id = url.searchParams.get("id") || "";
    try {
      const { items } = await wijzigingen(store);
      return json(await samenvatting(store, id, items.find((w) => w.id === id)));
    } catch (e) {
      console.error("Samenvatting:", e.message);
      return json({ fout: /GitHub|abort/i.test(e.message + e.name) ? "GitHub is nu niet bereikbaar. Probeer het zo nog eens." : e.message }, 502);
    }
  }

  if (pad === "/intern/api/website/review" && req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    const { items } = await wijzigingen(store);
    const w = items.find((x) => x.id === body.id);
    if (!w) return json({ fout: "Deze aanpassing staat niet (meer) in de lijst" }, 404);
    const notitie = schoon(body.notitie);
    const nu = new Date().toISOString();
    try {
      await wijzig(store, REVIEWS, () => ({}), (r) => {
        if (r[w.id] && r[w.id].status !== "akkoord") throw new Error("Deze aanpassing staat al op review");
        r[w.id] = { id: w.id, sha: w.sha, tekst: w.tekst, plek: w.plek, door: wie, voor: ander(wie), status: "open", op: nu, bijgewerkt: nu,
          notities: notitie ? [{ wie, soort: "vraag", tekst: notitie, op: nu }] : [] };
      });
    } catch (e) { return json({ fout: e.message }, 409); }
    await Promise.all([
      stuur(store, [ander(wie)], "review", { title: NAMEN[wie] + " vraagt je een websitewijziging na te kijken", body: kort(w.tekst) + (notitie ? "\n“" + kort(notitie) + "”" : ""), url: link(w.sha), tag: "review-" + w.sha }).catch((e) => console.error("Push:", e.message)),
      log(store, { wie, soort: "site", tekst: `Websitewijziging op review gezet voor ${NAMEN[ander(wie)]}: ${w.tekst}` }),
    ]);
    return json({ ok: true });
  }

  if (pad === "/intern/api/website/review/reactie" && req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    const actie = String(body.actie || ""), tekst = schoon(body.tekst);
    if (!["akkoord", "notitie", "opnieuw", "intrekken"].includes(actie)) return json({ fout: "Onbekende actie" }, 400);
    if (actie === "notitie" && !tekst) return json({ fout: "Schrijf eerst je notitie" }, 400);
    const nu = new Date().toISOString();
    let rv;
    try {
      rv = await wijzig(store, REVIEWS, () => ({}), (r) => {
        const x = r[body.id];
        if (!x) throw new Error("Deze review bestaat niet meer");
        if (actie === "akkoord" && x.voor !== wie) throw new Error("Alleen " + NAMEN[x.voor] + " kan deze review accepteren");
        if ((actie === "opnieuw" || actie === "intrekken") && x.door !== wie) throw new Error("Alleen " + NAMEN[x.door] + " kan dit doen");
        if (actie === "intrekken") { delete r[body.id]; return { ...x }; }
        if (tekst) x.notities.push({ wie, soort: actie === "akkoord" ? "akkoord" : "notitie", tekst, op: nu });
        if (actie === "akkoord") x.status = "akkoord";
        if (actie === "opnieuw") x.status = "open";
        if (actie === "notitie" && wie === x.voor) x.status = "aanpassen";
        x.bijgewerkt = nu;
        return { ...x };
      });
    } catch (e) { return json({ fout: e.message }, 409); }
    const naar = wie === rv.door ? rv.voor : rv.door;
    const titel = {
      akkoord: NAMEN[wie] + " heeft je websitewijziging geaccepteerd",
      notitie: wie === rv.voor ? NAMEN[wie] + " heeft een opmerking bij je websitewijziging" : NAMEN[wie] + " reageert op je opmerking",
      opnieuw: NAMEN[wie] + " vraagt je nog eens te kijken",
      intrekken: NAMEN[wie] + " heeft een review ingetrokken",
    }[actie];
    const logTekst = {
      akkoord: "Websitewijziging geaccepteerd",
      notitie: wie === rv.voor ? "Opmerking bij websitewijziging" : "Reactie op websitereview",
      opnieuw: "Websitewijziging opnieuw op review gezet",
      intrekken: "Websitereview ingetrokken",
    }[actie];
    await Promise.all([
      stuur(store, [naar], "review", { title: titel, body: kort(rv.tekst) + (tekst ? "\n“" + kort(tekst) + "”" : ""), url: link(rv.sha), tag: "review-" + rv.sha }).catch((e) => console.error("Push:", e.message)),
      log(store, { wie, soort: "site", tekst: logTekst + ": " + rv.tekst + (tekst ? " (“" + kort(tekst) + "”)" : "") }),
    ]);
    return json({ ok: true, review: actie === "intrekken" ? null : rv });
  }

  return json({ fout: "Onbekend" }, 404);
}

export default async (req) => {
  const wie = await ingelogd(cookie(req, COOKIE));
  if (!wie) return json({ fout: "Niet ingelogd" }, 401);
  return websiteApi(req, wie, getStore({ name: "intern", consistency: "strong" }));
};

export const config = { path: ["/intern/api/website", "/intern/api/website/*"] };
