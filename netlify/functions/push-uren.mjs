// Elke 10 minuten (alleen live): wie al 2 uur ingeklokt is, krijgt de vraag of hij nog aan het werk is.
// Een klik op de melding opent de beginpagina van het dashboard, waar "Ik werk nog" en "Uitklokken" staan.
import { getStore } from "@netlify/blobs";
import { stuur } from "../push.js";
import { leesUren, wijzigUren, teVragen } from "../uren.js";

const NAAM = { koen: "Koen", daan: "Daan" };
const duur = (ms) => { const m = Math.round(ms / 60e3); return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0"); };
const klok = (iso) => new Date(iso).toLocaleTimeString("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" });

export default async () => {
  const store = getStore({ name: "intern", consistency: "strong" });
  const d = await leesUren(store);
  const wie = teVragen(d);
  if (!wie.length) return new Response("niemand");
  const nu = new Date();
  await wijzigUren(store, (v) => { for (const w of wie) if (v.open[w]) v.open[w].gevraagd = nu.toISOString(); });
  for (const w of wie) {
    const o = d.open[w];
    await stuur(store, [w], "uren", {
      title: `Nog aan het werk, ${NAAM[w]}?`,
      body: `Je bent sinds ${klok(o.start)} ingeklokt (${duur(nu - new Date(o.start))} uur). Werk je nog, of vergat je uit te klokken?`,
      url: "/intern/#uren",
    });
  }
  return new Response("gevraagd: " + wie.join(", "));
};

export const config = { schedule: "*/10 * * * *" };
