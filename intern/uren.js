// Urenregistratie in het dashboard: het klokje op de beginpagina, het venster "Uren toevoegen" en hulpjes
// die /intern/uren.html ook gebruikt. Server: netlify/uren.js (via /intern/api/uren).
(function () {
  var AE = window.AE, esc = AE.esc;
  var NAAM = { koen: 'Koen', daan: 'Daan' };

  // ---------- Hulpjes ----------
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  // "930", "9:30", "9" of "17.30" wordt "09:30" / "09:00" / "17:30"; ongeldig wordt null
  function uur(w) {
    var m = String(w || '').trim().match(/^(\d{1,2})(?:[:.]?(\d{2}))?$/);
    if (!m) { var c = String(w || '').replace(/[^0-9]/g, ''); if (c.length === 3 || c.length === 4) m = [0, c.slice(0, c.length - 2), c.slice(-2)]; else return null; }
    var h = +m[1], mi = m[2] == null ? 0 : +m[2];
    return h < 24 && mi < 60 ? pad2(h) + ':' + pad2(mi) : null;
  }
  function duur(ms, sec) {
    var s = Math.max(0, Math.floor(ms / 1000)), u = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return u + ':' + pad2(m) + (sec ? ':' + pad2(s % 60) : '');
  }
  function uurTekst(ms) { var u = ms / 3600e3; return (Math.round(u * 10) / 10).toLocaleString('nl-NL') + ' uur'; }
  function klok(iso) { var d = new Date(iso); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function datumKey(d) { d = new Date(d); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function lokaal(d) { d = new Date(d); return datumKey(d) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function maandag(d) { d = new Date(d); d.setHours(0, 0, 0, 0); var w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return d; }
  // Gewerkte tijd van een regel binnen een periode (een regel over middernacht telt per dag mee).
  // Geplande uren tellen pas mee als die tijd voorbij is.
  function binnen(r, van, tot) {
    var s = Math.max(new Date(r.start).getTime(), van.getTime()), e = Math.min(new Date(r.eind || Date.now()).getTime(), tot.getTime(), Date.now());
    return Math.max(0, e - s);
  }
  // Valt een regel (ook geplande) in een periode?
  function overlapt(r, van, tot) { return new Date(r.start) < tot && new Date(r.eind || Date.now()) > van; }
  function gepland(r) { return !r.open && new Date(r.start) > new Date(); }
  function totaal(regels, wie, van, tot) {
    return regels.filter(function (r) { return !wie || r.wie === wie; }).reduce(function (t, r) { return t + binnen(r, van, tot); }, 0);
  }
  // Regels plus de lopende sessies als regel zonder eind
  function metOpen(data) {
    var lijst = data.regels.slice();
    Object.keys(data.open || {}).forEach(function (w) { var o = data.open[w]; if (o) lijst.push({ id: 'open-' + w, wie: w, start: o.start, eind: null, notitie: o.notitie, bron: 'klok', open: true }); });
    return lijst;
  }
  function laad() { return AE.api('/intern/api/uren'); }
  function gewijzigd() { document.dispatchEvent(new Event('ae:uren')); }

  // ---------- Stijl ----------
  var css = document.createElement('style');
  css.textContent = [
    '.uk { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; padding: 14px 16px; margin-bottom: 18px; }',
    '.uk-status { display: flex; align-items: center; gap: 12px; min-width: 210px; }',
    '.uk-ic { flex: none; width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; background: var(--tint, #EEF2F8); color: var(--accent, #26458F); }',
    '.uk.is-in .uk-ic { background: #E6F4EA; color: #1E7B34; position: relative; }',
    '.uk.is-in .uk-ic::after { content: ""; position: absolute; right: -2px; top: -2px; width: 12px; height: 12px; border-radius: 50%; background: #22C55E; border: 2px solid var(--vlak, #fff); animation: uk-puls 1.6s ease-in-out infinite; }',
    '@keyframes uk-puls { 50% { box-shadow: 0 0 0 6px rgba(34, 197, 94, .18); } }',
    '.uk-status strong { display: block; font-size: 15px; color: var(--ink); }',
    '.uk-status small { display: block; font-size: 12.5px; color: var(--muted); margin-top: 1px; }',
    '.uk-tijd { font-variant-numeric: tabular-nums; font-size: 22px !important; letter-spacing: -.02em; }',
    '.uk-notitie { flex: 1; min-width: 180px; }',
    '.uk-notitie input { width: 100%; font: inherit; font-size: 14.5px; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--line); box-sizing: border-box; }',
    '.uk-knoppen { display: flex; gap: 8px; align-items: center; }',
    '.uk-plus { width: 40px; height: 40px; padding: 0 !important; font-size: 22px !important; line-height: 1; display: inline-grid !important; place-items: center; }',
    '.uk-uit { background: #C92A2A !important; border-color: #C92A2A !important; color: #fff !important; }',
    '.uk-vraag { width: 100%; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; background: #FFF4E5; border: 1px solid #FFD8A8; color: #7A4A00; border-radius: 12px; padding: 10px 12px; font-size: 14px; }',
    '.uk-vraag b { margin-right: auto; }',
    '.uk-meer { font-size: 13px; font-weight: 600; color: var(--muted); text-decoration: none; white-space: nowrap; }',
    '.uk-meer:hover { color: var(--accent); }',
    '.uk-klein { font: inherit; font-size: 12.5px; color: var(--muted); background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline; }',
    '.ut-tijden { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }',
    '.ut-tijden label { min-width: 0; }',
    /* iOS geeft datum- en tijdvelden een eigen minimale breedte en centreert de tekst: dat rechtzetten */
    '.ut-tijden input, .ut-body input[type=text] { display: block; width: 100%; min-width: 0; max-width: 100%; -webkit-appearance: none; appearance: none; text-align: left; font: inherit; font-size: 16px; min-height: 48px; padding: 11px 13px; border: 1px solid var(--line); border-radius: 12px; background: var(--vlak, #fff); color: var(--ink); box-sizing: border-box; }',
    '.ut-tijden input::-webkit-date-and-time-value { text-align: left; }',
    '.ut-snel { display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap; }',
    '.ut-snel button { font: inherit; font-size: 13px; font-weight: 600; padding: 6px 12px; border-radius: 999px; border: 1px solid var(--line); background: var(--vlak, #fff); color: var(--text); cursor: pointer; }',
    '.ut-snel button.is-aan { background: var(--accent); border-color: var(--accent); color: #fff; }',
    '.ut-duur b { color: var(--ink); }',
    '.ut-klant { margin-top: -6px; font-size: 13.5px; }',
    '.ut-k-open { font: inherit; font-size: 13.5px; font-weight: 600; color: var(--accent); background: none; border: 0; padding: 4px 0; cursor: pointer; }',
    '.ut-k-gekozen { display: inline-flex; align-items: center; gap: 6px; background: var(--tint); color: var(--accent); border-radius: 999px; padding: 5px 6px 5px 12px; }',
    '.ut-k-gekozen b { color: var(--ink); font-weight: 600; }',
    '.ut-k-weg { font: inherit; font-size: 16px; line-height: 1; width: 24px; height: 24px; border-radius: 50%; border: 0; background: rgba(0, 0, 0, .06); color: var(--ink); cursor: pointer; }',
    '.ut-k-zoek { position: relative; }',
    '.ut-k-zoek input { display: block; width: 100%; font: inherit; font-size: 16px; min-height: 44px; padding: 9px 12px; border: 1px solid var(--line); border-radius: 12px; box-sizing: border-box; background: var(--vlak, #fff); color: var(--ink); }',
    '.ut-k-zoek .cm-sug button[disabled] { color: var(--muted); cursor: default; }',
    '.ut-k-zoek .cm-sug { position: static; margin-top: 6px; }',
    '.ut-duur { font-size: 13.5px; color: var(--muted); }',
    '.ut-fout { color: #C92A2A; font-size: 14px; min-height: 1em; }',
    '.ut-voet { display: flex; justify-content: flex-end; gap: 8px; padding: 6px 22px 20px; }',
    '@media (max-width: 640px) { .uk { gap: 10px; } .uk-notitie { order: 3; flex-basis: 100%; } .uk-knoppen { margin-left: auto; } .ut-tijden { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .ut-tijden label:first-child { grid-column: 1 / -1; } }',
    /* Telefoon: venster schermvullend, knoppen onderaan binnen duimbereik */
    '@media (max-width: 560px) { .ut-doos { display: flex; flex-direction: column; height: 100%; max-height: none !important; } .ut-doos .cm-body { flex: 1; overflow-y: auto; } .ut-voet { position: sticky; bottom: 0; background: var(--vlak, #fff); border-top: 1px solid var(--line); padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); } .ut-voet .db-knop { flex: 1; min-height: 48px; font-size: 16px; } }'
  ].join('\n');
  document.head.appendChild(css);

  // ---------- Klein, optioneel veld: uren koppelen aan een klant ----------
  var klantenLijst = null, gekozenKlant = null;
  function klanten() { if (!klantenLijst) klantenLijst = AE.api('/intern/api/zoek').catch(function () { klantenLijst = null; return []; }); return klantenLijst; }
  function klantNaam(k) { return k.bedrijf ? k.bedrijf + ' (' + k.naam + ')' : k.naam; }
  function klantVeld(el, huidig) {
    gekozenKlant = huidig ? { id: huidig.id, naam: huidig.naam } : null;
    function dicht() {
      el.innerHTML = gekozenKlant
        ? '<span class="ut-k-gekozen">Klant: <b>' + esc(gekozenKlant.naam) + '</b><button type="button" class="ut-k-weg" aria-label="Klant loskoppelen">×</button></span>'
        : '<button type="button" class="ut-k-open">+ Koppelen aan een klant</button>';
    }
    function open() {
      el.innerHTML = '<div class="ut-k-zoek"><input type="text" id="ut-k-in" placeholder="Typ een naam of bedrijf…" autocomplete="off" aria-label="Klant zoeken"><div class="cm-sug" id="ut-k-sug" hidden></div></div>';
      var inp = document.getElementById('ut-k-in'), box = document.getElementById('ut-k-sug'), lijst = [];
      function teken() {
        var q = inp.value.trim().toLowerCase();
        klanten().then(function (kl) {
          lijst = kl.filter(function (k) { return k.status !== 'verloren' && (!q || ((k.naam || '') + ' ' + (k.bedrijf || '') + ' ' + (k.email || '')).toLowerCase().indexOf(q) > -1); }).slice(0, 6);
          box.innerHTML = lijst.length ? lijst.map(function (k, i) { return '<button type="button" data-i="' + i + '">' + esc(k.bedrijf || k.naam) + '<small>' + esc(k.bedrijf ? k.naam : (k.email || '')) + (k.status === 'prospect' ? ', lead' : '') + '</small></button>'; }).join('') : '<button type="button" disabled>Geen klant gevonden</button>';
          box.hidden = false;
        });
      }
      inp.addEventListener('input', teken);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); dicht(); } if (e.key === 'Enter') { e.preventDefault(); if (lijst[0]) kies(lijst[0]); } });
      box.addEventListener('mousedown', function (e) { var b = e.target.closest('[data-i]'); if (b) { e.preventDefault(); kies(lijst[+b.dataset.i]); } });
      inp.addEventListener('blur', function () { setTimeout(function () { if (document.getElementById('ut-k-in')) dicht(); }, 150); });
      inp.focus(); teken();
    }
    function kies(k) { gekozenKlant = { id: k.id, naam: klantNaam(k) }; dicht(); }
    el.onclick = function (e) {
      if (e.target.closest('.ut-k-open')) open();
      if (e.target.closest('.ut-k-weg')) { gekozenKlant = null; dicht(); }
    };
    dicht();
  }

  // ---------- Venster: uren toevoegen of aanpassen ----------
  var venster = null;
  function toevoegen(regel, klaar) {
    if (!venster) {
      venster = document.createElement('div'); venster.className = 'cm'; venster.setAttribute('role', 'dialog'); venster.setAttribute('aria-modal', 'true');
      document.body.appendChild(venster);
      venster.addEventListener('click', function (e) { if (e.target === venster || e.target.closest('[data-sluit]')) venster.classList.remove('open'); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') venster.classList.remove('open'); });
    }
    var nu = new Date(), s = regel ? new Date(regel.start) : new Date(nu.getTime() - 3600e3), e = regel ? new Date(regel.eind) : nu;
    s.setSeconds(0, 0); if (!regel) s.setMinutes(Math.floor(s.getMinutes() / 15) * 15);
    venster.innerHTML = '<div class="cm-doos ut-doos"><div class="cm-kop"><div><h2>' + (regel ? 'Uren aanpassen' : 'Uren toevoegen') + '</h2><p>' + (regel ? 'Pas de tijden of de notitie aan.' : 'Vergeten in te klokken, of vooruit plannen? Noteer je uren hier.') + '</p></div><button type="button" data-sluit aria-label="Sluiten">&times;</button></div>' +
      '<form class="cm-body ut-body" id="ut-form"><div class="ut-tijden">' +
      '<label class="cm-veld"><span>Datum</span><input type="date" id="ut-datum" required value="' + datumKey(s) + '"></label>' +
      '<label class="cm-veld"><span>Van</span><input type="text" class="ut-uur" id="ut-van" required inputmode="numeric" maxlength="5" placeholder="09:00" autocomplete="off" value="' + pad2(s.getHours()) + ':' + pad2(s.getMinutes()) + '"></label>' +
      '<label class="cm-veld"><span>Tot</span><input type="text" class="ut-uur" id="ut-tot" required inputmode="numeric" maxlength="5" placeholder="17:00" autocomplete="off" value="' + pad2(e.getHours()) + ':' + pad2(e.getMinutes()) + '"></label></div>' +
      '<div class="ut-snel" id="ut-snel"><button type="button" data-d="-1">Gisteren</button><button type="button" data-d="0">Vandaag</button><button type="button" data-d="1">Morgen</button></div>' +
      '<div class="ut-duur" id="ut-duur"></div>' +
      '<label class="cm-veld"><span>Notitie (optioneel)</span><input type="text" id="ut-notitie" maxlength="500" placeholder="Waar werkte je aan?" value="' + esc(regel ? regel.notitie || '' : '') + '"></label>' +
      '<div class="ut-klant" id="ut-klant"></div>' +
      '<div class="ut-fout" id="ut-fout"></div></form>' +
      '<div class="ut-voet"><button type="button" class="db-knop is-licht" data-sluit>Annuleren</button><button type="submit" form="ut-form" class="db-knop" id="ut-bewaar">' + (regel ? 'Opslaan' : 'Toevoegen') + '</button></div></div>';
    venster.classList.add('open');
    klantVeld(document.getElementById('ut-klant'), regel && regel.klant);
    function tijden() {
      var d = document.getElementById('ut-datum').value, v = uur(document.getElementById('ut-van').value), t = uur(document.getElementById('ut-tot').value);
      if (!d || !v || !t) return null;
      var start = new Date(d + 'T' + v), eind = new Date(d + 'T' + t);
      if (eind <= start) eind.setDate(eind.getDate() + 1); // over middernacht
      return { start: start, eind: eind };
    }
    function toon() {
      var t = tijden(), el = document.getElementById('ut-duur');
      el.innerHTML = t ? '<b>' + duur(t.eind - t.start) + ' uur</b>' + (datumKey(t.eind) !== datumKey(t.start) ? ', tot de volgende dag' : '') + (t.start > new Date() ? ' · gepland, telt mee zodra die tijd voorbij is' : '') : '';
      var dk = document.getElementById('ut-datum').value;
      document.querySelectorAll('#ut-snel button').forEach(function (b) { var d = new Date(); d.setDate(d.getDate() + +b.dataset.d); b.classList.toggle('is-aan', datumKey(d) === dk); });
    }
    document.getElementById('ut-snel').onclick = function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      var d = new Date(); d.setDate(d.getDate() + +b.dataset.d);
      document.getElementById('ut-datum').value = datumKey(d); toon();
    };
    // Tijden altijd als 24-uursklok (17:30), ongeacht de taal van de browser: eigen velden in plaats van type=time.
    // Typ 1730, 930 of 9: de dubbele punt komt er vanzelf in.
    venster.querySelectorAll('.ut-uur').forEach(function (i) {
      i.addEventListener('input', function () {
        var c = i.value.replace(/[^0-9]/g, '').slice(0, 4);
        i.value = c.length > 2 ? c.slice(0, c.length - 2) + ':' + c.slice(-2) : c;
      });
      i.addEventListener('blur', function () { var u = uur(i.value); if (u) i.value = u; toon(); });
      i.addEventListener('focus', function () { setTimeout(function () { i.select(); }, 0); });
    });
    venster.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', toon); });
    toon();
    setTimeout(function () { document.getElementById(regel ? 'ut-notitie' : 'ut-van').focus(); }, 50);
    document.getElementById('ut-form').onsubmit = function (ev) {
      ev.preventDefault();
      var t = tijden(); if (!t) { document.getElementById('ut-fout').textContent = 'Vul de tijden in als 24-uursklok, bijvoorbeeld 09:00 en 17:30.'; return; }
      var knop = document.getElementById('ut-bewaar'); knop.disabled = true;
      AE.api('/intern/api/uren/regel', { method: regel ? 'PUT' : 'POST', body: JSON.stringify({ id: regel && regel.id, start: t.start.toISOString(), eind: t.eind.toISOString(), notitie: document.getElementById('ut-notitie').value, klant: gekozenKlant }) })
        .then(function () { venster.classList.remove('open'); AE.meld(regel ? 'Uren aangepast' : 'Uren toegevoegd: ' + duur(t.eind - t.start) + ' uur'); gewijzigd(); if (klaar) klaar(); })
        .catch(function (e) { document.getElementById('ut-fout').textContent = e.message; knop.disabled = false; });
    };
  }

  // ---------- Klokje op de beginpagina ----------
  function klokje(el) {
    var data = null, ik = null, tik = null;
    el.classList.add('db-kaart', 'uk');
    var meer = /\/uren(\.html)?$/.test(location.pathname) ? '' : '<a class="uk-meer" href="/intern/uren.html">Uren →</a>';
    function render() {
      clearInterval(tik);
      var o = data.open[ik], nu = new Date();
      var dag = new Date(); dag.setHours(0, 0, 0, 0);
      var alle = metOpen(data);
      var vandaag = totaal(alle, ik, dag, new Date(dag.getTime() + 864e5)), week = totaal(alle, ik, maandag(nu), new Date(maandag(nu).getTime() + 7 * 864e5));
      var samen = 'Vandaag ' + duur(vandaag) + ' · deze week ' + duur(week) + ' uur';
      var ic = '<span class="uk-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>';
      if (!o) {
        el.classList.remove('is-in');
        el.innerHTML = '<div class="uk-status">' + ic + '<div><strong>Niet ingeklokt</strong><small>' + samen + '</small></div></div>' +
          '<div class="uk-notitie"><input type="text" id="uk-notitie" maxlength="500" placeholder="Waar ga je aan werken? (optioneel)" aria-label="Notitie"></div>' +
          '<div class="uk-knoppen"><button type="button" class="db-knop" id="uk-in">Inklokken</button><button type="button" class="db-knop is-licht uk-plus" id="uk-plus" title="Uren handmatig toevoegen" aria-label="Uren handmatig toevoegen">+</button>' + meer + '</div>';
      } else {
        el.classList.add('is-in');
        var gevraagd = nu - new Date(o.gecheckt || o.start) >= 2 * 3600e3;
        el.innerHTML = (gevraagd ? '<div class="uk-vraag"><b>Nog aan het werk? Je bent sinds ' + klok(o.start) + ' ingeklokt.</b><button type="button" class="db-knop is-licht is-klein" id="uk-door">Ja, ik werk nog</button><button type="button" class="db-knop is-klein" id="uk-vergeten">Ik vergat uit te klokken</button></div>' : '') +
          '<div class="uk-status">' + ic + '<div><strong class="uk-tijd" id="uk-tijd">' + duur(nu - new Date(o.start), true) + '</strong><small>Ingeklokt sinds ' + klok(o.start) + (datumKey(o.start) !== datumKey(nu) ? ' (' + new Date(o.start).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }) + ')' : '') + ' · <button type="button" class="uk-klein" id="uk-start">aanpassen</button></small></div></div>' +
          '<div class="uk-notitie"><input type="text" id="uk-notitie" maxlength="500" placeholder="Notitie (optioneel)" aria-label="Notitie" value="' + esc(o.notitie || '') + '"></div>' +
          '<div class="uk-knoppen"><button type="button" class="db-knop uk-uit" id="uk-uit">Uitklokken</button><button type="button" class="db-knop is-licht uk-plus" id="uk-plus" title="Uren handmatig toevoegen" aria-label="Uren handmatig toevoegen">+</button>' + meer + '</div>';
        tik = setInterval(function () { var t = document.getElementById('uk-tijd'); if (t) t.textContent = duur(Date.now() - new Date(o.start), true); }, 1000);
      }
    }
    function ververs(stil) { return laad().then(function (d) { data = d; ik = d.wie; render(); if (!stil) gewijzigd(); }); }
    function doe(url, body, melding, methode) {
      return AE.api(url, { method: methode || 'POST', body: JSON.stringify(body || {}) }).then(function () { if (melding) AE.meld(melding); return ververs(); }).catch(function (e) { alert(e.message); return ververs(); });
    }
    function kiesTijd(vraag, standaard, min) {
      var w = prompt(vraag + '\n(dag-maand uu:mm, bijvoorbeeld ' + new Date(standaard).toLocaleDateString('nl-NL', { day: 'numeric', month: 'numeric' }) + ' ' + klok(standaard) + ')', new Date(standaard).toLocaleDateString('nl-NL', { day: 'numeric', month: 'numeric' }) + ' ' + klok(standaard));
      if (!w) return null;
      var m = w.trim().match(/^(?:(\d{1,2})[-\/.](\d{1,2})\s+)?(\d{1,2})[:.](\d{2})$/);
      if (!m) { alert('Gebruik bijvoorbeeld 17:30 of ' + new Date(standaard).getDate() + '-' + (new Date(standaard).getMonth() + 1) + ' 17:30'); return null; }
      var d = new Date(standaard);
      if (m[1]) { d.setMonth(+m[2] - 1); d.setDate(+m[1]); }
      d.setHours(+m[3], +m[4], 0, 0);
      if (min && d <= new Date(min)) d.setDate(d.getDate() + 1);
      return d;
    }
    el.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      var notitieVeld = document.getElementById('uk-notitie'), notitie = notitieVeld ? notitieVeld.value : '';
      if (t.id === 'uk-in') { t.disabled = true; doe('/intern/api/uren/in', { notitie: notitie }, 'Ingeklokt'); }
      if (t.id === 'uk-uit') {
        t.disabled = true;
        AE.api('/intern/api/uren/uit', { method: 'POST', body: JSON.stringify({ notitie: notitie }) })
          .then(function (r) { AE.meld(r.kort ? 'Uitgeklokt (korter dan een minuut, niet bewaard)' : 'Uitgeklokt: ' + duur(new Date(r.regel.eind) - new Date(r.regel.start)) + ' uur'); ververs(); })
          .catch(function (er) {
            if (/24 uur/.test(er.message)) { var o = data.open[ik]; var d = kiesTijd('Je bent al langer dan 24 uur ingeklokt. Hoe laat stopte je?', new Date(new Date(o.start).getTime() + 8 * 3600e3), o.start); if (d) doe('/intern/api/uren/uit', { eind: d.toISOString(), notitie: notitie }, 'Uitgeklokt'); else ververs(); }
            else { alert(er.message); ververs(); }
          });
      }
      if (t.id === 'uk-door') doe('/intern/api/uren/door', {}, 'Top, je volgende vraag komt over 2 uur');
      if (t.id === 'uk-vergeten') {
        var o = data.open[ik];
        var d = kiesTijd('Hoe laat stopte je met werken?', new Date(Math.min(Date.now(), new Date(o.gecheckt || o.start).getTime() + 2 * 3600e3)), o.start);
        if (d) doe('/intern/api/uren/uit', { eind: d.toISOString(), notitie: notitie }, 'Uitgeklokt om ' + klok(d));
      }
      if (t.id === 'uk-start') {
        var o2 = data.open[ik];
        var s = kiesTijd('Hoe laat begon je?', new Date(o2.start));
        if (s) { if (s > new Date()) s.setDate(s.getDate() - 1); doe('/intern/api/uren/open', { notitie: notitie, start: s.toISOString() }, 'Begintijd aangepast', 'PATCH'); }
      }
      if (t.id === 'uk-plus') toevoegen(null, ververs);
    });
    // Notitie van de lopende sessie bewaren bij verlaten van het veld
    el.addEventListener('change', function (e) {
      if (e.target.id === 'uk-notitie' && data && data.open[ik]) AE.api('/intern/api/uren/open', { method: 'PATCH', body: JSON.stringify({ notitie: e.target.value }) }).catch(function () {});
    });
    el.addEventListener('keydown', function (e) { if (e.target.id === 'uk-notitie' && e.key === 'Enter') { var k = document.getElementById(data && data.open[ik] ? 'uk-uit' : 'uk-in'); if (!data.open[ik]) k.click(); else e.target.blur(); } });
    // Bijwerken als de app weer in beeld komt (bijvoorbeeld na een klik op de melding)
    document.addEventListener('visibilitychange', function () { if (!document.hidden) ververs(true); });
    document.addEventListener('ae:uren', function () { ververs(true); });
    if (location.hash === '#uren') setTimeout(function () { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 300);
    el.innerHTML = '<div class="skelet" style="width:40%"></div>';
    return ververs(true).catch(function (e) { el.innerHTML = '<small style="color:var(--muted)">Uren laden lukte niet: ' + esc(e.message) + '</small>'; });
  }

  window.Uren = { klokje: klokje, toevoegen: toevoegen, laad: laad, duur: duur, uurTekst: uurTekst, klok: klok, datumKey: datumKey, lokaal: lokaal, maandag: maandag, binnen: binnen, overlapt: overlapt, gepland: gepland, totaal: totaal, metOpen: metOpen, NAAM: NAAM };
})();
