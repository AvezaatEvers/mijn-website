#!/usr/bin/env python3
"""Maakt het invulbare startformulier voor nieuwe klanten: downloads/startformulier.pdf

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
UIT = os.path.join(HIER, '..', 'downloads', 'startformulier.pdf')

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
    def __init__(self, pad):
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
        c.drawRightString(B - M, H - 34, 'Startformulier')
        c.setStrokeColor(LIJN); c.setLineWidth(.7); c.line(M, H - 44, B - M, H - 44)
        self.y = H - 66

    def voet(self):
        c = self.c
        c.setFont(F, 7.5); c.setFillColor(MUTED)
        c.drawString(M, 26, 'Avezaat & Evers  ·  info@avezaatenevers.nl  ·  085 060 4363 (ook WhatsApp)  ·  avezaatenevers.nl')
        c.drawRightString(B - M, 26, f'Pagina {self.pagina}')

    def ruimte(self, nodig):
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
        c.drawString(M, H - 46, 'Avezaat ')
        x = M + stringWidth('Avezaat ', FB, 11)
        c.setFillColor(ACCENT); c.drawString(x, H - 46, '&')
        c.setFillColor(INK); c.drawString(x + stringWidth('& ', FB, 11), H - 46, 'Evers')
        c.setFont(FB, 30); c.setFillColor(INK); c.drawString(M, H - 100, 'Startformulier')
        c.setFont(F, 11); c.setFillColor(TEKST)
        c.drawString(M, H - 122, 'Alles wat we van je nodig hebben om je administratie goed te starten.')
        c.setFont(F, 9); c.setFillColor(MUTED)
        c.drawString(M, H - 140, 'Je kunt dit formulier op je computer invullen. Het duurt ongeveer 15 minuten.')
        # Naam bovenaan
        self.y = H - 160
        self.veld_rij([('Je naam', 'naam', 1), ('Bedrijfsnaam', 'bedrijfsnaam', 1)], achtergrond=white)
        self.y = H - 236

    def uitleg_blok(self):
        """Hoe het werkt + welke delen je mag overslaan."""
        c = self.c
        stappen = [
            ('Vul in wat je weet.', 'Weet je iets niet of heb je het niet? Laat het leeg. We lopen het samen door.'),
            ('Sla het op.', 'In Voorvertoning op de Mac of in Adobe Acrobat Reader: Bestand > Bewaar.'),
            ('Stuur het naar ons.', 'Mail het naar info@avezaatenevers.nl, samen met de bijlagen van deel 9.'),
        ]
        self.ruimte(70)
        kol = (W - 20) / 3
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
        self.y = top - 68

        # Overslaan per situatie
        rijen = [
            ('Net gestart', 'Sla deel 5 (je cijfers bij de start) en deel 7 (vorige boekhouder) over.'),
            ('Werkt al in MoneyMonk', 'Sla deel 5 en deel 7 over. Je cijfers zien we in MoneyMonk.'),
            ('Ander boekhoudprogramma', 'Sla deel 7 over. Heb je een eindbalans? Stuur die mee, dan mag deel 5 ook leeg blijven.'),
            ('Geen boekhoudprogramma', 'Sla deel 7 over. Vul deel 5 zo goed als het gaat in.'),
            ('Van een andere boekhouder', 'Deel 5 mag leeg blijven: de eindbalans vragen wij op bij je vorige boekhouder.'),
        ]
        hoogte = 30 + len(rijen) * 17
        self.ruimte(hoogte + 10)
        top = self.y
        c.setFillColor(VELD); c.setStrokeColor(LIJN); c.setLineWidth(.8)
        c.roundRect(M, top - hoogte, W, hoogte, 10, stroke=1, fill=1)
        c.setFillColor(INK); c.setFont(FB, 9.5)
        c.drawString(M + 14, top - 19, 'Niet alles geldt voor jou')
        yy = top - 38
        for s, u in rijen:
            c.setFont(FM, 8.4); c.setFillColor(ACCENT); c.drawString(M + 14, yy, s)
            c.setFont(F, 8.4); c.setFillColor(TEKST); c.drawString(M + 150, yy, u)
            yy -= 17
        self.y = top - hoogte - 14

        # Geen bonnetjes van vroeger
        self.ruimte(40)
        top = self.y
        c.setFillColor(HexColor('#F0FDF4')); c.roundRect(M, top - 34, W, 34, 10, stroke=0, fill=1)
        c.setFillColor(HexColor('#166534')); c.setFont(FB, 8.6)
        c.drawString(M + 14, top - 14.5, 'Goed om te weten:')
        c.setFont(F, 8.6)
        c.drawString(M + 14 + stringWidth('Goed om te weten: ', FB, 8.6), top - 14.5, 'bonnetjes en facturen van de periode vóór je bij ons kwam, hoef je niet te sturen.')
        c.drawString(M + 14, top - 26.5, 'Die bewaar je zelf, zeven jaar lang. Wij hebben alleen de totalen nodig die op dit formulier staan.')
        self.y = top - 50

    def sectie(self, nummer, titel, sub=None, nodig=150):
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
        hoogte = 44 + len(stappen) * 30
        self.ruimte(hoogte + 8)
        top = self.y
        c.setFillColor(TINT); c.roundRect(M, top - hoogte, W, hoogte, 12, stroke=0, fill=1)
        c.setFillColor(INK); c.setFont(FB, 11.5); c.drawString(M + 18, top - 24, 'Wat gebeurt er hierna?')
        yy = top - 50
        for i, (t, u) in enumerate(stappen):
            c.setFillColor(white); c.circle(M + 28, yy + 3, 9, stroke=0, fill=1)
            c.setFillColor(ACCENT); c.setFont(FB, 8.5); c.drawCentredString(M + 28, yy, str(i + 1))
            c.setFillColor(INK); c.setFont(FM, 9); c.drawString(M + 46, yy + 4, t)
            c.setFillColor(TEKST); c.setFont(F, 8.2); c.drawString(M + 46, yy - 8, u)
            yy -= 30
        self.y = top - hoogte - 10

    def opslaan(self):
        self.voet()
        self.c.save()


def maak():
    os.makedirs(os.path.dirname(UIT), exist_ok=True)
    f = Formulier(UIT)
    f.kop()
    f.uitleg_blok()

    # 1
    f.sectie(1, 'Jij en je bedrijf')
    f.veld_rij([('KvK-nummer', 'kvk', 1), ('Startdatum van je bedrijf', 'startdatum_bedrijf', 1, 'zoals bij de KvK'), ('Telefoon', 'telefoon', 1)])
    f.veld_rij([('Adres van je bedrijf', 'adres', 2), ('Postcode en plaats', 'postcode_plaats', 1.3)])
    f.veld_rij([('E-mailadres', 'email', 1.3), ('Wanneer start je bij ons?', 'startdatum_ae', 1, 'datum, als je het weet')])
    f.veld_rij([('Wat doe je? Vertel in een paar woorden wat je bedrijf doet en voor wie.', 'omschrijving', 1)], hoogte=38, meerregelig=True)
    f.keuze('Werk je daarnaast ook in loondienst?', 'loondienst', ['Ja', 'Nee'])

    # 2
    f.sectie(2, 'Btw', 'Je btw-id en omzetbelastingnummer staan in de brief die je van de Belastingdienst kreeg na je inschrijving bij de KvK.')
    f.veld_rij([('Btw-id', 'btw_id', 1, 'begint met NL, eindigt op B01 of B02'), ('Omzetbelastingnummer', 'ob_nummer', 1)])
    f.keuze('Gebruik je de kleineondernemersregeling (KOR)?', 'kor', ['Ja', 'Nee', 'Weet ik niet'], 'Met de KOR reken je geen btw op je facturen.')
    f.keuze('Heb je klanten in andere EU-landen?', 'icp', ['Ja', 'Nee'])
    f.alinea('Over welke kwartalen van dit jaar is de btw-aangifte al ingediend?', grootte=8.8, font=FM, kleur=INK, na=2)
    f.vinkjes([('1e kwartaal', None), ('2e kwartaal', None), ('3e kwartaal', None), ('4e kwartaal', None)], 'btw_ingediend', kolommen=4)
    f.veld_rij([('Wie doet de btw-aangifte van het lopende kwartaal?', 'btw_lopend', 1, 'bijvoorbeeld: jij zelf, je vorige boekhouder of wij')])

    # 3
    f.sectie(3, 'Inkomstenbelasting')
    f.keuze('Betaal je dit jaar een voorlopige aanslag inkomstenbelasting?', 'voorlopige_aanslag', ['Ja', 'Nee', 'Weet ik niet'],
            'Dat is een brief van de Belastingdienst waarmee je de belasting per maand vooruit betaalt.')
    f.veld_rij([('Zo ja: bedrag per maand', 'va_per_maand', 1, '€'), ('Of het totaalbedrag voor het jaar', 'va_totaal', 1, '€')])
    f.keuze('Heb je een fiscaal partner?', 'partner', ['Ja', 'Nee'], 'Meestal je echtgenoot, geregistreerd partner of iemand met wie je samenwoont en een koophuis hebt.')
    f.keuze('Zo ja: willen we ook de aangifte van je partner doen?', 'partner_aangifte', ['Ja', 'Nee', 'Bespreken'], 'Dat kost € 150 per jaar.')
    f.keuze('Werk je naar verwachting minstens 1.225 uur per jaar aan je bedrijf?', 'urencriterium', ['Ja', 'Nee', 'Weet ik niet'],
            'Dat is het urencriterium voor de zelfstandigenaftrek: gemiddeld ruim 23,5 uur per week.')
    f.keuze('Wie doet de aangifte inkomstenbelasting over vorig jaar?', 'ib_vorig_jaar', ['Jullie', 'Vorige boekhouder', 'Ik zelf', 'Niet nodig'])

    # 4
    f.sectie(4, 'Bank en auto', 'Vermeld al je zakelijke rekeningen, ook een spaarrekening voor de belasting. Het saldo vul je in per de datum waarop wij beginnen.')
    f.tabel([('Bank', 1), ('IBAN', 2.1), ('Saldo op de startdatum (€)', 1.3)], 3, 'rekening')
    f.veld_rij([('Contant geld in je kas op de startdatum (€)', 'kas', 1, 'alleen als je met contant geld werkt')])
    f.keuze('Betaal je weleens zakelijke kosten met je privérekening?', 'prive_betalingen', ['Ja', 'Nee', 'Soms'],
            'Geen probleem, maar dan weten we dat we die apart moeten opvragen.')
    f.keuze('Welke auto gebruik je voor je werk?', 'auto', ['Geen', 'Privéauto', 'Auto van de zaak'])
    f.veld_rij([('Kenteken', 'kenteken', 1, 'als je een auto gebruikt'), ('Merk en type', 'auto_type', 1.4)])

    # 5
    f.sectie(5, 'Je cijfers bij de start',
             'Dit heet je beginbalans: hoe je bedrijf er financieel voor staat op de dag dat wij beginnen. Heb je een eindbalans of '
             'jaarcijfers van vorig jaar? Stuur die mee, dan mag je de bedragen hieronder overslaan. Een schatting is ook goed.')
    f.veld_rij([('Openstaande facturen van klanten (€)', 'debiteuren', 1, 'nog niet betaald'), ('Nog te betalen rekeningen (€)', 'crediteuren', 1, 'aan leveranciers')])
    f.veld_rij([('Btw te betalen of terug te krijgen (€)', 'btw_saldo', 1, 'vorig kwartaal'), ('Voorraad (€)', 'voorraad', 1, 'alleen als je die hebt')])
    f.veld_rij([('Zakelijke lening of schuld: bij wie?', 'lening_bij', 1.5), ('Restschuld (€)', 'lening_rest', 1)])
    f.ruimte(230)  # uitleg en tabel bij elkaar houden
    f.alinea('Je bezittingen: alles wat je voor je bedrijf kocht vanaf € 450 (zonder btw) en dat langer dan een jaar meegaat, '
             'zoals een laptop, gereedschap, machines of een bus. Een auto van de zaak hoort er ook bij.',
             grootte=8.6, kleur=TEKST, na=4)
    f.tabel([('Wat is het?', 2.4), ('Aankoopdatum', 1), ('Prijs zonder btw (€)', 1.1)], 6, 'bezitting')

    # 6
    f.sectie(6, 'Wettelijke vraag', 'Als boekhouder zijn we volgens de wet (de Wwft) verplicht dit te vragen. Je antwoord blijft bij ons.')
    f.keuze('Ben jij, of iemand in je directe familie, een politiek prominent persoon?', 'pep', ['Ja', 'Nee'],
            'Bijvoorbeeld een minister, Kamerlid, burgemeester, rechter of ambassadeur, in Nederland of in het buitenland.')

    # 7
    f.sectie(7, 'Je vorige boekhouder', 'Alleen als je overstapt van een andere boekhouder. Wij vragen je gegevens bij hem of haar op.')
    f.veld_rij([('Naam kantoor', 'vb_kantoor', 1.3), ('Contactpersoon', 'vb_contact', 1)])
    f.veld_rij([('E-mailadres', 'vb_email', 1.3), ('Telefoon', 'vb_telefoon', 1)])
    f.veld_rij([('Opgezegd per', 'vb_opgezegd', 1, 'datum'), ('Opzegtermijn', 'vb_termijn', 1, 'als je het weet')])
    f.alinea('Wat rondt je vorige boekhouder nog af?', grootte=8.8, font=FM, kleur=INK, na=2)
    f.vinkjes([('Btw-aangifte van het laatste kwartaal', None), ('Jaarcijfers van vorig jaar', None),
               ('Aangifte inkomstenbelasting van vorig jaar', None), ('Weet ik nog niet', None)], 'vb_rondt_af', kolommen=2)

    # 8
    f.sectie(8, 'Vragen of opmerkingen')
    f.veld_rij([('Is er iets wat we moeten weten? Of heb je een vraag?', 'opmerkingen', 1)], hoogte=56, meerregelig=True)

    # 9
    f.sectie(9, 'Stuur dit mee', 'Vink aan wat je meestuurt. Wat niet voor jou geldt, sla je over.')
    f.vinkjes([
        ('Kopie van je identiteitsbewijs', 'Paspoort of ID-kaart. Met de gratis app KopieID maak je een veilige kopie met je BSN afgeschermd.'),
        ('Recent uittreksel van de KvK', 'Te downloaden via kvk.nl.'),
        ('Bankafschrift met je naam en IBAN', 'Een schermafbeelding uit je bankapp is genoeg. Bedragen mag je afdekken.'),
        ('Brief van je voorlopige aanslag', 'Als je die hebt.'),
        ('Eindbalans of jaarcijfers van vorig jaar', 'Als je die hebt. Bij een overstap vragen wij ze op.'),
        ('Je laatst ingediende btw-aangifte', 'Als je die zelf hebt gedaan.'),
        ('Lijst met openstaande facturen', 'Van klanten en van leveranciers, als je die hebt.'),
        ('Overzicht van je omzet en kosten van dit jaar', 'Alleen als je zonder boekhoudprogramma werkte: je Excel of je eigen overzicht.'),
    ], 'bijlage', kolommen=2)

    # Ondertekening
    f.y -= 6
    f.alinea('Ik heb dit formulier naar waarheid ingevuld.', grootte=8.8, font=FM, kleur=INK, na=2)
    f.veld_rij([('Naam', 'onderteken_naam', 1.4), ('Datum', 'onderteken_datum', 1)])
    f.alinea('Mail het ingevulde formulier met de bijlagen naar info@avezaatenevers.nl. Liever even samen invullen? '
             'App of bel ons op 085 060 4363, dan lopen we het in tien minuten door.', grootte=8.6, kleur=MUTED, na=14)
    f.hierna()
    f.opslaan()
    print('Gemaakt:', os.path.relpath(UIT), '-', f.pagina, "pagina's,", len(f.namen), 'velden')


if __name__ == '__main__':
    maak()
