// Netlify voert een functie met deze naam vanzelf uit als een deploy mislukt (live én de conceptversie).
// We leggen het vast als storing op /intern/website.html, in het logboek en als pushmelding.
import { getStore } from "@netlify/blobs";
import { log } from "../logboek.js";
import { stuur, MENSEN } from "../push.js";
import { wijzig, STATUS, leegStatus, voegStoringToe } from "../website.js";

export default async (request) => {
  const body = await request.json().catch(() => ({}));
  const d = body.payload || {};
  const live = d.context === "production";
  const wat = live ? "Live zetten mislukt" : `Bouwen van de ${d.branch === "concept" ? "conceptversie" : "versie " + (d.branch || d.context || "?")} mislukt`;
  const reden = String(d.error_message || "").replace(/\s+/g, " ").trim().slice(0, 300);
  const nu = new Date().toISOString();
  const store = getStore({ name: "intern", consistency: "strong" });
  await wijzig(store, STATUS, leegStatus, (s) => voegStoringToe(s, { soort: "deploy", start: nu, eind: nu, tekst: wat + (reden ? ": " + reden : ""), live }));
  await Promise.all([
    stuur(store, MENSEN, "storing", {
      title: wat,
      body: (live ? "De live site is niet bijgewerkt en draait nog op de vorige versie." : "De conceptversie is niet bijgewerkt.") + (reden ? " " + reden.slice(0, 120) : ""),
      url: "/intern/website.html#storingen", tag: "deploy",
    }).catch((e) => console.error("Push:", e.message)),
    log(store, { wie: "systeem", soort: "site", tekst: wat + (reden ? " (" + reden + ")" : "") }),
  ]);
  return new Response("vastgelegd");
};
