// Inloggen op het dashboard. De wachtwoordcodes staan niet in de code, maar in Netlify als INTERN_WW_KOEN en INTERN_WW_DAAN
// (formaat: pbkdf2.<rondes>.<zout>.<code>, te maken met de losse wachtwoordmaker). Zonder die waarden kan niemand inloggen.
const GELDIG = 90 * 24 * 60 * 60; // seconden
const tekst = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const bytes = (h) => new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16)));

export const omgeving = (k) => (globalThis.process && process.env && process.env[k]) || (globalThis.Netlify && Netlify.env && Netlify.env.get(k)) || undefined;

function gelijk(a, b) {
  if (a.length !== b.length) return false;
  let v = 0;
  for (let i = 0; i < a.length; i++) v |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return v === 0;
}

function code(wie, env) {
  if (wie !== "koen" && wie !== "daan") return null;
  const w = String(env("INTERN_WW_" + wie.toUpperCase()) || "").trim();
  const m = w.match(/^pbkdf2\.(\d{5,7})\.([0-9a-f]{32})\.([0-9a-f]{64})$/);
  if (!m) { console.error("INTERN_WW_" + wie.toUpperCase() + " ontbreekt of klopt niet"); return null; }
  return { heel: w, rondes: Number(m[1]), zout: m[2], hash: m[3] };
}

export async function wachtwoordKlopt(wie, wachtwoord, env = omgeving) {
  const c = code(wie, env);
  if (!c || !wachtwoord || wachtwoord.length > 200) return false;
  const basis = await crypto.subtle.importKey("raw", tekst.encode(wachtwoord), "PBKDF2", false, ["deriveBits"]);
  return gelijk(hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(c.zout), iterations: c.rondes }, basis, 256)), c.hash);
}

// Ondertekend met de wachtwoordcode zelf: een nieuw wachtwoord logt dus meteen alle apparaten uit.
async function teken(c, wie, tot) {
  const sleutel = await crypto.subtle.importKey("raw", tekst.encode(c.heel), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", sleutel, tekst.encode("ae-intern:v3:" + wie + ":" + tot)));
}

export async function maakSessie(wie, env = omgeving, nu = Date.now()) {
  const tot = Math.floor(nu / 1000) + GELDIG;
  return wie + "." + tot + "." + (await teken(code(wie, env), wie, tot));
}

export async function ingelogd(cookieWaarde, env = omgeving, nu = Date.now()) {
  const [wie, tot, handtekening, rest] = String(cookieWaarde || "").split(".");
  if (!handtekening || rest !== undefined || !/^\d{10}$/.test(tot) || Number(tot) * 1000 < nu) return null;
  const c = code(wie, env);
  return c && gelijk(await teken(c, wie, tot), handtekening) ? wie : null;
}
