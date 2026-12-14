// Openbare chatassistent op de website: POST /api/chat met { berichten: [{ role, content }] }.
// Logica en systeemprompt: ../chat-website.js. Env: ANTHROPIC_API_KEY (verplicht),
// optioneel CHAT_MODEL, CHAT_MAANDBUDGET (dollars, standaard 10) en CHAT_PER_UUR (vragen per bezoeker, standaard 20).
// We bewaren GEEN gespreksinhoud: alleen tellers (per uur per bezoeker, gehasht, en de kosten per maand).
import { getStore } from "@netlify/blobs";
import { createHash } from "node:crypto";
import { schoon, vraagClaude } from "../chat-website.js";

// Prijzen Claude Haiku 5.5 in dollars per miljoen tokens (platform.claude.com/docs/en/about-claude/pricing, dec 2026)
const PRIJS = { input: 0.10, output: 0.50, cacheSchrijven: 0.125, cacheLezen: 0.01 };

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const NOODANTWOORD =
  "Sorry, het lukt me nu even niet om te antwoorden. Stuur je vraag gerust via [WhatsApp](https://wa.me/31850604363) of [mail](mailto:info@avezaatenevers.nl), dan hoor je binnen 2 uur van Koen of Daan.";

function kosten(u) {
  return ((u.input_tokens || 0) * PRIJS.input + (u.output_tokens || 0) * PRIJS.output +
    (u.cache_creation_input_tokens || 0) * PRIJS.cacheSchrijven + (u.cache_read_input_tokens || 0) * PRIJS.cacheLezen) / 1e6;
}

export default async (request, context) => {
  if (request.method !== "POST") return json({ fout: "Methode niet toegestaan" }, 405);
  // Alleen vanaf onze eigen site (en de conceptversie)
  const herkomst = request.headers.get("origin") || "";
  if (herkomst && !/^https:\/\/((www\.)?avezaatenevers\.nl|([a-z0-9-]+--)?preeminent-baklava-40debb\.netlify\.app)$/.test(herkomst) && !/^http:\/\/localhost(:\d+)?$/.test(herkomst))
    return json({ fout: "Niet toegestaan" }, 403);

  let body;
  try { body = await request.json(); } catch { return json({ fout: "Ongeldig verzoek" }, 400); }
  const berichten = schoon(body?.berichten);
  if (!berichten.length) return json({ fout: "Geen vraag ontvangen" }, 400);

  const env = (k) => process.env[k];
  const store = getStore({ name: "chat-website" });
  const nu = new Date();
  const maand = nu.toISOString().slice(0, 7);
  const uur = nu.toISOString().slice(0, 13);

  // 1. Maandbudget bewaken
  const budget = Number(env("CHAT_MAANDBUDGET") || 10);
  const stand = (await store.get("kosten/" + maand, { type: "json" }).catch(() => null)) || { dollar: 0, vragen: 0 };
  if (stand.dollar >= budget) return json({ antwoord: NOODANTWOORD, uit: "budget" });

  // 2. Per bezoeker maximaal N vragen per uur (IP gehasht, met de dag als zout)
  const ip = context?.ip || request.headers.get("x-nf-client-connection-ip") || "onbekend";
  const bezoeker = createHash("sha256").update(ip + "|" + nu.toISOString().slice(0, 10)).digest("hex").slice(0, 16);
  const perUur = Number(env("CHAT_PER_UUR") || 20);
  const sleutelUur = `uur/${uur}/${bezoeker}`;
  const aantal = Number(await store.get(sleutelUur).catch(() => 0)) || 0;
  if (aantal >= perUur)
    return json({ antwoord: "Je hebt veel vragen, fijn! Om misbruik te voorkomen kan ik er even geen meer beantwoorden. Stel ze gerust direct aan Koen of Daan via [WhatsApp](https://wa.me/31850604363) of plan een [gratis kennismaking](/contact#plannen).", uit: "limiet" });

  // 3. Vragen
  try {
    const { tekst, gebruik } = await vraagClaude(berichten, env);
    const bedrag = kosten(gebruik);
    await Promise.all([
      store.set(sleutelUur, String(aantal + 1)),
      store.setJSON("kosten/" + maand, { dollar: Math.round((stand.dollar + bedrag) * 1e6) / 1e6, vragen: stand.vragen + 1, bijgewerkt: nu.toISOString() }),
    ]).catch(() => {});
    return json({ antwoord: tekst || NOODANTWOORD });
  } catch (e) {
    console.error("chat:", e.status || "", e.message);
    return json({ antwoord: NOODANTWOORD, uit: "fout" });
  }
};

export const config = { path: ["/api/chat"] };
