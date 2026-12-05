#!/usr/bin/env python3
"""Maakt de invulbare startformulieren voor nieuwe klanten, één per startsituatie:
downloads/startformulier-<situatie>.pdf (starter, moneymonk, zelf, handmatig, overstap)
en downloads/startformulier.pdf (algemeen, voor links zonder situatie).

Opnieuw maken na een wijziging:  python3 scripts/maak-startformulier.py
Nodig: reportlab (pip install reportlab) en het lettertype Poppins (valt anders terug op Helvetica).

Inhoud volgens het handboek (hoofdstuk 1 onboarding, route A/B/C; hoofdstuk 8 openingsbalans)
en de werkstromen onboarding en overstap in het dashboard.
"""
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, white
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import stringWidth

HIER = os.path.dirname(os.path.abspath(__file__))

# Huisstijl
ACCENT = HexColor('#26458F')
INK = HexColor('#111827')
TEKST = HexColor('#374151')
MUTED = HexColor('#6B7280')
LIJN = HexColor('#E5E9F0')
TINT = HexColor('#EEF2F8')
VELD = HexColor('#F8FAFD')

# Lettertypen
F, FB, FM = 'Helvetica', 'Helvetica-Bold', 'Helvetica'
for pad in ['/usr/share/fonts/truetype/google-fonts', os.path.expanduser('~/Library/Fonts'), '/Library/Fonts']:
    try:
        pdfmetrics.registerFont(TTFont('Poppins', os.path.join(pad, 'Poppins-Regular.ttf')))
        pdfmetrics.registerFont(TTFont('Poppins-Medium', os.path.join(pad, 'Poppins-Medium.ttf')))
        vet = os.path.join(pad, 'Poppins-SemiBold.ttf')
        pdfmetrics.registerFont(TTFont('Poppins-Bold', vet if os.path.exists(vet) else os.path.join(pad, 'Poppins-Bold.ttf')))
        F, FM, FB = 'Poppins', 'Poppins-Medium', 'Poppins-Bold'
        break
    except Exception:
        continue

B, H = A4
M = 46                      # marge
W = B - 2 * M               # bruikbare breedte
VELD_H = 20                 # hoogte van een tekstveld
LABEL = 8.2                 # lettergrootte labels


class Formulier:
    def __init__(self, pad, label='', minuten=15):
        self.label, self.minuten, self.teller = label, minuten, 0
        self.c = canvas.Canvas(pad, pagesize=A4)
        self.c.setTitle('Startformulier Avezaat & Evers')
        self.c.setAuthor('Avezaat & Evers')
        self.c.setSubject('Gegevens voor je start als klant')
        self.pagina = 0
        self.namen = set()
        self.nieuwe_pagina()

    # ---------- pagina ----------
    def nieuwe_pagina(self):
        if self.pagina:
            self.voet()
            self.c.showPage()
        self.pagina += 1
        c = self.c
        if self.pagina == 1:
            return  # de eerste pagina krijgt een eigen kop (kop())
        c.setFont(FB, 10.5); c.setFillColor(INK)
        c.drawString(M, H - 34, 'Avezaat ')
        x = M + stringWidth('Avezaat ', FB, 10.5)
        c.setFillColor(ACCENT); c.drawString(x, H - 34, '&')
        c.setFillColor(INK); c.drawString(x + stringWidth('& ', FB, 10.5), H - 34, 'Evers')
        c.setFont(F, 8.5); c.setFillColor(MUTED)
        c.drawRightString(B - M, H - 34, 'Startformulier' + (f'  ·  {self.label}' if self.label else ''))
        c.setStrokeColor(LIJN); c.setLineWidth(.7); c.line(M, H - 44, B - M, H - 44)
        self.y = H - 66

    def voet(self):
        c = self.c
        c.setFont(F, 7.5); c.setFillColor(MUTED)
        c.drawString(M, 26, 'Avezaat & Evers  ·  info@avezaatenevers.nl  ·  085 060 4363 (ook WhatsApp)  ·  avezaatenevers.nl')
        c.drawRightString(B - M, 26, f'Pagina {self.pagina}')

    def ruimte(self, nodig):
        if getattr(self, 'meten', False) or getattr(self, 'vast', False):
            return  # bij het meten, of als de ruimte voor dit deel al is vrijgehouden: geen nieuwe pagina
        if self.y - nodig < 50:
            self.nieuwe_pagina()

    def naam(self, n):
        assert n not in self.namen, n
        self.namen.add(n)
        return n

    # ---------- tekst ----------
    def regels(self, tekst, font, grootte, breedte):
        woorden, uit, r = tekst.split(), [], ''
        for w in woorden:
            t = (r + ' ' + w).strip()
            if stringWidth(t, font, grootte) <= breedte:
                r = t
            else:
                uit.append(r); r = w
        if r:
            uit.append(r)
        return uit

    def alinea(self, tekst, grootte=9, kleur=TEKST, font=None, breedte=None, x=None, interlinie=1.45, na=6):
        font = font or F
        breedte = breedte or W
        x = M if x is None else x
        rr = self.regels(tekst, font, grootte, breedte)
        self.ruimte(len(rr) * grootte * interlinie + na)
        self.c.setFont(font, grootte); self.c.setFillColor(kleur)
        for r in rr:
            self.y -= grootte * interlinie
            self.c.drawString(x, self.y + 2, r)
        self.y -= na

    # ---------- onderdelen ----------
    def kop(self):
        c = self.c
        c.setFillColor(TINT); c.rect(0, H - 210, B, 210, stroke=0, fill=1)
        c.setFillColor(HexColor('#DCE3F0'))
        c.setFont(FB, 210); c.drawRightString(B - 20, H - 205, '&')
        c.setFont(FB, 11); c.setFillColor(INK)
        c.drawString(M, H - 40, 'Avezaat ')
        x = M + stringWidth('Avezaat ', FB, 11)
        c.setFillColor(ACCENT); c.drawString(x, H - 40, '&')
        c.setFillColor(INK); c.drawString(x + stringWidth('& ', FB, 11), H - 40, 'Evers')
        c.setFont(FB, 30); c.setFillColor(INK); c.drawString(M, H - 104, 'Startformulier')
        c.setFont(F, 11); c.setFillColor(TEKST)
        c.drawString(M, H - 122, 'Alles wat we van je nodig hebben om je administratie goed te starten.')
        c.setFont(F, 9); c.setFillColor(MUTED)
        c.drawString(M, H - 140, f'Je kunt dit formulier op je computer invullen. Het duurt ongeveer {self.minuten} minuten.')
        if self.label:
            br = stringWidth(self.label, FM, 8.5) + 22
            c.setFillColor(white); c.roundRect(M, H - 76, br, 18, 9, stroke=0, fill=1)
            c.setFillColor(ACCENT); c.setFont(FM, 8.5); c.drawString(M + 11, H - 70.5, self.label)
        # Naam bovenaan
        self.y = H - 160
        self.veld_rij([('Je naam', 'naam', 1), ('Bedrijfsnaam', 'bedrijfsnaam', 1)], achtergrond=white)
        self.y = H - 236

    def uitleg_blok(self, notitie=None, bonnetjes=True):
        """Hoe het werkt (3 stappen), een notitie voor deze situatie en eventueel 'geen oude bonnetjes'."""
        c = self.c
        stappen = [
            ('Vul in wat je weet.', 'Weet je iets niet of heb je het niet? Laat het leeg. We lopen het samen door.'),
            ('Stuur het naar ons.', 'Mail het ingevulde formulier naar info@avezaatenevers.nl, samen met de bijlagen van het laatste deel.'),
        ]
        self.ruimte(70)
        kol = (W - 10 * (len(stappen) - 1)) / len(stappen)
        top = self.y
        for i, (t, u) in enumerate(stappen):
            x = M + i * (kol + 10)
            c.setFillColor(ACCENT); c.circle(x + 9, top - 9, 9, stroke=0, fill=1)
            c.setFillColor(white); c.setFont(FB, 9); c.drawCentredString(x + 9, top - 12.2, str(i + 1))
            c.setFillColor(INK); c.setFont(FB, 9.5); c.drawString(x + 24, top - 12.5, t)
            yy = top - 26
            c.setFont(F, 8.2); c.setFillColor(TEKST)
            for r in self.regels(u, F, 8.2, kol - 24):
                c.drawString(x + 24, yy, r); yy -= 11.5
        self.y = top - 66

        def kader(titel, tekst, achter, kleur, titelkleur):
            rr = self.regels(tekst, F, 8.6, W - 28)
            hoogte = 14 + 12.5 * (len(rr) + 1)
            self.ruimte(hoogte + 10)
            top = self.y
            c.setFillColor(achter); c.roundRect(M, top - hoogte, W, hoogte, 10, stroke=0, fill=1)
            c.setFillColor(titelkleur); c.setFont(FB, 8.8); c.drawString(M + 14, top - 15, titel)
            c.setFillColor(kleur); c.setFont(F, 8.6)
            yy = top - 15
            for r in rr:
                yy -= 12.5; c.drawString(M + 14, yy, r)
            self.y = top - hoogte - 10

        if notitie:
            kader(notitie[0], notitie[1], VELD, TEKST, ACCENT)
        if bonnetjes:
            kader('Bonnetjes van vroeger hoef je niet te sturen',
                  'Bonnetjes en facturen van de periode vóór je bij ons kwam, bewaar je zelf, zeven jaar lang. '
                  'Wij hebben alleen de gegevens en totalen nodig die op dit formulier staan.',
                  HexColor('#F0FDF4'), HexColor('#166534'), HexColor('#166534'))
        self.y -= 4

    def sectie(self, titel, sub=None, nodig=150):
        self.teller += 1
        nummer = self.teller
        self.ruimte(nodig)
        c = self.c
        self.y -= 8
        c.setFillColor(ACCENT); c.roundRect(M, self.y - 20, 22, 22, 6, stroke=0, fill=1)
        c.setFillColor(white); c.setFont(FB, 10.5); c.drawCentredString(M + 11, self.y - 13.5, str(nummer))
        c.setFillColor(INK); c.setFont(FB, 13.5); c.drawString(M + 32, self.y - 14.5, titel)
        self.y -= 28
        if sub:
            self.alinea(sub, grootte=8.6, kleur=MUTED, x=M + 32, breedte=W - 32, na=4)
        self.y -= 4

    def veld(self, x, y, breedte, label, naam, hint=None, hoogte=VELD_H, meerregelig=False, achtergrond=None):
        c = self.c
        c.setFont(FM, LABEL); c.setFillColor(TEKST)
        c.drawString(x, y - LABEL, label)
        if hint:
            c.setFont(F, 7.4); c.setFillColor(MUTED)
            c.drawString(x + stringWidth(label, FM, LABEL) + 5, y - LABEL, hint)
        vy = y - LABEL - 4 - hoogte
        c.acroForm.textfield(
            name=self.naam(naam), tooltip=label, x=x, y=vy, width=breedte, height=hoogte,
            borderColor=LIJN, fillColor=achtergrond or VELD, textColor=INK, borderWidth=.8,
            fontName='Helvetica', fontSize=0 if meerregelig else 9.5,
            fieldFlags='multiline' if meerregelig else '', forceBorder=True)
        return vy

    def veld_rij(self, velden, hoogte=VELD_H, meerregelig=False, achtergrond=None):
        """velden: [(label, naam, gewicht)] of [(label, naam, gewicht, hint)]"""
        nodig = LABEL + 4 + hoogte + 12
        self.ruimte(nodig)
        totaal = sum(v[2] for v in velden)
        gat = 12
        x = M
        laag = self.y
        for v in velden:
            br = (W - gat * (len(velden) - 1)) * v[2] / totaal
            hint = v[3] if len(v) > 3 else None
            laag = min(laag, self.veld(x, self.y, br, v[0], v[1], hint, hoogte, meerregelig, achtergrond))
            x += br + gat
        self.y = laag - 10

    def keuze(self, vraag, naam, opties, hint=None):
        """Eén vraag met keuzerondjes (radio)."""
        c = self.c
        self.ruimte(34)
        c.setFont(FM, 8.8); c.setFillColor(INK)
        rr = self.regels(vraag, FM, 8.8, W * 0.52)
        yy = self.y
        for r in rr:
            yy -= 12; c.drawString(M, yy, r)
        if hint:
            c.setFont(F, 7.4); c.setFillColor(MUTED)
            for r in self.regels(hint, F, 7.4, W * 0.52):
                yy -= 10; c.drawString(M, yy, r)
        x = M + W * 0.56
        oy = self.y - 13
        nm = self.naam(naam)
        for i, o in enumerate(opties):
            w = stringWidth(o, F, 8.6) + 30
            if x + w > B - M:
                x = M + W * 0.56; oy -= 17
            # Rondje zelf tekenen (de standaardrand van reportlab is scheef); het veld toont alleen de stip
            c.setStrokeColor(MUTED); c.setFillColor(white); c.setLineWidth(.8)
            c.circle(x + 5.5, oy + 3.5, 5.5, stroke=1, fill=1)
            c.acroForm.radio(name=nm, value=f'k{i}', selected=False, x=x, y=oy - 2, size=11, shape='square',
                             buttonStyle='circle', borderColor=None, fillColor=None, textColor=ACCENT,
                             borderWidth=0, tooltip=f'{vraag} {o}')
            c.setFont(F, 8.6); c.setFillColor(TEKST); c.drawString(x + 15, oy, o)
            x += w
        self.y = min(yy, oy) - 11
        c.setStrokeColor(LIJN); c.setLineWidth(.5); c.line(M, self.y + 4, B - M, self.y + 4)
        self.y -= 4

    def vinkjes(self, items, naam, kolommen=1, hint_breedte=None):
        """Losse vinkjes: items = [(tekst, uitleg of None)]"""
        c = self.c
        kol = (W - 12 * (kolommen - 1)) / kolommen
        for start in range(0, len(items), kolommen):
            rij = items[start:start + kolommen]
            hoogtes = []
            for t, u in rij:
                hoogtes.append(12 + (len(self.regels(u, F, 7.6, kol - 18)) * 10 if u else 0))
            hh = max(hoogtes) + 6
            self.ruimte(hh)
            for j, (t, u) in enumerate(rij):
                x = M + j * (kol + 12)
                c.acroForm.checkbox(name=self.naam(f'{naam}_{start + j + 1}'), x=x, y=self.y - 11, size=11,
                                    buttonStyle='check', borderColor=MUTED, fillColor=white, textColor=ACCENT,
                                    borderWidth=.8, forceBorder=True, tooltip=t)
                c.setFont(FM, 8.6); c.setFillColor(INK); c.drawString(x + 17, self.y - 9.5, t)
                if u:
                    yy = self.y - 9.5
                    c.setFont(F, 7.6); c.setFillColor(MUTED)
                    for r in self.regels(u, F, 7.6, kol - 18):
                        yy -= 10; c.drawString(x + 17, yy, r)
            self.y -= hh

    def tabel(self, kolommen, rijen, naam):
        """kolommen: [(kop, gewicht)]"""
        c = self.c
        gat = 8
        breedtes = [(W - gat * (len(kolommen) - 1)) * k[1] / sum(k[1] for k in kolommen) for k in kolommen]
        self.ruimte(16 + rijen * 24)
        x = M
        c.setFont(FM, LABEL); c.setFillColor(TEKST)
        for (kop, _), br in zip(kolommen, breedtes):
            c.drawString(x, self.y - LABEL, kop); x += br + gat
        self.y -= LABEL + 5
        for r in range(rijen):
            x = M
            for k, br in enumerate(breedtes):
                c.acroForm.textfield(name=self.naam(f'{naam}_{r + 1}_{k + 1}'), tooltip=f'{kolommen[k][0]} (regel {r + 1})',
                                     x=x, y=self.y - VELD_H, width=br, height=VELD_H, borderColor=LIJN, fillColor=VELD,
                                     textColor=INK, borderWidth=.8, fontName='Helvetica', fontSize=9.5, forceBorder=True)
                x += br + gat
            self.y -= VELD_H + 5
        self.y -= 6

    def hierna(self):
        """Kader: wat er gebeurt nadat je het formulier hebt gestuurd."""
        c = self.c
        stappen = [
            ('We kijken alles na', 'Mist er iets of is iets niet duidelijk? Dan bellen of appen we je.'),
            ('We richten MoneyMonk in', 'Met jouw gegevens en je beginbalans, zodat je cijfers vanaf de startdatum kloppen.'),
            ('We regelen de machtiging', 'Je krijgt een brief van de Belastingdienst met een code. Stuur ons daar een foto van.'),
            ('Je eerste 1-op-1', 'In je eerste maand lopen we samen alles door en beantwoorden we je vragen.'),
        ]
        kol = (W - 36 - 16) / 2
        hoogte = 36 + 2 * 36
        if not (getattr(self, 'meten', False) or getattr(self, 'vast', False)) and self.y - hoogte < 40:
            self.nieuwe_pagina()
        top = self.y
        c.setFillColor(TINT); c.roundRect(M, top - hoogte, W, hoogte, 12, stroke=0, fill=1)
        c.setFillColor(INK); c.setFont(FB, 11); c.drawString(M + 18, top - 22, 'Wat gebeurt er hierna?')
        for i, (t, u) in enumerate(stappen):
            x = M + 18 + (i % 2) * (kol + 16)
            yy = top - 44 - (i // 2) * 36
            c.setFillColor(white); c.circle(x + 9, yy + 3, 9, stroke=0, fill=1)
            c.setFillColor(ACCENT); c.setFont(FB, 8.5); c.drawCentredString(x + 9, yy, str(i + 1))
            c.setFillColor(INK); c.setFont(FM, 8.8); c.drawString(x + 26, yy + 4, t)
            c.setFillColor(TEKST); c.setFont(F, 7.8)
            for k, r in enumerate(self.regels(u, F, 7.8, kol - 28)[:2]):
                c.drawString(x + 26, yy - 7 - k * 9.5, r)
        self.y = top - hoogte - 10

    def opslaan(self):
        self.voet()
        self.c.save()


# ---------------------------------------------------------------------------
# Bouwstenen (delen van het formulier). Elk deel krijgt automatisch een nummer.
# ---------------------------------------------------------------------------

def deel_bedrijf(f, sit):
    f.sectie('Jij en je bedrijf')
    if sit == 'starter':
        f.veld_rij([('KvK-nummer', 'kvk', 1), ('Ingeschreven bij de KvK op', 'startdatum_bedrijf', 1, 'datum'), ('Telefoon', 'telefoon', 1)])
    else:
        f.veld_rij([('KvK-nummer', 'kvk', 1), ('Startdatum van je bedrijf', 'startdatum_bedrijf', 1, 'zoals bij de KvK'), ('Telefoon', 'telefoon', 1)])
    f.veld_rij([('Adres van je bedrijf', 'adres', 2), ('Postcode en plaats', 'postcode_plaats', 1.3)])
    if sit == 'starter':
        f.veld_rij([('E-mailadres', 'email', 1)])
    else:
        f.veld_rij([('E-mailadres', 'email', 1.3), ('Wanneer start je bij ons?', 'startdatum_ae', 1, 'datum, als je het weet')])
    f.veld_rij([('Wat doe je? Vertel in een paar woorden wat je bedrijf doet en voor wie.', 'omschrijving', 1)], hoogte=38, meerregelig=True)
    if sit == 'zelf':
        f.veld_rij([('Welk boekhoudprogramma gebruikte je?', 'programma', 1, 'bijvoorbeeld e-Boekhouden, Moneybird of Jortt')])
    f.keuze('Werk je daarnaast ook in loondienst?', 'loondienst', ['Ja', 'Nee'])


def deel_btw(f, sit):
    f.sectie('Btw', 'Je btw-id en omzetbelastingnummer staan in de brief die je van de Belastingdienst kreeg na je inschrijving bij de KvK.'
             + (' Nog geen brief gehad? Laat ze dan leeg.' if sit == 'starter' else ''))
    f.veld_rij([('Btw-id', 'btw_id', 1, 'begint met NL, eindigt op B01 of B02'), ('Omzetbelastingnummer', 'ob_nummer', 1)])
    f.keuze('Gebruik je de kleineondernemersregeling (KOR)?', 'kor', ['Ja', 'Nee', 'Weet ik niet'],
            'Met de KOR reken je geen btw op je facturen.' + (' Twijfel je? We denken graag mee.' if sit == 'starter' else ''))
    f.keuze('Heb je klanten in andere EU-landen?', 'icp', ['Ja', 'Nee'])
    if sit == 'starter':
        f.keuze('Heb je al eens een btw-aangifte gedaan voor dit bedrijf?', 'btw_al_gedaan', ['Ja', 'Nee'])
        return
    f.alinea('Over welke kwartalen van dit jaar is de btw-aangifte al ingediend?', grootte=8.8, font=FM, kleur=INK, na=2)
    f.vinkjes([('1e kwartaal', None), ('2e kwartaal', None), ('3e kwartaal', None), ('4e kwartaal', None)], 'btw_ingediend', kolommen=4)
    hint = {'overstap': 'bijvoorbeeld: je vorige boekhouder of wij', 'moneymonk': 'bijvoorbeeld: jij zelf of wij'}.get(sit, 'bijvoorbeeld: jij zelf of wij')
    f.veld_rij([('Wie doet de btw-aangifte van het lopende kwartaal?', 'btw_lopend', 1, hint)])


def deel_ib(f, sit):
    f.sectie('Inkomstenbelasting')
    f.keuze('Betaal je dit jaar een voorlopige aanslag inkomstenbelasting?', 'voorlopige_aanslag', ['Ja', 'Nee', 'Weet ik niet'],
            'Dat is een brief van de Belastingdienst waarmee je de belasting per maand vooruit betaalt.'
            + (' Als starter heb je die meestal nog niet.' if sit == 'starter' else ''))
    f.veld_rij([('Zo ja: bedrag per maand', 'va_per_maand', 1, '€'), ('Of het totaalbedrag voor het jaar', 'va_totaal', 1, '€')])
    f.keuze('Heb je een fiscaal partner?', 'partner', ['Ja', 'Nee'], 'Meestal je echtgenoot, geregistreerd partner of iemand met wie je samenwoont en een koophuis hebt.')
    f.keuze('Zo ja: willen we ook de aangifte van je partner doen?', 'partner_aangifte', ['Ja', 'Nee', 'Bespreken'], 'Dat kost € 150 per jaar.')
    f.keuze('Werk je naar verwachting minstens 1.225 uur per jaar aan je bedrijf?', 'urencriterium', ['Ja', 'Nee', 'Weet ik niet'],
            'Dat is het urencriterium voor de zelfstandigenaftrek: gemiddeld ruim 23,5 uur per week.')
    if sit != 'starter':
        opties = ['Jullie', 'Vorige boekhouder', 'Ik zelf', 'Niet nodig'] if sit == 'overstap' else ['Jullie', 'Ik zelf', 'Niet nodig']
        f.keuze('Wie doet de aangifte inkomstenbelasting over vorig jaar?', 'ib_vorig_jaar', opties)


def deel_bank(f, sit):
    if sit == 'moneymonk':
        f.sectie('Bank')
        f.keuze('Zijn al je zakelijke rekeningen gekoppeld in MoneyMonk?', 'alle_rekeningen', ['Ja', 'Nee', 'Weet ik niet'],
                'Ook een spaarrekening voor de belasting.')
    else:
        sub = ('Zet hier je zakelijke rekeningen, ook je spaarrekening voor de belasting. Vul het saldo in op de dag dat je bij ons begint.'
               if sit != 'starter' else 'Zet hier je zakelijke rekeningen, ook je spaarrekening voor de belasting.')
        f.sectie('Bank', sub)
        if sit == 'starter':
            f.tabel([('Bank', 1), ('IBAN', 2.1), ('Saldo nu (€)', 1)], 2, 'rekening')
        else:
            f.tabel([('Bank', 1), ('IBAN', 2.1), ('Saldo op de startdatum (€)', 1.3)], 3, 'rekening')
            f.veld_rij([('Contant geld in je kas op de startdatum (€)', 'kas', 1, 'alleen als je met contant geld werkt')])
    f.keuze('Betaal je weleens zakelijke kosten met je privérekening?', 'prive_betalingen', ['Ja', 'Nee', 'Soms'],
            'Geen probleem, dat gebeurt iedereen. Dan weten we dat we die apart opvragen.')


def deel_bezittingen(f, sit):
    """Bezittingen (vaste activa): eerst de auto, daarna machines, gereedschap, laptop, inrichting. Voor de
    openingsbalans is de boekwaarde nodig (handboek hoofdstuk 8). Een privéauto is geen bezitting: dan gaat
    het alleen om de kilometerregistratie in de app (hoofdstuk 1 route A stap 1, hoofdstuk 7)."""
    f.sectie('Bezittingen',
             'Alles wat je voor je bedrijf kocht, langer dan een jaar meegaat en minstens € 450 kostte (zonder btw). '
             'Denk aan een auto van de zaak, machines, gereedschap, een laptop of je inrichting. Bonnetjes, abonnementen '
             'en kleine spullen horen hier niet bij.')

    # 1. Auto
    f.keuze('Rijd je voor je werk in een auto?', 'auto', ['Nee', 'Privéauto', 'Auto van de zaak'],
            'Rijd je privé? Dan houd je je zakelijke kilometers bij in de app. Verder hoeven we niets te weten.')
    f.alinea('Auto (indien van toepassing):', grootte=8.8, font=FM, kleur=INK, na=2)
    noot = {
        'moneymonk': 'Staat je auto al in MoneyMonk? Dan mogen de bedragen leeg blijven.',
        'overstap': 'De bedragen staan in je eindbalans; die vragen wij op.',
    }.get(sit)
    if noot:
        f.alinea(noot, grootte=8, kleur=MUTED, na=2)
    if sit == 'overstap':
        f.veld_rij([('Kenteken', 'kenteken', 1)])
    elif sit == 'starter':
        f.veld_rij([('Kenteken', 'kenteken', 1), ('In gebruik sinds', 'auto_sinds', 1, 'datum'), ('Prijs zonder btw (€)', 'auto_prijs', 1)])
    else:
        f.veld_rij([('Kenteken', 'kenteken', 1), ('In gebruik sinds', 'auto_sinds', 1, 'datum'), ('Prijs zonder btw (€)', 'auto_prijs', 1),
                    ('Boekwaarde nu (€)', 'auto_boekwaarde', 1)])

    # 2. Overige bezittingen
    f.y -= 4
    f.alinea('Overige bezittingen', grootte=10, font=FB, kleur=INK, na=2)
    intro = {
        'starter': 'Zet hieronder wat je nog meer voor je bedrijf kocht, ook als dat vlak voor je inschrijving was. Bewaar de facturen.',
        'moneymonk': 'Zet hieronder wat je nog meer hebt. Staat het al in MoneyMonk? Dan mag je de bedragen leeg laten.',
        'overstap': 'Zet hieronder wat je nog meer hebt. De bedragen hoeven niet: die staan in je eindbalans.',
        'zelf': 'Zet hieronder wat je nog meer hebt. Staat alles op je eindbalans en stuur je die mee? Dan mag je dit overslaan. '
                'De boekwaarde vind je op je laatste balans of jaarrekening. Weet je een bedrag niet zeker? Laat het leeg en '
                'stuur de aankoopfactuur mee. Dan zoeken wij het uit.',
    }.get(sit, 'Zet hieronder wat je nog meer hebt. De boekwaarde vind je op je laatste balans of jaarrekening. Weet je een '
               'bedrag niet zeker? Laat het leeg en stuur de aankoopfactuur mee. Dan zoeken wij het uit.')
    f.alinea(intro, grootte=8.6, kleur=TEKST, na=4)
    # Bezittingen staan op een eigen pagina: de lijst vult de rest van die pagina
    rijen = max(4, int((f.y - 60 - LABEL - 11) // (VELD_H + 5))) if getattr(f, 'vul', False) else 4
    if sit == 'starter':
        f.tabel([('Wat is het?', 2.4), ('In gebruik sinds', 1), ('Prijs zonder btw (€)', 1.1)], rijen, 'bezitting')
    elif sit == 'overstap':
        f.tabel([('Wat is het?', 3), ('In gebruik sinds', 1)], rijen, 'bezitting')
    else:
        f.tabel([('Wat is het?', 2.1), ('In gebruik sinds', 1), ('Prijs zonder btw (€)', 1.15), ('Boekwaarde nu (€)', 1)], rijen, 'bezitting')


def deel_cijfers(f, sit):
    if sit == 'zelf':
        sub = ('Dit heet je beginbalans: hoe je bedrijf er financieel voor staat op de dag dat je bij ons begint. Heb je een eindbalans '
               'of jaarcijfers van vorig jaar, of een balans uit je programma? Stuur die mee, dan mag je de bedragen hieronder overslaan.')
    else:
        sub = ('Dit heet je beginbalans: hoe je bedrijf er financieel voor staat op de dag dat je bij ons begint. '
               'Deze bedragen zetten we als beginbalans in je administratie, dus ze moeten kloppen. '
               'Weet je een bedrag niet zeker? Vul het dan niet in, dan zoeken we het samen uit.')
    f.sectie('Je cijfers bij de start', sub)
    f.veld_rij([('Openstaande facturen van klanten (€)', 'debiteuren', 1, 'nog niet betaald'), ('Nog te betalen rekeningen (€)', 'crediteuren', 1, 'aan leveranciers')])
    f.veld_rij([('Btw te betalen of terug te krijgen (€)', 'btw_saldo', 1, 'vorig kwartaal'), ('Voorraad (€)', 'voorraad', 1, 'alleen als je die hebt')])
    f.veld_rij([('Zakelijke lening of schuld: bij wie?', 'lening_bij', 1.5), ('Restschuld (€)', 'lening_rest', 1)])
    f.alinea('Start je niet op 1 januari? Dan hebben we voor je jaarcijfers ook de totalen nodig van dit jaar tot je startdatum.',
             grootte=8.6, kleur=TEKST, na=2)
    f.veld_rij([('Omzet dit jaar tot de startdatum (€)', 'omzet_tot_start', 1, 'zonder btw'), ('Kosten dit jaar tot de startdatum (€)', 'kosten_tot_start', 1, 'zonder btw')])


def deel_vorige_boekhouder(f, sit):
    f.sectie('Je vorige boekhouder', 'Wij vragen je eindbalans, jaarcijfers en ingediende aangiftes bij je vorige boekhouder op. Jij hoeft alleen op te zeggen.')
    f.veld_rij([('Naam kantoor', 'vb_kantoor', 1.3), ('Contactpersoon', 'vb_contact', 1)])
    f.veld_rij([('E-mailadres', 'vb_email', 1.3), ('Telefoon', 'vb_telefoon', 1)])
    f.veld_rij([('Opgezegd per', 'vb_opgezegd', 1, 'datum'), ('Opzegtermijn', 'vb_termijn', 1, 'als je het weet')])
    f.alinea('Wat rondt je vorige boekhouder nog af?', grootte=8.8, font=FM, kleur=INK, na=2)
    f.vinkjes([('Btw-aangifte van het laatste kwartaal', None), ('Jaarcijfers van vorig jaar', None),
               ('Aangifte inkomstenbelasting van vorig jaar', None), ('Weet ik nog niet', None)], 'vb_rondt_af', kolommen=2)


def deel_wwft(f, sit):
    f.sectie('Wettelijke vraag', 'Dit moeten we als boekhouder vragen van de wet (de Wwft). Je antwoord blijft bij ons.')
    f.keuze('Ben jij, of iemand in je directe familie, een politiek prominent persoon?', 'pep', ['Ja', 'Nee'],
            'Bijvoorbeeld een minister, Kamerlid, burgemeester, rechter of ambassadeur, in Nederland of in het buitenland.')


def deel_opmerkingen(f, sit):
    f.sectie('Vragen of opmerkingen')
    vraag = {'starter': 'Waar heb je als starter nog vragen over? Of is er iets wat we moeten weten?'}.get(sit, 'Is er iets wat we moeten weten? Of heb je een vraag?')
    f.veld_rij([(vraag, 'opmerkingen', 1)], hoogte=40 if sit == 'starter' else 56, meerregelig=True)


BASIS_BIJLAGEN = [
    ('Kopie van je identiteitsbewijs', 'Paspoort of ID-kaart. Met de gratis app KopieID maak je een veilige kopie met je BSN afgeschermd.'),
    ('Recent uittreksel van de KvK', 'Te downloaden via kvk.nl.'),
    ('Bankafschrift met je naam en IBAN', 'Een schermafbeelding uit je bankapp is genoeg. Bedragen mag je afdekken.'),
]
BIJLAGEN = {  # indien van toepassing
    'starter': [('Facturen van wat je al kocht', 'Van je auto en je andere bezittingen.')],
    'moneymonk': [('Brief van je voorlopige aanslag', None), ('Jaarcijfers van vorig jaar', 'Als ze niet in MoneyMonk staan.'),
                  ('Aankoopfacturen van je bezittingen', 'Van wat nog niet in MoneyMonk staat.')],
    'zelf': [('Brief van je voorlopige aanslag', None), ('Eindbalans of jaarcijfers van vorig jaar', 'Of een balans uit je programma.'),
             ('Je laatst ingediende btw-aangifte', None), ('Lijst met openstaande facturen', 'Van klanten en van leveranciers.'),
             ('Aankoopfacturen van je bezittingen', 'Van je auto en je andere bezittingen.'), ('Laatste jaarrekening of aangifte inkomstenbelasting', 'Als je de boekwaarde van je bezittingen niet zeker weet.')],
    'handmatig': [('Brief van je voorlopige aanslag', None), ('Je overzicht van dit jaar', 'Je Excel of eigen overzicht met omzet en kosten.'),
                  ('Je laatst ingediende btw-aangifte', 'Als je die zelf hebt gedaan.'), ('Lijst met openstaande facturen', 'Van klanten en van leveranciers.'),
                  ('Aankoopfacturen van je bezittingen', 'Van je auto en je andere bezittingen.'), ('Laatste jaarrekening of aangifte inkomstenbelasting', 'Als je de boekwaarde van je bezittingen niet zeker weet.')],
    'overstap': [('Brief van je voorlopige aanslag', None)],
    '': [('Brief van je voorlopige aanslag', None), ('Eindbalans of jaarcijfers van vorig jaar', None),
         ('Je laatst ingediende btw-aangifte', 'Als je die zelf hebt gedaan.'), ('Lijst met openstaande facturen', 'Van klanten en van leveranciers.'),
         ('Aankoopfacturen van je bezittingen', 'Van je auto en je andere bezittingen.'), ('Laatste jaarrekening of aangifte inkomstenbelasting', 'Als je de boekwaarde van je bezittingen niet zeker weet.')],
}


def deel_bijlagen_en_ondertekening(f, sit):
    sub = 'Vink aan wat je meestuurt.' + (' Je jaarcijfers en aangiftes vragen wij op bij je vorige boekhouder.' if sit == 'overstap' else '')
    f.sectie('Stuur dit mee', sub)
    f.alinea('Verplicht', grootte=9.5, font=FB, kleur=INK, na=2)
    f.vinkjes(BASIS_BIJLAGEN, 'verplicht', kolommen=2)
    f.y -= 4
    f.alinea('Indien van toepassing', grootte=9.5, font=FB, kleur=INK, na=2)
    f.vinkjes(BIJLAGEN[sit], 'bijlage', kolommen=2)
    f.y -= 6
    f.alinea('Ik heb dit formulier naar waarheid ingevuld.', grootte=8.8, font=FM, kleur=INK, na=2)
    f.veld_rij([('Naam', 'onderteken_naam', 1.4), ('Datum', 'onderteken_datum', 1)])
    f.alinea('Mail het ingevulde formulier met de bijlagen naar info@avezaatenevers.nl. Liever even samen invullen? '
             'App of bel ons op 085 060 4363, dan lopen we het in tien minuten door.', grootte=8.6, kleur=MUTED, na=8)


# ---------------------------------------------------------------------------
# De formulieren per startsituatie (zelfde sleutels als op /welkom.html)
# ---------------------------------------------------------------------------
SITUATIES = {
    'starter': dict(label='Net gestart', minuten=10, bonnetjes=False,
                    notitie=('Je bent net gestart', 'Dus geen oude cijfers en geen beginbalans: dit formulier is kort. '
                             'Vul in wat je al weet; de rest regelen we samen.'),
                    delen=[deel_bedrijf, deel_btw, deel_ib, deel_bank, deel_bezittingen,
                           deel_wwft, deel_opmerkingen]),
    'moneymonk': dict(label='Werkt al in MoneyMonk', minuten=10,
                      notitie=('Je werkt al in MoneyMonk', 'Zodra je ons hebt uitgenodigd, kunnen we je administratie in MoneyMonk inzien. Met dit '
                               'formulier controleren we of je gegevens daar volledig en juist zijn.'),
                      delen=[deel_bedrijf, deel_btw, deel_ib, deel_bank, deel_bezittingen, deel_wwft, deel_opmerkingen]),
    'zelf': dict(label='Ander boekhoudprogramma', minuten=15,
                 notitie=('Je komt van een ander boekhoudprogramma', 'We nemen je administratie over in MoneyMonk. Maak een export uit je huidige '
                          'programma en bewaar die zelf: je administratie moet je zeven jaar bewaren.'),
                 delen=[deel_bedrijf, deel_btw, deel_ib, deel_bank, deel_cijfers, deel_bezittingen, deel_wwft, deel_opmerkingen]),
    'handmatig': dict(label='Geen boekhoudprogramma', minuten=20,
                      notitie=('Je werkte zonder boekhoudprogramma', 'In Excel, op papier of met een map bonnetjes: dat is prima. '
                               'Vul de bedragen van je beginbalans in. Weet je een bedrag niet zeker? Vul het dan niet in, dan zoeken we het samen uit. Daarna hoef je zelf niets meer bij te houden.'),
                      delen=[deel_bedrijf, deel_btw, deel_ib, deel_bank, deel_cijfers, deel_bezittingen, deel_wwft, deel_opmerkingen]),
    'overstap': dict(label='Van een andere boekhouder', minuten=10,
                     notitie=('Je stapt over van een andere boekhouder', 'De overdracht regelen wij: je eindbalans en aangiftes vragen we op bij je '
                              'vorige boekhouder.'),
                     delen=[deel_bedrijf, deel_vorige_boekhouder, deel_btw, deel_ib, deel_bank, deel_wwft, deel_opmerkingen]),  # bezittingen: uit de eindbalans van de vorige boekhouder
    '': dict(label='', minuten=15,
             notitie=('Niet alles geldt voor jou', 'Sla over wat niet bij je past. Net gestart of stap je over van een boekhouder? '
                      'Dan mag het deel over je cijfers bij de start leeg blijven.'),
             delen=[deel_bedrijf, deel_btw, deel_ib, deel_bank, deel_cijfers, deel_bezittingen, deel_vorige_boekhouder, deel_wwft, deel_opmerkingen]),
}


def hoogte_van(deel, sit, cfg):
    """Meet hoe hoog een deel wordt door het op een kladformulier te tekenen."""
    import io
    klad = Formulier(io.BytesIO(), cfg['label'], cfg['minuten'])
    klad.meten = True
    klad.y = start = 100000
    deel(klad, sit)
    return start - klad.y


def maak(sit):
    cfg = SITUATIES[sit]
    pad = os.path.join(HIER, '..', 'downloads', f'startformulier-{sit}.pdf' if sit else 'startformulier.pdf')
    os.makedirs(os.path.dirname(pad), exist_ok=True)
    f = Formulier(pad, cfg['label'], cfg['minuten'])
    f.kop()
    f.uitleg_blok(cfg['notitie'], cfg.get('bonnetjes', True))
    # Elk deel komt in zijn geheel op één pagina: past het niet meer, dan begint het op de volgende
    for deel in cfg['delen'] + [deel_bijlagen_en_ondertekening]:
        if deel is deel_bezittingen:  # eigen pagina, de lijst vult de pagina
            if f.y < H - 70:
                f.nieuwe_pagina()
            f.vast = f.vul = True
            deel(f, sit)
            f.vast = f.vul = False
            f.nieuwe_pagina()
            continue
        hoogte = hoogte_van(deel, sit, cfg)
        f.ruimte(hoogte + 4)
        f.vast = hoogte < H - 120  # past het deel op een pagina? Dan binnen het deel niet meer splitsen
        deel(f, sit)
        f.vast = False
    # 'Wat gebeurt er hierna?' alleen als het nog op de laatste pagina past (het staat ook op de welkomstpagina)
    if f.y - hoogte_van(lambda k, s: k.hierna(), sit, cfg) >= 40:
        f.vast = True
        f.hierna()
    f.opslaan()
    print('Gemaakt:', os.path.relpath(pad), '-', f.pagina, "pagina's,", len(f.namen), 'velden')


def maak_module():
    """Schrijft de formulieren per situatie als base64 in netlify/startformulieren.js, zodat de
    welkomstmail ze als bijlage kan meesturen (de interne API draait als edge function en kan
    geen bestanden lezen of de conceptsite ophalen)."""
    import base64, json
    uit = {}
    for sit, cfg in SITUATIES.items():
        if not sit:
            continue
        with open(os.path.join(HIER, '..', 'downloads', f'startformulier-{sit}.pdf'), 'rb') as fh:
            uit[sit] = {'naam': f"Startformulier {cfg['label']}.pdf", 'inhoud': base64.b64encode(fh.read()).decode()}
    pad = os.path.join(HIER, '..', 'netlify', 'startformulieren.js')
    with open(pad, 'w') as fh:
        fh.write('// Gemaakt door scripts/maak-startformulier.py. Niet met de hand aanpassen.\n')
        fh.write('// De startformulieren per situatie (pdf, base64), als bijlage bij de welkomstmail.\n')
        fh.write('export const STARTFORMULIEREN = ' + json.dumps(uit) + ';\n')
    print('Gemaakt:', os.path.relpath(pad), f'({os.path.getsize(pad) // 1024} kB)')


if __name__ == '__main__':
    for sit in SITUATIES:
        maak(sit)
    maak_module()
