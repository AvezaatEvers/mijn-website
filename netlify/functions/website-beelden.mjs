// Ontvangt de schermafbeeldingen die GitHub Actions maakt bij een websitewijziging (scripts/beelden/maak.mjs).
// Wie mag versturen: de workflow website-beelden.yml van AvezaatEvers/mijn-website. Die stuurt een door GitHub
// ondertekend bewijs mee (OIDC-token, "Authorization: Bearer …"); wij controleren de handtekening met de openbare
// sleutels van GitHub. Er is dus geen gedeelde sleutel nodig. Als reserve werkt ook header x-beeld-sleutel =
// WEBSITE_BEELD_SLEUTEL (als die in Netlify staat).
//   POST /api/website-beelden { sha, slug, variant, soort, data }   één afbeelding (JPEG, base64)
//   POST /api/website-beelden { sha, klaar: true, gecontroleerd, paginas }   het overzicht, als alles binnen is
import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";
import { BEELD, geldigBeeld, bewaarOverzicht } from "../website.js";

const REPO = "AvezaatEvers/mijn-website";
const UITGEVER = "https://token.actions.githubusercontent.com";
export const DOELGROEP = "avezaatenevers-beelden";
let sleutels = null, sleutelsOp = 0;
async function githubSleutels(vers) {
  if (!vers && sleutels && Date.now() - sleutelsOp < 3600e3) return sleutels;
  const r = await fetch(UITGEVER + "/.well-known/jwks", { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error("GitHub-sleutels niet op te halen (" + r.status + ")");
  sleutels = (await r.json()).keys || []; sleutelsOp = Date.now();
  return sleutels;
}
const b64 = (s) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
// Klopt het bewijs, en komt het van onze eigen workflow? Geeft null als het goed is, anders de reden.
async function bewijsFout(token) {
  const delen = String(token || "").split(".");
  if (delen.length !== 3) return "geen geldig bewijs";
  let kop, claims;
  try { kop = JSON.parse(b64(delen[0]).toString()); claims = JSON.parse(b64(delen[1]).toString()); } catch { return "bewijs onleesbaar"; }
  if (kop.alg !== "RS256" || !kop.kid) return "onbekend soort bewijs";
  let jwk = (await githubSleutels()).find((k) => k.kid === kop.kid);
  if (!jwk) jwk = (await githubSleutels(true)).find((k) => k.kid === kop.kid);
  if (!jwk) return "onbekende GitHub-sleutel";
  if (!crypto.verify("RSA-SHA256", Buffer.from(delen[0] + "." + delen[1]), crypto.createPublicKey({ key: jwk, format: "jwk" }), b64(delen[2]))) return "handtekening klopt niet";
  const nu = Date.now() / 1000, ref = String(claims.job_workflow_ref || claims.workflow_ref || "");
  if (claims.iss !== UITGEVER) return "andere uitgever";
  if ((Array.isArray(claims.aud) ? !claims.aud.includes(DOELGROEP) : claims.aud !== DOELGROEP)) return "ander doel (" + claims.aud + ")";
  if (String(claims.repository || "").toLowerCase() !== REPO.toLowerCase()) return "andere repository (" + claims.repository + ")";
  if (!(claims.exp > nu) || (claims.nbf || 0) > nu + 60) return "bewijs verlopen";
  if (!ref.toLowerCase().startsWith((REPO + "/.github/workflows/website-beelden.yml@").toLowerCase())) return "andere workflow (" + ref + ")";
  return null;
}

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
function zelfde(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest(), y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

export default async (req) => {
  if (req.method !== "POST") return json({ fout: "Alleen POST" }, 405);
  const sleutel = String(process.env.WEBSITE_BEELD_SLEUTEL || "").trim();
  const bewijs = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  let mag = false, reden = "geen bewijs";
  if (bewijs) { try { reden = await bewijsFout(bewijs); mag = !reden; } catch (e) { console.error("Beelden:", e.message); return json({ fout: "GitHub-controle lukt nu niet" }, 503); } }
  if (!mag && sleutel && req.headers.get("x-beeld-sleutel")) mag = zelfde(req.headers.get("x-beeld-sleutel"), sleutel);
  if (!mag) { console.error("Beelden geweigerd:", reden); return json({ fout: "Geen toegang: " + reden }, 401); }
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
