// Het AI-kantoor in het dashboard: werk, status en berichten van het AI-team. Logica in netlify/team.js.
import { getStore } from "@netlify/blobs";
import { ingelogd, COOKIE } from "../intern-logica.js";
import { teamApi } from "../team.js";

function cookie(request, naam) {
  const c = request.headers.get("cookie") || "";
  const m = c.split(/;\s*/).find((x) => x.startsWith(naam + "="));
  return m ? decodeURIComponent(m.slice(naam.length + 1)) : null;
}

export default async (req) => {
  const wie = await ingelogd(cookie(req, COOKIE));
  if (!wie) return new Response(JSON.stringify({ fout: "Niet ingelogd" }), { status: 401, headers: { "Content-Type": "application/json" } });
  try {
    return await teamApi(req, wie, getStore({ name: "intern", consistency: "strong" }));
  } catch (e) {
    console.error("Team:", e);
    return new Response(JSON.stringify({ fout: e.message || "Er ging iets mis" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
};

export const config = { path: ["/intern/api/team", "/intern/api/team/*"] };
