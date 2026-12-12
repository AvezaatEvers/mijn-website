// AI-kantoor in 3D: het AI-team van Avezaat & Evers aan het werk in een kantoor met uitzicht op Rotterdam.
// Three.js (intern/vendor), gegevens uit /intern/api/team, het teamscherm uit intern/kantoor-scherm.js.
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { Water } from './vendor/Water.js';

const $ = (id) => document.getElementById(id);
const DAGEN = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
const DAGEN_LANG = ['Zondag', 'Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag'];
const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uurTekst = (h) => { const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const kort = (s, n = 34) => { s = String(s || '').replace(/\s+—.*$/, ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const kies1 = (l) => l[Math.floor(Math.random() * l.length)];
const kans = (a, b) => a + Math.random() * (b - a);
function rnd(seed) { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
const RUSTIG = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ===== Het team en hun vaste runs (gelijk houden met de geplande taken in Claude) =====
const ALLE = [0, 1, 2, 3, 4, 5, 6], WERKDAG = [1, 2, 3, 4, 5];
const u = (h, m) => h + m / 60;
const TEAM = [
  { id: 'bedenker', naam: 'Mila', rol: 'Marketing-bedenker', afd: 'Marketing', kleur: '#E07A5F', haar: '#4A2C1D', huid: '#F1C7A5', stijl: 'lang', dx: -7.2, dz: -3.2, runs: [[[1, 4], u(6, 12)]], wat: 'Kiest wat marketing de komende dagen maakt.' },
  { id: 'schrijver', naam: 'Sem', rol: 'Kennisbank en webteksten', afd: 'Marketing', kleur: '#3D9970', haar: '#1E1B18', huid: '#C99A74', stijl: 'kort', dx: -5.4, dz: -3.2, runs: [[ALLE, u(1, 13)], [ALLE, u(7, 13)], [ALLE, u(13, 13)], [ALLE, u(19, 13)]], wat: 'Schrijft kennisbankartikelen en webteksten als concept.' },
  { id: 'social', naam: 'Isa', rol: 'LinkedIn en Instagram', afd: 'Marketing', kleur: '#F39C12', haar: '#2C1B10', huid: '#E8B998', stijl: 'knot', dx: -3.6, dz: -3.2, runs: [[ALLE, u(9, 27)], [ALLE, u(14, 27)]], wat: 'Maakt LinkedIn- en Instagram-posts met tekst, hashtags en beeldidee.' },
  { id: 'seo', naam: 'Bo', rol: 'SEO en Google Ads', afd: 'Marketing', kleur: '#16A085', haar: '#D9B44A', huid: '#F6D7C3', stijl: 'kuif', dx: -6.3, dz: -0.2, runs: [[ALLE, u(2, 37)]], wat: 'Zoekt zoekwoordkansen, SEO-verbeteringen en Ads-ideeën.' },
  { id: 'mcontrole', naam: 'Noor', rol: 'Marketing-controleur', afd: 'Marketing', kleur: '#6C5CE7', haar: '#7A4A2A', huid: '#F3D2B8', stijl: 'knot', dx: -4.5, dz: -0.2, runs: [[ALLE, u(4, 33)], [ALLE, u(10, 33)], [ALLE, u(16, 33)], [ALLE, u(22, 33)]], wat: 'Controleert feiten, toon en SEO en bewaakt de grenzen.' },
  { id: 'sales', naam: 'Finn', rol: 'LinkedIn-prospects', afd: 'Sales', kleur: '#2E86DE', haar: '#C8913A', huid: '#F5D0B5', stijl: 'kuif', dx: 0.4, dz: -3.2, runs: [[WERKDAG, u(5, 53)]], wat: 'Verzamelt passende LinkedIn-profielen en zet berichten klaar.' },
  { id: 'partners', naam: 'Jesse', rol: 'Partnerships', afd: 'Sales', kleur: '#8E44AD', haar: '#1B1B1B', huid: '#8D5A3B', stijl: 'kort', dx: 2.2, dz: -3.2, runs: [[[2, 4], u(3, 17)]], wat: 'Verkent partners die A&E klanten opleveren.' },
  { id: 'scontrole', naam: 'Lotte', rol: 'Sales-controleur', afd: 'Sales', kleur: '#E84393', haar: '#2B1A12', huid: '#B98564', stijl: 'lang', dx: 4.0, dz: -3.2, runs: [[WERKDAG, u(7, 7)]], wat: 'Checkt profielen, berichten en partnervoorstellen.' },
  { id: 'manager', naam: 'Mees', rol: 'Manager', afd: 'Manager', kleur: '#1F3C88', haar: '#5A5A5A', huid: '#EBC3A2', stijl: 'kort', dx: 8.2, dz: -2.6, runs: [[ALLE, u(6, 47)], [ALLE, u(21, 43)]], wat: 'Verdeelt het werk, beantwoordt je vragen en schrijft de rapporten.' }
];
TEAM.forEach((a) => { a.dagen = []; a.runs.forEach((r) => r[0].forEach((d) => { if (!a.dagen.includes(d)) a.dagen.push(d); })); });
const DUUR = 0.45;

// ===== Gegevens =====
let WERK = [], STATUS = {}, BERICHTEN = [], SOORTEN = {}, VOORBEELD = false;
let T = 12, volgNu = true, DEMO = false, KLOK = 0;
const VANDAAG = new Date();
function voorbeeld() {
  VOORBEELD = true;
  const t = new Date().toISOString();
  const w = (id, soort, afd, titel, status, door, inhoud, extra) => ({ id, soort, afd, titel, status, door, inhoud: inhoud || '', extra: extra || {}, gewijzigd: t, geschiedenis: [{ tijd: t, wie: door, naar: status }] });
  WERK = [
    w('v1', 'kennisbank', 'Marketing', 'Btw-aangifte Q4: checklist voor zzp’ers', 'klaar voor Koen', 'schrijver', '## Waarom deze checklist\nIn januari moet je btw-aangifte over Q4 binnen zijn. Met deze **8 punten** sla je niets over.\n\n- Alle verkoopfacturen geboekt\n- Inkoopfacturen en bonnen compleet\n- Privégebruik auto gecorrigeerd', { zoekwoord: 'btw aangifte q4 zzp', zoekvolume: 880, planDatum: isoDag(2) }),
    w('v2', 'linkedin', 'Marketing', 'Drie dingen die je vóór 31 december regelt', 'klaar voor Koen', 'social', 'Nog 19 dagen tot de jaarwisseling. Drie dingen die ik elke zzp’er aanraad:\n\n1. Investeer je nog? Check de KIA-grens.\n2. Zet je bonnetjes nu in MoneyMonk.\n3. Plan je voorlopige aanslag 2027.\n\nWelke zet jij als eerste op je lijstje?', { hashtags: '#zzp #ondernemen #boekhouding', beeld: 'Kalender met 31 december omcirkeld, A&E-blauw', planDatum: isoDag(1) }),
    w('v3', 'instagram', 'Marketing', 'Carrousel: KOR in 5 slides', 'in review', 'social', 'Slide 1: Wat is de KOR?\nSlide 2: Voor wie is hij bedoeld?\nSlide 3: Wanneer is hij slim?\nSlide 4: Waar moet je op letten?\nSlide 5: Twijfel? Plan een kennismaking.', { hashtags: '#kor #btw #zzp', planDatum: isoDag(3) }),
    w('v4', 'seo', 'Marketing', 'Metabeschrijving /tarieven inkorten', 'in uitvoering', 'seo', 'De metabeschrijving van /tarieven is 182 tekens; Google kapt hem af na ongeveer 155. Nieuw voorstel: "Boekhouder voor zzp’ers voor € 80 per maand, met een vaste boekhouder en antwoord binnen 2 uur."'),
    w('v7', 'kennisbank', 'Marketing', 'Startersgids: je eerste jaar als zzp’er', 'in uitvoering', 'schrijver', '## Je eerste jaar als zzp’er\nIn je eerste jaar komt er veel op je af: inschrijven bij de KVK, btw-nummer, urencriterium en startersaftrek. In dit artikel zetten we alles op een rij.'),
    w('v5', 'prospects', 'Sales', 'LinkedIn-lijst: 16 starters', 'klaar voor Koen', 'scontrole', 'Gecontroleerde lijst, klaar om te versturen.', { profielen: [{ naam: 'Voorbeeld Persoon', link: 'https://www.linkedin.com/in/voorbeeld', waarom: 'Net gestart als fotograaf', bericht: 'Hoi! Mooi portfolio, gefeliciteerd met je start. Ik volg graag je verhaal.' }] }),
    w('v6', 'partner', 'Sales', 'Partnership met een zakelijke bank voor starters', 'in review', 'partners', 'Idee: wederzijdse doorverwijzing voor starters.')
  ];
  STATUS = {}; BERICHTEN = [{ id: 'b1', van: 'manager', tekst: 'Goedemorgen! Er staan 3 stukken voor je klaar op het teamscherm.', tijd: t }];
  SOORTEN = { kennisbank: 'Kennisbankartikel', webtekst: 'Webtekst', seo: 'SEO-verbetering', linkedin: 'LinkedIn-post', instagram: 'Instagram-post', ads: 'Google Ads', nieuwsbrief: 'Nieuwsbrief', marketing: 'Overig marketing', prospects: 'LinkedIn-prospects', opvolging: 'Opvolging leads', partner: 'Partnership' };
}
function isoDag(plus) { const d = new Date(); d.setDate(d.getDate() + plus); return d.toLocaleDateString('sv-SE'); }
const recent = (r, min = 45) => r && Date.now() - Date.parse(r.sinds) < min * 60e3;
const amsDag = (d) => new Date(d).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' });
const RIJ = {
  bedenker: (w) => w.status === 'idee',
  schrijver: (w) => /uitvoering|terug/.test(w.status) && /kennisbank|webtekst|nieuwsbrief/.test(w.soort),
  social: (w) => /uitvoering|terug/.test(w.status) && /linkedin|instagram/.test(w.soort),
  seo: (w) => /uitvoering|terug/.test(w.status) && /seo|ads|marketing/.test(w.soort),
  mcontrole: (w) => w.status === 'in review' && w.afd === 'Marketing',
  sales: (w) => /uitvoering|terug/.test(w.status) && /prospects|opvolging/.test(w.soort),
  partners: (w) => /uitvoering|terug/.test(w.status) && w.soort === 'partner',
  scontrole: (w) => w.status === 'in review' && w.afd === 'Sales'
};
const wachrij = (a) => (RIJ[a.id] ? WERK.filter(RIJ[a.id]) : []);
const wachtOpKoen = () => WERK.filter((w) => w.status === 'klaar voor Koen');
const ongelezen = () => BERICHTEN.filter((b) => b.van === 'koen' && !b.gelezen);
const inRun = (a, t) => { const d = VANDAAG.getDay(); return a.runs.some((r) => r[0].includes(d) && t >= r[1] && t < r[1] + DUUR); };
function status(a, t) {
  const rij = wachrij(a), r = STATUS[a.id];
  if (DEMO) return { s: 'bezig', kort: 'Bezig', lang: 'Aan het werk (drukke dag)', nu: rij[0] ? rij[0].titel : a.wat, item: rij[0] };
  if (volgNu && r && r.status === 'bezig' && recent(r)) return { s: 'bezig', kort: 'Bezig', lang: 'Aan het werk', nu: r.taak || a.wat, item: rij[0] };
  if (!volgNu && inRun(a, t)) return { s: 'bezig', kort: 'Bezig', lang: 'Aan het werk (volgens planning)', nu: rij[0] ? rij[0].titel : a.wat, item: rij[0] };
  if (a.id === 'manager') { const w = wachtOpKoen().length + ongelezen().length; if (w) return { s: 'wacht', kort: '! ' + w + ' voor jou', lang: w + (w === 1 ? ' zaak wacht op jou' : ' zaken wachten op jou'), nu: 'Klik op Mees om het direct af te handelen.' }; }
  if (rij.length) return { s: 'stapel', kort: rij.length + ' op stapel', lang: rij.length + ' klaar om op te pakken', nu: 'Volgende: ' + rij[0].titel, item: rij[0] };
  if (r && r.status === 'klaar' && amsDag(r.sinds) === amsDag(Date.now())) return { s: 'klaar', kort: '✓ Klaar', lang: 'Klaar om ' + new Date(r.sinds).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }), nu: r.taak || 'Run afgerond.' };
  return { s: 'rust', kort: 'Vrij', lang: 'Vrij', nu: 'Volgende run: ' + volgende(a).tekst };
}
const KLEUR = { bezig: '#2F5FCF', klaar: '#1F9D63', wacht: '#E0912B', stapel: '#6C5CE7', rust: '#8B93A3' };
function volgende(a) {
  const nu = new Date(); let best = null;
  a.runs.forEach((r) => {
    for (let d = 0; d < 8; d++) {
      const dt = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + d, Math.floor(r[1]), Math.round((r[1] % 1) * 60));
      if (r[0].includes(dt.getDay()) && dt > nu) { if (!best || dt < best.dt) best = { dt, u: r[1] }; break; }
    }
  });
  if (!best) return { dt: nu, tekst: '–' };
  const d = Math.round((new Date(best.dt.getFullYear(), best.dt.getMonth(), best.dt.getDate()) - new Date(nu.getFullYear(), nu.getMonth(), nu.getDate())) / 864e5);
  return { dt: best.dt, tekst: (d === 0 ? 'vandaag' : d === 1 ? 'morgen' : DAGEN[best.dt.getDay()] + ' ' + best.dt.getDate()) + ' ' + uurTekst(best.u) };
}

// ===== Zon boven Rotterdam =====
const doy = Math.floor((Date.UTC(VANDAAG.getFullYear(), VANDAAG.getMonth(), VANDAAG.getDate()) - Date.UTC(VANDAAG.getFullYear(), 0, 0)) / 864e5);
const decl = 23.44 * Math.sin(2 * Math.PI * (284 + doy) / 365) * Math.PI / 180;
const Bq = 2 * Math.PI * (doy - 81) / 364, eot = 9.87 * Math.sin(2 * Bq) - 7.53 * Math.cos(Bq) - 1.5 * Math.sin(Bq);
const NOON = 12 - 4.48 / 15 - eot / 60 - VANDAAG.getTimezoneOffset() / 60;
const LAT = 51.92 * Math.PI / 180;
function zonStand(h) {
  const H = (h - NOON) * 15 * Math.PI / 180;
  const e = Math.asin(Math.sin(LAT) * Math.sin(decl) + Math.cos(LAT) * Math.cos(decl) * Math.cos(H));
  const A = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(decl) * Math.cos(LAT)); // vanaf het zuiden naar het westen
  return { e: e * 180 / Math.PI, dir: new THREE.Vector3(-Math.sin(A) * Math.cos(e), Math.sin(e), Math.cos(A) * Math.cos(e)) };
}
const ZONOP = (() => { for (let h = 0; h < 24; h += 1 / 60) if (zonStand(h).e > -0.83) return h; return 8; })();
const ZONONDER = (() => { for (let h = 23.99; h > 0; h -= 1 / 60) if (zonStand(h).e > -0.83) return h; return 17; })();
const LUCHT = [[-18, '#05081A', '#0E1430'], [-10, '#0E1638', '#24294F'], [-5, '#26346E', '#B0657F'], [-1, '#4559A0', '#EE9058'], [3, '#5F8FD0', '#F6C48C'], [9, '#4A90DE', '#CFE5F7'], [30, '#3A82D8', '#C7E2FA']];
function lucht(e) {
  const c = (h) => new THREE.Color(h);
  if (e <= LUCHT[0][0]) return [c(LUCHT[0][1]), c(LUCHT[0][2])];
  for (let i = 1; i < LUCHT.length; i++) if (e <= LUCHT[i][0]) { const a = LUCHT[i - 1], b = LUCHT[i], t = (e - a[0]) / (b[0] - a[0]); return [c(a[1]).lerp(c(b[1]), t), c(a[2]).lerp(c(b[2]), t)]; }
  const z = LUCHT[LUCHT.length - 1]; return [c(z[1]), c(z[2])];
}

// ===== Renderer, scène, camera =====
const houder = $('kt3'), canvas = $('kt3-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const MAX_PR = Math.min(1.75, window.devicePixelRatio || 1); let kwaliteit = 2; // 2 = hoog, 1 = midden, 0 = laag
renderer.setPixelRatio(MAX_PR);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // schaduwen een paar keer per seconde, niet elke frame
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 12000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08;
controls.minDistance = 0.35; controls.maxDistance = 24;
controls.maxPolarAngle = Math.PI * 0.49;
controls.screenSpacePanning = true;
const OVERZICHT = { pos: new THREE.Vector3(0.6, 8.4, 14.2), doel: new THREE.Vector3(0.2, 0.4, -1.6) };
camera.position.copy(OVERZICHT.pos); controls.target.copy(OVERZICHT.doel);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.fog = new THREE.FogExp2(0x9fb4c8, 0.00021);

function maat() {
  const r = houder.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix();
}
new ResizeObserver(maat).observe(houder);

// ===== Materialen en hulpmiddelen =====
const mat = (kleur, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: kleur, roughness: 0.7, metalness: 0.0 }, extra || {}));
function doos(w, h, d, m, x, y, z, ouder) { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.position.set(x, y, z); g.castShadow = true; g.receiveShadow = true; (ouder || scene).add(g); return g; }
function cil(rt, rb, h, m, x, y, z, ouder, seg) { const g = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), m); g.position.set(x, y, z); g.castShadow = true; g.receiveShadow = true; (ouder || scene).add(g); return g; }
function canvasTex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, ctx: c.getContext('2d'), t }; }
function rondeRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function regels(ctx, tekst, x, y, maxB, lh, maxR) {
  const uit = []; String(tekst || '').split('\n').forEach((p) => {
    const woorden = p.split(' '); let r = '';
    woorden.forEach((w) => { const t = r ? r + ' ' + w : w; if (ctx.measureText(t).width > maxB && r) { uit.push(r); r = w; } else r = t; });
    uit.push(r);
  });
  uit.slice(0, maxR || 99).forEach((r, i) => ctx.fillText(r, x, y + i * lh));
  return Math.min(uit.length, maxR || 99);
}

// ===== Lucht, zon, maan en sterren =====
const luchtMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, zon: { value: new THREE.Vector3(0, 1, 0) }, zonKleur: { value: new THREE.Color(1, .9, .7) }, zonSterk: { value: 1 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 zon; uniform vec3 zonKleur; uniform float zonSterk; varying vec3 vP;' +
    'void main(){ float h = vP.y; vec3 c = mix(hor, top, pow(clamp(h,0.0,1.0), 0.55)); if (h < 0.0) c = mix(hor, hor*0.55, clamp(-h*6.0,0.0,1.0));' +
    'float d = max(dot(normalize(vP), normalize(zon)), 0.0); c += zonKleur * (pow(d, 900.0) * 6.0 + pow(d, 24.0) * 0.35) * zonSterk;' +
    'gl_FragColor = vec4(c, 1.0); }'
});
const luchtBol = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), luchtMat); scene.add(luchtBol);
const sterGeo = new THREE.BufferGeometry(), sterPos = [], R = rnd(7);
for (let i = 0; i < 900; i++) { const t = R() * Math.PI * 2, p = Math.acos(1 - R() * 0.95), r = 8500; sterPos.push(Math.cos(t) * Math.sin(p) * r, Math.cos(p) * r, Math.sin(t) * Math.sin(p) * r); }
sterGeo.setAttribute('position', new THREE.Float32BufferAttribute(sterPos, 3));
const sterMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
scene.add(new THREE.Points(sterGeo, sterMat));
const maanTex = canvasTex(128, 128); { const g = maanTex.ctx.createRadialGradient(64, 64, 10, 64, 64, 64); g.addColorStop(0, 'rgba(240,244,255,1)'); g.addColorStop(.32, 'rgba(230,236,255,1)'); g.addColorStop(.36, 'rgba(200,215,255,.35)'); g.addColorStop(1, 'rgba(200,215,255,0)'); maanTex.ctx.fillStyle = g; maanTex.ctx.fillRect(0, 0, 128, 128); maanTex.t.needsUpdate = true; }
const maan = new THREE.Sprite(new THREE.SpriteMaterial({ map: maanTex.t, transparent: true, fog: false, depthWrite: false })); maan.scale.set(520, 520, 1); scene.add(maan);

const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x6b5a46, 0.6); scene.add(hemi);
const zonLicht = new THREE.DirectionalLight(0xffffff, 2.5);
zonLicht.castShadow = true; zonLicht.shadow.mapSize.set(2048, 2048);
Object.assign(zonLicht.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 120 });
zonLicht.shadow.bias = -0.0004; zonLicht.shadow.normalBias = 0.02;
scene.add(zonLicht); scene.add(zonLicht.target); zonLicht.target.position.set(0, 0, -1);

// ===== Het uitzicht: Rotterdam vanuit De Rotterdam (±120 m hoog, kijkend naar het noorden over de Maas) =====
// x = oost, -z = noord. Het kantoor staat op de Wilhelminapier; de Maas ligt recht voor je, het centrum erachter.
const GROND = -118;                // waterniveau ten opzichte van onze vloer
const KADE = GROND + 3;            // hoogte van de kades en straten
const STAD_EMISSIEF = [];          // materialen met verlichte ramen
function tex(w, h, teken, herhaal) { const c = canvasTex(w, h); teken(c.ctx, w, h); c.t.wrapS = c.t.wrapT = THREE.RepeatWrapping; if (herhaal) c.t.repeat.set(herhaal[0], herhaal[1]); c.t.needsUpdate = true; return c.t; }
// Gevels: glas, beton (wit met banden), baksteen en donker glas; per gevel een kaart voor de nacht met verlichte ramen
function gevelSoort(soort, nacht, seed) {
  return tex(256, 512, (ctx) => {
    const r = rnd(seed), kol = soort === 'baksteen' ? 6 : 8, rij = soort === 'beton' ? 14 : 16, kb = 256 / kol, rh = 512 / rij;
    if (nacht) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 256, 512); }
    else {
      ctx.fillStyle = { glas: '#6A7D93', beton: '#C4C1B9', baksteen: '#7E5446', donker: '#353E4B' }[soort]; ctx.fillRect(0, 0, 256, 512);
      if (soort === 'glas' || soort === 'donker') { const g = ctx.createLinearGradient(0, 0, 256, 512); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.1)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512); }
    }
    for (let y = 0; y < rij; y++) for (let x = 0; x < kol; x++) {
      const px = x * kb + kb * 0.12, py = y * rh + rh * 0.18, w = kb * 0.76, h = rh * (soort === 'beton' ? 0.5 : 0.64);
      if (nacht) { const kans = soort === 'donker' ? 0.12 : soort === 'glas' ? 0.18 : 0.26; if (r() < kans) { ctx.fillStyle = r() < 0.8 ? 'rgb(255,' + (190 + r() * 40 | 0) + ',' + (110 + r() * 60 | 0) + ')' : '#CFE3FF'; ctx.fillRect(px, py, w, h); } }
      else {
        ctx.fillStyle = soort === 'baksteen' ? 'rgba(40,46,58,.85)' : soort === 'beton' ? 'rgba(70,85,105,.75)' : (r() < .5 ? 'rgba(40,58,80,.55)' : 'rgba(70,95,125,.45)');
        ctx.fillRect(px, py, w, h);
        if (soort !== 'baksteen') { ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(px, py, w, 2); }
      }
    }
  });
}
function gevel(soort, seed, extra) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ map: gevelSoort(soort, false, seed), emissiveMap: gevelSoort(soort, true, seed + 50), emissive: 0xffffff, emissiveIntensity: 0,
    roughness: soort === 'glas' || soort === 'donker' ? 0.25 : 0.8, metalness: soort === 'glas' || soort === 'donker' ? 0.55 : 0.05 }, extra || {}));
  STAD_EMISSIEF.push(m); return m;
}
const GLAS = gevel('glas', 5), BETON = gevel('beton', 9), BAKSTEEN = gevel('baksteen', 13), DONKER = gevel('donker', 17);
const dakMat = mat(0x5a5f66, { roughness: 0.9 });
function uvSchaal(geo, w, h, d, maat) {
  const uv = geo.attributes.uv; maat = maat || 24;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k, breed = f < 2 ? d : w; if (f === 2 || f === 3) uv.setXY(i, 0.02, 0.02); else uv.setXY(i, uv.getX(i) * breed / maat, uv.getY(i) * h / maat); }
}
function gebouw(x, z, w, d, h, m, opt) {
  opt = opt || {};
  const geo = new THREE.BoxGeometry(w, h, d); uvSchaal(geo, w, h, d, opt.maat);
  const g = new THREE.Mesh(geo, m || GLAS); g.position.set(x, (opt.voet == null ? KADE : opt.voet) + h / 2, z); if (opt.ry) g.rotation.y = opt.ry; scene.add(g);
  if (opt.dak !== false) { const dk = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 2.5, d * 0.6), dakMat); dk.position.set(0, h / 2 + 1.25, 0); g.add(dk); }
  return g;
}
function wigVorm(punten, diepte, m, x, z, ry, voet) {
  const s = new THREE.Shape(); punten.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: diepte, bevelEnabled: false }); geo.translate(0, 0, -diepte / 2);
  const g = new THREE.Mesh(geo, m); g.position.set(x, voet == null ? KADE : voet, z); g.rotation.y = ry || 0; scene.add(g); return g;
}

// Water met golfjes en de weerspiegeling van de lucht
function golfNormaal() {
  const N = 256, hgt = new Float32Array(N * N), r = rnd(31);
  const golven = Array.from({ length: 24 }, () => ({ kx: (r() - .5) * 0.5, ky: (r() - .5) * 0.5, f: r() * 6.28, a: 0.3 + r() }));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; golven.forEach((g) => { v += g.a * Math.sin((x * Math.round(g.kx * 16) + y * Math.round(g.ky * 16)) * 2 * Math.PI / N + g.f); }); hgt[y * N + x] = v; }
  return tex(N, N, (ctx) => {
    const img = ctx.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = hgt[y * N + (x + 1) % N] - hgt[y * N + (x + N - 1) % N], dy = hgt[((y + 1) % N) * N + x] - hgt[((y + N - 1) % N) * N + x];
      const nx = -dx * 0.35, ny = -dy * 0.35, l = Math.hypot(nx, ny, 1), i = (y * N + x) * 4;
      img.data[i] = (nx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [60, 60]);
}
const golfTex = golfNormaal(); golfTex.colorSpace = THREE.NoColorSpace; golfTex.wrapS = golfTex.wrapT = THREE.RepeatWrapping;
golfTex.repeat.set(1, 1);
const water = new Water(new THREE.PlaneGeometry(12000, 12000), { textureWidth: 512, textureHeight: 512, waterNormals: golfTex, sunDirection: new THREE.Vector3(0, 1, 0), sunColor: 0xffffff, waterColor: 0x1d3a52, distortionScale: 7, fog: true, alpha: 1 });
water.material.uniforms.size.value = 0.35;
water.rotation.x = -Math.PI / 2; water.position.set(0, GROND, -1500); scene.add(water);
const waterMat = { color: water.material.uniforms.waterColor.value };

// Land: straten van bovenaf
const straatTex = tex(1024, 1024, (ctx) => {
  const r = rnd(77); ctx.fillStyle = '#4C5257'; ctx.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 18; i++) { ctx.fillStyle = 'rgba(' + (60 + r() * 30 | 0) + ',' + (80 + r() * 40 | 0) + ',' + (60 + r() * 20 | 0) + ',.5)'; ctx.fillRect(r() * 1024, r() * 1024, 40 + r() * 120, 40 + r() * 120); }
  ctx.strokeStyle = '#6B7075'; ctx.lineWidth = 10; for (let k = 0; k <= 8; k++) { ctx.beginPath(); ctx.moveTo(k * 128, 0); ctx.lineTo(k * 128, 1024); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, k * 128); ctx.lineTo(1024, k * 128); ctx.stroke(); }
}, [30, 30]);
const landMat = new THREE.MeshStandardMaterial({ map: straatTex, roughness: 1 });
function land(x0, x1, z0, z1, hoog) { const w = x1 - x0, d = z1 - z0; const g = new THREE.Mesh(new THREE.BoxGeometry(w, 4, d), landMat); g.position.set((x0 + x1) / 2, (hoog == null ? KADE : hoog) - 2, (z0 + z1) / 2); scene.add(g); return g; }
land(-4000, 4000, -6000, -545);           // noordoever: het centrum
land(-4000, -380, -60, 2000); land(380, 4000, -60, 2000); land(-380, 380, -25, 2000); // zuidoever: Kop van Zuid en de Wilhelminapier
land(560, 1250, -430, -200);              // Noordereiland
// Kades
const kadeMat = mat(0x8A8378, { roughness: 0.9 });
[[-4000, 4000, -547], [-380, 380, -27]].forEach(([a, b, z]) => { const k = new THREE.Mesh(new THREE.BoxGeometry(b - a, 5, 4), kadeMat); k.position.set((a + b) / 2, KADE - 2.5, z); scene.add(k); });

const LANDMARKS = [[-700, -760, 70], [-130, -610, 120], [250, -630, 70], [480, -720, 40], [560, -880, 40], [650, -1040, 70], [470, -1260, 90], [300, -1420, 70], [-180, -2100, 80], [-60, -1800, 50], [-250, -2330, 120], [-2300, -900, 40], [-430, -560, 60], [930, -560, 60]];
// Algemene bebouwing (instanced): laagbouw met hier en daar een toren
(function bebouwing() {
  const r = rnd(5150), soorten = [GLAS, BETON, BAKSTEEN, DONKER], lijsten = [[], [], [], []];
  const vrij = (x, z) => !LANDMARKS.some(([lx, lz, rr]) => Math.hypot(x - lx, z - lz) < rr);
  for (let z = -585; z > -5200; z -= 46 + r() * 20) for (let x = -3600; x < 3600; x += 40 + r() * 26) {
    if (r() < 0.12 || !vrij(x, z)) continue;
    const afstand = Math.hypot(x - 150, z + 1500), centrum = afstand < 1100;
    let h = 12 + r() * 22; if (centrum && r() < 0.16) h = 50 + r() * 90; else if (r() < 0.04) h = 40 + r() * 50;
    const w = 22 + r() * 22, d = 22 + r() * 22, s = h > 45 ? (r() < .5 ? 0 : 3) : (r() < .55 ? 2 : 1);
    lijsten[s].push([x, z, w, d, h]);
  }
  for (let z = -40; z < 900; z += 50 + r() * 20) for (let x = -3600; x < 3600; x += 45 + r() * 25) { if (Math.abs(x) < 420 || r() < 0.2) continue; lijsten[r() < .5 ? 1 : 2].push([x, z, 24 + r() * 20, 24 + r() * 20, 10 + r() * 25]); }
  [[560, 1250, -415, -215]].forEach(([x0, x1, z0, z1]) => { for (let x = x0 + 30; x < x1 - 20; x += 22) for (let z = z0 + 25; z < z1 - 15; z += 30) lijsten[2].push([x, z, 18, 12, 12 + r() * 6]); });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), geo = new THREE.BoxGeometry(1, 1, 1);
  lijsten.forEach((l, i) => {
    const im = new THREE.InstancedMesh(geo, soorten[i], l.length);
    l.forEach(([x, z, w, d, h], k) => { m4.compose(new THREE.Vector3(x, KADE + h / 2, z), q, new THREE.Vector3(w, h, d)); im.setMatrixAt(k, m4); });
    im.instanceMatrix.needsUpdate = true; scene.add(im);
  });
})();

// ===== Herkenbare gebouwen en bruggen =====
const witMat = mat(0xF2F4F7, { roughness: 0.35, metalness: 0.3 }), roodMat = mat(0xC0392B, { roughness: 0.5, metalness: 0.3 }), groenMat = mat(0x3E7D5A, { roughness: 0.6, metalness: 0.3 });
// Zalmhaventoren (215 m), naast het noordelijk landhoofd van de Erasmusbrug
gebouw(-700, -760, 42, 42, 200, DONKER, { maat: 20 }); wigVorm([[-21, 0], [21, 0], [21, 6], [-21, 18]], 42, DONKER, -700, -760, 0, KADE + 200);
// Boompjes: drie slanke woontorens aan de kade
[[-200, 95], [-130, 104], [-60, 98]].forEach(([x, h]) => gebouw(x, -610, 22, 22, h, BETON, { maat: 14 }));
// Willemswerf: wit kantoor met schuine gevel
{ const ww = wigVorm([[-35, 0], [35, 0], [35, 58], [0, 94], [-35, 94]], 30, gevel('glas', 71, { color: 0xF2F5F8 }), 250, -630, 0.15); const uv = ww.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 24, uv.getY(i) / 24); }
// Het Witte Huis
gebouw(480, -720, 30, 26, 44, mat(0xF1EBDD, { roughness: .8 }), { dak: false });
[[-13, -11], [13, -11], [-13, 11], [13, 11]].forEach(([a, b]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(3, 9, 8), mat(0x4A5A4F)); c.position.set(480 + a, KADE + 48, -720 + b); scene.add(c); });
// Red Apple aan de Wijnhaven
const roodGevel = gevel('glas', 61, { color: 0xD9534F }); gebouw(560, -880, 30, 30, 124, roodGevel, { maat: 16 });
// Blaaktoren ('het potlood') en de Kubuswoningen
cil(11, 11, 60, mat(0x8C8F93, { roughness: .7 }), 640, KADE + 30, -1060); const punt = new THREE.Mesh(new THREE.ConeGeometry(12, 34, 6), mat(0x3B4048, { roughness: .6 })); punt.position.set(640, KADE + 77, -1060); scene.add(punt);
for (let k = 0; k < 9; k++) { const cx = 670 + (k % 5) * 12, cz = -1020 - Math.floor(k / 5) * 14; cil(1.4, 1.4, 10, BETON, cx, KADE + 5, cz); const c = doos(9, 9, 9, mat(0xE9C46A, { roughness: .6 }), cx, KADE + 15, cz); c.rotation.set(Math.PI / 4, 0, Math.atan(Math.SQRT1_2)); }
// Markthal: de grote boog
{ const s = new THREE.Shape(); s.absarc(0, 0, 42, 0, Math.PI, false); s.lineTo(-34, 0); s.absarc(0, 0, 34, Math.PI, 0, true); s.lineTo(42, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 120, bevelEnabled: false }); geo.translate(0, 0, -60);
  const hal = new THREE.Mesh(geo, BETON); hal.position.set(470, KADE, -1260); hal.rotation.y = 0.25; scene.add(hal);
  [-60, 60].forEach((z) => { const kap = new THREE.Mesh(new THREE.CircleGeometry(34, 32, 0, Math.PI), mat(0x9FB8CC, { roughness: .1, metalness: .6, side: THREE.DoubleSide })); kap.position.set(0, 0, z); hal.add(kap); }); }
// Laurenskerk
gebouw(300, -1440, 28, 70, 26, BAKSTEEN, { dak: false }); const kap = wigVorm([[-14, 0], [14, 0], [0, 14]], 70, mat(0x4C5A58), 300, -1440, 0, KADE + 26); kap.rotation.y = Math.PI / 2;
gebouw(300, -1395, 16, 16, 64, BAKSTEEN, { dak: false });
// Rond Centraal: Delftse Poort, Millenniumtoren en de stationshal
gebouw(-200, -2100, 34, 30, 151, DONKER, { maat: 18 }); gebouw(-150, -2110, 30, 26, 93, DONKER, { maat: 18 });
gebouw(-60, -1800, 34, 34, 120, GLAS); const mt = new THREE.Mesh(new THREE.ConeGeometry(25, 16, 4), GLAS); mt.position.set(-60, KADE + 128, -1800); mt.rotation.y = Math.PI / 4; scene.add(mt);
wigVorm([[-110, 0], [110, 0], [110, 18], [-40, 42], [-110, 26]], 90, mat(0xB8C0C8, { metalness: .7, roughness: .3 }), -250, -2330, 0);
// Euromast, ver in het westen
cil(5, 6.5, 115, mat(0xE8ECF2, { roughness: .5 }), -2300, KADE + 57, -900); cil(18, 18, 9, mat(0xE8ECF2), -2300, KADE + 38, -900); cil(2, 2.4, 70, mat(0xE8ECF2), -2300, KADE + 150, -900);
// Hotel New York en de cruiseterminal op onze eigen pier
gebouw(-300, -45, 60, 30, 18, BAKSTEEN, { voet: KADE, dak: false }); [[-322, -45], [-278, -45]].forEach(([x, z]) => { gebouw(x, z, 8, 8, 30, BAKSTEEN, { dak: false }); const k = new THREE.Mesh(new THREE.ConeGeometry(5, 9, 4), mat(0x6E8B7D)); k.position.set(x, KADE + 34, z); scene.add(k); });
gebouw(-150, -40, 120, 26, 14, mat(0xC9CED4, { roughness: .4, metalness: .5 }), { dak: false });

// Erasmusbrug ('de Zwaan'): van de Kop van Zuid naar het noorden, met de geknikte pyloon aan de zuidkant
const brugLichten = new THREE.Group(); scene.add(brugLichten);
const BRUG = { a: new THREE.Vector3(-350, 0, -30), b: new THREE.Vector3(-470, 0, -560) };
(function erasmusbrug() {
  const as = BRUG.b.clone().sub(BRUG.a), lengte = as.length(), hoek = Math.atan2(as.x, as.z), dek = GROND + 14;
  const brug = new THREE.Group(); brug.position.set(BRUG.a.x, 0, BRUG.a.z); brug.rotation.y = hoek; scene.add(brug);
  const d = new THREE.Mesh(new THREE.BoxGeometry(34, 3, lengte), witMat); d.position.set(0, dek, lengte / 2); brug.add(d);
  [-17, 17].forEach((x) => { const rl = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.4, lengte), witMat); rl.position.set(x, dek + 2.2, lengte / 2); brug.add(rl); });
  for (let k = 1; k < 4; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, dek - GROND, 12), witMat); p.position.set(0, (dek + GROND) / 2, lengte * k / 4 + 40); brug.add(p); }
  // pyloon: twee poten die samenkomen en dan als een zwanenhals knikken
  const voet = 80, kop = new THREE.Vector3(0, GROND + 139, voet - 26);
  const nek = new THREE.CatmullRomCurve3([new THREE.Vector3(0, dek + 40, voet), new THREE.Vector3(0, dek + 75, voet - 4), new THREE.Vector3(0, dek + 105, voet - 14), kop]);
  brug.add(new THREE.Mesh(new THREE.TubeGeometry(nek, 30, 3.4, 12, false), witMat));
  [-16, 16].forEach((x) => { const been = new THREE.CatmullRomCurve3([new THREE.Vector3(x, dek, voet + 4), new THREE.Vector3(x * 0.5, dek + 22, voet + 1), new THREE.Vector3(0, dek + 41, voet)]); brug.add(new THREE.Mesh(new THREE.TubeGeometry(been, 16, 3, 10, false), witMat)); });
  // tuien: een waaier naar het noorden en twee achtertuien naar het zuiden
  const lijnen = [];
  for (let k = 0; k < 16; k++) { const t = k / 15, op = nek.getPoint(0.55 + t * 0.45); [-15, 15].forEach((x) => lijnen.push(op.x, op.y, op.z, x, dek + 1, voet + 40 + k * 17)); }
  [-12, 12].forEach((x) => { lijnen.push(kop.x, kop.y, kop.z, x, dek + 1, 8); lijnen.push(kop.x, kop.y - 6, kop.z + 2, x, dek + 1, 20); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lijnen, 3));
  brug.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xEEF2F8, transparent: true, opacity: 0.9 })));
  // 's avonds: lampjes langs het dek en een blauwwit aangelichte pyloon
  const lm = new THREE.MeshBasicMaterial({ color: 0xFFF1C9 });
  const lb = new THREE.Group(); lb.position.copy(brug.position); lb.rotation.y = hoek; brugLichten.add(lb);
  for (let k = 0; k < 40; k++) [-17, 17].forEach((x) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 6), lm); l.position.set(x, dek + 3.2, 10 + k * (lengte - 20) / 40); lb.add(l); });
  lb.add(new THREE.Mesh(new THREE.TubeGeometry(nek, 30, 4.2, 12, false), new THREE.MeshBasicMaterial({ color: 0xA9C4FF, transparent: true, opacity: 0.35 })));
  BRUG.groep = brug; BRUG.lengte = lengte; BRUG.dek = dek;
})();
// Willemsbrug (rood) en De Hef (groen) in het oosten
(function willemsbrug() {
  const a = new THREE.Vector3(780, 0, -60), b = new THREE.Vector3(930, 0, -560), as = b.clone().sub(a), l = as.length(), dek = GROND + 16;
  const g = new THREE.Group(); g.position.copy(a); g.rotation.y = Math.atan2(as.x, as.z); scene.add(g);
  const d = new THREE.Mesh(new THREE.BoxGeometry(30, 3, l), mat(0x8A8F96)); d.position.set(0, dek, l / 2); g.add(d);
  const lijnen = [];
  [0.32, 0.68].forEach((t) => {
    [-12, 12].forEach((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(3, 70, 3), roodMat); p.position.set(x * 0.75, dek + 34, l * t); p.rotation.z = x > 0 ? 0.08 : -0.08; g.add(p); });
    const top = new THREE.Mesh(new THREE.BoxGeometry(20, 3, 3), roodMat); top.position.set(0, dek + 69, l * t); g.add(top);
    for (let k = 1; k <= 6; k++) [-1, 1].forEach((s) => { lijnen.push(0, dek + 66, l * t, -12, dek + 1, l * t + s * k * 18); lijnen.push(0, dek + 66, l * t, 12, dek + 1, l * t + s * k * 18); });
  });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lijnen, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xE06C5A })));
  [-1, 1].forEach((s) => { const t = new THREE.Mesh(new THREE.BoxGeometry(14, 62, 14), groenMat); t.position.set(1380 + s * 45, KADE + 31, -320); scene.add(t); });
  const span = new THREE.Mesh(new THREE.BoxGeometry(80, 10, 10), groenMat); span.position.set(1380, KADE + 56, -320); scene.add(span);
})();

// Boten op de Maas
const BOTEN = [];
function boot(kleur, lengte, breed, hoog, z, snelheid, start) {
  const g = new THREE.Group(); scene.add(g);
  const romp = new THREE.Mesh(new THREE.BoxGeometry(lengte, hoog, breed), mat(kleur, { roughness: .6 })); romp.position.y = hoog / 2; g.add(romp);
  const opbouw = new THREE.Mesh(new THREE.BoxGeometry(lengte * 0.3, hoog * 1.2, breed * 0.8), mat(0xF4F4F2)); opbouw.position.set(-lengte * 0.3, hoog * 1.5, 0); g.add(opbouw);
  const licht = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.6, breed * 0.12), 6, 6), new THREE.MeshBasicMaterial({ color: 0xFFF2C6 })); licht.position.set(lengte * 0.48, hoog * 1.4, 0); g.add(licht);
  const kielzog = new THREE.Mesh(new THREE.PlaneGeometry(lengte * 2.2, breed * 1.4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false })); kielzog.rotation.x = -Math.PI / 2; kielzog.position.set(-lengte * 1.4, 0.2, 0); g.add(kielzog);
  g.position.set(start, GROND, z); BOTEN.push({ g, snelheid, licht }); if (snelheid < 0) g.rotation.y = Math.PI;
}
boot(0xF4C430, 12, 4, 2, -180, 9, -400);      // watertaxi
boot(0xF4C430, 12, 4, 2, -420, -11, 800);     // watertaxi
boot(0x2F3B4C, 110, 11, 4, -300, 3.2, -1500); // binnenvaartschip
boot(0x7A1F1F, 85, 10, 4, -470, -2.6, 1800);  // binnenvaartschip
boot(0x1F3C88, 45, 9, 4, -120, -5, 300);      // rondvaartboot

// Verkeer over de Erasmusbrug (koplampen en achterlichten)
const AUTOS = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1.4, 4.4), new THREE.MeshBasicMaterial({ color: 0xffffff }), 40);
AUTOS.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(40 * 3), 3);
for (let i = 0; i < 40; i++) AUTOS.setColorAt(i, new THREE.Color(i % 2 ? 0xFFE7B0 : 0xFF4A3A));
scene.add(AUTOS);
function rijden() {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), BRUG.groep.rotation.y);
  for (let i = 0; i < 40; i++) {
    const heen = i % 2 === 0, t = ((KLOK * 0.012 + i * 0.137) % 1), s = heen ? t : 1 - t, x = heen ? -6 : 6;
    const p = new THREE.Vector3(x, BRUG.dek + 2.3, s * BRUG.lengte).applyAxisAngle(new THREE.Vector3(0, 1, 0), BRUG.groep.rotation.y).add(BRUG.groep.position);
    m4.compose(p, q, new THREE.Vector3(1, 1, 1)); AUTOS.setMatrixAt(i, m4);
  }
  AUTOS.instanceMatrix.needsUpdate = true;
}
// Straatverlichting: lichtjes langs de kades en in de stad, alleen 's avonds
const stadLicht = (() => {
  const r = rnd(808), pos = [], kl = [];
  for (let x = -3000; x < 3000; x += 14) { pos.push(x, KADE + 1.5, -552); kl.push(1, .85, .6); }
  for (let i = 0; i < 4200; i++) { const x = -3600 + r() * 7200, z = -600 - r() * 4400; pos.push(x, KADE + 1 + r() * 2, z); const w = r() < .8; kl.push(1, w ? .78 : .95, w ? .5 : 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(kl, 3));
  const m = new THREE.PointsMaterial({ size: 3.2, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
  const p = new THREE.Points(g, m); scene.add(p); return m;
})();
// Wolken
const wolkTex = (() => { const c = canvasTex(256, 128); const ctx = c.ctx, r = rnd(4); for (let i = 0; i < 26; i++) { const x = 40 + r() * 176, y = 50 + r() * 40, rr = 18 + r() * 34; const g = ctx.createRadialGradient(x, y, 0, x, y, rr); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 128); } c.t.needsUpdate = true; return c.t; })();
const WOLKEN = [];
{ const r = rnd(12); for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: wolkTex, transparent: true, depthWrite: false, fog: false })); const w = 700 + r() * 900; s.scale.set(w, w * 0.4, 1); s.position.set(-4000 + r() * 8000, 350 + r() * 500, -2500 - r() * 3500); scene.add(s); WOLKEN.push(s); } }
// Weerspiegeling van de lucht in het water (opnieuw gemaakt als de tijd flink verschuift)
const luchtScene = new THREE.Scene(); let luchtEnv = null, luchtEnvUur = -99;
function werkLuchtBij() {
  if (Math.abs(T - luchtEnvUur) < 0.25) return;
  luchtEnvUur = T;
  if (!luchtScene.children.length) luchtScene.add(new THREE.Mesh(new THREE.SphereGeometry(5500, 32, 16), luchtMat));
  return luchtEnv;
}

// Lucht, stad en licht ook op laag 1: alleen die laag wordt in het water gespiegeld
scene.children.forEach((o) => { if (o !== water) o.traverse((c) => c.layers.enable(1)); });

// ===== Het kantoor =====
const KAMER = { x0: -10, x1: 10, z0: -6, z1: 6.5, h: 3.4 };
function vloerTex() {
  const { ctx, t } = canvasTex(1024, 1024), r = rnd(3);
  for (let y = 0; y < 16; y++) { let x = -r() * 200; while (x < 1024) { const l = 180 + r() * 260, k = 150 + r() * 40; ctx.fillStyle = `rgb(${k + 30},${k - 5},${k - 50})`; ctx.fillRect(x, y * 64, l, 64); ctx.fillStyle = 'rgba(70,45,20,.35)'; ctx.fillRect(x, y * 64, 2, 64); x += l; } ctx.fillStyle = 'rgba(60,40,20,.4)'; ctx.fillRect(0, y * 64, 1024, 2); }
  for (let i = 0; i < 1600; i++) { ctx.fillStyle = `rgba(80,50,25,${r() * .08})`; ctx.fillRect(r() * 1024, r() * 1024, r() * 120, 1); }
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3); t.needsUpdate = true; return t;
}
const vloer = new THREE.Mesh(new THREE.PlaneGeometry(20, 12.5), mat(0xffffff, { map: vloerTex(), roughness: 0.55 }));
vloer.rotation.x = -Math.PI / 2; vloer.position.set(0, 0, 0.25); vloer.receiveShadow = true; scene.add(vloer);
const wandMat = mat(0xEEE9E1, { roughness: 0.9 }), donkerMetaal = mat(0x2A2F3A, { roughness: 0.4, metalness: 0.6 });
doos(0.2, KAMER.h, 12.5, wandMat, -10.1, KAMER.h / 2, 0.25); // linkerwand
doos(0.2, KAMER.h, 12.5, wandMat, 10.1, KAMER.h / 2, 0.25);  // rechterwand
const plafond = new THREE.Mesh(new THREE.PlaneGeometry(20.4, 12.5), mat(0xF4F2EE, { roughness: 1 })); plafond.rotation.x = Math.PI / 2; plafond.position.set(0, KAMER.h, 0.25); scene.add(plafond);
const HANGEND = []; // alles wat aan het plafond hangt: verborgen als je van bovenaf kijkt
// Raamwand: borstwering, stijlen en balken
doos(20.2, 0.5, 0.25, wandMat, 0, 0.25, -6.1);
doos(20.2, 0.3, 0.25, wandMat, 0, KAMER.h - 0.15, -6.1);
for (let i = 0; i <= 8; i++) doos(0.09, KAMER.h, 0.18, donkerMetaal, -10 + i * 2.5, KAMER.h / 2, -6.05);
doos(20.2, 0.07, 0.16, donkerMetaal, 0, 2.55, -6.05);
doos(20.2, 0.05, 0.4, mat(0xD8D2C8), 0, 0.52, -5.9);
// Deur links
doos(0.05, 2.2, 1.1, mat(0x8F6A45), -9.98, 1.1, 4.8);
// Plafondpanelen en lampen
const paneelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3dd, emissiveIntensity: 0.25 });
const LAMPEN = [];
[[-5.4, -1.6], [2.2, -1.6], [-5.4, 2.6], [2.2, 2.6], [8.2, -1.6]].forEach(([x, z]) => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), paneelMat); p.rotation.x = Math.PI / 2; p.position.set(x, KAMER.h - 0.01, z); scene.add(p);
  const l = new THREE.PointLight(0xffd9a8, 0, 12, 1.6); l.position.set(x, KAMER.h - 0.35, z); scene.add(l); LAMPEN.push(l);
});
// Hanglampen boven de clusters
[[-5.4, -3.2], [2.2, -3.2]].forEach(([x, z]) => {
  const snoer = cil(0.006, 0.006, 1.0, donkerMetaal, x, KAMER.h - 0.5, z); snoer.castShadow = false; HANGEND.push(snoer);
  const kap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 24, 1, true), mat(0x1F2430, { side: THREE.DoubleSide, roughness: .5 })); kap.position.set(x, KAMER.h - 1.08, z); scene.add(kap); HANGEND.push(kap);
  const bol = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshBasicMaterial({ color: 0xFFE8C0 })); bol.position.set(x, KAMER.h - 1.18, z); scene.add(bol); HANGEND.push(bol);
});

// Glazen kantoor van de manager
const glasMat = new THREE.MeshStandardMaterial({ color: 0xdfeaf5, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false });
const glas1 = doos(0.04, KAMER.h, 6.6, glasMat, 6.4, KAMER.h / 2, -2.7); glas1.castShadow = false;
const glas2 = doos(3.6, KAMER.h, 0.04, glasMat, 8.2, KAMER.h / 2, 1.8); glas2.castShadow = false;
doos(0.06, 0.06, 6.6, donkerMetaal, 6.4, KAMER.h - 0.03, -2.7); doos(0.06, KAMER.h, 0.06, donkerMetaal, 6.4, KAMER.h / 2, 0.6);
doos(3.6, 0.06, 0.06, donkerMetaal, 8.2, KAMER.h - 0.03, 1.8); doos(0.06, KAMER.h, 0.06, donkerMetaal, 6.4, KAMER.h / 2, 1.8);
// Naambord manager
function bordTex(tekst, kleur, w, h) { const { ctx, t } = canvasTex(w || 512, h || 128); ctx.fillStyle = kleur; rondeRect(ctx, 0, 0, w || 512, h || 128, 24); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 58px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tekst, (w || 512) / 2, (h || 128) / 2 + 2); t.needsUpdate = true; return t; }
function bord(tekst, kleur, x, y, z, ry) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({ map: bordTex(tekst, kleur), transparent: true })); m.position.set(x, y, z); m.rotation.y = ry || 0; scene.add(m); return m; }
bord('MANAGER', '#1F3C88', 8.2, 2.85, 1.83);
// Afdelingsborden aan het plafond
[['MARKETING', '#C8553D', -5.4], ['SALES', '#2E6FBF', 2.2]].forEach(([t, k, x]) => { HANGEND.push(bord(t, k, x, 2.75, -0.9)); const d1 = cil(.004, .004, .5, donkerMetaal, x - .5, 3.15, -0.9); const d2 = cil(.004, .004, .5, donkerMetaal, x + .5, 3.15, -0.9); d1.castShadow = d2.castShadow = false; HANGEND.push(d1, d2); });

// Meubels
const houtMat = mat(0xB88A5A, { roughness: 0.5 }), wit = mat(0xF2F2F0, { roughness: 0.6 }), stof = (k) => mat(k, { roughness: 0.95 });
function bureauMeubel(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  doos(1.5, 0.04, 0.78, houtMat, 0, 0.74, 0, g);
  [[-0.7, -0.34], [0.7, -0.34], [-0.7, 0.34], [0.7, 0.34]].forEach(([a, b]) => doos(0.04, 0.72, 0.04, donkerMetaal, a, 0.36, b, g));
  doos(0.42, 0.55, 0.6, wit, 0.48, 0.3, -0.02, g);
  return g;
}
function stoel(x, z, kleur) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  doos(0.5, 0.08, 0.48, stof(kleur || 0x2B3040), 0, 0.47, 0, g);
  doos(0.48, 0.55, 0.07, stof(kleur || 0x2B3040), 0, 0.82, 0.24, g);
  cil(0.03, 0.03, 0.4, donkerMetaal, 0, 0.24, 0, g);
  for (let k = 0; k < 5; k++) { const p = doos(0.3, 0.03, 0.04, donkerMetaal, 0, 0.04, 0, g); p.rotation.y = k * Math.PI * 2 / 5; p.position.x = Math.cos(k * Math.PI * 2 / 5) * 0.12; p.position.z = -Math.sin(k * Math.PI * 2 / 5) * 0.12; }
  return g;
}
function plant(x, z, s) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s || 1); scene.add(g);
  cil(0.22, 0.17, 0.42, mat(0xD9D2C5, { roughness: .8 }), 0, 0.21, 0, g);
  const blad = mat(0x3E8E5E, { roughness: .8 }), blad2 = mat(0x2F7A4D, { roughness: .8 });
  for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), k % 2 ? blad : blad2); b.scale.set(0.55, 1.9, 0.35); b.position.set(Math.cos(k * 0.7) * 0.14, 0.75 + (k % 3) * 0.12, Math.sin(k * 0.7) * 0.14); b.rotation.z = Math.cos(k * 1.3) * 0.5; b.rotation.x = Math.sin(k * 1.1) * 0.5; b.castShadow = true; g.add(b); }
}
plant(-9.5, -5.4, 1.2); plant(-0.9, -5.4, 1.0); plant(5.6, -5.4, 1.1); plant(9.4, -5.4, 1.1); plant(5.7, 2.6, 1.3); plant(-9.4, 6.0, 1.2); plant(-2.2, 0.9, 0.9);
// Koffiehoek
doos(0.65, 0.92, 2.2, mat(0x7A5A3A), -9.62, 0.46, 2.1);
doos(0.7, 0.04, 2.25, mat(0xD9C9B0, { roughness: .3 }), -9.62, 0.94, 2.1);
doos(0.36, 0.42, 0.34, mat(0x2B3040, { metalness: .4, roughness: .3 }), -9.6, 1.17, 1.55);
doos(0.1, 0.12, 0.1, wit, -9.5, 1.02, 2.0); doos(0.1, 0.12, 0.1, mat(0xF4C430), -9.5, 1.02, 2.2);
bord('KOFFIE', '#7A5A3A', -9.9, 1.75, 2.1, Math.PI / 2);
// Bank en kleed
const bankStof = stof(0x2E5E4E);
doos(2.4, 0.42, 0.9, bankStof, -7.5, 0.21, 4.7); doos(2.4, 0.5, 0.22, bankStof, -7.5, 0.62, 5.06); doos(0.22, 0.6, 0.9, bankStof, -8.6, 0.3, 4.7); doos(0.22, 0.6, 0.9, bankStof, -6.4, 0.3, 4.7);
doos(0.45, 0.3, 0.12, stof(0xF2C14E), -8.1, 0.58, 4.95);
const kleed = new THREE.Mesh(new THREE.CircleGeometry(1.9, 48), mat(0x2F4E7A, { roughness: 1 })); kleed.rotation.x = -Math.PI / 2; kleed.position.set(1.6, 0.005, 3.0); kleed.receiveShadow = true; scene.add(kleed);
cil(0.75, 0.75, 0.04, houtMat, 1.6, 0.74, 3.0); cil(0.06, 0.06, 0.72, donkerMetaal, 1.6, 0.36, 3.0);
[[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([a, b]) => { const s = stoel(1.6 + a * 1.05, 3.0 + b * 1.05, 0x4A5160); s.rotation.y = Math.atan2(a, b); });

// ===== Planbord met de echte planning =====
const bordCanvas = canvasTex(1600, 1000);
const planbord = new THREE.Group(); planbord.position.set(-1.6, 0, -2.45); scene.add(planbord);
doos(1.98, 1.24, 0.04, mat(0x9AA0AC, { metalness: .5, roughness: .3 }), 0, 1.55, -0.02, planbord);
const bordVlak = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.16), new THREE.MeshStandardMaterial({ map: bordCanvas.t, roughness: 0.35 }));
bordVlak.position.set(0, 1.55, 0.005); planbord.add(bordVlak);
doos(0.04, 1.0, 0.04, donkerMetaal, -0.85, 0.5, -0.02, planbord); doos(0.04, 1.0, 0.04, donkerMetaal, 0.85, 0.5, -0.02, planbord);
doos(0.5, 0.03, 0.4, donkerMetaal, -0.85, 0.015, 0, planbord); doos(0.5, 0.03, 0.4, donkerMetaal, 0.85, 0.015, 0, planbord);
bordVlak.userData.klik = { soort: 'bord' };
function weekNummer(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const j = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - j) / 864e5 + 1) / 7); }
function tekenBord() {
  const { ctx, t } = bordCanvas, W = 1600, H = 1000;
  ctx.fillStyle = '#FBFBF8'; ctx.fillRect(0, 0, W, H);
  const maandag = new Date(); maandag.setDate(maandag.getDate() - ((maandag.getDay() + 6) % 7));
  ctx.fillStyle = '#1F2430'; ctx.font = '800 46px system-ui,sans-serif'; ctx.fillText('Planning week ' + weekNummer(maandag), 40, 66);
  ctx.font = '500 26px system-ui,sans-serif'; ctx.fillStyle = '#5B6475';
  const zo = new Date(maandag); zo.setDate(zo.getDate() + 6);
  ctx.fillText(maandag.getDate() + ' ' + maandag.toLocaleDateString('nl-NL', { month: 'short' }) + ' t/m ' + zo.getDate() + ' ' + zo.toLocaleDateString('nl-NL', { month: 'short' }), 40, 104);
  const w = wachtOpKoen().length; ctx.textAlign = 'right'; ctx.fillStyle = w ? '#C77714' : '#1F9D63'; ctx.font = '700 30px system-ui,sans-serif';
  ctx.fillText(w ? w + ' stuk' + (w === 1 ? '' : 'ken') + ' wacht' + (w === 1 ? '' : 'en') + ' op Koen' : 'Niets wacht op Koen', W - 40, 66); ctx.textAlign = 'left';
  const x0 = 250, kolB = (W - x0 - 30) / 7, y0 = 140, rijH = 56, vandaag = (new Date().getDay() + 6) % 7;
  ctx.fillStyle = '#FFF1C2'; ctx.fillRect(x0 + vandaag * kolB, y0 - 6, kolB, 46 + TEAM.length * rijH + 8);
  ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'].forEach((d, i) => { const dt = new Date(maandag); dt.setDate(dt.getDate() + i); ctx.fillStyle = i === vandaag ? '#1F3C88' : '#1F2430'; ctx.font = '700 28px system-ui,sans-serif'; ctx.fillText(d + ' ' + dt.getDate(), x0 + i * kolB + 14, y0 + 30); });
  TEAM.forEach((a, r) => {
    const y = y0 + 46 + r * rijH;
    ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(30, y + rijH - 2, W - 60, 2);
    ctx.fillStyle = a.kleur; ctx.beginPath(); ctx.arc(52, y + rijH / 2, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1F2430'; ctx.font = '700 27px system-ui,sans-serif'; ctx.fillText(a.naam, 76, y + rijH / 2 + 9);
    for (let i = 0; i < 7; i++) {
      const dag = (i + 1) % 7, tijden = a.runs.filter((rr) => rr[0].includes(dag)).map((rr) => uurTekst(rr[1]));
      if (!tijden.length) continue;
      ctx.fillStyle = a.kleur; ctx.font = '600 ' + (tijden.length > 2 ? 19 : 24) + 'px system-ui,sans-serif';
      ctx.fillText(tijden.length > 2 ? tijden.map((x) => x.slice(0, 2)).join(' · ') + ' u' : tijden.join('  '), x0 + i * kolB + 14, y + rijH / 2 + 8);
    }
  });
  // Ingeplande stukken (planDatum deze week)
  const yP = y0 + 46 + TEAM.length * rijH + 34;
  ctx.fillStyle = '#1F2430'; ctx.font = '800 30px system-ui,sans-serif'; ctx.fillText('Ingepland', 40, yP);
  const eind = new Date(maandag); eind.setDate(eind.getDate() + 7);
  const gepland = WERK.filter((x) => x.extra && x.extra.planDatum && !/afgewezen|bewust/.test(x.status)).filter((x) => { const d = new Date(x.extra.planDatum); return d >= new Date(maandag.toDateString()) && d < eind; })
    .sort((a, b) => a.extra.planDatum.localeCompare(b.extra.planDatum)).slice(0, 6);
  ctx.font = '500 25px system-ui,sans-serif';
  if (!gepland.length) { ctx.fillStyle = '#8B93A3'; ctx.fillText('Nog niets ingepland deze week.', 40, yP + 42); }
  gepland.forEach((x, i) => { const d = new Date(x.extra.planDatum); ctx.fillStyle = '#5B6475'; ctx.fillText(DAGEN[d.getDay()] + ' ' + d.getDate(), 40 + (i % 2) * 770, yP + 42 + Math.floor(i / 2) * 36); ctx.fillStyle = '#1F2430'; ctx.fillText((SOORTEN[x.soort] || x.soort) + ': ' + kort(x.titel, 34), 120 + (i % 2) * 770, yP + 42 + Math.floor(i / 2) * 36); });
  t.needsUpdate = true;
}

// ===== Teamscherm (tv) in het kantoor van Mees =====
const tvCanvas = canvasTex(1280, 720);
const tv = new THREE.Group(); tv.position.set(9.92, 1.85, -1.4); tv.rotation.y = -Math.PI / 2; scene.add(tv);
doos(2.3, 1.36, 0.06, mat(0x111318, { roughness: .3, metalness: .5 }), 0, 0, -0.03, tv);
const tvVlak = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.24), new THREE.MeshBasicMaterial({ map: tvCanvas.t, toneMapped: false })); tvVlak.position.z = 0.002; tv.add(tvVlak);
tvVlak.userData.klik = { soort: 'tv' };
function tekenTV() {
  const { ctx, t } = tvCanvas, W = 1280, H = 720;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16203A'); g.addColorStop(1, '#0E1526'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; ctx.font = '800 44px system-ui,sans-serif'; ctx.fillText('Teamresultaten', 48, 76);
  ctx.fillStyle = '#8E98AE'; ctx.font = '500 26px system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.fillText('Klik om te openen', W - 48, 74); ctx.textAlign = 'left';
  const w = wachtOpKoen().length;
  ctx.fillStyle = w ? '#FFC97A' : '#9FE3B8'; ctx.font = '800 150px system-ui,sans-serif'; ctx.fillText(String(w), 48, 250);
  ctx.fillStyle = '#C9D1E0'; ctx.font = '600 30px system-ui,sans-serif'; ctx.fillText(w === 1 ? 'stuk wacht op jou' : 'stukken wachten op jou', 48, 300);
  const soorten = [['kennisbank', '#3D9970', 'Kennisbank'], ['linkedin', '#0A66C2', 'LinkedIn'], ['instagram', '#E1306C', 'Instagram'], ['seo', '#16A085', 'SEO'], ['prospects', '#2E86DE', 'Prospects'], ['partner', '#8E44AD', 'Partners']];
  const actief = WERK.filter((x) => /idee|uitvoering|review|terug|klaar voor/.test(x.status));
  soorten.forEach(([s, k, l], i) => { const n = actief.filter((x) => x.soort === s).length, h = Math.min(170, 14 + n * 34), x = 420 + i * 136; ctx.fillStyle = k; ctx.globalAlpha = n ? 1 : .3; rondeRect(ctx, x, 300 - h, 80, h, 10); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = '#C9D1E0'; ctx.font = '600 20px system-ui,sans-serif'; ctx.fillText(l, x, 330); ctx.fillStyle = '#fff'; ctx.font = '700 26px system-ui,sans-serif'; ctx.fillText(String(n), x + 30, 290 - h); });
  const laatste = WERK.slice().sort((a, b) => Date.parse(b.gewijzigd) - Date.parse(a.gewijzigd)).slice(0, 5);
  laatste.forEach((x, i) => {
    const y = 400 + i * 60; ctx.fillStyle = 'rgba(255,255,255,.05)'; rondeRect(ctx, 40, y - 38, W - 80, 52, 12); ctx.fill();
    ctx.fillStyle = x.status === 'klaar voor Koen' ? '#E0912B' : /goedgekeurd|geplaatst/.test(x.status) ? '#1F9D63' : /review/.test(x.status) ? '#6C5CE7' : '#2F5FCF';
    rondeRect(ctx, 56, y - 28, 190, 34, 17); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 19px system-ui,sans-serif'; ctx.fillText(x.status, 70, y - 5);
    ctx.fillStyle = '#E6EAF2'; ctx.font = '600 26px system-ui,sans-serif'; ctx.fillText(kort(x.titel, 56), 266, y - 3);
  });
  t.needsUpdate = true;
}

// ===== De agents =====
const HUID_MAT = {}, AG = {}, LIJST = [], KLIKBAAR = [];
function capsule(r, l, m) { const g = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 12), m); g.castShadow = true; return g; }
function persoon(a) {
  const shirt = mat(a.kleur, { roughness: 0.85 }), broek = mat(0x2B3040, { roughness: 0.9 }), huid = mat(a.huid, { roughness: 0.6 }), haar = mat(a.haar, { roughness: 0.8 }), schoen = mat(0x15181F, { roughness: .5 });
  const root = new THREE.Group(), heup = new THREE.Group(); root.add(heup);
  const benen = [-0.1, 0.1].map((x) => { const p = new THREE.Group(); p.position.set(x, 0, 0); const b = capsule(0.075, 0.68, broek); b.position.y = -0.42; p.add(b); const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.24), schoen); s.position.set(0, -0.86, 0.05); s.castShadow = true; p.add(s); heup.add(p); return p; });
  const romp = capsule(0.18, 0.36, shirt); romp.position.y = 0.34; romp.scale.set(1, 1, 0.72); heup.add(romp);
  const kraag = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 12), huid); kraag.position.y = 0.66; heup.add(kraag);
  const hoofd = new THREE.Group(); hoofd.position.y = 0.82; heup.add(hoofd);
  const kop = new THREE.Mesh(new THREE.SphereGeometry(0.125, 24, 18), huid); kop.scale.set(0.92, 1.05, 0.98); kop.castShadow = true; hoofd.add(kop);
  const haarDeel = new THREE.Mesh(new THREE.SphereGeometry(0.133, 24, 14, 0, Math.PI * 2, 0, Math.PI * (a.stijl === 'kuif' ? 0.48 : 0.56)), haar); haarDeel.rotation.x = -0.25; haarDeel.position.set(0, 0.01, -0.01); haarDeel.castShadow = true; hoofd.add(haarDeel);
  if (a.stijl === 'lang') { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.28, 20, 1, true, Math.PI * 0.75, Math.PI * 1.5), mat(a.haar, { side: THREE.DoubleSide })); l.position.set(0, -0.08, -0.01); hoofd.add(l); }
  if (a.stijl === 'knot') { const k = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), haar); k.position.set(0, 0.11, -0.1); hoofd.add(k); }
  [-0.045, 0.045].forEach((x) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), mat(0x1F2430)); o.position.set(x, 0.01, 0.115); hoofd.add(o);
    const wb = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.008, 0.008), haar); wb.position.set(x, 0.042, 0.112); wb.rotation.z = x < 0 ? 0.12 : -0.12; hoofd.add(wb);
    const oor = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), huid); oor.scale.set(0.5, 1, 0.8); oor.position.set(x < 0 ? -0.116 : 0.116, 0, 0); hoofd.add(oor);
  });
  const mond = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 12, Math.PI), mat(0x9C4A4A)); mond.position.set(0, -0.045, 0.113); mond.rotation.z = Math.PI; hoofd.add(mond);
  const neus = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), huid); neus.position.set(0, -0.012, 0.125); hoofd.add(neus);
  const armen = [-0.25, 0.25].map((x) => { const p = new THREE.Group(); p.position.set(x, 0.56, 0); const b = capsule(0.055, 0.42, shirt); b.position.y = -0.24; p.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), huid); h.position.y = -0.5; p.add(h); heup.add(p); return p; });
  root.traverse((o) => { if (o.isMesh) o.userData.klik = { soort: 'agent', id: a.id }; });
  return { root, heup, benen, armen, hoofd };
}
function spriteTekst() { const c = canvasTex(512, 160); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: c.t, transparent: true, depthTest: false })); s.renderOrder = 10; s.scale.set(0.9, 0.28, 1); return { s, ...c }; }
function tekenLabel(A) {
  const { ctx, t } = A.label, st = A.st || { s: 'rust', kort: '' };
  ctx.clearRect(0, 0, 512, 160);
  ctx.font = '700 44px system-ui,sans-serif'; const naamB = ctx.measureText(A.a.naam).width;
  ctx.font = '700 34px system-ui,sans-serif'; const stB = ctx.measureText(st.kort).width;
  const tot = naamB + stB + 90, x = (512 - tot) / 2;
  ctx.fillStyle = 'rgba(17,21,31,.78)'; rondeRect(ctx, x, 40, tot, 76, 38); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 44px system-ui,sans-serif'; ctx.fillText(A.a.naam, x + 26, 93);
  ctx.fillStyle = KLEUR[st.s]; rondeRect(ctx, x + naamB + 40, 52, stB + 26, 52, 26); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 34px system-ui,sans-serif'; ctx.fillText(st.kort, x + naamB + 53, 90);
  t.needsUpdate = true;
}
function tekenZeg(A, tekst) {
  const { ctx, t } = A.zeg; ctx.clearRect(0, 0, 512, 160);
  ctx.font = '600 34px system-ui,sans-serif';
  const regelsTxt = []; let r = ''; tekst.split(' ').forEach((w) => { const tt = r ? r + ' ' + w : w; if (ctx.measureText(tt).width > 430 && r) { regelsTxt.push(r); r = w; } else r = tt; }); regelsTxt.push(r);
  const rr = regelsTxt.slice(0, 2), b = Math.max(...rr.map((x) => ctx.measureText(x).width)) + 44, h = rr.length * 42 + 30, x = (512 - b) / 2, y = 130 - h;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#D5DAE3'; ctx.lineWidth = 3; rondeRect(ctx, x, y, b, h, 22); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(246, y + h); ctx.lineTo(256, y + h + 18); ctx.lineTo(266, y + h); ctx.fill();
  ctx.fillStyle = '#1F2430'; rr.forEach((x2, i) => { ctx.textAlign = 'center'; ctx.fillText(x2, 256, y + 46 + i * 42); }); ctx.textAlign = 'left';
  t.needsUpdate = true;
}
function laptop(ouder) {
  const g = new THREE.Group(); ouder.add(g);
  const behuizing = mat(0xC9CED8, { metalness: 0.7, roughness: 0.3 });
  doos(0.36, 0.018, 0.25, behuizing, 0, 0.009, 0, g);
  const scharnier = new THREE.Group(); scharnier.position.set(0, 0.018, -0.12); g.add(scharnier);
  const deksel = doos(0.36, 0.235, 0.012, behuizing, 0, 0.1175, 0, scharnier);
  const sc = canvasTex(640, 400);
  const scherm = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.212), new THREE.MeshBasicMaterial({ map: sc.t, toneMapped: false }));
  scherm.position.set(0, 0.1175, 0.0065); scharnier.add(scherm);
  scharnier.rotation.x = -0.3;
  return { g, scharnier, scherm, sc, deksel };
}
TEAM.forEach((a) => {
  const zitRy = Math.PI; // gezicht naar het raam (-z)
  bureauMeubel(a.dx, a.dz);
  const st = stoel(a.dx, a.dz + 0.62); st.rotation.y = 0;
  const lp = laptop(new THREE.Group()); lp.g.parent.position.set(a.dx - 0.05, 0.76, a.dz + 0.08); scene.add(lp.g.parent); lp.g.rotation.y = 0;
  // mok en papieren
  cil(0.04, 0.035, 0.1, wit, a.dx + 0.42, 0.81, a.dz + 0.1);
  doos(0.21, 0.01, 0.3, mat(0xffffff), a.dx - 0.48, 0.765, a.dz + 0.05).rotation.y = 0.2;
  const p = persoon(a); scene.add(p.root);
  const label = spriteTekst(), zeg = spriteTekst(); zeg.s.visible = false; scene.add(label.s); scene.add(zeg.s);
  const A = { a, p, lp, label, zeg, x: a.dx, z: a.dz + 0.62, ry: zitRy, pose: 'zit', plek: 'bureau', q: [], stap: null, er: true, lock: false, met: null, loopt: false, typt: false, zegTot: 0, fase: Math.random() * 10, schermTot: 0, st: null };
  lp.scherm.userData.klik = { soort: 'scherm', id: a.id };
  AG[a.id] = A; LIJST.push(A);
  KLIKBAAR.push(lp.scherm); p.root.traverse((o) => { if (o.isMesh) KLIKBAAR.push(o); });
});
KLIKBAAR.push(bordVlak, tvVlak);

// ===== Wat er op de laptops staat =====
function tekenScherm(A) {
  const { ctx, t } = A.lp.sc, W = 640, H = 400, a = A.a, st = A.st || { s: 'rust' };
  if (!A.er) { ctx.fillStyle = '#05070C'; ctx.fillRect(0, 0, W, H); t.needsUpdate = true; return; }
  if (st.s === 'rust' && A.pose !== 'zit') { // vergrendeld
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1F3C88'); g.addColorStop(1, '#0E1526'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '200 86px system-ui,sans-serif'; ctx.fillText(uurTekst(T), W / 2, 200); ctx.font = '500 24px system-ui,sans-serif'; ctx.fillText(a.naam + ' is even weg', W / 2, 250); ctx.textAlign = 'left'; t.needsUpdate = true; return;
  }
  ctx.fillStyle = '#F6F7FA'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = a.kleur; ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = '#fff'; ctx.font = '700 20px system-ui,sans-serif'; ctx.fillText(a.naam + ' · ' + a.rol, 18, 29);
  ctx.textAlign = 'right'; ctx.font = '600 18px system-ui,sans-serif'; ctx.fillText(uurTekst(T), W - 16, 28); ctx.textAlign = 'left';
  if (st.s === 'bezig') {
    const item = st.item || WERK.filter((w) => w.door === a.id).slice(-1)[0];
    const titel = item ? item.titel : st.nu, tekst = (item && item.inhoud ? item.inhoud.replace(/[#*]/g, '') : a.wat + ' ' + st.nu).slice(0, 700);
    const n = Math.floor(((KLOK + A.fase) * 22) % (tekst.length + 60));
    ctx.fillStyle = '#5B6475'; ctx.font = '600 15px system-ui,sans-serif'; ctx.fillText('BEZIG MET', 22, 76);
    ctx.fillStyle = '#111827'; ctx.font = '800 24px system-ui,sans-serif'; regels(ctx, titel, 22, 106, W - 44, 30, 2);
    ctx.fillStyle = '#374151'; ctx.font = '400 18px system-ui,sans-serif';
    const r = regels(ctx, tekst.slice(0, Math.min(n, tekst.length)), 22, 178, W - 44, 25, 8);
    if (Math.floor(KLOK * 2) % 2) { ctx.fillStyle = a.kleur; ctx.fillRect(22 + (r ? 0 : 0), 178 + Math.max(0, r - 1) * 25 + 6, 3, 20); }
  } else if (st.s === 'stapel' || st.s === 'wacht') {
    const lijst = st.s === 'wacht' ? wachtOpKoen() : wachrij(a);
    ctx.fillStyle = '#5B6475'; ctx.font = '600 15px system-ui,sans-serif'; ctx.fillText(st.s === 'wacht' ? 'KLAAR VOOR KOEN' : 'OP DE STAPEL', 22, 76);
    lijst.slice(0, 6).forEach((w, i) => { ctx.fillStyle = '#fff'; rondeRect(ctx, 18, 92 + i * 50, W - 36, 42, 8); ctx.fill(); ctx.fillStyle = KLEUR[st.s]; ctx.fillRect(18, 92 + i * 50, 5, 42); ctx.fillStyle = '#111827'; ctx.font = '600 18px system-ui,sans-serif'; ctx.fillText(kort(w.titel, 52), 34, 119 + i * 50); });
  } else if (st.s === 'klaar') {
    ctx.fillStyle = '#1F9D63'; ctx.font = '800 64px system-ui,sans-serif'; ctx.fillText('✓', 22, 140);
    ctx.fillStyle = '#111827'; ctx.font = '800 28px system-ui,sans-serif'; ctx.fillText('Klaar', 90, 130);
    ctx.fillStyle = '#374151'; ctx.font = '400 20px system-ui,sans-serif'; regels(ctx, st.nu, 22, 190, W - 44, 28, 6);
  } else {
    const g = ctx.createLinearGradient(0, 44, 0, H); g.addColorStop(0, '#EEF2FA'); g.addColorStop(1, '#DCE4F2'); ctx.fillStyle = g; ctx.fillRect(0, 44, W, H - 44);
    ctx.fillStyle = '#1F3C88'; ctx.font = '800 60px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('A&E', W / 2, 200);
    ctx.fillStyle = '#5B6475'; ctx.font = '500 22px system-ui,sans-serif'; ctx.fillText(st.nu || '', W / 2, 250); ctx.textAlign = 'left';
  }
  t.needsUpdate = true;
}

// ===== Kantoorleven: routes, lopen, praten =====
const GANG = 1.8, PAD = -1.5, BANEN = [-8.7, -2.6, 5.4], DEUR = [{ x: -9.4, z: GANG }, { x: -9.4, z: 4.8 }, { x: -10.9, z: 4.8 }];
const zone = (p) => (p.x > 6.4 && p.z < 1.8 ? 'kantoor' : p.z < -1 ? 'achter' : 'voor');
const baan = (x) => BANEN.reduce((b, l) => (Math.abs(l - x) < Math.abs(b - x) ? l : b), BANEN[0]);
function naarGang(p) { const z = zone(p); if (z === 'achter') { const L = baan(p.x); return [{ x: p.x, z: PAD }, { x: L, z: PAD }, { x: L, z: GANG }]; } if (z === 'kantoor') return [{ x: 7.0, z: p.z }, { x: 7.0, z: 1.2 }, { x: 5.8, z: 1.2 }, { x: 5.8, z: GANG }]; return [{ x: p.x, z: GANG }]; }
function route(a, b) {
  const za = zone(a), zb = zone(b);
  if (za === zb && za === 'achter') return [{ x: a.x, z: PAD }, { x: b.x, z: PAD }, b];
  if (za === zb && za === 'kantoor') return [{ x: 7.0, z: a.z }, { x: 7.0, z: b.z }, b];
  if (za === zb && za === 'voor') return [{ x: a.x, z: GANG }, { x: b.x, z: GANG }, b];
  return naarGang(a).concat(naarGang(b).reverse(), [b]);
}
const zijPunt = (A) => ({ x: A.a.dx + 0.95, z: A.a.dz + 0.62 });
const zitPunt = (A) => ({ x: A.a.dx, z: A.a.dz + 0.62 });
const bezoekPunt = (B) => ({ x: B.a.dx - 0.95, z: B.a.dz + 0.55 });
function zetPose(A, pose, x, z, plek) { A.pose = pose; A.x = x; A.z = z; A.plek = plek || (pose === 'zit' ? 'bureau' : ''); if (pose !== 'sta') { A.loopt = false; A.ry = Math.PI; } }
function zeg(W, tekst, d) { W.zegTot = KLOK + d; tekenZeg(W, tekst); }
const doe = (f) => ({ t: 'doe', f }), wacht = (d) => ({ t: 'wacht', d }), loop = (doel) => ({ t: 'loop', doel }), praat = (wie, tekst, d) => ({ t: 'zeg', wie, tekst, d: d || 3 });
function los(A) { return [doe(() => { if (A.pose === 'zit' && A.plek === 'bureau') { const z = zijPunt(A); zetPose(A, 'sta', z.x, z.z); } else if (A.pose === 'zit') zetPose(A, 'sta', A.x, A.plek === 'bank' ? 3.9 : A.z); A.typt = false; })]; }
const terug = (A) => [loop(() => zijPunt(A)), doe(() => { const z = zitPunt(A); zetPose(A, 'zit', z.x, z.z, 'bureau'); })];
const uitstapje = (A, doel, binnen) => los(A).concat([loop(doel)], binnen, terug(A));
const zitWerk = (A, d, typen) => [doe(() => { A.typt = typen; }), wacht(d)];
function koffie(A) {
  return uitstapje(A, { x: -8.9, z: 1.2 + Math.random() * 1.6 }, [doe(() => {
    A.ry = -Math.PI / 2; A.plek = 'koffie';
    const ander = LIJST.find((B) => B !== A && B.plek === 'koffie' && B.zegTot < KLOK);
    if (ander) A.q.unshift(praat(A, kies1(['Ook koffie?', 'Lekker bakkie, hè?', 'Nog zin in vrijdag?'])), praat(ander, kies1(['Altijd ☕', 'Dubbele espresso', 'Zeker weten!'])));
    else A.q.unshift(praat(A, '☕', 2));
  }), wacht(kans(2, 5)), doe(() => { A.plek = ''; })]);
}
function bankHang(A) {
  const x = LIJST.some((B) => B.plek === 'bank' && Math.abs(B.x + 8.0) < .3) ? -7.0 : -8.0;
  return los(A).concat([loop({ x, z: 3.9 }), doe(() => { zetPose(A, 'zit', x, 4.62, 'bank'); }), wacht(kans(8, 16)),
    doe(() => { if (Math.random() < .5) zeg(A, kies1(['📱', 'Even een mailtje…', 'Mooi idee voor een post!']), 2.5); }), wacht(3)], terug(A));
}
function raam(A) { const x = A.a.dx > 0 ? 5.4 : -8.6; return uitstapje(A, { x, z: -5.0 }, [doe(() => { A.ry = Math.PI; zeg(A, T > 7 && T < 17 ? kies1(['Wat een uitzicht', 'Kijk, een watertaxi!', 'Drukte op de brug']) : 'Mooi, die lichtjes', 3); }), wacht(kans(4, 7))]); }
function naarBord(A) { return uitstapje(A, { x: -1.6, z: -1.65 }, [doe(() => { A.ry = Math.PI; zeg(A, A.a.id === 'manager' ? 'Planning bijwerken ✏️' : 'Even kijken wat er gepland staat', 3); }), wacht(4)]); }
function bezoek(A, B, regelsTxt) {
  if (!B || B === A || !B.er || B.lock || B.pose !== 'zit' || B.plek !== 'bureau' || B.zegTot > KLOK) return null;
  return los(A).concat([doe(() => { B.lock = true; A.met = B; }), loop(() => bezoekPunt(B)), doe(() => { A.ry = Math.atan2(B.x - A.x, B.z - A.z); })],
    regelsTxt.map((r, i) => praat(i % 2 ? B : A, r)), [doe(() => { B.lock = false; A.met = null; })], terug(A));
}
const werkVan = (afd, soorten, re) => WERK.filter((w) => (!afd || w.afd === afd) && (!soorten || soorten.includes(w.soort)) && re.test(w.status)).slice(-1)[0];
const PIJP = {
  bedenker: [['schrijver', 'social'], (B) => { const w = werkVan('Marketing', B.a.id === 'social' ? ['linkedin', 'instagram'] : ['kennisbank', 'webtekst'], /idee|uitvoering/); return ['Nieuw voor jou op de planning', 'Top, wat is het?', w ? kort(w.titel) : 'Btw-checklist, veel zoekvolume']; }],
  schrijver: [['mcontrole'], () => { const w = werkVan('Marketing', ['kennisbank', 'webtekst'], /review|uitvoering/); return [w ? 'Concept af: ' + kort(w.titel, 26) : 'Concept is af, check je hem?', 'Ik loop de bedragen na', 'Bronnen staan erbij 👍']; }],
  social: [['mcontrole'], () => { const w = werkVan('Marketing', ['linkedin', 'instagram'], /review|uitvoering/); return [w ? 'Post klaar: ' + kort(w.titel, 26) : 'Nieuwe post staat klaar', 'Ik kijk naar toon en hashtags', 'Beeldidee staat erbij']; }],
  seo: [['schrijver', 'bedenker'], () => { const w = werkVan('Marketing', ['seo', 'ads'], /./); return ['Ik zie een zoekwoordkans', 'Welk zoekwoord?', w ? kort(w.titel) : 'Btw-aangifte zzp, veel volume']; }],
  mcontrole: [['manager'], () => ['Dit is goedgekeurd', 'Mooi, het staat klaar voor Koen', 'Top!']],
  sales: [['scontrole'], () => { const w = werkVan('Sales', ['prospects', 'opvolging'], /./); return [w ? kort(w.titel) : '18 profielen staan klaar', 'Ik check of ze echt passen', 'Geen bv’s erbij, beloofd']; }],
  partners: [['scontrole', 'manager'], () => { const w = werkVan('Sales', ['partner'], /./); return ['Interessante partner gevonden', 'Wie dan?', w ? kort(w.titel) : 'Een bank met zzp-rekening']; }],
  scontrole: [['manager'], () => ['De sales-lijst is klaar', 'Ik meld het bij Koen', '👍']],
  manager: [['bedenker', 'sales'], () => ['Hoe staat het weekdoel ervoor?', 'Goed, er ligt genoeg klaar', 'Top, ga zo door!']]
};
const KLETS = [['Hoe gaat het?', 'Druk, maar leuk!'], ['Zag je de Maas vanochtend?', 'Prachtig!'], ['Koffie straks?', 'Goed plan ☕'], ['Nog plannen dit weekend?', 'Fietsen langs de Kop van Zuid'], ['Mooi werk gisteren', 'Dank je!']];
function overdracht(A) {
  const v = /controle/.test(A.a.id) && WERK.filter((w) => w.status === 'klaar voor Koen' && w.afd === A.a.afd).slice(-1)[0];
  if (v && Math.random() < .35) return bezoek(A, AG.manager, ['Klaar voor Koen: ' + kort(v.titel, 24), 'Ik zet het op het scherm', 'Dank je!']);
  const p = PIJP[A.a.id]; if (!p) return null; const B = AG[kies1(p[0])]; return bezoek(A, B, p[1](B));
}
function kletsen(A) { const anderen = LIJST.filter((B) => B !== A && B.er && !B.lock && B.pose === 'zit' && B.plek === 'bureau'); return anderen.length ? bezoek(A, kies1(anderen), kies1(KLETS)) : null; }
const aanwezig = (A) => { const s = A.st && A.st.s; return DEMO || s === 'bezig' || (T >= 7.5 && T < 19); };
function vertrek(A) { return los(A).concat([loop(DEUR[0]), loop(DEUR[1]), loop(DEUR[2]), doe(() => { A.er = false; A.gaat = false; A.plek = ''; })]); }
function aankomst(A) { return [doe(() => { A.er = true; zetPose(A, 'sta', DEUR[2].x, DEUR[2].z); }), loop(DEUR[1]), loop(DEUR[0])].concat(terug(A)); }
function kies(A) {
  const moet = aanwezig(A);
  if (!A.er) { A.q = moet ? aankomst(A) : [wacht(2)]; return; }
  if (!moet) { A.gaat = true; A.q = vertrek(A); return; }
  if (A.lock) { A.typt = false; A.q = [wacht(0.5)]; return; }
  if (A.pose !== 'zit' || A.plek !== 'bureau') { A.q = los(A).concat(terug(A)); return; }
  const bezig = A.st && A.st.s === 'bezig', r = Math.random();
  if (bezig) {
    if (r < .55) A.q = zitWerk(A, kans(10, 20), true);
    else if (r < .8) A.q = overdracht(A) || zitWerk(A, 8, true);
    else if (r < .9) A.q = koffie(A);
    else A.q = A.a.id === 'manager' ? naarBord(A) : raam(A);
  } else {
    if (r < .42) A.q = zitWerk(A, kans(12, 24), false);
    else if (r < .56) A.q = koffie(A);
    else if (r < .66) A.q = bankHang(A);
    else if (r < .75) A.q = raam(A);
    else if (r < .92) A.q = kletsen(A) || zitWerk(A, 8, false);
    else A.q = naarBord(A);
  }
}
function werk(A, dt) {
  const moet = aanwezig(A);
  if (A.er && !moet && !A.gaat && !A.lock && !A.met) { A.stap = null; A.gaat = true; A.q = vertrek(A); }
  if (!A.er && moet && (!A.stap || A.stap.t === 'wacht')) { A.stap = null; A.q = []; }
  if (!A.stap) {
    if (!A.q.length) kies(A);
    A.stap = A.q.shift(); if (!A.stap) return;
    A.stap.tijd = 0;
    if (A.stap.t === 'doe') { A.stap.f(); A.stap = null; return; }
    if (A.stap.t === 'zeg') zeg(A.stap.wie, A.stap.tekst, A.stap.d);
    if (A.stap.t === 'loop') { const d = typeof A.stap.doel === 'function' ? A.stap.doel() : A.stap.doel; A.stap.pad = route(A, d); } else A.loopt = false;
  }
  const s = A.stap;
  if (s.t === 'loop') {
    const doel = s.pad[0];
    if (!doel) { A.loopt = false; A.stap = null; return; }
    const dx = doel.x - A.x, dz = doel.z - A.z, afst = Math.hypot(dx, dz), v = 1.35 * dt;
    A.loopt = true;
    if (afst > 0.01) { const want = Math.atan2(dx, dz); let d = want - A.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); A.ry += d * Math.min(1, dt * 10); }
    if (afst <= v) { A.x = doel.x; A.z = doel.z; s.pad.shift(); } else { A.x += dx / afst * v; A.z += dz / afst * v; }
  } else { s.tijd += dt; if (s.tijd >= s.d) A.stap = null; }
}
function tekenAgent(A, dt) {
  const p = A.p, t = KLOK * 7 + A.fase;
  p.root.visible = A.er && !(dichtbij === A && A.pose === 'zit' && camera.position.distanceTo(controls.target) < 1.2);
  A.label.s.visible = A.er; A.zeg.s.visible = A.er && A.zegTot > KLOK;
  p.root.position.set(A.x, 0, A.z); p.root.rotation.y = A.ry;
  if (A.pose === 'sta') {
    p.heup.position.y = 0.95 + (A.loopt ? Math.abs(Math.sin(t)) * 0.03 : 0);
    const sw = A.loopt ? Math.sin(t) * 0.55 : 0;
    p.benen[0].rotation.x = sw; p.benen[1].rotation.x = -sw;
    p.armen[0].rotation.x = -sw * 0.8; p.armen[1].rotation.x = sw * 0.8; p.armen[0].rotation.z = 0.08; p.armen[1].rotation.z = -0.08;
    p.heup.rotation.x = 0; p.hoofd.rotation.x = 0;
  } else {
    p.heup.position.y = A.plek === 'bank' ? 0.48 : 0.55;
    p.benen[0].rotation.x = p.benen[1].rotation.x = -1.45;
    const typ = A.typt && A.plek === 'bureau';
    p.armen[0].rotation.x = typ ? -1.05 + Math.sin(t * 2.3) * 0.07 : -0.55; p.armen[1].rotation.x = typ ? -1.05 + Math.cos(t * 2.1) * 0.07 : -0.55;
    p.armen[0].rotation.z = 0.12; p.armen[1].rotation.z = -0.12;
    p.heup.rotation.x = typ ? -0.06 : 0.02; p.hoofd.rotation.x = typ ? 0.06 + Math.sin(t * 0.4) * 0.04 : 0.25;
  }
  const hoog = A.pose === 'sta' ? 2.05 : A.plek === 'bank' ? 1.55 : 1.62;
  const afst = camera.position.distanceTo(A.label.s.position), sc = klem(afst * 0.075, 0.55, 1.9);
  A.label.s.scale.set(sc, sc * 0.31, 1); A.zeg.s.scale.set(sc * 1.1, sc * 0.34, 1);
  A.label.s.position.set(A.x, hoog, A.z); A.zeg.s.position.set(A.x, hoog + sc * 0.36, A.z);
  // laptopdeksel open of dicht
  const open = A.er || (A.st && A.st.s === 'bezig');
  A.lp.scharnier.rotation.x += ((open ? -0.3 : -Math.PI / 2 + 0.02) - A.lp.scharnier.rotation.x) * Math.min(1, dt * 3);
  if (KLOK > A.schermTot) { const ver = camera.position.distanceTo(A.label.s.position); tekenScherm(A); A.schermTot = KLOK + (A.st && A.st.s === 'bezig' && A.er ? (ver < 3 ? 0.1 : ver < 8 ? 0.5 : 1.5) : 3); }
}

// ===== Licht en tijd =====
function zetTijd(t) {
  T = (t + 24) % 24;
  const z = zonStand(T), e = z.e, dag = klem((e + 6) / 16, 0, 1), nacht = 1 - dag;
  const [top, hor] = lucht(e);
  luchtMat.uniforms.top.value.copy(top); luchtMat.uniforms.hor.value.copy(hor);
  luchtMat.uniforms.zon.value.copy(z.dir); luchtMat.uniforms.zonSterk.value = klem((e + 2) / 4, 0, 1);
  luchtMat.uniforms.zonKleur.value.setRGB(1, 0.75 + 0.2 * klem(e / 20, 0, 1), 0.5 + 0.4 * klem(e / 20, 0, 1));
  scene.fog.color.copy(hor);
  sterMat.opacity = klem((-e - 4) / 8, 0, 1);
  maan.position.copy(z.dir.clone().multiplyScalar(-8000)); maan.position.y = Math.max(900, maan.position.y); maan.material.opacity = klem((-e - 2) / 6, 0, 1);
  zonLicht.position.copy(z.dir.clone().multiplyScalar(60)).add(new THREE.Vector3(0, 0, -1));
  zonLicht.intensity = 3.2 * klem((e + 1) / 10, 0, 1);
  zonLicht.color.setRGB(1, 0.78 + 0.22 * klem(e / 25, 0, 1), 0.6 + 0.4 * klem(e / 25, 0, 1));
  hemi.intensity = 0.12 + 0.75 * dag; hemi.color.copy(top).lerp(new THREE.Color(0xffffff), 0.4);
  scene.environmentIntensity = 0.2 + 0.6 * dag;
  const ramen = 1.05 * klem((nacht - 0.2) * 1.7, 0, 1);
  STAD_EMISSIEF.forEach((m) => { m.emissiveIntensity = ramen; });
  landMat.color.setScalar(0.45 + 0.55 * dag);
  waterMat.color.setRGB(0.04 + 0.08 * dag, 0.08 + 0.14 * dag, 0.12 + 0.18 * dag);
  water.material.uniforms.sunDirection.value.copy(z.dir); water.material.uniforms.sunColor.value.setRGB(1, 0.85, 0.65).multiplyScalar(klem((e + 2) / 8, 0, 1));
  brugLichten.visible = nacht > 0.4;
  stadLicht.opacity = klem((nacht - 0.3) * 1.6, 0, 1);
  BOTEN.forEach((b) => { b.licht.visible = nacht > 0.35; });
  AUTOS.visible = true;
  WOLKEN.forEach((w) => { w.material.opacity = 0.25 + 0.6 * dag; w.material.color.copy(hor).lerp(new THREE.Color(0xffffff), 0.3 + 0.6 * dag); });
  werkLuchtBij();
  const binnenLicht = klem(0.25 + nacht * 1.0, 0, 1.2);
  LAMPEN.forEach((l) => { l.intensity = 2.5 + 10 * nacht; });
  paneelMat.emissiveIntensity = 0.25 + binnenLicht * 1.6;
  renderer.toneMappingExposure = 0.95 + 0.25 * nacht;
  $('kt3-uur').textContent = uurTekst(T);
  const fase = e > 6 ? 'Overdag' : e > -1 ? (T < NOON ? 'Zonsopkomst' : 'Zonsondergang') : e > -8 ? 'Schemering' : 'Nacht';
  $('kt3-fase').textContent = fase + ' · zon op ' + uurTekst(ZONOP) + ', onder ' + uurTekst(ZONONDER);
  $('kt3-tijd').value = T.toFixed(2);
  statusAlles();
}
function statusAlles() {
  let bezig = 0;
  LIJST.forEach((A) => { const st = status(A.a, T), oud = A.st && A.st.s + A.st.kort; A.st = st; if (st.s === 'bezig') bezig++; if (oud !== st.s + st.kort) { tekenLabel(A); A.schermTot = 0; } });
  $('kt3-sub').textContent = bezig ? bezig + ' aan het werk' : 'niemand aan het werk';
  const open = wachtOpKoen().length + ongelezen().length; $('kt3-mees-knop').textContent = open ? 'Mees · ' + open + ' open' : 'Mees';
  tekenLijsten();
}

// ===== Camera-vluchten en klikken =====
let vlucht = null;
function vlieg(pos, doel, duur = 1.1) { vlucht = { p0: camera.position.clone(), d0: controls.target.clone(), p1: pos.clone(), d1: doel.clone(), start: performance.now(), duur }; }
function naarOverzicht() { if (lopen) stopLopen(); dichtbij = null; vlieg(OVERZICHT.pos, OVERZICHT.doel); verbergKaart(); }
let dichtbij = null; // agent die we over de schouder bekijken: zijn hoofd mag het scherm niet bedekken
function naarScherm(A) { if (lopen) stopLopen(); const w = new THREE.Vector3(); A.lp.scherm.getWorldPosition(w); dichtbij = A; vlieg(new THREE.Vector3(w.x - 0.05, w.y + 0.22, w.z + 0.5), w, 1.3); }
function naarAgent(A) { dichtbij = null; vlieg(new THREE.Vector3(A.x + 1.6, 2.3, A.z + 2.6), new THREE.Vector3(A.x, 1.0, A.z - 0.2)); }
function naarBordView() { if (lopen) stopLopen(); vlieg(new THREE.Vector3(-1.6, 1.6, 0.55), new THREE.Vector3(-1.6, 1.55, -2.45)); }
function naarTV() { if (lopen) stopLopen(); vlieg(new THREE.Vector3(7.0, 1.9, -1.4), new THREE.Vector3(9.9, 1.85, -1.4)); }
const ray = new THREE.Raycaster(), muis = new THREE.Vector2();
let neer = null;
canvas.addEventListener('pointerdown', (e) => { neer = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', (e) => {
  if (!neer || Math.hypot(e.clientX - neer.x, e.clientY - neer.y) > 6 || performance.now() - neer.t > 600) return;
  const r = canvas.getBoundingClientRect(); muis.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(muis, camera);
  const hit = ray.intersectObjects(KLIKBAAR, false).find((h) => h.object.userData.klik && (h.object.userData.klik.soort !== 'agent' || AG[h.object.userData.klik.id].er));
  if (!hit) { if (lopen) { const v2 = ray.intersectObject(vloer, false)[0]; if (v2) lopenKlik(null, v2.point); } return; }
  const k = hit.object.userData.klik;
  if (lopen) return lopenKlik(k);
  if (k.soort === 'tv') { naarTV(); setTimeout(() => openScherm(), 900); }
  else if (k.soort === 'bord') naarBordView();
  else if (k.soort === 'scherm') { naarScherm(AG[k.id]); toonKaart(AG[k.id]); }
  else if (k.soort === 'agent') { const A = AG[k.id]; if (A.a.id === 'manager') toonMees(); else { naarAgent(A); toonKaart(A); } }
});
canvas.addEventListener('dblclick', (e) => e.preventDefault());
const tip = $('kt3-tip'); let hoverTot = 0;
function tipTekst(k) {
  if (!k) return '';
  if (k.soort === 'tv') return 'Teamscherm openen';
  if (k.soort === 'bord') return 'Planbord bekijken';
  const A = AG[k.id]; if (!A) return '';
  if (k.soort === 'scherm') return 'Meekijken op de laptop van ' + A.a.naam;
  return A.a.id === 'manager' ? 'Mees · ' + ((A.st && A.st.lang) || 'manager') : A.a.naam + ' · ' + ((A.st && A.st.lang) || A.a.rol);
}
canvas.addEventListener('pointermove', (e) => {
  if (e.buttons || performance.now() < hoverTot) return; hoverTot = performance.now() + 80;
  const r = canvas.getBoundingClientRect(); muis.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(muis, camera);
  const hit = ray.intersectObjects(KLIKBAAR, false).find((h) => h.object.userData.klik && (h.object.userData.klik.soort !== 'agent' || AG[h.object.userData.klik.id].er));
  const t = hit ? tipTekst(hit.object.userData.klik) : '';
  canvas.style.cursor = t ? 'pointer' : '';
  tip.hidden = !t; if (t) { tip.textContent = t; tip.style.left = (e.clientX - r.left + 14) + 'px'; tip.style.top = (e.clientY - r.top + 14) + 'px'; }
});
canvas.addEventListener('pointerleave', () => { tip.hidden = true; });

// ===== Kaart van een agent =====
const kaart = $('kt3-kaart');
function toonKaart(A) {
  const st = A.st || {};
  kaart.innerHTML = '<div class="k3k-kop"><span class="k3-av" style="background:' + A.a.kleur + '">' + A.a.naam[0] + '</span><div><strong>' + esc(A.a.naam) + '</strong><small>' + esc(A.a.rol) + '</small></div><button type="button" class="k3-x" aria-label="Sluiten">×</button></div>' +
    '<span class="k3-pil" style="background:' + KLEUR[st.s] + '">' + esc(st.lang) + '</span><p>' + esc(st.nu) + '</p>' +
    '<div class="k3-knoppen"><button type="button" data-k="scherm">Bekijk laptop</button><button type="button" data-k="werk">Werk op het teamscherm</button><button type="button" data-k="terug">Overzicht</button></div>';
  kaart.hidden = false;
  kaart.querySelector('.k3-x').onclick = verbergKaart;
  kaart.querySelector('[data-k=scherm]').onclick = () => naarScherm(A);
  kaart.querySelector('[data-k=werk]').onclick = () => openScherm({ door: A.a.id });
  kaart.querySelector('[data-k=terug]').onclick = naarOverzicht;
}
function verbergKaart() { kaart.hidden = true; }

// ===== Mees: openstaande zaken direct naar Claude =====
function claudePrompt() {
  const w = wachtOpKoen(), b = ongelezen();
  const regelsTxt = ['Ik ben Koen van Avezaat & Evers. Mees, de manager van ons AI-team in het AI-kantoor, heeft openstaande zaken voor mij. Pak ze nu direct met mij op via de A&E-dashboardkoppeling.', ''];
  if (w.length) { regelsTxt.push('Klaar voor mijn akkoord:'); w.slice(0, 10).forEach((x, i) => regelsTxt.push((i + 1) + '. ' + (SOORTEN[x.soort] || x.soort) + ': ' + kort(x.titel, 70) + ' (id ' + x.id + ')')); regelsTxt.push(''); }
  if (b.length) { regelsTxt.push('Mijn berichten aan het team die nog niet zijn verwerkt:'); b.slice(-5).forEach((x) => regelsTxt.push('- ' + kort(x.tekst, 140) + ' (id ' + x.id + ')')); regelsTxt.push(''); }
  regelsTxt.push('Werkwijze: lees elk stuk met team_werk_lezen en geef per stuk in twee regels wat het is en wat je adviseert (goedkeuren, aanpassen of afwijzen). Vraag mij dan per stuk wat ik wil en verwerk mijn keuze met team_werk_opslaan met agent "koen". Mijn berichten aan het team verwerk je als Mees: zet ze om in werk voor het team en markeer ze als gelezen met team_bericht (agent "manager").');
  return regelsTxt.join('\n');
}
const meesPop = $('kt3-mees');
function toonMees() {
  const A = AG.manager; naarAgent(A);
  const w = wachtOpKoen(), b = ongelezen();
  meesPop.innerHTML = '<div class="k3k-kop"><span class="k3-av" style="background:#1F3C88">M</span><div><strong>Mees</strong><small>Manager</small></div><button type="button" class="k3-x" aria-label="Sluiten">×</button></div>' +
    (w.length || b.length ? '<p><b>' + (w.length + b.length) + ' openstaande ' + (w.length + b.length === 1 ? 'zaak' : 'zaken') + '</b></p><ul>' + w.slice(0, 6).map((x) => '<li>' + esc(SOORTEN[x.soort] || x.soort) + ': ' + esc(kort(x.titel, 48)) + '</li>').join('') + b.slice(-3).map((x) => '<li>Jouw bericht: ' + esc(kort(x.tekst, 48)) + '</li>').join('') + '</ul>' +
      '<div class="k3-knoppen"><button type="button" class="is-claude" data-k="claude">Direct naar Claude</button><button type="button" data-k="scherm">Teamscherm</button><button type="button" data-k="chat">Chat met Mees</button></div><small class="k3-uitleg">Opent een nieuw gesprek in Claude met al deze zaken erin. De tekst staat ook op je klembord.</small>'
      : '<p>Er staat niets voor je open. Het team is aan het werk.</p><div class="k3-knoppen"><button type="button" data-k="chat">Chat met Mees</button><button type="button" data-k="scherm">Teamscherm</button></div>');
  meesPop.hidden = false; kaart.hidden = true;
  meesPop.querySelector('.k3-x').onclick = () => { meesPop.hidden = true; };
  const c = meesPop.querySelector('[data-k=claude]');
  if (c) c.onclick = () => {
    const tekst = claudePrompt();
    try { navigator.clipboard && navigator.clipboard.writeText(tekst); } catch (e) { /* klembord niet beschikbaar */ }
    window.open('https://claude.ai/new?q=' + encodeURIComponent(tekst), '_blank', 'noopener');
    zeg(A, 'Ik zet het door naar Claude!', 3);
  };
  meesPop.querySelector('[data-k=scherm]').onclick = () => { meesPop.hidden = true; openScherm({ tab: w.length ? 'wacht' : 'alles' }); };
  meesPop.querySelector('[data-k=chat]').onclick = () => { meesPop.hidden = true; openScherm({ tab: 'chat' }); };
}

// ===== Teamscherm (overlay) =====
const teamData = () => ({ werk: WERK, berichten: BERICHTEN, soorten: SOORTEN, agents: {} });
window.KantoorScherm.init({ team: TEAM, herlaad: laad });
function openScherm(o) { window.KantoorScherm.update(teamData()); window.KantoorScherm.open(o); }

// ===== Zijpaneel: team, wacht op jou, planning =====
function tekenLijsten() {
  $('kt3-team').innerHTML = LIJST.map((A) => { const st = A.st || {}; return '<button type="button" class="k3-lid" data-id="' + A.a.id + '"><span class="k3-av" style="background:' + A.a.kleur + '">' + A.a.naam[0] + '</span><span><strong>' + esc(A.a.naam) + ' <em style="background:' + KLEUR[st.s] + '">' + esc(st.lang || '') + '</em></strong><small>' + esc(A.a.rol) + ' · ' + esc(kort(st.nu || '', 60)) + '</small></span></button>'; }).join('');
  $('kt3-team').querySelectorAll('.k3-lid').forEach((b) => { b.onclick = () => { const A = AG[b.dataset.id]; if (A.a.id === 'manager') toonMees(); else { naarAgent(A); toonKaart(A); } }; });
  const w = wachtOpKoen();
  $('kt3-wacht').innerHTML = w.length ? w.slice(0, 6).map((x) => '<li><b>' + esc(SOORTEN[x.soort] || x.soort) + '</b>' + esc(x.titel) + '</li>').join('') : '<li class="k3-leeg">Er wacht nu niets op je.</li>';
  $('kt3-wacht-tel').textContent = w.length || '';
  const plan = TEAM.map((a) => ({ a, v: volgende(a) })).sort((x, y) => x.v.dt - y.v.dt);
  $('kt3-plan').innerHTML = plan.map((p) => '<li><span><i style="background:' + p.a.kleur + '"></i>' + esc(p.a.naam) + '</span><span>' + esc(p.v.tekst) + '</span></li>').join('');
  const m = $('kt3-melding'); m.hidden = !VOORBEELD;
}

// ===== Rondlopen door het kantoor (eerste persoon) =====
// WASD of pijltjes om te lopen (Shift = sneller), slepen om rond te kijken, klik op de vloer om erheen te lopen.
let lopen = false, yaw = 0, pitch = -0.06, loopDoel = null, kijkDoel = null, sleep = null;
const toetsen = {}, pad = { vooruit: 0, achteruit: 0, links: 0, rechts: 0 };
const OOG = 1.62, STRAAL = 0.28;
const OBSTAKELS = TEAM.map((a) => [a.dx - 0.8, a.dx + 0.8, a.dz - 0.45, a.dz + 0.42]).concat([[-2.62, -0.58, -2.62, -2.28], [-10, -9.25, 0.95, 3.25], [-8.75, -6.25, 4.2, 5.25]]);
function botst(x, z) {
  if (x < -9.75 || x > 9.75 || z < -5.65 || z > 6.3) return true;
  if (OBSTAKELS.some(([x0, x1, z0, z1]) => x > x0 - STRAAL && x < x1 + STRAAL && z > z0 - STRAAL && z < z1 + STRAAL)) return true;
  if (Math.hypot(x - 1.6, z - 3.0) < 0.85 + STRAAL) return true;
  if (Math.abs(x - 6.4) < STRAAL && z < 0.6) return true;           // glazen wand, deur tussen z 0,6 en 1,8
  if (Math.abs(z - 1.8) < STRAAL && x > 6.4) return true;
  return LIJST.some((A) => A.er && Math.hypot(A.x - x, A.z - z) < 0.42);
}
const kijkRichting = () => new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
function startLopen(vanaf) {
  if (lopen) return;
  lopen = true; controls.enabled = false; vlucht = null; dichtbij = null; loopDoel = null; kijkDoel = null;
  let x = klem(vanaf ? vanaf.x : camera.position.x, -9, 9), z = klem(vanaf ? vanaf.z : camera.position.z, -5, 5.6);
  if (botst(x, z)) { x = 0; z = 4.6; }
  const r = controls.target.clone().sub(camera.position); yaw = Math.atan2(-r.x, -r.z); pitch = -0.06;
  camera.position.set(x, OOG, z);
  houder.classList.add('is-lopen'); $('kt3-lopen').textContent = 'Stop met lopen'; $('kt3-lopen').setAttribute('aria-pressed', 'true');
  verbergKaart(); meesPop.hidden = true;
}
function stopLopen(naarBoven) {
  if (!lopen) return;
  lopen = false; controls.enabled = true; loopDoel = null;
  controls.target.copy(camera.position).add(kijkRichting().multiplyScalar(2));
  houder.classList.remove('is-lopen'); $('kt3-lopen').textContent = 'Rondlopen'; $('kt3-lopen').setAttribute('aria-pressed', 'false');
  if (naarBoven) naarOverzicht();
}
function loopStap(dt) {
  const vooruit = (toetsen.w || toetsen.arrowup ? 1 : 0) + pad.vooruit - (toetsen.s || toetsen.arrowdown ? 1 : 0) - pad.achteruit;
  const zij = (toetsen.d || toetsen.arrowright ? 1 : 0) + pad.rechts - (toetsen.a || toetsen.arrowleft ? 1 : 0) - pad.links;
  const snel = toetsen.shift ? 3.4 : 1.7;
  const f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), rr = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  let dx = 0, dz = 0;
  if (vooruit || zij) { loopDoel = null; kijkDoel = null; const v = f.multiplyScalar(vooruit).add(rr.multiplyScalar(zij)); if (v.lengthSq() > 1) v.normalize(); dx = v.x * snel * dt; dz = v.z * snel * dt; }
  else if (loopDoel) {
    const ox = loopDoel.x - camera.position.x, oz = loopDoel.z - camera.position.z, d = Math.hypot(ox, oz);
    if (d < 0.08) { loopDoel = null; } else { const s = Math.min(d, 1.9 * dt); dx = ox / d * s; dz = oz / d * s; if (!kijkDoel) { let w = Math.atan2(-ox, -oz) - yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); yaw += w * Math.min(1, dt * 4); } }
  }
  if (kijkDoel && !(vooruit || zij)) {
    const o = kijkDoel.clone().sub(camera.position), wy = Math.atan2(-o.x, -o.z), wp = Math.atan2(o.y, Math.hypot(o.x, o.z));
    let w = wy - yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); yaw += w * Math.min(1, dt * 3); pitch += (wp - pitch) * Math.min(1, dt * 3);
  }
  const x = camera.position.x, z = camera.position.z;
  if (dx && !botst(x + dx, z)) camera.position.x += dx; else if (dx && loopDoel) loopDoel = null;
  if (dz && !botst(camera.position.x, z + dz)) camera.position.z += dz; else if (dz && loopDoel) loopDoel = null;
  const beweegt = Math.abs(dx) + Math.abs(dz) > 0.0005;
  camera.position.y = OOG + (beweegt ? Math.sin(KLOK * 9) * 0.018 : 0);
  camera.lookAt(camera.position.clone().add(kijkRichting()));
}
// Kijken door te slepen
canvas.addEventListener('pointerdown', (e) => { if (lopen) { sleep = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); } });
canvas.addEventListener('pointermove', (e) => {
  if (!lopen || !sleep) return;
  yaw += (e.clientX - sleep.x) * 0.0042; pitch = klem(pitch + (e.clientY - sleep.y) * 0.0036, -1.1, 0.9);
  sleep = { x: e.clientX, y: e.clientY }; kijkDoel = null;
});
canvas.addEventListener('pointerup', () => { sleep = null; });
canvas.addEventListener('wheel', (e) => { if (!lopen) return; e.preventDefault(); const f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(-e.deltaY * 0.004); if (!botst(camera.position.x + f.x, camera.position.z + f.z)) camera.position.add(f); }, { passive: false });
function lopenKlik(k, punt) {
  if (k && (k.soort === 'scherm' || k.soort === 'agent')) {
    const A = AG[k.id]; if (A.a.id === 'manager' && k.soort === 'agent') { toonMees(); return; }
    const w = new THREE.Vector3(); A.lp.scherm.getWorldPosition(w);
    loopDoel = { x: A.a.dx + 0.35, z: A.a.dz + 1.35 }; kijkDoel = w; toonKaart(A); return;
  }
  if (k && k.soort === 'bord') { loopDoel = { x: -1.6, z: -1.2 }; kijkDoel = new THREE.Vector3(-1.6, 1.55, -2.45); return; }
  if (k && k.soort === 'tv') { loopDoel = { x: 8.2, z: -0.4 }; kijkDoel = new THREE.Vector3(9.9, 1.85, -1.4); setTimeout(() => openScherm(), 2500); return; }
  if (punt) { loopDoel = { x: klem(punt.x, -9.5, 9.5), z: klem(punt.z, -5.5, 6.2) }; kijkDoel = null; }
}
document.addEventListener('keydown', (e) => {
  if (/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') || (window.KantoorScherm.isOpen && window.KantoorScherm.isOpen())) return;
  const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
    toetsen[k] = true; if (k !== 'shift') { if (!lopen) startLopen(); e.preventDefault(); }
  }
});
document.addEventListener('keyup', (e) => { toetsen[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { Object.keys(toetsen).forEach((k) => { toetsen[k] = false; }); });
document.querySelectorAll('#kt3-dpad [data-r]').forEach((b) => {
  const r = b.dataset.r, aan = (e) => { e.preventDefault(); pad[r] = 1; }, uit = () => { pad[r] = 0; };
  b.addEventListener('pointerdown', aan); b.addEventListener('pointerup', uit); b.addEventListener('pointerleave', uit); b.addEventListener('pointercancel', uit);
});
$('kt3-lopen').addEventListener('click', () => { if (lopen) stopLopen(true); else startLopen(new THREE.Vector3(1.25, OOG, 4.6)); });

// ===== Bediening =====
const nuUur = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
let speelt = false;
$('kt3-tijd').addEventListener('input', (e) => { volgNu = false; speelt = false; $('kt3-speel').textContent = 'Dag afspelen'; zetTijd(parseFloat(e.target.value)); });
$('kt3-nu').addEventListener('click', () => { volgNu = true; speelt = false; $('kt3-speel').textContent = 'Dag afspelen'; zetTijd(nuUur()); });
$('kt3-speel').addEventListener('click', function () { speelt = !speelt; volgNu = false; this.textContent = speelt ? 'Stop' : 'Dag afspelen'; });
$('kt3-druk').addEventListener('click', function () { DEMO = !DEMO; this.setAttribute('aria-pressed', DEMO); this.textContent = DEMO ? 'Echte planning' : 'Drukke dag'; statusAlles(); });
$('kt3-overzicht').addEventListener('click', naarOverzicht);
$('kt3-scherm').addEventListener('click', () => { naarTV(); setTimeout(() => openScherm(), 900); });
$('kt3-mees-knop').addEventListener('click', toonMees);
$('kt3-paneel-knop').addEventListener('click', () => { const z = $('kt3-paneel'); z.hidden = !z.hidden; });
$('kt3-paneel-x').addEventListener('click', () => { $('kt3-paneel').hidden = true; });
const volKnop = $('kt3-vol');
const isVol = () => document.fullscreenElement === houder || houder.classList.contains('is-vol');
function zetVol() { volKnop.textContent = isVol() ? '✕' : '⛶'; volKnop.title = isVol() ? 'Verklein' : 'Volledig scherm'; }
volKnop.addEventListener('click', () => {
  if (isVol()) { if (document.fullscreenElement) document.exitFullscreen(); houder.classList.remove('is-vol'); document.body.style.overflow = ''; return zetVol(); }
  if (houder.requestFullscreen) houder.requestFullscreen().catch(() => { houder.classList.add('is-vol'); document.body.style.overflow = 'hidden'; zetVol(); });
  else { houder.classList.add('is-vol'); document.body.style.overflow = 'hidden'; }
  zetVol();
});
document.addEventListener('fullscreenchange', zetVol);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !(window.KantoorScherm.isOpen && window.KantoorScherm.isOpen())) { meesPop.hidden = true; if (lopen) stopLopen(true); else naarOverzicht(); } });

// ===== Gegevens laden =====
function verbinding(s) {
  const el = $('kt3-verbinding'); if (!el) return;
  el.dataset.s = s;
  el.textContent = s === 'live' ? 'Live verbonden' : s === 'leeg' ? 'Verbonden · nog geen werk, voorbeeld' : 'Niet verbonden · voorbeeld';
  el.title = s === 'fout' ? 'Het AI-kantoor kan het teamwerk niet ophalen (staat het al live?). Je ziet voorbeeldwerk.' : 'Ververst elke 45 seconden';
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) laad(); });
function laad() {
  return fetch('/intern/api/team', { credentials: 'same-origin' }).then((r) => { if (!r.ok) throw new Error(); return r.json(); })
    .then((d) => { WERK = d.werk || []; STATUS = d.status || {}; BERICHTEN = d.berichten || []; SOORTEN = d.soorten || {}; VOORBEELD = false; verbinding('live'); if (!WERK.length && !BERICHTEN.length) { voorbeeld(); verbinding('leeg'); } })
    .catch(() => { voorbeeld(); verbinding('fout'); })
    .then(() => { tekenBord(); tekenTV(); statusAlles(); window.KantoorScherm.update(teamData()); });
}

// ===== Start =====
maat();
zetTijd(nuUur());
LIJST.forEach((A) => {
  tekenLabel(A);
  if (!aanwezig(A)) { A.er = false; zetPose(A, 'sta', DEUR[2].x, DEUR[2].z); }
  A.typt = A.st && A.st.s === 'bezig'; A.q = [wacht(kans(1, 8))];
});
tekenBord(); tekenTV();
laad();
setInterval(() => { if (!document.hidden) laad(); }, 45000);
setInterval(() => { if (volgNu && !document.hidden) zetTijd(nuUur()); }, 60000);
let vorige = performance.now();
let schaduwTot = 0, meet = { t: 0, n: 0, sinds: performance.now() };
function pasKwaliteitAan(ms) {
  if (ms > 30 && kwaliteit > 0) {
    kwaliteit--;
    if (kwaliteit === 1) renderer.setPixelRatio(Math.min(1.25, MAX_PR));
    if (kwaliteit === 0) { renderer.setPixelRatio(1); zonLicht.castShadow = false; water.visible = false; scene.add(vlakWater); }
    maat();
  }
}
const vlakWater = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.MeshStandardMaterial({ color: 0x24425c, roughness: 0.15, metalness: 0.7 }));
vlakWater.rotation.x = -Math.PI / 2; vlakWater.position.set(0, GROND, -1500);
function frame(nu) {
  const echt = (nu - vorige) / 1000, dt = Math.min(0.06, echt); vorige = nu; KLOK += dt;
  const schermOpen = window.KantoorScherm.isOpen && window.KantoorScherm.isOpen();
  if (!document.hidden && !(schermOpen && Math.floor(KLOK * 4) % 4)) {
    meet.t += echt; meet.n++;
    if (nu - meet.sinds > 2500) { if (meet.n > 20 && !schermOpen) pasKwaliteitAan(meet.t / meet.n * 1000); meet = { t: 0, n: 0, sinds: nu }; }
    if (KLOK > schaduwTot) { renderer.shadowMap.needsUpdate = true; schaduwTot = KLOK + 0.15; }
    if (speelt) zetTijd(T + dt * 1.2);
    if (vlucht) { vlucht.t = (nu - vlucht.start) / 1000 / vlucht.duur; const k = vlucht.t >= 1 ? 1 : 1 - Math.pow(1 - vlucht.t, 3); camera.position.lerpVectors(vlucht.p0, vlucht.p1, k); controls.target.lerpVectors(vlucht.d0, vlucht.d1, k); if (vlucht.t >= 1) vlucht = null; }
    BOTEN.forEach((b) => { b.g.position.x += b.snelheid * dt; if (b.g.position.x > 3200) b.g.position.x = -3200; if (b.g.position.x < -3200) b.g.position.x = 3200; });
    water.material.uniforms.time.value = KLOK * 0.6; rijden();
    if (lopen) loopStap(dt);
    LIJST.forEach((A) => { if (!RUSTIG) werk(A, dt); tekenAgent(A, dt); });
    if (!lopen) controls.update();
    const boven = camera.position.y > KAMER.h + 0.15; HANGEND.forEach((o) => { o.visible = !boven; });
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__kantoor = { get kwaliteit() { return kwaliteit; }, kijk: (y, p) => { yaw = y; pitch = p; }, startLopen, stopLopen, get lopen() { return lopen; }, zetTijd, AG, camera, controls, vlieg, naarScherm, naarBordView, naarTV, toonMees, naarOverzicht, laad, statusAlles, get DEMO() { return DEMO; } };
