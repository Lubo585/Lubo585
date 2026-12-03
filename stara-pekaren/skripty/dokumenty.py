#!/usr/bin/env python3
"""Zostaví texty štúdie, HTML zdroj výsledného dokumentu a sprievodný list.

Výstupy:
  studia/01-program.md, studia/02-poloha-a-skoly.md
  studia/zdroj/Hmotova-studia-Levocska-11.html  → studia/Hmotova-studia-Levocska-11.pdf (skripty/pdf.cjs)
  studia/zdroj/Sprievodny-list-UKS.html         → studia/Sprievodny-list-UKS.pdf
  studia/zdroj/odvodene.json
"""
import os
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
              ("../vykresy/02-schema-podlazi-C.svg", "Výkres č. 2 – schéma podlaží, variant C"),
              ("../vykresy/02a-schema-podlazi-A.svg", "Výkres č. 2.a – schéma podlaží, variant A"),
              ("../vykresy/02b-schema-podlazi-B.svg", "Výkres č. 2.b – schéma podlaží, variant B"),
              ("../vykresy/03-rezy-C.svg", "Výkres č. 3 – rezy, variant C"),
              ("../vykresy/04-axonometria-C.svg", "Výkres č. 4 – axonometria, variant C"),
              ("../vykresy/04a-axonometria-A-B.svg", "Výkres č. 4.a – axonometria, varianty A a B"),
              ("../vykresy/05-typicke-byty.svg", "Výkres č. 5 – typické pôdorysy bytov"),
              ("../vykresy/06-etapy-C.svg", "Výkres č. 6 – etapy, variant C"),
              ("../vykresy/07-bilancie.svg", "Výkres č. 7 – bilancie"),
              ("../mapa-skoly.svg", "Mapa škôl a dostupnosti")]
N_LISTOV = len(VYKRESY_A3)
# Prepínače obsahu – vlastník ich môže zmeniť pred odoslaním (pozri studia/PRED-ODOSLANIM.md).
AI_OBRAZ = True        # posledná strana prílohy s vizualizáciou: ilustračný obraz z generátora (AI)
TITUL_RENDER = True    # render hmôt variantu C na titulnej strane štúdie
N_VIZ = 4 if AI_OBRAZ else 3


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
.titg { display: grid; grid-template-columns: 1fr 118mm; gap: 9mm; align-items: center; }
.titg figure img { width: 118mm; height: auto; display: block; border: 0.2mm solid #bbb; }
.pvy img { width: 236mm; height: auto; border: 0.2mm solid #bbb; display: block; }
.pvy { display: flex; flex-direction: column; align-items: center; }
"""


def strana(cislo_kap, nadpis, telo, trieda=""):
    hl = f'<h1><span class="k">{cislo_kap}</span>{nadpis}</h1>' if nadpis else ""
    return f'<section class="p {trieda}">{hl}{telo}<div class="pat"><span>{OZN} · Sociálne nájomné bývanie, Levočská 11, Stará Ľubovňa</span><span>strana @@S@@ / @@N@@</span></div></section>'


def vykres(subor, popis, trieda="vy", sirka=None):
    st = f' style="width:{sirka}mm"' if sirka else ""
    return f'<div class="{trieda}"><figure><img src="../vykresy/{subor}"{st} alt="{popis}"><figcaption>{popis}</figcaption></figure></div>'


def html_studia():
    TITUL_FIG = ('<figure><img src="../vizualizacia/render-titul.jpg" alt="Render hmôt variantu C"><figcaption>Hmoty odporúčaného variantu C, nadhľad od juhozápadu – ilustračný render z dát štúdie. Hranica areálu je orientačná, výšky okolitých budov sú odhad, stromy sú ilustračné.</figcaption></figure>') if TITUL_RENDER else ''
    TITUL_TRIEDA = 'titg' if TITUL_RENDER else ''
    H = do_html
    s = []
    # --- titul
    s.append(f'''<section class="p"><div class="tit">
<div><div class="ozn">{OZN}</div></div>
<div class="{TITUL_TRIEDA}"><div><h1>Sociálne nájomné bývanie<br>Levočská 11, Stará Ľubovňa</h1>
<div class="pod">Hmotová štúdia využitia areálu bývalej pekárne pre približne {c(K['ciel']['osoby'])} obyvateľov evakuovanej osady v obci Kolačkov. Príloha ponuky na odkúpenie areálu.</div></div>
{TITUL_FIG}</div>
<div><table class="obsah">
<tr><td>Adresáti</td><td>Ústredný krízový štáb / Ministerstvo vnútra SR · splnomocnenec vlády SR pre rómske komunity · Prešovský samosprávny kraj</td></tr>
<tr><td>Predkladá</td><td>vlastník areálu – [doplní vlastník]</td></tr>
<tr><td>Kúpna cena</td><td>[doplní vlastník]</td></tr>
<tr><td>Stav podkladov</td><td>{DATUM}; sumy bez DPH; každé číslo má uvedený zdroj, odhady sú označené</td></tr>
<tr><td>Prílohy štúdie</td><td>výkresová príloha vo formáte A3 ({N_LISTOV} listov) · ilustračná vizualizácia hmôt ({N_VIZ} strany)</td></tr>
<tr><td>Obsah</td><td>1 Zhrnutie · 2 Areál a právny stav · 3 Poloha a dostupnosť · 4 Program a varianty · 5 Výkresy · 6 Etapy a harmonogram · 7 Náklady a zdroje financovania · 8 Riziká a otvorené otázky · 9 Zdroje</td></tr>
</table></div></div></section>''')
    # --- 1 zhrnutie
    zh = O.zhrnutie()
    s.append(strana("1", "Zhrnutie", H(zh[:2]) + '<div class="box">' + H(zh[2:]) + "</div>"))
    # --- 2 areál
    ar = O.areal()
    s.append(strana("2", "Areál a právny stav", '<div class="g46"><div>' + H(ar[:1]) + H(O.areal_poznamky()) + "</div><div>" + H(ar[1:]) + "</div></div>", "mal"))
    # --- 3 poloha
    s.append(strana("3", "Poloha a dostupnosť", '<div class="g46"><div>' + H(O.poloha_uvod()) + H(O.poloha_doprava()) + H([("h3", "Služby a doprava – pešie trasy z areálu"), O.tab_sluzby()])
                    + "</div><div>" + H([("h3", "Školy a školské zariadenia – pešie trasy z areálu"), O.tab_skoly()]) + "</div></div>", "mal"))
    s.append(strana("3", "Poloha a dostupnosť – mapa škôl",
                    f'<div class="vy"><figure><img src="../mapa-skoly.png" style="width:236mm" alt="Mapa škôl"><figcaption>Školy podľa typu, pešie trasy a izochróny 5 / 10 / 15 minút. '
                    f'Podklad © prispievatelia OpenStreetMap. Mapa vo formáte A3 je vo výkresovej prílohe.</figcaption></figure></div>'))
    sk = O.skoly_kapacity()
    s.append(strana("3", "Poloha a dostupnosť – deti a kapacity škôl", '<div class="g46"><div>' + H(sk[:2]) + H(O.skoly_overenie()) + "</div><div>" + H(sk[2:]) + "</div></div>"))
    # --- 4 program
    s.append(strana("4", "Program – domácnosti, byty, vybavenosť",
                    '<div class="g2"><div>' + H([("h3", "Domácnosti a potreba bytov")] + O.program_domacnosti()) + H(O.program_limity()[2:])
                    + "</div><div>" + H(O.program_limity()[:2]) + H([("h3", "Občianska vybavenosť – program")] + O.program_vybavenost(strucne=True)) + "</div></div>", "mal"))
    s.append(strana("4", "Varianty A, B, C a odporúčanie",
                    '<div class="g64"><div>' + H(O.varianty_popis()) + H([O.tab_varianty(), ("p", "Hodnoty v tabuľke: [[výpočet – vypocet/kapacita.json]]; náklady a časy sú [[odhad]] z jednotkových cien a lehôt vlastníka [[PDF s. 8, 12, 13]].")]) + "</div><div>" + H([("h3", "Odporúčanie")] + O.odporucanie()) + "</div></div>", "mal"))
    s.append(strana("4", "Regulatívy mesta a zásady desegregácie",
                    '<div class="g2"><div>' + H([("h3", "Kontrola voči regulatívom územného plánu")] + O.regulativy_a_parkovanie()) + "</div><div>"
                    + H([("h3", "Posúdenie podľa zásad desegregácie a inklúzie")] + O.desegregacia()) + "</div></div>"))
    # --- 5 výkresy
    pozn = "Výkresy vychádzajú z orientačnej geometrie parciel. Preslnenie, denné osvetlenie, odstupy, požiarnu bezpečnosť, hluk, statiku a siete overí až projekt."
    s.append(strana("5", "Výkresy – situácia odporúčaného variantu C", vykres("01-situacia-C.png", "Výkres č. 1 – situácia 1 : 500 (na formáte A3; tu zmenšené). " + pozn)))
    s.append(strana("5", "Výkresy – schéma podlaží", vykres("02-schema-podlazi-C.png", "Výkres č. 2 – skladba podlaží a bytov po objektoch.")))
    s.append(strana("5", "Výkresy – rezy", vykres("03-rezy-C.png", "Výkres č. 3 – rezy A–A' a B–B'. Tieň na poludnie v deň rovnodennosti je orientačná pomôcka, nenahrádza posúdenie preslnenia podľa STN 73 4301.")))
    s.append(strana("5", "Výkresy – axonometria", vykres("04-axonometria-C.png", "Výkres č. 4 – axonometria: biele hmoty sú novostavby, tónované existujúce budovy.")))
    s.append(strana("5", "Výkresy – typické pôdorysy bytov", vykres("05-typicke-byty.png", "Výkres č. 5 – 2-, 3- a 4-izbový byt v module skeletu s plochami miestností (schémy, nie dispozičné riešenie).")))
    s.append(strana("5", "Výkresy – varianty A a B (zjednodušene)",
                    '<div class="g2 vy2">' + vykres("01a-situacia-A.png", "Výkres č. 1.a – situácia variantu A.", "") + vykres("01b-situacia-B.png", "Výkres č. 1.b – situácia variantu B.", "") + "</div>"
                    + H([("h3", "Porovnanie hlavných ukazovateľov"), O.tab_varianty(strucna=True), ("p", "Hodnoty v tabuľke: [[výpočet – vypocet/kapacita.json]]; náklady a časy sú [[odhad]] z jednotkových cien a lehôt vlastníka [[PDF s. 8, 12, 13]]."),
                         ("p", "Ďalšie výkresy sú vo výkresovej prílohe vo formáte A3: schémy podlaží variantov A a B (č. 2.a, 2.b), axonometria variantov A a B (č. 4.a), tabuľka bilancií (č. 7) a mapa škôl.")]), "mal"))
    # --- 6 etapy
    s.append(strana("6", "Etapy – schéma", vykres("06-etapy-C.png", "Výkres č. 6 – stav areálu na konci každej etapy; dočasné moduly sú v areáli, nikto sa nesťahuje mimo neho.")))
    s.append(strana("6", "Etapy a harmonogram", H([O.gantt_html()]) + H(O.etapy_text())))
    # --- 7 náklady
    s.append(strana("7", "Náklady a zdroje financovania",
                    '<div class="g2"><div>' + H([("h3", "Náklady – odhad")] + O.naklady_text()) + "</div><div>" + H([("h3", "Zdroje financovania")] + O.financovanie()) + "</div></div>", "mal"))
    # --- 8 riziká
    s.append(strana("8", "Riziká a otvorené otázky", H(O.rizika()) + H(O.otazky()), "mal"))
    # --- 9 zdroje
    s.append(strana("9", "Zdroje", H(O.zdroje())))
    n = len(s)
    telo = "\n".join(x.replace("@@S@@", str(i + 1)).replace("@@N@@", str(n)) for i, x in enumerate(s))
    return f'<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><title>Hmotová štúdia – Levočská 11, Stará Ľubovňa</title><style>{CSS}</style></head><body>{telo}</body></html>', n


CSS_LIST = """
@page { size: A4 portrait; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; font-family: 'Inter', 'DejaVu Sans', sans-serif; font-size: 9.9pt; line-height: 1.42; color: #1c1c1c; }
.l { width: 210mm; height: 297mm; padding: 16mm 22mm 14mm 25mm; overflow: hidden; position: relative; }
.od { font-size: 9pt; color: #333; border-bottom: 0.3mm solid #999; padding-bottom: 3mm; margin-bottom: 7mm; }
.adr { margin-left: 95mm; margin-bottom: 6mm; }
.dat { text-align: right; margin-bottom: 6mm; }
.vec { font-weight: 700; margin-bottom: 5mm; }
p { margin: 0 0 2.7mm 0; text-align: left; }
ul { margin: 0 0 2.7mm 0; padding-left: 5mm; } li { margin-bottom: 0.9mm; }
.pod { margin-top: 7mm; margin-left: 95mm; }
.pr { position: absolute; left: 25mm; right: 22mm; bottom: 14mm; font-size: 8.4pt; color: #333; border-top: 0.3mm solid #999; padding-top: 2.5mm; }
"""


def html_list(n_stran):
    ET = C["etapy"]
    NC = C["naklady_odhad"]
    return f'''<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><title>Sprievodný list – ponuka areálu Levočská 11</title><style>{CSS_LIST}</style></head><body><div class="l">
<div class="od"><b>[doplní vlastník – obchodné meno, sídlo, IČO, kontaktná osoba, telefón, e-mail]</b></div>
<div class="adr">Ústredný krízový štáb<br>Ministerstvo vnútra Slovenskej republiky<br>Pribinova 2<br>812 72 Bratislava</div>
<div class="dat">[miesto], [dátum – doplní vlastník]</div>
<div class="vec">Vec: Ponuka areálu Levočská 11 v Starej Ľubovni na sociálne nájomné bývanie pre obyvateľov osady v obci Kolačkov</div>
<p>Vážení členovia Ústredného krízového štábu,</p>
<p>v súvislosti s mimoriadnou situáciou v obci Kolačkov a so zasadnutím Ústredného krízového štábu z {e('kolackov.uks_zasadnutie')} Vám ako vlastník ponúkame na odkúpenie celý areál
bývalej pekárne na Levočskej 11 v Starej Ľubovni (pozemky C KN 775/1 až 775/5, list vlastníctva č. {e('pdf_dlznika.lv')}, výmera {m2(K['areal']['vymera_m2'])}).</p>
<p>O spôsobe a mieste riešenia rozhoduje štát spolu s obcou a jej obyvateľmi. Ponuku predkladáme ako jednu z možností – pre prípad, že sa budú zvažovať aj lokality mimo
ohrozeného územia, alebo ako riešenie pre časť domácností.</p>
<p>K ponuke prikladáme hmotovú štúdiu s výkresmi. Jej hlavné výsledky:</p>
<ul>
<li>{C['bytov']} nájomných bytov pre {c(C['kapacita_osob'])} osôb v domoch s najviac {C['max_np']} podlažiami, materská škola, komunitné centrum, ambulancia a ihriská;</li>
<li>dočasné modulové bývanie možno umiestniť priamo v areáli; prvých {ET[1]['bytov_hotovych']} trvalých bytov v {C['cas']['byty_od_mes']}. mesiaci, všetky v {ET[3]['do_mes']}. mesiaci od rozhodnutia (odhad);</li>
<li>areál je {c(D['kolackov']['car']['vzdialenost_km'], 1)} km od Kolačkova, základná škola je {c(O.CIELE['zs-levocska']['pesia_trasa_m'])} m a nemocnica {c(O.CIELE['sl-nemocnica']['pesia_trasa_m'])} m pešo;</li>
<li>odhad nákladov výstavby {mil(NC['spolu_eur'])} až {mil(NC['spolu_horny_odhad_eur'])} bez DPH, bez kúpnej ceny a bez dočasných modulov.</li>
</ul>
<p>Štúdia nie je projektová dokumentácia. Otvorene uvádza, čo zatiaľ overené nie je a čo treba dohodnúť: regulatív parkovania v územnom pláne mesta, kapacity škôl,
statický posudok budov, presnú hranicu pozemku, otázku sústredenia obyvateľov na jednom mieste a to, kto bude vlastníkom bytov a žiadateľom o podporu.</p>
<p><b>Kúpna cena: [doplní vlastník].</b></p>
<p>Sme pripravení bezodkladne umožniť obhliadku areálu, odovzdať všetky podklady (list vlastníctva, potvrdenie mesta o funkčnom využití pozemku, znalecký posudok),
poskytnúť súčinnosť pri zameraní a odborných posudkoch a rokovať o dočasnom využití hál a spevnených plôch ešte pred prevodom.</p>
<p>Radi sa zúčastníme rokovania v termíne, ktorý určíte.</p>
<div class="pod">S úctou<br><br><br>[meno, funkcia, podpis – doplní vlastník]</div>
<div class="pr"><b>Prílohy:</b> 1. Hmotová štúdia – Sociálne nájomné bývanie, Levočská 11, Stará Ľubovňa ({n_stran} strán) · 2. Výkresová príloha vo formáte A3 ({N_LISTOV} listov) · 3. Ilustračná vizualizácia hmôt ({N_VIZ} strany)<br>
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


def html_vizualizacia():
    """Príloha: rendery hmôt variantu C a ilustračný obraz z generátora (každý obrázok nesie vlastný popisný pás)."""
    H = do_html
    uvod = H([("p", f"Obrázky ukazujú hmoty odporúčaného variantu C: {C['bytov']} bytov v šiestich bytových domoch s najviac {C['max_np']} nadzemnými podlažiami a dve haly "
                    "s občianskou vybavenosťou [[výpočet]]. Rendery vznikli z dát štúdie; hranica areálu je orientačná, výšky okolitých budov sú odhad, stromy sú ilustračné "
                    "a terén je zobrazený ako rovina. Nie sú návrhom architekta ani projektovou dokumentáciou.")])
    def obr(subor, popis):
        return f'<div class="pvy"><figure><img src="../vizualizacia/{subor}" alt="{popis}"><figcaption>{popis}</figcaption></figure></div>'
    s = [
        strana("P", "Príloha – vizualizácia hmôt, variant C", uvod + obr("3d-01-nadhlad-juhozapad.jpg", "Obrázok 1 – render hmôt, nadhľad od juhozápadu.").replace("236mm", "222mm")),
        strana("P", "Príloha – vizualizácia hmôt: pohľad z úrovne ulice", obr("3d-02-pohlad-z-urovne-ulice.jpg", "Obrázok 2 – render hmôt, pohľad z úrovne ulice od juhozápadu.")),
        strana("P", "Príloha – vizualizácia hmôt: nadhľad od juhovýchodu", obr("3d-03-nadhlad-juhovychod.jpg", "Obrázok 3 – render hmôt, nadhľad od juhovýchodu spoza toku Jakubianka.")),
        strana("P", "Príloha – ilustračný obraz z generátora (AI)",
               '<div class="box">' + H([("p", "**Tento obraz nie je návrh.** Vytvoril ho generátor obrazu z renderu na obrázku 1. Zo štúdie je prevzatá len poloha, pôdorys a približná výška hmôt. "
                                               "Fasády, okná, strechy, okolitú zástavbu, lávku cez tok, vozidlá a zeleň doplnil generátor – nezodpovedajú skutočnosti ani návrhu. Slúži len na predstavu o mierke zástavby.")])
               + "</div>" + obr("ai-01-ilustracia-nadhlad.jpg", "Obrázok 4 – ilustračný obraz vytvorený generátorom (AI).").replace("236mm", "214mm")),
    ]
    if not AI_OBRAZ:
        s = s[:3]
    n = len(s)
    telo = "\n".join(x.replace("@@S@@", str(i + 1)).replace("@@N@@", str(n)) for i, x in enumerate(s))
    css = CSS.replace(".pvy img { width: 236mm;", ".pvy img { width: 236mm;")
    return f'<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><title>Príloha – vizualizácia hmôt, Levočská 11</title><style>{css}</style></head><body>{telo}</body></html>', n


def main():
    uloz_odvodene()
    print("Texty:")
    zapis(os.path.join(STUDIA, "01-program.md"), md_program())
    zapis(os.path.join(STUDIA, "02-poloha-a-skoly.md"), md_poloha())
    html, n = html_studia()
    zapis(os.path.join(ZDROJ, "Hmotova-studia-Levocska-11.html"), html)
    zapis(os.path.join(ZDROJ, "Sprievodny-list-UKS.html"), html_list(n))
    zapis(os.path.join(ZDROJ, "Vykresova-priloha-A3.html"), html_vykresy())
    viz, n_viz = html_vizualizacia()
    assert n_viz == N_VIZ, "počet strán prílohy s vizualizáciou nesedí s N_VIZ"
    zapis(os.path.join(ZDROJ, "Priloha-vizualizacia.html"), viz)
    print(f"HTML: {n} strán. PDF:")
    r = subprocess.run(["node", os.path.join(KOREN, "skripty", "pdf.cjs")], cwd=KOREN, capture_output=True, text=True)
    print(r.stdout.strip() or r.stderr.strip())
    if r.returncode:
        sys.exit(r.returncode)


if __name__ == "__main__":
    main()
