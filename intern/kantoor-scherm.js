// Het teamscherm in het AI-kantoor: al het werk van het AI-team in detail bekijken, aanpassen en goedkeuren,
// en chatten met Mees (de manager). Wordt geladen door /intern/kantoor.html.
(function () {
  'use strict';
  var CSS = [
    '.ks{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;background:rgba(13,18,38,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));opacity:0;transition:opacity .35s}',
    '.ks.is-open{opacity:1}',
    '.ks-doos{flex:1;min-height:0;display:flex;flex-direction:column;max-width:1320px;width:100%;margin:0 auto;background:#0F1628;border-radius:22px;border:10px solid #11151F;box-shadow:0 30px 80px rgba(0,0,0,.45);overflow:hidden;color:#E6EAF2;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}',
    '.ks-kop{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid rgba(255,255,255,.08);flex-wrap:wrap}',
    '.ks-kop h2{margin:0 8px 0 0;font-size:18px;color:#fff;letter-spacing:-.01em}',
    '.ks-tabs{display:flex;gap:6px;flex-wrap:wrap;flex:1}',
    '.ks-tabs button,.ks-knop{font:inherit;font-size:13px;font-weight:600;padding:8px 12px;border-radius:10px;border:0;background:rgba(255,255,255,.07);color:#C9D1E0;cursor:pointer;white-space:nowrap}',
    '.ks-tabs button[aria-pressed=true]{background:#3B82F6;color:#fff}',
    '.ks-tabs b{display:inline-block;min-width:18px;padding:1px 6px;margin-left:4px;border-radius:999px;background:#E0912B;color:#fff;font-size:11px}',
    '.ks select{font:inherit;font-size:13px;padding:7px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:#16203A;color:#E6EAF2}',
    '.ks-sluit{font:inherit;font-size:22px;line-height:1;width:38px;height:38px;border-radius:12px;border:0;background:rgba(255,255,255,.08);color:#fff;cursor:pointer}',
    '.ks-romp{flex:1;min-height:0;display:grid;grid-template-columns:minmax(260px,380px) 1fr}',
    '.ks-lijst{overflow:auto;border-right:1px solid rgba(255,255,255,.08);padding:10px}',
    '.ks-item{display:block;width:100%;text-align:left;font:inherit;color:inherit;background:transparent;border:1px solid transparent;border-radius:14px;padding:11px 12px;cursor:pointer;margin-bottom:6px}',
    '.ks-item:hover{background:rgba(255,255,255,.04)}',
    '.ks-item.is-aan{background:rgba(59,130,246,.14);border-color:rgba(59,130,246,.45)}',
    '.ks-item strong{display:block;font-size:14px;color:#fff;line-height:1.35;margin:4px 0 3px}',
    '.ks-item small{font-size:12px;color:#8E98AE}',
    '.ks-tag{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;letter-spacing:.02em;padding:3px 8px;border-radius:999px;background:rgba(255,255,255,.08);color:#C9D1E0;margin-right:4px}',
    '.ks-st{background:rgba(255,255,255,.08)}',
    '.st-klaar-voor-koen{background:#E0912B;color:#fff}.st-goedgekeurd,.st-geplaatst{background:#1F9D63;color:#fff}.st-in-review{background:#6C5CE7;color:#fff}.st-in-uitvoering,.st-idee{background:#2F5FCF;color:#fff}.st-terug-naar-maker{background:#C0392B;color:#fff}.st-afgewezen,.st-bewust-niet{background:#4B5366;color:#fff}',
    '.ks-detail{overflow:auto;padding:22px 26px 40px}',
    '.ks-leeg{color:#8E98AE;font-size:14px;padding:30px;text-align:center}',
    '.ks-detail input[type=text],.ks-detail textarea{width:100%;font:inherit;color:#fff;background:#16203A;border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:10px 12px;box-sizing:border-box}',
    '.ks-titel{font-size:22px!important;font-weight:700;letter-spacing:-.01em}',
    '.ks-detail textarea{min-height:240px;line-height:1.55;font-size:15px;resize:vertical}',
    '.ks-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px;font-size:13px;color:#8E98AE}',
    '.ks-blok{margin-top:18px}',
    '.ks-blok h3{font-size:12px;text-transform:uppercase;letter-spacing:.08em;color:#8E98AE;margin:0 0 8px}',
    '.ks-velden{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}',
    '.ks-velden label{display:block;font-size:12px;color:#8E98AE}',
    '.ks-velden label input{margin-top:4px}',
    '.ks-acties{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px;padding-top:16px;border-top:1px solid rgba(255,255,255,.08)}',
    '.ks-knop.is-blauw{background:#3B82F6;color:#fff}.ks-knop.is-groen{background:#1F9D63;color:#fff}.ks-knop.is-oranje{background:#E0912B;color:#fff}.ks-knop.is-rood{background:rgba(192,57,43,.9);color:#fff}',
    '.ks-knop:disabled{opacity:.5;cursor:default}',
    '.ks-melding{font-size:13px;margin-top:10px;color:#9FE3B8;min-height:18px}',
    '.ks-melding.is-fout{color:#FF9B8E}',
    '.ks-hist{list-style:none;margin:0;padding:0;font-size:13px;color:#AAB3C5}',
    '.ks-hist li{padding:6px 0;border-bottom:1px dashed rgba(255,255,255,.08)}',
    '.ks-hist b{color:#fff;font-weight:600}',
    '.ks-voorbeeld{background:#fff;color:#1F2430;border-radius:14px;padding:18px;max-width:560px;font-size:15px;line-height:1.55;box-shadow:0 6px 20px rgba(0,0,0,.25)}',
    '.ks-voorbeeld .kv-kop{display:flex;align-items:center;gap:10px;margin-bottom:12px}',
    '.ks-voorbeeld .kv-logo{width:42px;height:42px;border-radius:50%;background:#1F3C88;color:#fff;font-weight:800;display:grid;place-items:center;font-size:14px}',
    '.ks-voorbeeld .kv-kop small{display:block;color:#6B7280;font-size:12px}',
    '.ks-voorbeeld .kv-tags{color:#0A66C2;margin-top:10px}',
    '.ks-voorbeeld.is-insta{max-width:420px;padding:0;overflow:hidden}',
    '.ks-voorbeeld .kv-beeld{aspect-ratio:1/1;background:linear-gradient(135deg,#1F3C88,#3B82F6);color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;padding:28px;font-weight:700;font-size:20px;line-height:1.3}',
    '.ks-voorbeeld .kv-tekst{padding:14px 16px}',
    '.ks-md h1,.ks-md h2,.ks-md h3{color:#fff;margin:18px 0 8px}.ks-md p{margin:0 0 10px;line-height:1.6}.ks-md ul,.ks-md ol{margin:0 0 10px;padding-left:22px}.ks-md a{color:#8AB4FF}',
    '.ks-voorbeeld .ks-md h1,.ks-voorbeeld .ks-md h2,.ks-voorbeeld .ks-md h3{color:#1F2430}',
    '.ks-tabel{width:100%;border-collapse:collapse;font-size:13px}',
    '.ks-tabel td,.ks-tabel th{border-bottom:1px solid rgba(255,255,255,.08);padding:8px 6px;vertical-align:top;text-align:left}',
    '.ks-tabel th{color:#8E98AE;font-weight:600}',
    '.ks-tabel a{color:#8AB4FF}',
    '.ks-wissel{display:inline-flex;background:rgba(255,255,255,.07);border-radius:10px;padding:3px;margin-bottom:10px}',
    '.ks-wissel button{font:inherit;font-size:12px;font-weight:600;border:0;background:transparent;color:#C9D1E0;padding:6px 10px;border-radius:8px;cursor:pointer}',
    '.ks-wissel button[aria-pressed=true]{background:#3B82F6;color:#fff}',
    '.ks-chat{flex:1;min-height:0;display:flex;flex-direction:column}',
    '.ks-berichten{flex:1;overflow:auto;padding:20px 24px;display:flex;flex-direction:column;gap:12px}',
    '.ks-b{max-width:min(720px,85%);padding:12px 14px;border-radius:16px;font-size:15px;line-height:1.5;background:#1A2440}',
    '.ks-b.is-ik{align-self:flex-end;background:#3B82F6;color:#fff}',
    '.ks-b small{display:block;font-size:11px;font-weight:600;color:#8E98AE;margin-bottom:4px}',
    '.ks-b.is-ik small{color:#DCE7FF}',
    '.ks-b .ks-md p:last-child{margin:0}',
    '.ks-invoer{display:flex;gap:10px;padding:14px 16px;border-top:1px solid rgba(255,255,255,.08)}',
    '.ks-invoer textarea{flex:1;min-height:46px;max-height:160px;font:inherit;font-size:15px;color:#fff;background:#16203A;border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:12px;resize:none}',
    '.ks-tips{display:flex;gap:6px;flex-wrap:wrap;padding:0 16px 12px}',
    '.ks-tips button{font:inherit;font-size:12px;border:1px solid rgba(255,255,255,.14);background:transparent;color:#C9D1E0;border-radius:999px;padding:6px 10px;cursor:pointer}',
    '@media (max-width:820px){.ks{padding:0}.ks-doos{border-radius:0;border-width:0}.ks-romp{grid-template-columns:1fr}.ks-lijst{border-right:0}.ks-romp.toon-detail .ks-lijst{display:none}.ks-romp:not(.toon-detail) .ks-detail{display:none}.ks-detail{padding:16px}.ks-terug{display:inline-flex!important}}',
    '.ks-terug{display:none}',
    '.ks strong,.ks b,.ks em{color:inherit}',
    '.ks .ks-kop h2{color:#fff}',
    '.ks .ks-item strong{color:#fff}.ks .ks-hist b{color:#fff}.ks .ks-voorbeeld strong{color:#1F2430}',
    '.ks .ks-blok h3{color:#8E98AE}.ks .ks-md h1,.ks .ks-md h2,.ks .ks-md h3{color:#fff}.ks .ks-voorbeeld .ks-md h2,.ks .ks-voorbeeld .ks-md h3{color:#1F2430}',
    '.ks input[type=text],.ks textarea,.ks select{color:#fff!important;background:#16203A!important;-webkit-text-fill-color:#fff}',
    '.ks .ks-invoer textarea{background:#fff!important;color:#1F2430!important;-webkit-text-fill-color:#1F2430}',
    '.ks input::placeholder,.ks textarea::placeholder{color:#6B7690;-webkit-text-fill-color:#6B7690}'
  ].join('\n');
  var stijl = document.createElement('style'); stijl.textContent = CSS; document.head.appendChild(stijl);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function inline(t) {
    return esc(t).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/)[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }
  function md(t) {
    var uit = [], lijst = null;
    String(t || '').split('\n').forEach(function (r) {
      var m;
      if ((m = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(r))) { if (!lijst) { lijst = /^\s*\d/.test(r) ? 'ol' : 'ul'; uit.push('<' + lijst + '>'); } uit.push('<li>' + inline(m[1]) + '</li>'); return; }
      if (lijst) { uit.push('</' + lijst + '>'); lijst = null; }
      if ((m = /^(#{1,3})\s+(.*)$/.exec(r))) { uit.push('<h' + (m[1].length + 1) + '>' + inline(m[2]) + '</h' + (m[1].length + 1) + '>'); return; }
      if (r.trim()) uit.push('<p>' + inline(r) + '</p>');
    });
    if (lijst) uit.push('</' + lijst + '>');
    return '<div class="ks-md">' + uit.join('') + '</div>';
  }
  function tijd(t) { var d = new Date(t); return d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }).replace('.', '') + ' ' + d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }); }
  function stKlasse(s) { return 'st-' + String(s || '').replace(/\s+/g, '-'); }
  function api(url, opt) {
    return fetch(url, Object.assign({ credentials: 'same-origin', headers: { 'Content-Type': 'application/json' } }, opt || {})).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.fout || ('Mislukt (' + r.status + ')')); return j; });
    });
  }

  var D = { werk: [], berichten: [], soorten: {}, agents: {} }, opt = {}, tab = 'wacht', filterDoor = '', gekozen = null, weergave = 'voorbeeld', bezig = false;
  var ks, romp, lijstEl, detailEl, chatEl, berichtenEl;

  function bouw() {
    ks = document.createElement('div'); ks.className = 'ks'; ks.hidden = true; ks.setAttribute('role', 'dialog'); ks.setAttribute('aria-modal', 'true'); ks.setAttribute('aria-label', 'Teamscherm');
    ks.innerHTML = '<div class="ks-doos"><div class="ks-kop"><h2>Teamscherm</h2><div class="ks-tabs" role="group" aria-label="Weergave">' +
      '<button type="button" data-tab="wacht">Wacht op jou <b id="ks-tel">0</b></button><button type="button" data-tab="Marketing">Marketing</button><button type="button" data-tab="Sales">Sales</button><button type="button" data-tab="alles">Alles</button><button type="button" data-tab="chat">Chat met Mees</button></div>' +
      '<select id="ks-door" aria-label="Filter op agent"><option value="">Iedereen</option></select><button type="button" class="ks-sluit" aria-label="Sluiten">×</button></div>' +
      '<div class="ks-romp" id="ks-romp"><div class="ks-lijst" id="ks-lijst"></div><div class="ks-detail" id="ks-detail"></div></div>' +
      '<div class="ks-chat" id="ks-chat" hidden><div class="ks-berichten" id="ks-berichten"></div><div class="ks-tips">' +
      ['Wat staat er vandaag op de planning?', 'Wat wacht er op mij?', 'Focus deze week op starters', 'Geen Instagram-posts meer deze week'].map(function (t) { return '<button type="button">' + esc(t) + '</button>'; }).join('') +
      '</div><form class="ks-invoer" id="ks-form"><textarea id="ks-tekst" rows="1" placeholder="Vraag of opdracht voor Mees…" aria-label="Bericht aan Mees"></textarea><button class="ks-knop is-blauw" type="submit">Stuur</button></form></div></div>';
    (opt.ouder || document.body).appendChild(ks);
    romp = ks.querySelector('#ks-romp'); lijstEl = ks.querySelector('#ks-lijst'); detailEl = ks.querySelector('#ks-detail'); chatEl = ks.querySelector('#ks-chat'); berichtenEl = ks.querySelector('#ks-berichten');
    ks.querySelector('.ks-sluit').addEventListener('click', sluit);
    ks.addEventListener('click', function (e) { if (e.target === ks) sluit(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ks.hidden) sluit(); });
    ks.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { zetTab(b.getAttribute('data-tab')); }); });
    var sel = ks.querySelector('#ks-door');
    (opt.team || []).forEach(function (a) { var o = document.createElement('option'); o.value = a.id; o.textContent = a.naam + ' · ' + a.rol; sel.appendChild(o); });
    sel.addEventListener('change', function () { filterDoor = sel.value; if (tab === 'chat') zetTab('alles'); else teken(); });
    ks.querySelector('#ks-form').addEventListener('submit', function (e) { e.preventDefault(); stuur(); });
    var ta = ks.querySelector('#ks-tekst');
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); stuur(); } });
    ta.addEventListener('input', function () { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; });
    ks.querySelectorAll('.ks-tips button').forEach(function (b) { b.addEventListener('click', function () { ta.value = b.textContent; stuur(); }); });
  }

  function naam(id) { var a = (opt.team || []).filter(function (x) { return x.id === id; })[0]; return a ? a.naam : (id === 'koen' ? 'Koen' : id === 'daan' ? 'Daan' : id || '–'); }
  function zetTab(t) {
    tab = t;
    ks.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tab') === t)); });
    var chat = t === 'chat';
    chatEl.hidden = !chat; romp.hidden = chat;
    if (chat) { tekenChat(); setTimeout(function () { ks.querySelector('#ks-tekst').focus(); }, 50); } else teken();
  }
  function zichtbaar() {
    var actief = /idee|uitvoering|review|terug|klaar voor/;
    return D.werk.filter(function (w) {
      if (filterDoor && w.door !== filterDoor && !(w.geschiedenis || []).some(function (g) { return g.wie === filterDoor; })) return false;
      if (tab === 'wacht') return w.status === 'klaar voor Koen';
      if (tab === 'Marketing' || tab === 'Sales') return w.afd === tab && (actief.test(w.status) || Date.parse(w.gewijzigd) > Date.now() - 7 * 864e5);
      return true;
    }).slice().sort(function (a, b) { return (a.status === 'klaar voor Koen' ? -1 : 0) - (b.status === 'klaar voor Koen' ? -1 : 0) || Date.parse(b.gewijzigd) - Date.parse(a.gewijzigd); });
  }
  function teken() {
    ks.querySelector('#ks-tel').textContent = D.werk.filter(function (w) { return w.status === 'klaar voor Koen'; }).length;
    var l = zichtbaar();
    lijstEl.innerHTML = l.length ? l.map(function (w) {
      return '<button type="button" class="ks-item' + (gekozen === w.id ? ' is-aan' : '') + '" data-id="' + esc(w.id) + '"><span class="ks-tag">' + esc(D.soorten[w.soort] || w.soort) + '</span><span class="ks-tag ks-st ' + stKlasse(w.status) + '">' + esc(w.status) + '</span>' +
        '<strong>' + esc(w.titel) + '</strong><small>' + esc(naam(w.door)) + ' · ' + tijd(w.gewijzigd) + '</small></button>';
    }).join('') : '<div class="ks-leeg">' + (tab === 'wacht' ? 'Er wacht niets op je. Het team is aan het werk.' : 'Nog geen werk in deze weergave.') + '</div>';
    lijstEl.querySelectorAll('.ks-item').forEach(function (b) { b.addEventListener('click', function () { kies(b.getAttribute('data-id')); }); });
    if (!gekozen || !l.some(function (w) { return w.id === gekozen; })) { gekozen = null; if (l[0] && window.innerWidth > 820) gekozen = l[0].id; }
    tekenDetail();
  }
  function kies(id) { gekozen = id; weergave = 'voorbeeld'; romp.classList.add('toon-detail'); teken(); detailEl.scrollTop = 0; }

  function voorbeeldHtml(w) {
    var x = w.extra || {};
    if (w.soort === 'linkedin') return '<div class="ks-voorbeeld"><div class="kv-kop"><span class="kv-logo">A&amp;E</span><div><strong>Avezaat &amp; Evers</strong><small>Boekhouder voor zzp’ers · zojuist</small></div></div>' + md(w.inhoud) + (x.hashtags ? '<div class="kv-tags">' + esc(x.hashtags) + '</div>' : '') + '</div>';
    if (w.soort === 'instagram') return '<div class="ks-voorbeeld is-insta"><div class="kv-beeld">' + esc(x.beeld || w.titel) + '</div><div class="kv-tekst"><strong>avezaatenevers</strong> ' + md(w.inhoud) + (x.hashtags ? '<div class="kv-tags">' + esc(x.hashtags) + '</div>' : '') + '</div></div>';
    return md(w.inhoud);
  }
  var VELDEN = [['zoekwoord', 'Zoekwoord'], ['zoekvolume', 'Zoekvolume'], ['hashtags', 'Hashtags'], ['beeld', 'Beeldidee'], ['planDatum', 'Plaatsen op'], ['link', 'Link'], ['contact', 'Contact'], ['bron', 'Bron']];
  function tekenDetail() {
    var w = D.werk.filter(function (x) { return x.id === gekozen; })[0];
    if (!w) { detailEl.innerHTML = '<div class="ks-leeg">Kies links een stuk om het in detail te bekijken.</div>'; return; }
    var x = w.extra || {}, post = /linkedin|instagram/.test(w.soort);
    var h = '<button type="button" class="ks-knop ks-terug" style="margin-bottom:12px">← Terug naar de lijst</button>' +
      '<div class="ks-meta"><span class="ks-tag">' + esc(D.soorten[w.soort] || w.soort) + '</span><span class="ks-tag ks-st ' + stKlasse(w.status) + '">' + esc(w.status) + '</span>' +
      '<span>door ' + esc(naam(w.door)) + ' · bijgewerkt ' + tijd(w.gewijzigd) + '</span></div>' +
      '<input type="text" class="ks-titel" id="ks-titel" value="' + esc(w.titel) + '" aria-label="Titel">' +
      '<div class="ks-blok"><div class="ks-wissel" role="group"><button type="button" data-w="voorbeeld" aria-pressed="' + (weergave === 'voorbeeld') + '">' + (post ? 'Voorbeeld' : 'Lezen') + '</button><button type="button" data-w="bewerk" aria-pressed="' + (weergave === 'bewerk') + '">Bewerken</button></div>' +
      (weergave === 'bewerk' ? '<textarea id="ks-inhoud" aria-label="Inhoud">' + esc(w.inhoud) + '</textarea>' : '<div id="ks-lezen">' + (w.inhoud ? voorbeeldHtml(w) : '<p class="ks-leeg" style="text-align:left;padding:0">Nog geen inhoud.</p>') + '</div>') + '</div>';
    var velden = VELDEN.filter(function (v) { return x[v[0]] != null && x[v[0]] !== ''; });
    if (post) ['hashtags', 'beeld', 'planDatum'].forEach(function (k) { if (!velden.some(function (v) { return v[0] === k; })) velden.push(VELDEN.filter(function (v) { return v[0] === k; })[0]); });
    if (velden.length) h += '<div class="ks-blok"><h3>Details</h3><div class="ks-velden">' + velden.map(function (v) { return '<label>' + v[1] + '<input type="text" data-veld="' + v[0] + '" value="' + esc(x[v[0]] == null ? '' : x[v[0]]) + '"></label>'; }).join('') + '</div></div>';
    if (Array.isArray(x.profielen) && x.profielen.length) {
      h += '<div class="ks-blok"><h3>Profielen (' + x.profielen.length + ')</h3><table class="ks-tabel"><tr><th>Wie</th><th>Waarom</th><th>Bericht</th><th></th></tr>' + x.profielen.map(function (p, i) {
        return '<tr><td>' + (p.link ? '<a href="' + esc(p.link) + '" target="_blank" rel="noopener">' + esc(p.naam) + '</a>' : esc(p.naam)) + '</td><td>' + esc(p.waarom) + '</td><td>' + esc(p.bericht) + '</td><td><button type="button" class="ks-knop" data-kopieer-p="' + i + '">Kopieer</button></td></tr>';
      }).join('') + '</table></div>';
    }
    if (x.kennisbankId) h += '<div class="ks-blok"><a class="ks-knop" style="display:inline-block;text-decoration:none" href="/intern/kennisbank.html#a-' + esc(x.kennisbankId) + '" target="_blank">Open in de kennisbankeditor ↗</a></div>';
    h += '<div class="ks-blok"><h3>Notitie voor het team</h3><textarea id="ks-notitie" style="min-height:70px" placeholder="Bijvoorbeeld: maak de intro korter, of: plaats dit pas na de feestdagen">' + esc(w.notitieKoen || '') + '</textarea></div>';
    h += '<div class="ks-acties">' +
      '<button type="button" class="ks-knop is-blauw" data-actie="opslaan">Wijzigingen opslaan</button>' +
      (w.status !== 'goedgekeurd' && w.status !== 'geplaatst' ? '<button type="button" class="ks-knop is-groen" data-actie="goedgekeurd">Goedkeuren</button>' : '') +
      (w.status === 'goedgekeurd' ? '<button type="button" class="ks-knop is-groen" data-actie="geplaatst">' + (w.soort === 'prospects' ? 'Verstuurd' : 'Geplaatst') + '</button>' : '') +
      (x.kennisbankId && /goedgekeurd|klaar voor Koen/.test(w.status) ? '<button type="button" class="ks-knop is-groen" data-actie="publiceer">Publiceren op de site</button>' : '') +
      '<button type="button" class="ks-knop is-oranje" data-actie="terug naar maker">Terug met feedback</button>' +
      '<button type="button" class="ks-knop is-rood" data-actie="afgewezen">Afwijzen</button>' +
      (w.inhoud ? '<button type="button" class="ks-knop" data-actie="kopieer">Kopieer tekst</button>' : '') +
      '</div><div class="ks-melding" id="ks-melding" role="status"></div>';
    var g = (w.geschiedenis || []).slice().reverse();
    if (g.length) h += '<div class="ks-blok"><h3>Geschiedenis</h3><ul class="ks-hist">' + g.map(function (s) {
      return '<li><b>' + esc(naam(s.wie)) + '</b> · ' + tijd(s.tijd) + (s.naar ? ' · ' + esc(s.van || 'nieuw') + ' → ' + esc(s.naar) : '') + (s.bewerkt && !s.naar ? ' · bewerkt' : '') + (s.notitie ? '<br>' + esc(s.notitie) : '') + '</li>';
    }).join('') + '</ul></div>';
    detailEl.innerHTML = h;
    detailEl.querySelector('.ks-terug').addEventListener('click', function () { romp.classList.remove('toon-detail'); });
    detailEl.querySelectorAll('[data-w]').forEach(function (b) { b.addEventListener('click', function () { if (weergave === 'bewerk') bewaarConcept(w); weergave = b.getAttribute('data-w'); tekenDetail(); }); });
    detailEl.querySelectorAll('[data-actie]').forEach(function (b) { b.addEventListener('click', function () { actie(w, b.getAttribute('data-actie'), b); }); });
    detailEl.querySelectorAll('[data-kopieer-p]').forEach(function (b) { b.addEventListener('click', function () { kopieer(x.profielen[+b.getAttribute('data-kopieer-p')].bericht, b); }); });
  }
  // Bewerkte tekst bewaren in het geheugen bij wisselen tussen lezen en bewerken (opslaan gaat pas met de knop)
  var concept = {};
  function bewaarConcept(w) { var t = detailEl.querySelector('#ks-inhoud'); if (t) { concept[w.id] = t.value; w.inhoud = t.value; } }
  function melding(t, fout) { var m = detailEl.querySelector('#ks-melding'); if (m) { m.textContent = t; m.className = 'ks-melding' + (fout ? ' is-fout' : ''); } }
  function kopieer(t, knop) {
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { var o = knop.textContent; knop.textContent = 'Gekopieerd ✓'; setTimeout(function () { knop.textContent = o; }, 1600); })
      .catch(function () { melding('Kopiëren lukte niet; selecteer de tekst zelf.', true); });
  }
  function actie(w, soort, knop) {
    if (bezig) return;
    bewaarConcept(w);
    var x = w.extra || {};
    if (soort === 'kopieer') return kopieer(w.inhoud + (x.hashtags ? '\n\n' + x.hashtags : ''), knop);
    var notitie = (detailEl.querySelector('#ks-notitie') || {}).value || '';
    if ((soort === 'terug naar maker' || soort === 'afgewezen') && !notitie.trim()) { melding('Schrijf eerst in de notitie wat er anders moet, dan weet het team wat het moet doen.', true); detailEl.querySelector('#ks-notitie').focus(); return; }
    var extra = {};
    detailEl.querySelectorAll('[data-veld]').forEach(function (i) { extra[i.getAttribute('data-veld')] = i.value; });
    var body = { id: w.id, titel: detailEl.querySelector('#ks-titel').value, inhoud: w.inhoud, extra: extra, notitie: notitie };
    var stap = Promise.resolve();
    if (soort === 'publiceer') {
      if (!confirm('Dit artikel nu op avezaatenevers.nl zetten?')) return;
      stap = api('/intern/api/kennisbank/publiceer', { method: 'POST', body: JSON.stringify({ id: x.kennisbankId }) }).then(function () { body.status = 'geplaatst'; });
    } else if (soort !== 'opslaan') body.status = soort;
    bezig = true; knop.disabled = true; melding('Bezig…');
    stap.then(function () { return api('/intern/api/team/werk', { method: 'PUT', body: JSON.stringify(body) }); })
      .then(function () {
        delete concept[w.id];
        melding({ opslaan: 'Opgeslagen.', goedgekeurd: 'Goedgekeurd. Het team ziet het bij de volgende run.', geplaatst: 'Gemarkeerd als geplaatst.', publiceer: 'Staat op de site.', 'terug naar maker': 'Teruggestuurd met je feedback.', afgewezen: 'Afgewezen; het team leert ervan.' }[soort] || 'Gedaan.');
        return opt.herlaad && opt.herlaad();
      })
      .catch(function (e) { melding(e.message || 'Er ging iets mis', true); })
      .then(function () { bezig = false; knop.disabled = false; });
  }

  // ===== Chat met Mees =====
  var stroom = null;
  function tekenChat(extraTekst) {
    var b = D.berichten.slice(-60);
    berichtenEl.innerHTML = (b.length ? b.map(function (m) {
      var ik = m.van === 'koen';
      return '<div class="ks-b' + (ik ? ' is-ik' : '') + '"><small>' + (ik ? (m.door === 'daan' ? 'Daan' : 'Jij') : esc(naam(m.van)) + (m.direct ? '' : ' · teamupdate')) + ' · ' + tijd(m.tijd) + '</small>' + (ik ? esc(m.tekst).replace(/\n/g, '<br>') : md(m.tekst)) + '</div>';
    }).join('') : '<div class="ks-leeg">Stel Mees een vraag of geef het team een opdracht. Mees antwoordt direct; het team leest je opdracht bij de volgende run.</div>') +
      (extraTekst != null ? '<div class="ks-b" id="ks-live"><small>Mees · typt…</small>' + md(extraTekst) + '</div>' : '');
    berichtenEl.scrollTop = berichtenEl.scrollHeight;
  }
  function stuur() {
    var ta = ks.querySelector('#ks-tekst'), tekst = ta.value.trim();
    if (!tekst || stroom) return;
    ta.value = ''; ta.style.height = 'auto';
    var mijn = { van: 'koen', tekst: tekst, tijd: new Date().toISOString() };
    D.berichten.push(mijn);
    var geschiedenis = D.berichten.slice(-14).map(function (m) { return { rol: m.van === 'koen' ? 'gebruiker' : 'agent', tekst: m.tekst }; });
    var antwoord = '', waarschuwing = '';
    tekenChat('');
    stroom = new AbortController();
    fetch('/agent-api', { method: 'POST', credentials: 'same-origin', signal: stroom.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modus: 'snel', berichten: geschiedenis, pagina: 'AI-kantoor' }) })
      .then(function (r) {
        if (!r.ok || !r.body) throw new Error('Mees is even niet bereikbaar (' + r.status + ')');
        var lezer = r.body.getReader(), dec = new TextDecoder(), buf = '';
        function lees() {
          return lezer.read().then(function (d) {
            if (d.done) return;
            buf += dec.decode(d.value, { stream: true });
            var delen = buf.split('\n\n'); buf = delen.pop();
            delen.forEach(function (blok) {
              blok.split('\n').forEach(function (r) {
                if (r.indexOf('data:') !== 0) return;
                try { var e = JSON.parse(r.slice(5)); } catch (x) { return; }
                if (e.t === 'tekst') { antwoord += e.v; var live = document.getElementById('ks-live'); if (live) { live.innerHTML = '<small>Mees · typt…</small>' + md(antwoord); berichtenEl.scrollTop = berichtenEl.scrollHeight; } }
                else if (e.t === 'fout' || e.t === 'waarschuwing') waarschuwing = e.v;
              });
            });
            return lees();
          });
        }
        return lees();
      })
      .catch(function (e) { if (!antwoord) waarschuwing = e.message || 'Geen antwoord'; })
      .then(function () {
        stroom = null;
        if (!antwoord) antwoord = 'Ik kon nu niet direct antwoorden' + (waarschuwing ? ' (' + waarschuwing + ')' : '') + '. Je bericht staat genoteerd; het team leest het bij de volgende run.';
        return api('/intern/api/team/bericht', { method: 'POST', body: JSON.stringify({ tekst: tekst, antwoord: antwoord }) })
          .then(function (r) { if (r && r.berichten) D.berichten = r.berichten; })
          .catch(function () { D.berichten.push({ van: 'manager', direct: true, tekst: antwoord, tijd: new Date().toISOString() }); });
      })
      .then(function () { tekenChat(); if (opt.herlaad) opt.herlaad(); });
  }

  function open(o) {
    o = o || {};
    if (!ks) bouw();
    // In beeldvullende weergave moet het scherm binnen het kantoor staan, anders bovenop de hele pagina
    var plek = document.fullscreenElement || document.body; if (ks.parentNode !== plek) plek.appendChild(ks);
    filterDoor = o.door || ''; ks.querySelector('#ks-door').value = filterDoor;
    ks.hidden = false; requestAnimationFrame(function () { ks.classList.add('is-open'); });
    romp.classList.remove('toon-detail');
    zetTab(o.tab || (filterDoor ? 'alles' : (D.werk.some(function (w) { return w.status === 'klaar voor Koen'; }) ? 'wacht' : 'alles')));
    if (opt.opOpen) opt.opOpen();
  }
  function sluit() {
    if (!ks || ks.hidden) return;
    ks.classList.remove('is-open');
    setTimeout(function () { ks.hidden = true; }, 300);
    if (opt.opSluit) opt.opSluit();
  }
  window.KantoorScherm = {
    init: function (o) { opt = o || {}; },
    open: open, sluit: sluit,
    isOpen: function () { return ks && !ks.hidden; },
    update: function (data) {
      D = data;
      if (!ks || ks.hidden) return;
      if (tab === 'chat') { if (!stroom) tekenChat(); }
      else if (weergave !== 'bewerk' && !detailEl.querySelector('#ks-notitie:focus, input:focus')) teken();
    }
  };
})();
