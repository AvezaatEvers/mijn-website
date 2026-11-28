// Ontvangt de schermafbeeldingen die GitHub Actions maakt bij een websitewijziging (scripts/beelden/maak.mjs).
// Alleen met de juiste sleutel: header x-beeld-sleutel = WEBSITE_BEELD_SLEUTEL (in Netlify én als GitHub-secret).
//   POST /api/website-beelden { sha, slug, variant, soort, data }   één afbeelding (JPEG, base64)
//   POST /api/website-beelden { sha, klaar: true, gecontroleerd, paginas }   het overzicht, als alles binnen is
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";
import { BEELD, geldigBeeld, bewaarOverzicht } from "../website.js";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
function zelfde(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest(), y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

export default async (req) => {
  if (req.method !== "POST") return json({ fout: "Alleen POST" }, 405);
  const sleutel = String(process.env.WEBSITE_BEELD_SLEUTEL || "").trim();
  if (!sleutel) return json({ fout: "WEBSITE_BEELD_SLEUTEL staat niet in Netlify" }, 503);
  if (!zelfde(req.headers.get("x-beeld-sleutel") || "", sleutel)) return json({ fout: "Verkeerde sleutel" }, 401);
  const body = await req.json().catch(() => null);
  if (!body || !/^[0-9a-f]{40}$/.test(body.sha || "")) return json({ fout: "Onbekende aanpassing" }, 400);
  const store = getStore({ name: "intern", consistency: "strong" });

  if (body.klaar) {
    await bewaarOverzicht(store, body.sha, body);
    return json({ ok: true });
  }
  if (!geldigBeeld(body.sha, body.slug, body.variant, body.soort)) return json({ fout: "Ongeldige afbeelding" }, 400);
  const buf = Buffer.from(String(body.data || ""), "base64");
  if (buf.length < 100 || buf.length > 4.5 * 1024 * 1024) return json({ fout: "Afbeelding te klein of te groot" }, 413);
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return json({ fout: "Alleen JPEG" }, 415);
  await store.set(`${BEELD}${body.sha}/${body.slug}-${body.variant}-${body.soort}.jpg`, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length));
  return json({ ok: true });
};

export const config = { path: "/api/website-beelden" };
