#!/usr/bin/env python3
"""Zostaví texty štúdie, HTML zdroj výsledného dokumentu a sprievodný list.

Výstupy:
  studia/01-program.md, studia/02-poloha-a-skoly.md
  studia/zdroj/Hmotova-studia-Levocska-11.html  → studia/Hmotova-studia-Levocska-11.pdf (skripty/pdf.cjs)
  studia/zdroj/Sprievodny-list-UKS.html         → studia/Sprievodny-list-UKS.pdf
  studia/zdroj/Vykresova-priloha-A3.html        → studia/Vykresova-priloha-A3.pdf
  studia/zdroj/odvodene.json
"""
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import obsah as O
from spolocne import KOREN, K, V, D, E, c, eur, mil, m2, pct, e, od, do_md, do_html, uloz_odvodene, NBSP

STUDIA = os.path.join(KOREN, "studia")
ZDROJ = os.path.join(STUDIA, "zdroj")
DATUM = "3. 12. 2026"
OZN = "Hmotová štúdia – nie je projektová dokumentácia"
C = V["C"]
# výkresová príloha A3: poradie listov (súbor, popis)
VYKRESY_A3 = [("../vykresy/01-situacia-C.svg", "Výkres č. 1 – situácia, variant C"),
              ("../vykresy/01a-situacia-A.svg", "Výkres č. 1.a – situácia, variant A"),
              ("../vykresy/01b-situacia-B.svg", "Výkres č. 1.b – situácia, variant B"),
              ("../vykresy/03-rezy-C.svg", "Výkres č. 3 – rezy, variant C"),
              ("../vykresy/06-etapy-C.svg", "Výkres č. 6 – etapy, variant C"),
              ("../vykresy/07-bilancie.svg", "Výkres č. 7 – bilancie"),
              ("../mapa-skoly.svg", "Mapa škôl a dostupnosti")]
N_LISTOV = len(VYKRESY_A3)
# Prepínač obsahu – vlastník ho môže zmeniť pred odoslaním (pozri studia/PRED-ODOSLANIM.md).
# Údaje predkladateľa (sídlo, IČO, DIČ, IČ DPH, konateľ, telefón, e-mail) poskytol vlastník 8. 12. 2026. Sú v súbore
# podklady/predkladatel.json, ktorý nie je vo verejnom repozitári; bez neho ostanú v liste polia na doplnenie.
_PR_CESTA = os.path.join(KOREN, "podklady", "predkladatel.json")
PR = json.load(open(_PR_CESTA, encoding="utf-8")) if os.path.exists(_PR_CESTA) else None
if PR and PR["ico"] != str(E["pdf_dlznika"]["ico"]["hodnota"]):
    sys.exit("IČO v podklady/predkladatel.json sa nezhoduje s IČO vlastníka v podklady/udaje-externe.json")
PREDKLADATEL = PR["nazov"] if PR else "BauHausEurope s. r. o."   # zhoduje sa s vlastníkom podľa podkladu (PDF s. 1)
MIESTO_LISTU = "Banská Bystrica"          # podľa sídla predkladateľa; zmeňte, ak sa list podpisuje inde
DATUM_LISTU = "8. 12. 2026"               # údaj vlastníka („dnešný dátum“, 8. 12. 2026)
KUPNA_CENA = "dohodou"                    # údaj vlastníka z 5. 12. 2026; suma sa v dokumentoch neuvádza
REALISTICKE = True     # True: realistické obrazy z generátora (AI); False: len rendery 3D modelu hmôt z dát štúdie
LETECKY_ZABER = True   # True: strana s leteckým záberom okolia (Google Maps) a náhľady „render v leteckom zábere“, ak sú súbory k dispozícii
FOTO_SKOL = True       # True: fotografie škôl prevzaté z verejných webov (autorské práva tretích osôb – pozri studia/PRED-ODOSLANIM.md)
POPIS_3D = ("Realistický obraz vytvoril generátor obrazu (AI) z renderu 3D modelu hmôt a z leteckého záberu okolia (Google Maps). Zo štúdie sú prevzaté polohy, "
            "pôdorysy, výšky a počty podlaží domov, cesty a plochy v areáli; fasády, materiály a zeleň sú ilustračné, okolie je vykreslené podľa "
            "leteckého záberu a v detailoch sa od skutočnosti líši." if REALISTICKE else
            "Render 3D modelu hmôt z dát štúdie. Okolité budovy: pôdorysy z OpenStreetMap, výšky sú odhad; hranica areálu je orientačná, vozidlá sú ilustračné.")


def nz(t):
    """Nedeliteľné medzery v názve firmy, PSČ a telefónnom čísle."""
    t = t.replace("s. r. o.", "s.&nbsp;r.&nbsp;o.")
    t = re.sub(r"(?<=\d) (?=\d)", "&nbsp;", t)
    return t


def predklada_titul():
    if PR:
        return nz(f"{PR['nazov']}, {PR['sidlo']}, IČO {PR['ico']} – vlastník areálu")
    return nz(f"{PREDKLADATEL} – vlastník areálu")


def hlavicka_listu():
    if PR:
        return nz(f"<b>{PR['nazov']}</b> · {PR['sidlo']}<br>"
                  f"IČO {PR['ico']} · DIČ {PR['dic']} · IČ DPH {PR['ic_dph']} ({PR['dph']})<br>"
                  f"{PR['funkcia']} {PR['konatel']} · tel. {PR['telefon']} · {PR['email']}")
    return nz(f"<b>{PREDKLADATEL}</b> · [doplní vlastník – sídlo, IČO, kontaktná osoba, telefón, e-mail]")


def podpis_listu():
    if PR:
        return nz(f"{PR['konatel']}, {PR['funkcia']}<br>{PR['nazov']}")
    return nz(f"[meno, funkcia, podpis – doplní vlastník]<br>{PREDKLADATEL}")


def zapis(cesta, text):
    os.makedirs(os.path.dirname(cesta), exist_ok=True)
    with open(cesta, "w", encoding="utf-8") as f:
        f.write(text)
    print("  ", os.path.relpath(cesta, KOREN))


# ---------------------------------------------------------------- markdown
def md_program():
    b = [("h1", "Program a kapacita – Levočská 11, Stará Ľubovňa"),
         ("p", f"*{OZN}. Generované skriptom `skripty/dokumenty.py` z `vypocet/kapacita.json` ({DATUM}); text neupravujte ručne – zmeňte vstupy a spustite `skripty/vsetko.sh`. "
               "Sumy sú bez DPH, ak nie je uvedené inak. Značka v hranatých zátvorkách je zdroj údaja.*"),
         ("h2", "1. Domácnosti a potreba bytov")] + O.program_domacnosti() + \
        [("h2", "2. Bytový mix a zákonné limity")] + O.program_limity() + \
        [("h2", "3. Občianska vybavenosť")] + O.program_vybavenost() + \
        [("h2", "4. Varianty")] + O.varianty_popis() + [O.tab_varianty()] + \
        [("p", "Náklady sú **odhad**: jednotkové ceny 600 a 1 200 €/m² sú údaje vlastníka bez rozpočtu a ponúk [[PDF s. 8, 12, 18]]; bez kúpnej ceny areálu a bez dočasných modulov. "
               "Výkresy: `studia/vykresy/`.")] + \
        [("h2", "5. Regulatívy mesta a výnimky")] + O.regulativy_a_parkovanie() + \
        [("h2", "6. Posúdenie podľa zásad desegregácie a inklúzie")] + O.desegregacia() + \
        [("h2", "7. Odporúčanie")] + O.odporucanie() + \
        [("h2", "8. Etapy odporúčaného variantu")] + O.etapy_text() + \
        [("h2", "9. Náklady – odhad")] + O.naklady_text()
    return do_md(b)


def md_poloha():
    b = [("h1", "Poloha a dostupnosť škôl – Levočská 11, Stará Ľubovňa"),
         ("p", f"*{OZN}. Generované skriptom `skripty/dokumenty.py` z `podklady/poloha/dostupnost.json` a `podklady/udaje-externe.json` ({DATUM}). "
               "Mapa: `studia/mapa-skoly.svg` a `.png`.*"),
         ("h2", "1. Poloha areálu")] + O.poloha_uvod() + \
        [("h2", "2. Dostupnosť služieb a dopravy"), O.tab_sluzby()] + O.poloha_doprava() + \
        [("h2", "3. Školy a školské zariadenia"), O.tab_skoly(),
         ("p", "Zdroje počtov: register škôl CVTI k 15. 9. 2025, weby škôl a mesto Stará Ľubovňa k 1. 9. 2026 – podrobne v `podklady/udaje-externe.json` "
               "a `podklady/skoly-a-sluzby-reserse.md`. Údaje elokovaných pracovísk sú súčasťou počtu materskej školy, ku ktorej patria.")] + \
        O.skoly_overenie() + [("h2", "4. Deti podľa veku a kapacity")] + O.skoly_kapacity() + \
        [("img", "mapa-skoly.png", "Mapa škôl a dostupnosti – izochróny 5, 10 a 15 minút chôdze")]
    return do_md(b)


# ---------------------------------------------------------------- HTML
CSS = """
@page { size: A4 landscape; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: 'Inter', 'DejaVu Sans', sans-serif; font-size: 8.6pt; line-height: 1.38; color: #1c1c1c; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.p { width: 297mm; height: 210mm; padding: 11mm 13mm 12mm 13mm; position: relative; page-break-after: always; overflow: hidden; }
.p:last-child { page-break-after: auto; }
.pat { position: absolute; left: 13mm; right: 13mm; bottom: 5.5mm; font-size: 6.6pt; color: #666; display: flex; justify-content: space-between; border-top: 0.3mm solid #ccc; padding-top: 1.2mm; }
h1 { font-size: 16pt; margin: 0 0 3mm 0; font-weight: 700; letter-spacing: -0.01em; }
h1 .k { color: #8a2b1d; margin-right: 2.5mm; }
h2 { font-size: 11pt; margin: 3mm 0 1.6mm 0; }
h3 { font-size: 9.2pt; margin: 2.6mm 0 1.2mm 0; color: #8a2b1d; }
p { margin: 0 0 1.7mm 0; }
ul { margin: 0 0 1.7mm 0; padding-left: 4.2mm; }
li { margin-bottom: 1.0mm; }
.z { color: #6a6a6a; font-size: 0.86em; }
code { font-family: 'DejaVu Sans Mono', monospace; font-size: 0.88em; color: #444; }
table { border-collapse: collapse; width: 100%; margin: 0 0 2.2mm 0; font-size: 7.7pt; line-height: 1.28; }
th { background: #232323; color: #fff; text-align: left; padding: 1.1mm 1.6mm; font-weight: 600; vertical-align: bottom; }
td { padding: 0.9mm 1.6mm; border-bottom: 0.2mm solid #d6d6d6; vertical-align: top; }
tbody tr:nth-child(even) td { background: #f6f5f2; }
table.tnum td:not(:nth-child(2)), table.tnum th:not(:nth-child(2)) { text-align: right; white-space: nowrap; }
table.tnum td:nth-child(1), table.tnum th:nth-child(1) { text-align: left; }
table.tvar td:not(:first-child), table.tvar th:not(:first-child) { text-align: right; }
table.tvar td:last-child, table.tvar th:last-child { background: #eaf3e6; color: #111; }
table.tvar th:last-child { background: #2d6a2f; color: #fff; }
table.tnakl td:nth-child(n+3), table.tnakl th:nth-child(n+3) { text-align: right; white-space: nowrap; }
table.tnakl td:nth-child(2) { color: #555; font-size: 0.93em; }
table.t3 td:nth-child(1) { width: 23%; font-weight: 600; } table.t3 td:nth-child(3) { width: 21%; color: #555; font-size: 0.93em; }
table.t2 td:nth-child(1) { width: 55%; }
table.t3v td:nth-child(1) { width: 40%; } table.t3v td:nth-child(2) { width: 8%; white-space: nowrap; text-align: right; } table.t3v td:nth-child(3) { color: #555; }
table.t4 td:nth-child(1) { width: 19%; font-weight: 600; } table.t4 td:nth-child(4) { color: #555; font-size: 0.93em; width: 24%; }
table.t3r td:nth-child(1) { width: 19%; font-weight: 600; } table.t3r td:nth-child(2) { width: 38%; }
.g2 > div, .g64 > div, .g46 > div { min-width: 0; }
table.tnum td:last-child { white-space: normal; }
table.tnum th { white-space: normal !important; }
.mal table.tnum td, .mal table.tnum th { padding-left: 1.0mm; padding-right: 1.0mm; }
table.t2v td:nth-child(2) { white-space: nowrap; text-align: right; width: 22%; }
.g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 7mm; }
.g64 { display: grid; grid-template-columns: 58fr 42fr; gap: 7mm; }
.g46 { display: grid; grid-template-columns: 42fr 58fr; gap: 7mm; }
.vy { display: flex; flex-direction: column; align-items: center; }
.vy img { width: 241mm; height: auto; border: 0.2mm solid #bbb; }
.vy2 img { width: 132mm; height: auto; border: 0.2mm solid #bbb; }
figure { margin: 0; } figcaption { font-size: 7pt; color: #555; margin-top: 1mm; }
.box { border: 0.3mm solid #8a2b1d; background: #fbf3f1; padding: 2.2mm 3mm; margin: 0 0 2.2mm 0; }
.box p:last-child, .box ul:last-child { margin-bottom: 0; }
.tit { display: flex; flex-direction: column; justify-content: space-between; height: 100%; }
.tit h1 { font-size: 30pt; line-height: 1.1; margin: 0 0 5mm 0; }
.tit .pod { font-size: 13pt; color: #333; max-width: 210mm; }
.tit .ozn { background: #232323; color: #fff; font-weight: 700; padding: 2.5mm 4mm; display: inline-block; letter-spacing: 0.04em; font-size: 9.5pt; text-transform: uppercase; }
.tit table { width: 175mm; font-size: 8.6pt; }
.tit td:first-child { width: 42mm; color: #555; }
.gantt { margin: 1mm 0 3mm 0; font-size: 7.6pt; }
.gr { display: flex; align-items: center; margin-bottom: 1.1mm; }
.gn { width: 76mm; padding-right: 2mm; }
.gt { flex: 1; position: relative; height: 5.4mm; background: #efeeea; }
.gb { position: absolute; top: 0; height: 100%; color: #fff; font-weight: 600; padding-left: 1.5mm; line-height: 5.4mm; white-space: nowrap; overflow: hidden; }
.go { background: none; } .go span { position: absolute; top: 0; transform: translateX(-50%); color: #555; }
.mal { font-size: 7.6pt; } .mal table { font-size: 7.2pt; }
.obsah td { border: none; padding: 0.7mm 1.6mm; background: none !important; }
table.tvek td:nth-child(2), table.tvek th:nth-child(2) { text-align: right; width: 16%; }
table.tvek td:nth-child(1) { white-space: nowrap; width: 20%; }
.titg { display: grid; grid-template-columns: 1fr 134mm; gap: 8mm; align-items: center; }
.titg figure img { width: 134mm; height: auto; display: block; border: 0.2mm solid #bbb; }
.titg h1 { font-size: 26pt; }
.gv { display: grid; grid-template-columns: 160mm 1fr; gap: 6mm; }
.gv > div:last-child .ob img { width: 88mm; }
.gv > div, .gd > div { min-width: 0; }
.gd { display: grid; grid-template-columns: 1fr 72mm; gap: 5mm; margin-top: 2mm; }
.ob img { width: 100%; height: auto; display: block; border: 0.2mm solid #bbb; }
.ob { margin-bottom: 2mm; }
.g46 .gn { width: 58mm; }
.uz { font-size: 7.2pt; } .uz table { font-size: 6.9pt; } .uz li { margin-bottom: 0.6mm; }
.pvy img { width: 236mm; height: auto; border: 0.2mm solid #bbb; display: block; }
.pvy { display: flex; flex-direction: column; align-items: center; }
.gz { display: grid; grid-template-columns: 143mm 1fr; gap: 6mm; }
.gz > div { min-width: 0; }
.gf { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2.6mm 3.5mm; margin: 1mm 0 2mm 0; }
.gf figure { min-width: 0; }
.gf img { width: 100%; height: 32mm; object-fit: cover; display: block; border: 0.2mm solid #bbb; }
.gf figcaption { font-size: 6.6pt; line-height: 1.25; margin-top: 0.7mm; color: #1c1c1c; }
.gf figcaption .z { font-size: 0.95em; }
"""


def strana(cislo_kap, nadpis, telo, trieda=""):
    hl = f'<h1><span class="k">{cislo_kap}</span>{nadpis}</h1>' if nadpis else ""
    return f'<section class="p {trieda}">{hl}{telo}<div class="pat"><span>{OZN} · Sociálne nájomné bývanie, Levočská 11, Stará Ľubovňa</span><span>strana @@S@@ / @@N@@</span></div></section>'


def vykres(subor, popis, trieda="vy", sirka=None):
    st = f' style="width:{sirka}mm"' if sirka else ""
    return f'<div class="{trieda}"><figure><img src="../vykresy/{subor}"{st} alt="{popis}"><figcaption>{popis}</figcaption></figure></div>'


def obraz(kod, pohlad=""):
    """Súbor s 3D obrazom variantu: realistický obraz z generátora, alebo render 3D modelu (prepínač REALISTICKE)."""
    return f"{kod}-{'realisticky' if REALISTICKE else 'render'}{pohlad}.jpg"


def fig_3d(kod, pohlad="", popis=""):
    return (f'<figure class="ob"><img src="../vizualizacia/{obraz(kod, pohlad)}" alt="3D obraz variantu {kod}">'
            f'<figcaption>{popis} {POPIS_3D}</figcaption></figure>')


def je(cesta):
    """Je súbor (cesta od priečinka studia/) k dispozícii? Obrazy s obsahom tretích osôb nie sú v repozitári."""
    return os.path.exists(os.path.join(STUDIA, cesta))


def fotky_skol():
    """Fotografie škôl do štúdie (podklady/foto-skoly/zaznam.json), ku ktorým je k dispozícii zmenšená kópia
    (skripty/foto_skoly.py), a školy bez fotografie s výrezom leteckého záberu; zoradené podľa čísla na mape škôl."""
    cesta = os.path.join(KOREN, "podklady", "foto-skoly", "zaznam.json")
    if not (FOTO_SKOL and os.path.exists(cesta)):
        return []
    with open(cesta, encoding="utf-8") as f:
        z = json.load(f)
    von = []
    for r in z:
        if r.get("do_studie") and je(f"foto-skoly/{r['kod']}.jpg"):
            von.append((r, f"{r['kod']}.jpg"))
        elif r.get("zaber") and LETECKY_ZABER and je(f"foto-skoly/{r['zaber']}"):
            von.append((r, r["zaber"]))
    return sorted(von, key=lambda x: O.cislo(x[0]["ciel"]))


def strany_okolie():
    """Strany s leteckými zábermi okolia (Google Maps) a s fotografiami škôl; len tie, ku ktorým sú obrazy k dispozícii."""
    H = do_html
    von = []
    siroky, blizky = LETECKY_ZABER and je("letecky-zaber-okolie.jpg"), LETECKY_ZABER and je("letecky-zaber-areal.jpg")
    if siroky or blizky:
        lavy = ('<figure class="ob"><img src="../letecky-zaber-okolie.jpg" alt="Letecký záber okolia areálu">'
                '<figcaption>Okolie areálu so školami a službami. Čísla značiek zodpovedajú mape škôl na predchádzajúcej strane; '
                'zdroj záberu a práva sú uvedené v páse pod záberom.</figcaption></figure>') if siroky else ""
        pravy = ('<figure class="ob"><img src="../letecky-zaber-areal.jpg" alt="Letecký záber areálu zblízka">'
                 '<figcaption>Areál a bezprostredné okolie zblízka: Levočská ulica na západe, tok Jakubianka na východe.</figcaption></figure>'
                 + H([("p", "Zábery ukazujú stav, aký Google Maps zobrazoval v deň stiahnutia [[web – Google Maps, satelitná vrstva, 3. 12. 2026; záznam v podklady/foto-okolie/]]; "
                            "dátum snímania Google neuvádza, stav na mieste môže byť iný. Z týchto záberov je odvodené okolie v 3D obrazoch variantov: "
                            "farby striech a polohy stromov v 3D modeli a podklad terénu v renderoch [[výpočet – skripty/okolie_z_fotky.py]]. "
                            "Výšky okolitých budov zo záberu určiť nemožno, v modeli sú [[odhad]].")])) if blizky else ""
        von.append(strana("2", "Okolie areálu – letecké zábery", f'<div class="gz"><div>{lavy}</div><div>{pravy}</div></div>', "mal"))
    fotky = fotky_skol()
    if fotky:
        obr = []
        for r, subor in fotky:
            hl = f'<b>{O.cislo(r["ciel"])} · {r["popis"]}</b> – {O.tr(r["ciel"])}'
            if subor == r.get("zaber"):
                with open(os.path.join(KOREN, r["zaber_zdroj"]), encoding="utf-8") as f:
                    prava = json.load(f)["prava"]
                pod = f'Letecký záber: Google Maps. {prava}. {r["poznamka_studia"][0].upper() + r["poznamka_studia"][1:]}.'
            else:
                pozn = f"; {r['poznamka_studia']}" if r.get("poznamka_studia") else ""
                rok = f"snímka z roku {r['rok']}" if r["rok"] != "nezistený" else "rok snímky nezistený"
                pod = f'Foto: {r["zdroj_kratko"]}; {rok}{pozn}.'
            obr.append(f'<figure><img src="../foto-skoly/{subor}" alt="{r["popis"]}">'
                       f'<figcaption>{hl}<br><span class="z">{pod}</span></figcaption></figure>')
        telo = (H([("p", "Fotografie budov škôl a školských zariadení sú prevzaté z verejných webových stránok škôl, mesta a médií "
                         "[[web – zoznam so zdrojmi v podklady/foto-skoly/zaznam.json, stiahnuté 3. 12. 2026]]. Pri každej je číslo školy na mape škôl, "
                         "pešia trasa z areálu a čas chôdze [[výpočet]]. Fotografie zachytávajú stav v uvedenom roku; dnešný vzhľad budov môže byť iný. "
                         "Kde je identifikácia budovy neistá, je to uvedené pri fotografii.")])
                + '<div class="gf">' + "".join(obr) + "</div>"
                + H([("p", "Autorské práva k fotografiám patria ich autorom a prevádzkovateľom uvedených webov.")]))
        von.append(strana("2", "Školy v okolí – fotografie budov", telo, "mal"))
    return von


def strana_variant(kap, kod, nadpis, dole):
    """Strana variantu: veľký 3D obraz, pod ním text; vpravo ukazovatele a render 3D modelu, z ktorého obraz vznikol."""
    H = do_html
    zdroj = ("p", "Hodnoty v tabuľke: [[výpočet – vypocet/kapacita.json]]; náklady a časy sú [[odhad]] z jednotkových cien a lehôt vlastníka [[PDF s. 8, 12, 13]].")
    if LETECKY_ZABER and je(f"vizualizacia/{kod}-zaber-maly.jpg"):
        maly = (f'<figure class="ob"><img src="../vizualizacia/{kod}-zaber-maly.jpg" style="width:77mm" alt="Render 3D modelu variantu {kod} v leteckom zábere">'
                f'<figcaption>Podklad obrazu: render 3D modelu hmôt z dát štúdie vložený do leteckého záberu okolia, rovnaký pohľad.</figcaption></figure>')
    else:
        maly = (f'<figure class="ob"><img src="../vizualizacia/{kod}-render-maly.jpg" alt="Render 3D modelu variantu {kod}">'
                f'<figcaption>Podklad obrazu: render 3D modelu hmôt z dát štúdie, rovnaký pohľad.</figcaption></figure>')
    maly = maly if REALISTICKE else ""
    return strana(kap, nadpis, f'<div class="gv"><div>{fig_3d(kod, "", "Nadhľad od juhozápadu.")}{dole}</div>'
                               f'<div>{H([O.tab_variant(kod), zdroj])}{maly}</div></div>', "mal")


def html_studia():
    H = do_html
    s = []
    # --- titul
    s.append(f'''<section class="p"><div class="tit">
<div><div class="ozn">{OZN}</div></div>
<div class="titg"><div><h1>Sociálne nájomné bývanie<br>Levočská 11, Stará Ľubovňa</h1>
<div class="pod">Hmotová štúdia využitia areálu bývalej pekárne pre približne {c(K['ciel']['osoby'])} obyvateľov evakuovanej osady v obci Kolačkov. Príloha ponuky na odkúpenie areálu.</div></div>
<figure><img src="../vizualizacia/{obraz("C")}" alt="3D obraz variantu C"><figcaption>Odporúčaný variant C, nadhľad od juhozápadu. {POPIS_3D}</figcaption></figure></div>
<div><table class="obsah">
<tr><td>Adresáti</td><td>Ústredný krízový štáb / Ministerstvo vnútra SR · splnomocnenec vlády SR pre rómske komunity · Prešovský samosprávny kraj</td></tr>
<tr><td>Predkladá</td><td>{predklada_titul()}</td></tr>
<tr><td>Kúpna cena</td><td>{KUPNA_CENA}</td></tr>
<tr><td>Stav podkladov</td><td>{DATUM}; sumy bez DPH; každé číslo má uvedený zdroj, odhady sú označené. Značka „PDF s. N“ odkazuje na podklad vlastníka; úplný zoznam zdrojov poskytne vlastník na vyžiadanie.</td></tr>
<tr><td>Prílohy štúdie</td><td>výkresová príloha vo formáte A3 ({N_LISTOV} listov)</td></tr>
<tr><td>Obsah</td><td>1 Zhrnutie · 2 Areál a poloha · 3 Varianty A, B, C · 4 Regulatívy a desegregácia · 5 Deti, školy a etapy · 6 Náklady a financovanie</td></tr>
</table></div></div></section>''')
    # --- 1 zhrnutie
    zh = O.zhrnutie()
    s.append(strana("1", "Zhrnutie", H(zh[:2]) + '<div class="box">' + H(zh[2:]) + "</div>"))
    # --- 2 areál a poloha
    ar = O.areal()
    vynechat = ("Vlastník podľa podkladu", "Pôdorys domov", "Územný plán")
    ar_tab = ("t", ar[0][1], [r for r in ar[0][2] if r[0] not in vynechat], "t3")
    s.append(strana("2", "Areál a poloha",
                    '<div class="g46"><div>' + H([("h3", "Areál a právny stav"), ar_tab, ar[2]]) + H([("ul", O.areal_poznamky()[1][1][:1])])
                    + '</div><div><figure class="ob"><img src="../mapa-skoly.png" alt="Mapa škôl a dostupnosti"><figcaption>Školy, pešie trasy a izochróny 5 / 10 / 15 minút chôdze. '
                      'Podklad © prispievatelia OpenStreetMap. Mapa vo formáte A3 je vo výkresovej prílohe.</figcaption></figure>'
                    + H([("h3", "Dostupnosť z areálu – pešie trasy")] + O.poloha_strucne()) + "</div></div>", "mal"))
    s.extend(strany_okolie())
    # --- 3 varianty
    vp = O.varianty_popis()[0][1]          # odrážky A, B, C
    sit = lambda subor, popis: f'<figure class="ob"><img src="../vykresy/{subor}" alt="{popis}"><figcaption>{popis}</figcaption></figure>'
    s.append(strana_variant("3", "C", "Variant C – odporúčaný: etapy bez sťahovania mimo areál",
                            H([("ul", [vp[2]]), O.program_vybavenost(strucne=True)[1]])))
    s.append(strana("3", "Variant C – pohľad od toku, situácia a porovnanie variantov",
                    '<div class="g2"><div>' + fig_3d("C", "-vychod", "Nadhľad od juhovýchodu, spoza toku Jakubianka.") + "</div><div>"
                    + sit("01-situacia-C.png", "Výkres č. 1 – situácia variantu C (zmenšené; v mierke 1 : 500 vo výkresovej prílohe A3). Hranica areálu je orientačná.") + "</div></div>"
                    + '<div class="g64"><div>' + H([("h3", "Porovnanie hlavných ukazovateľov"), O.tab_varianty(strucna=True),
                                                     ("p", "Hodnoty v tabuľke: [[výpočet – vypocet/kapacita.json]]; náklady a časy sú [[odhad]] z jednotkových cien a lehôt vlastníka [[PDF s. 8, 12, 13]].")])
                    + "</div><div>" + H([("h3", "Odporúčanie")] + O.odporucanie()) + "</div></div>", "mal"))
    dole = lambda kod, txt, subor, cislo: ('<div class="gd"><div>' + H([("ul", [txt])]) + "</div><div>"
                                           + sit(subor, f"Výkres č. {cislo} – situácia variantu {kod} (zmenšené; vo výkresovej prílohe A3).") + "</div></div>")
    s.append(strana_variant("3", "A", "Variant A – nadstavba na 8 podlaží, haly ostávajú na obchod", dole("A", vp[0], "01a-situacia-A.png", "1.a")))
    s.append(strana_variant("3", "B", "Variant B – haly nahradené nižšími domami", dole("B", vp[1], "01b-situacia-B.png", "1.b")))
    # --- 4 regulatívy a desegregácia
    s.append(strana("4", "Regulatívy mesta a zásady desegregácie",
                    '<div class="g2"><div>' + H([("h3", "Kontrola voči regulatívom územného plánu")] + O.regulativy_a_parkovanie()) + "</div><div>"
                    + H([("h3", "Posúdenie podľa zásad desegregácie a inklúzie")] + O.desegregacia()) + "</div></div>"))
    # --- 5 deti, školy a etapy
    sk = O.skoly_kapacity()
    s.append(strana("5", "Deti, školy a etapy",
                    '<div class="g46"><div>' + H([("h3", "Deti a kapacity škôl"), sk[0], sk[1], ("ul", sk[3][1][:2]), ("h3", "Navrhované riešenia"),
                                                 ("ul", [sk[5][1][0], sk[5][1][1], sk[5][1][3]])])
                    + "</div><div>" + H([("h3", "Etapy odporúčaného variantu C"), O.gantt_html()]) + H(O.etapy_text()) + "</div></div>", "mal"))
    # --- 6 náklady
    s.append(strana("6", "Náklady a zdroje financovania",
                    '<div class="g2"><div>' + H([("h3", "Náklady – odhad")] + O.naklady_text()) + "</div><div>" + H([("h3", "Zdroje financovania")] + O.financovanie()) + "</div></div>", "mal"))
    # Kapitola 7 (riziká, otvorené otázky, zoznam zdrojov) je zo štúdie vypustená na pokyn vlastníka z 8. 12. 2026.
    # Texty ostávajú v obsah.py (rizika, otazky, zdroje); značky zdrojov pri číslach v texte ostávajú.
    n = len(s)
    telo = "\n".join(x.replace("@@S@@", str(i + 1)).replace("@@N@@", str(n)) for i, x in enumerate(s))
    return f'<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><title>Hmotová štúdia – Levočská 11, Stará Ľubovňa</title><style>{CSS}</style></head><body>{telo}</body></html>', n


CSS_LIST = """
@page { size: A4 portrait; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Inter', 'DejaVu Sans', sans-serif; font-size: 9.9pt; line-height: 1.42; color: #1c1c1c; }
.l { width: 210mm; height: 297mm; padding: 11mm 22mm 14mm 25mm; overflow: hidden; position: relative; }
.od { font-size: 8.8pt; line-height: 1.38; color: #333; border-bottom: 0.3mm solid #999; padding-bottom: 2.5mm; margin-bottom: 6mm; }
.adr { margin-left: 95mm; margin-bottom: 5mm; }
.dat { text-align: right; margin-bottom: 5mm; }
.vec { font-weight: 700; margin-bottom: 4mm; }
p { margin: 0 0 2.7mm 0; text-align: left; }
ul { margin: 0 0 2.7mm 0; padding-left: 5mm; } li { margin-bottom: 0.9mm; }
.pod { margin-top: 6mm; margin-left: 95mm; }
.pr { position: absolute; left: 25mm; right: 22mm; bottom: 14mm; font-size: 8.4pt; color: #333; border-top: 0.3mm solid #999; padding-top: 2.5mm; }
"""


def html_list(n_stran):
    ET = C["etapy"]
    NC = C["naklady_odhad"]
    return f'''<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><title>Sprievodný list – ponuka areálu Levočská 11</title><style>{CSS_LIST}</style></head><body><div class="l">
<div class="od">{hlavicka_listu()}</div>
<div class="adr">Ústredný krízový štáb<br>Ministerstvo vnútra Slovenskej republiky<br>Pribinova 2<br>812 72 Bratislava</div>
<div class="dat">{MIESTO_LISTU} {DATUM_LISTU}</div>
<div class="vec">Vec: Ponuka areálu Levočská 11 v Starej Ľubovni na sociálne nájomné bývanie pre obyvateľov osady v obci Kolačkov</div>
<p>Vážení členovia Ústredného krízového štábu,</p>
<p>v súvislosti s mimoriadnou situáciou v obci Kolačkov a so zasadnutím Ústredného krízového štábu z {e('kolackov.uks_zasadnutie')} Vám ako vlastník ponúkame na odkúpenie celý areál
bývalej pekárne na Levočskej 11 v Starej Ľubovni (pozemky C KN 775/1 až 775/5, list vlastníctva č. {e('pdf_dlznika.lv')}, výmera {m2(K['areal']['vymera_m2'])}).</p>
<p>O spôsobe a mieste riešenia rozhoduje štát spolu s obcou a jej obyvateľmi. Ponuku predkladáme ako jednu z možností – pre prípad, že sa budú zvažovať aj lokality mimo
ohrozeného územia, alebo ako riešenie pre časť domácností.</p>
<p>K ponuke prikladáme hmotovú štúdiu s realistickými 3D obrazmi troch variantov a s výkresmi. Jej hlavné výsledky:</p>
<ul>
<li>{C['bytov']} nájomných bytov pre {c(C['kapacita_osob'])} osôb v domoch s najviac {C['max_np']} podlažiami, materská škola, komunitné centrum, ambulancia a ihriská;</li>
<li>dočasné modulové bývanie možno umiestniť priamo v areáli; prvých {ET[1]['bytov_hotovych']} trvalých bytov v {C['cas']['byty_od_mes']}. mesiaci, všetky v {ET[3]['do_mes']}. mesiaci od rozhodnutia (odhad);</li>
<li>areál je {c(D['kolackov']['car']['vzdialenost_km'], 1)} km od Kolačkova, základná škola je {c(O.CIELE['zs-levocska']['pesia_trasa_m'])} m a nemocnica {c(O.CIELE['sl-nemocnica']['pesia_trasa_m'])} m pešo;</li>
<li>odhad nákladov výstavby {mil(NC['spolu_eur'])} až {mil(NC['spolu_horny_odhad_eur'])} bez DPH, bez kúpnej ceny a bez dočasných modulov.</li>
</ul>
<p>Štúdia nie je projektová dokumentácia. Otvorene uvádza, čo zatiaľ overené nie je a čo treba dohodnúť: regulatív parkovania v územnom pláne mesta, kapacity škôl,
statický posudok budov, presnú hranicu pozemku, otázku sústredenia obyvateľov na jednom mieste a to, kto bude vlastníkom bytov a žiadateľom o podporu.</p>
<p><b>Kúpna cena: {KUPNA_CENA}.</b></p>
<p>Sme pripravení bezodkladne umožniť obhliadku areálu, odovzdať všetky podklady (list vlastníctva, potvrdenie mesta o funkčnom využití pozemku, znalecký posudok),
poskytnúť súčinnosť pri zameraní a odborných posudkoch a rokovať o dočasnom využití hál a spevnených plôch ešte pred prevodom.</p>
<p>Radi sa zúčastníme rokovania v termíne, ktorý určíte.</p>
<div class="pod">S úctou<br><br>{podpis_listu()}</div>
<div class="pr"><b>Prílohy:</b> 1. Hmotová štúdia – Sociálne nájomné bývanie, Levočská 11, Stará Ľubovňa ({n_stran} strán) · 2. Výkresová príloha vo formáte A3 ({N_LISTOV} listov)<br>
<b>Na vedomie:</b> splnomocnenec vlády Slovenskej republiky pre rómske komunity · predseda Prešovského samosprávneho kraja</div>
</div></body></html>'''


CSS_A3 = """
@page { size: A3 landscape; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
.a3 { width: 420mm; height: 297mm; page-break-after: always; overflow: hidden; }
.a3:last-child { page-break-after: auto; }
.a3 img { width: 420mm; height: 297mm; display: block; }
"""


def html_vykresy():
    """Výkresová príloha: všetky výkresy a mapa škôl na formáte A3 (vektorovo zo SVG)."""
    telo = "\n".join(f'<section class="a3"><img src="{src}" alt="{popis}"></section>' for src, popis in VYKRESY_A3)
    return f'<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><title>Výkresová príloha – Levočská 11, Stará Ľubovňa</title><style>{CSS_A3}</style></head><body>{telo}</body></html>'


def main():
    uloz_odvodene()
    print("Texty:")
    zapis(os.path.join(STUDIA, "01-program.md"), md_program())
    zapis(os.path.join(STUDIA, "02-poloha-a-skoly.md"), md_poloha())
    html, n = html_studia()
    zapis(os.path.join(ZDROJ, "Hmotova-studia-Levocska-11.html"), html)
    zapis(os.path.join(ZDROJ, "Sprievodny-list-UKS.html"), html_list(n))
    zapis(os.path.join(ZDROJ, "Vykresova-priloha-A3.html"), html_vykresy())
    print(f"HTML: {n} strán. PDF:")
    r = subprocess.run(["node", os.path.join(KOREN, "skripty", "pdf.cjs")], cwd=KOREN, capture_output=True, text=True)
    print(r.stdout.strip() or r.stderr.strip())
    if r.returncode:
        sys.exit(r.returncode)


if __name__ == "__main__":
    main()
