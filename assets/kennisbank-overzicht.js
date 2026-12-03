// Kennisbankoverzicht: zoeken en filteren op onderwerp, helemaal in de browser.
// Zonder JavaScript staat gewoon de hele lijst er.
(function () {
  var lijst = document.getElementById('kb-lijst');
  if (!lijst) return;
  var form = document.getElementById('kb-zoek-form');
  var invoer = document.getElementById('kb-zoek');
  var filters = document.getElementById('kb-filters');
  var aantal = document.getElementById('kb-aantal');
  var leeg = document.getElementById('kb-leeg');
  var tools = document.getElementById('kb-tools');
  var titel = document.getElementById('kb-lijst-titel');
  var kaarten = Array.prototype.slice.call(lijst.querySelectorAll('.kb-kaart'));

  var plat = function (s) {
    return String(s || '').replace(/­/g, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '');
  };
  kaarten.forEach(function (k) { k._zoek = plat(k.textContent); });

  // Onderwerpen uit de kaarten zelf (dus ook die uit het dashboard), vaste volgorde voor de bekende
  var VOLGORDE = ['btw', 'inkomstenbelasting', 'administratie', 'ondernemen'];
  var onderwerpen = {};
  kaarten.forEach(function (k) {
    var c = k.getAttribute('data-cat');
    var naam = (k.querySelector('.kb-onderwerp') || {}).textContent || c;
    if (!onderwerpen[c]) onderwerpen[c] = { naam: naam.replace(/­/g, ''), n: 0 };
    onderwerpen[c].n++;
  });
  var sleutels = Object.keys(onderwerpen).sort(function (a, b) {
    var ia = VOLGORDE.indexOf(a), ib = VOLGORDE.indexOf(b);
    if (ia < 0) ia = 99; if (ib < 0) ib = 99;
    return ia - ib || onderwerpen[a].naam.localeCompare(onderwerpen[b].naam, 'nl');
  });

  var params = new URLSearchParams(location.search);
  var gekozen = onderwerpen[params.get('onderwerp')] ? params.get('onderwerp') : '';

  function knop(sleutel, naam, n) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'kb-filter';
    b.setAttribute('data-cat', sleutel);
    b.innerHTML = '<span></span><small></small>';
    b.firstChild.textContent = naam;
    b.lastChild.textContent = n;
    b.addEventListener('click', function () { gekozen = sleutel; toon(true); });
    filters.appendChild(b);
  }
  if (sleutels.length > 1) {
    knop('', 'Alles', kaarten.length);
    sleutels.forEach(function (s) { knop(s, onderwerpen[s].naam, onderwerpen[s].n); });
    filters.hidden = false;
  }
  form.hidden = false;
  form.addEventListener('submit', function (e) { e.preventDefault(); invoer.blur(); });

  function toon(adresBijwerken) {
    var woorden = plat(invoer.value).split(/\s+/).filter(Boolean);
    var n = 0;
    kaarten.forEach(function (k) {
      var ok = (!gekozen || k.getAttribute('data-cat') === gekozen) &&
        woorden.every(function (w) { return k._zoek.indexOf(w) >= 0; });
      k.hidden = !ok;
      if (ok) n++;
    });
    Array.prototype.forEach.call(filters.children, function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-cat') === gekozen ? 'true' : 'false');
    });
    var actief = gekozen || woorden.length;
    if (tools) tools.hidden = !!actief;
    titel.textContent = woorden.length ? 'Zoekresultaten' : gekozen ? onderwerpen[gekozen].naam : 'Alle artikelen';
    aantal.textContent = n + (n === 1 ? ' artikel' : ' artikelen');
    leeg.hidden = n > 0;
    if (adresBijwerken) {
      var p = new URLSearchParams(location.search);
      if (gekozen) p.set('onderwerp', gekozen); else p.delete('onderwerp');
      var q = p.toString();
      history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
    }
  }
  var wacht;
  invoer.addEventListener('input', function () { clearTimeout(wacht); wacht = setTimeout(toon, 80); });
  toon(false);
})();
