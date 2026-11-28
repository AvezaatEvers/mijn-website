// Website-wijzigingen voor de Activiteit-pagina: de commits uit GitHub (AvezaatEvers/mijn-website).
// - Live:    commits op main (main wordt altijd vooruitgespoeld vanuit concept, dus dat is wat live staat).
// - Concept: commits op concept die nog niet op main staan (GitHub compare main...concept).
// De repository is openbaar, dus een token is niet nodig; staat GITHUB_TOKEN in Netlify, dan gebruiken we die
// (hogere limiet). Het resultaat bewaren we 3 minuten in Blobs; lukt GitHub niet, dan tonen we de laatst bekende lijst.
const REPO = "AvezaatEvers/mijn-website";
const CACHE = "website-wijzigingen";
const VERS = 3 * 60 * 1000;
const DAGEN = 31; // zoveel dagen halen we op; de pagina filtert zelf op Vandaag, Week of Maand

function regel(c, plek) {
  const bericht = (c.commit && c.commit.message) || "";
  const [titel, ...rest] = bericht.split("\n");
  const body = rest.join("\n");
  const naam = (c.commit && c.commit.author && c.commit.author.name) || (c.author && c.author.login) || "";
  const issues = [...new Set((body + " " + titel).match(/\bAVE-\d+\b/g) || [])];
  return {
    sha: c.sha.slice(0, 7),
    op: (c.commit && c.commit.author && c.commit.author.date) || null,
    tekst: titel.trim().slice(0, 300),
    plek, // "live" | "concept"
    via: /^claude$/i.test(naam) || /Co-Authored-By: Claude/i.test(body) ? "claude" : null,
    door: /^claude$/i.test(naam) ? "Claude" : naam,
    issues,
    url: c.html_url || `https://github.com/${REPO}/commit/${c.sha}`,
  };
}

async function gh(pad, env) {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "avezaatenevers-dashboard", "X-GitHub-Api-Version": "2022-11-28" };
  const token = env && env("GITHUB_TOKEN");
  if (token) headers.Authorization = "Bearer " + token;
  const r = await fetch("https://api.github.com/repos/" + REPO + pad, { headers });
  if (!r.ok) throw new Error("GitHub " + r.status);
  return r.json();
}

async function haalOp(env) {
  const sinds = new Date(Date.now() - DAGEN * 864e5).toISOString();
  const live = [];
  for (let pagina = 1; pagina <= 3; pagina++) {
    const deel = await gh(`/commits?sha=main&since=${encodeURIComponent(sinds)}&per_page=100&page=${pagina}`, env);
    live.push(...deel);
    if (deel.length < 100) break;
  }
  let concept = [];
  try {
    const cmp = await gh("/compare/main...concept", env);
    concept = (cmp.commits || []).slice().reverse(); // nieuwste eerst
  } catch (e) {
    console.error("Website-wijzigingen: compare mislukt:", e.message); // bijv. als concept (nog) niet bestaat
  }
  return [...concept.map((c) => regel(c, "concept")), ...live.map((c) => regel(c, "live"))]
    .filter((x) => x.op)
    .sort((a, b) => (a.op < b.op ? 1 : -1));
}

export async function websiteWijzigingen(store, env, dagen = 7) {
  let bewaard = null;
  try { bewaard = await store.get(CACHE, { type: "json" }); } catch {}
  let items = bewaard && bewaard.items, fout = null;
  if (!bewaard || Date.now() - bewaard.op > VERS) {
    try {
      items = await haalOp(env);
      await store.setJSON(CACHE, { op: Date.now(), items }).catch(() => {});
    } catch (e) {
      console.error("Website-wijzigingen:", e.message);
      fout = "GitHub is nu niet bereikbaar" + (items ? "; dit is de laatst bekende lijst." : ".");
    }
  }
  const vanaf = new Date(Date.now() - Math.max(1, dagen) * 864e5).toISOString();
  return { items: (items || []).filter((x) => x.op >= vanaf), fout };
}
