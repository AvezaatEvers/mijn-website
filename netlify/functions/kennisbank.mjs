// Foto's van kennisbankartikelen uit het dashboard: /media/kennisbank/<id>-<800|1600>.webp
// (De artikelpagina's zelf komen uit de edge function kennisbank-site.js.)
import { getStore } from "@netlify/blobs";
import { FOTO } from "../../assets/kennisbank-kern.js";

export default async (req) => {
  const f = new URL(req.url).pathname.match(/^\/media\/kennisbank\/([a-z0-9]{6,40})-(800|1600)\.webp$/);
  if (!f) return new Response("Niet gevonden", { status: 404 });
  const r = await getStore({ name: "intern", consistency: "strong" }).getWithMetadata(FOTO + f[1] + "-" + f[2], { type: "arrayBuffer" }).catch(() => null);
  if (!r || !r.data) return new Response("Niet gevonden", { status: 404 });
  return new Response(r.data, { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
};

export const config = { path: "/media/kennisbank/*" };
