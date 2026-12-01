// Eén adres per pagina: /tarieven.html stuurt met een 301 door naar /tarieven (en /index.html naar /).
// Netlify serveert beide adressen, waardoor Google ze soms allebei oppikt en de waarde van een pagina
// over twee adressen verdeelt. De canonieke tags wijzen al naar het adres zonder .html; dit maakt het definitief.
// Alleen GET en HEAD: formulieren posten naar /bedankt.html en die moeten blijven werken.

export default async (request) => {
  if (request.method !== "GET" && request.method !== "HEAD") return;
  const url = new URL(request.url);
  let pad = url.pathname.replace(/\.html$/, "");
  if (pad.endsWith("/index")) pad = pad.slice(0, -"index".length);
  url.pathname = pad || "/";
  return Response.redirect(url.toString(), 301);
};

export const config = {
  path: "/*.html",
  excludedPath: [
    "/intern/*",
    "/assets/*",
    "/404.html",
    "/bedankt.html",
    "/voorstel.html",
    "/handtekening.html",
    "/welkom.html",
  ],
};
