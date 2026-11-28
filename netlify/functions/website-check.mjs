// Bereikbaarheid van de live site: elke 10 minuten de homepage en /contact ophalen (geplande functies draaien alleen live).
// Mislukt het, dan na 8 seconden nog één keer, zodat een enkele hapering geen storing wordt.
// Een storing en het herstel komen als pushmelding (soort "storing") en in het logboek; alles staat op /intern/website.html.
// Let op: valt Netlify zelf helemaal uit, dan draait deze check ook niet. Dat zie je als "geen meting" in de urenbalk.
import { getStore } from "@netlify/blobs";
import { log } from "../logboek.js";
import { stuur, MENSEN } from "../push.js";
import { wijzig, STATUS, leegStatus, verwerkCheck, duurTekst } from "../website.js";

const SITE = "https://avezaatenevers.nl";
const PAGINAS = ["/", "/contact"];

async function haal(pad) {
  const stop = new AbortController(), klok = setTimeout(() => stop.abort(), 7000), start = Date.now();
  try {
    const r = await fetch(SITE + pad + (pad.includes("?") ? "&" : "?") + "check=" + Date.now(), {
      signal: stop.signal, redirect: "follow", headers: { "User-Agent": "AE-statuscheck", "Cache-Control": "no-cache" },
    });
    const tekst = await r.text();
    const ms = Date.now() - start;
    if (!r.ok) return { ok: false, ms, fout: `${pad} gaf foutcode ${r.status}` };
    if (!/Avezaat/.test(tekst)) return { ok: false, ms, fout: `${pad} laadt, maar zonder de normale inhoud` };
    return { ok: true, ms };
  } catch (e) {
    return { ok: false, ms: Date.now() - start, fout: e.name === "AbortError" ? `${pad} reageerde niet binnen 7 seconden` : `${pad} niet bereikbaar (${e.message})` };
  } finally { clearTimeout(klok); }
}

async function rondje() {
  const uit = await Promise.all(PAGINAS.map(haal));
  const fout = uit.find((x) => !x.ok);
  return { ok: !fout, ms: Math.max(...uit.map((x) => x.ms)), fout: fout ? fout.fout : null };
}

export default async () => {
  let r = await rondje();
  if (!r.ok) { await new Promise((x) => setTimeout(x, 8000)); r = await rondje(); }
  const check = { op: new Date().toISOString(), ok: r.ok, ms: r.ms, fout: r.fout };
  const store = getStore({ name: "intern", consistency: "strong" });
  const verandering = await wijzig(store, STATUS, leegStatus, (s) => verwerkCheck(s, check));
  if (verandering && verandering.wat === "storing") {
    await Promise.all([
      stuur(store, MENSEN, "storing", { title: "De website is niet bereikbaar", body: check.fout + ". We blijven elke 10 minuten kijken.", url: "/intern/website.html#storingen", tag: "storing" }),
      log(store, { wie: "systeem", soort: "site", tekst: "Storing: website niet bereikbaar (" + check.fout + ")" }),
    ]);
  }
  if (verandering && verandering.wat === "hersteld") {
    const duur = duurTekst(Date.parse(check.op) - Date.parse(verandering.storing.start));
    await Promise.all([
      stuur(store, MENSEN, "storing", { title: "De website is weer bereikbaar", body: "Na ongeveer " + duur + " storing.", url: "/intern/website.html#storingen", tag: "storing" }),
      log(store, { wie: "systeem", soort: "site", tekst: "Website weer bereikbaar na ongeveer " + duur }),
    ]);
  }
  return new Response(r.ok ? "ok" : "storing");
};

export const config = { schedule: "*/10 * * * *" };
