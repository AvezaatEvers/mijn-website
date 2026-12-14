// Chatassistent op de website. Wordt door main.js geladen (niet op /intern/). Praat met /api/chat.
(function () {
  if (window.__aeChat || /^\/(intern|voorstel|handtekening)/.test(location.pathname)) return;
  window.__aeChat = true;

  var OPSLAG = 'ae-chat';
  var berichten = [];
  try { berichten = JSON.parse(sessionStorage.getItem(OPSLAG) || '[]'); } catch (e) { berichten = []; }
  function bewaar() { try { sessionStorage.setItem(OPSLAG, JSON.stringify(berichten.slice(-20))); } catch (e) {} }

  var css = '' +
    '.aec-knop{position:fixed;right:20px;bottom:88px;z-index:900;display:flex;align-items:center;gap:8px;padding:12px 18px;border:0;border-radius:999px;background:var(--accent,#26458F);color:#fff;font-family:inherit;font-weight:600;font-size:15px;line-height:1;box-shadow:0 6px 20px rgba(17,24,39,.18);cursor:pointer}' +
    '.aec-knop:hover{background:var(--accent-dark,#1B336F)}' +
    '.aec-knop svg{width:18px;height:18px}' +
    '.aec-paneel{position:fixed;right:20px;bottom:20px;z-index:901;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 40px));display:none;flex-direction:column;background:#fff;border:1px solid var(--line,#E5E7EB);border-radius:var(--radius,14px);box-shadow:0 12px 40px rgba(17,24,39,.2);overflow:hidden;font-family:inherit}' +
    '.aec-open .aec-paneel{display:flex}.aec-open .aec-knop{display:none}' +
    '.aec-kop{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid var(--line,#E5E7EB)}' +
    '.aec-kop strong{display:block;color:var(--ink,#111827);font-size:15px}.aec-kop span{color:var(--muted,#4B5563);font-size:12.5px}' +
    '.aec-sluit{border:0;background:none;font-size:24px;line-height:1;color:var(--muted,#4B5563);cursor:pointer;padding:4px 8px}' +
    '.aec-lijst{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:var(--soft,#F9FAFB)}' +
    '.aec-b{max-width:85%;padding:10px 13px;border-radius:12px;font-size:14.5px;line-height:1.5;white-space:pre-wrap;word-wrap:break-word}' +
    '.aec-b a{color:inherit;text-decoration:underline}' +
    '.aec-assistant{align-self:flex-start;background:#fff;border:1px solid var(--line,#E5E7EB);color:var(--text,#374151)}' +
    '.aec-user{align-self:flex-end;background:var(--accent,#26458F);color:#fff}' +
    '.aec-typt{align-self:flex-start;color:var(--muted,#4B5563);font-size:13px;padding:4px 2px}' +
    '.aec-vlak{display:flex;gap:8px;padding:12px;border-top:1px solid var(--line,#E5E7EB)}' +
    '.aec-vlak textarea{flex:1;resize:none;border:1px solid var(--tint-border,#CAD4E8);border-radius:10px;padding:10px 12px;font:inherit;font-size:14.5px;max-height:120px}' +
    '.aec-vlak button{border:0;border-radius:10px;padding:0 14px;background:var(--accent,#26458F);color:#fff;font:inherit;font-weight:600;cursor:pointer}' +
    '.aec-vlak button:disabled{opacity:.5;cursor:default}' +
    '.aec-noot{padding:0 12px 10px;font-size:11.5px;color:var(--muted,#4B5563)}.aec-noot a{color:inherit}' +
    '@media (max-width:520px){.aec-paneel{right:0;bottom:0;width:100vw;height:100dvh;border-radius:0;border:0}.aec-knop{right:14px;bottom:76px}}';
  var stijl = document.createElement('style'); stijl.textContent = css; document.head.appendChild(stijl);

  var wrap = document.createElement('div');
  wrap.className = 'aec';
  wrap.innerHTML =
    '<button type="button" class="aec-knop" aria-label="Stel je vraag in de chat">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>Stel je vraag</button>' +
    '<div class="aec-paneel" role="dialog" aria-label="Chat met Avezaat &amp; Evers">' +
      '<div class="aec-kop"><div><strong>Vraag het Avezaat &amp; Evers</strong><span>AI-assistent · Koen en Daan reageren binnen 2 uur</span></div>' +
      '<button type="button" class="aec-sluit" aria-label="Chat sluiten">&times;</button></div>' +
      '<div class="aec-lijst" aria-live="polite"></div>' +
      '<form class="aec-vlak"><textarea rows="1" maxlength="800" placeholder="Typ je vraag…" aria-label="Je vraag"></textarea><button type="submit">Stuur</button></form>' +
      '<div class="aec-noot">Antwoorden zijn algemene informatie, gemaakt door AI. Deel geen persoonlijke gegevens. <a href="/privacy">Privacy</a></div>' +
    '</div>';
  document.body.appendChild(wrap);

  var lijst = wrap.querySelector('.aec-lijst');
  var form = wrap.querySelector('form');
  var veld = form.querySelector('textarea');
  var stuur = form.querySelector('button');

  function esc(s) { return s.replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Alleen [tekst](link) met veilige adressen wordt een link; verder platte tekst
  function opmaak(t) {
    return esc(t)
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\[([^\]]+)\]\(((?:https:\/\/|\/|tel:|mailto:)[^\s)]*)\)/g, function (_, tekst, url) {
        var extern = /^https:/.test(url) && url.indexOf('avezaatenevers.nl') < 0;
        return '<a href="' + url + '"' + (extern ? ' target="_blank" rel="noopener"' : '') + '>' + tekst + '</a>';
      });
  }
  function toon(b) {
    var el = document.createElement('div');
    el.className = 'aec-b aec-' + b.role;
    el.innerHTML = opmaak(b.content);
    lijst.appendChild(el);
    lijst.scrollTop = lijst.scrollHeight;
  }
  function welkom() {
    lijst.innerHTML = '';
    toon({ role: 'assistant', content: 'Hoi! Ik beantwoord je vragen over onze boekhouding voor zzp\'ers, de tarieven of bijvoorbeeld de btw-aangifte. Waar kan ik je mee helpen?' });
    berichten.forEach(toon);
  }

  function open() { wrap.classList.add('aec-open'); welkom(); setTimeout(function () { veld.focus(); }, 50); }
  function dicht() { wrap.classList.remove('aec-open'); }
  wrap.querySelector('.aec-knop').addEventListener('click', open);
  wrap.querySelector('.aec-sluit').addEventListener('click', dicht);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap.classList.contains('aec-open')) dicht(); });

  veld.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit')); }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var vraag = veld.value.trim();
    if (!vraag || stuur.disabled) return;
    veld.value = '';
    var b = { role: 'user', content: vraag };
    berichten.push(b); bewaar(); toon(b);
    stuur.disabled = true;
    var typt = document.createElement('div'); typt.className = 'aec-typt'; typt.textContent = 'Aan het typen…';
    lijst.appendChild(typt); lijst.scrollTop = lijst.scrollHeight;

    fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ berichten: berichten }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { return j.antwoord || 'Sorry, dat ging mis. Stuur je vraag gerust via [WhatsApp](https://wa.me/31850604363).'; })
      .catch(function () { return 'Sorry, ik kan je nu niet bereiken. Stuur je vraag gerust via [WhatsApp](https://wa.me/31850604363) of [mail](mailto:info@avezaatenevers.nl).'; })
      .then(function (antwoord) {
        typt.remove();
        var a = { role: 'assistant', content: antwoord };
        berichten.push(a); bewaar(); toon(a);
        stuur.disabled = false; veld.focus();
        if (window.gtag) try { window.gtag('event', 'chat_vraag'); } catch (e) {}
      });
  });
})();
