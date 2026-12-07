"""One-page summary for a 60-second decision (SK / PL). Reuses the helpers of the Variant B deck builder."""
import sys, os, json
MY = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(MY, "build_deck.py")).read().split("# ============ 1 title")[0].replace("os.path.dirname(os.path.abspath(__file__))", repr(MY))
exec(src)
OUT = os.path.join(MY, "Merkury_Market_Stara_Lubovna_jedna_strana_SK.pptx" if LANG == "sk" else "Merkury_Market_Stara_Lubovna_jedna_strona_PL.pptx")
AREA = 10789; LAND = AREA * 150; V_HALL = 810000; V_OFF = 200000; V_NET = 400000; V_ARCH = 120000; V_SUM = LAND + V_HALL + V_OFF + V_NET + V_ARCH; DISC = 730000; V_FINAL = V_SUM - DISC
BUILD = C["total"]; TOTAL = V_FINAL + BUILD; ND = T("bez DPH", "netto"); K[0] = 1.0
L_DEF = [l for l in prs.slide_layouts if l.name == "DEFAULT"][0]; s = prs.slides.add_slide(L_DEF)
def box(x, y, w, h, fill, line=None, rounded=False):
    r = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h)); r.fill.solid(); r.fill.fore_color.rgb = fill; r.shadow.inherit = False
    if rounded: r.adjustments[0] = 0.07
    if line is None: r.line.fill.background()
    else: r.line.color.rgb = line; r.line.width = Pt(0.5)
    return r
# ---- header band
box(0, 0, 13.333, 0.92, NAVY)
s.shapes.add_picture(os.path.join(MY, "logo_white.png"), Inches(0.4), Inches(0.18), Inches(1.87), Inches(0.56))
tb(s, 2.6, 0.08, 7.6, 0.45, "Merkury Market Stará Ľubovňa", size=22, bold=True, color=WHITE, font="Arial")
tb(s, 2.6, 0.52, 7.9, 0.32, T("Pripravený areál na hlavnom ťahu mestom · variant B: sanácia haly + prístavba", "Przygotowany teren przy głównej trasie miasta · wariant B: modernizacja hali + dobudowa"), size=12.5, bold=True, color=ORANGE, font="Arial")
tb(s, 10.2, 0.16, 2.78, 0.3, T("PONUKA NA JEDNEJ STRANE", "OFERTA NA JEDNEJ STRONIE"), size=10.5, bold=True, color=WHITE, font="Arial", align=PP_ALIGN.RIGHT)
tb(s, 10.2, 0.47, 2.78, 0.3, T("december 2026 · všetky sumy bez DPH", "grudzień 2026 · wszystkie kwoty netto"), size=9.5, color=WHITE, align=PP_ALIGN.RIGHT)
# ---- left: hero image with the river callout
LX, LW = 0.35, 6.25; HH = LW * 1357 / 2400
s.shapes.add_picture(os.path.join(IMG, f"aerial_se_{LANG}.jpg"), Inches(LX), Inches(1.05), Inches(LW), Inches(HH))
# KPI strip
kp = [("10 789 m²", T("výmera pozemku", "powierzchnia działki")), ("2 880 m²", T("predajná hala", "hala sprzedaży")), ("98", T("parkovacích miest", "miejsc postojowych")), ("3", T("povolené vjazdy", "zatwierdzone wjazdy"))]
ky = 1.05 + HH + 0.1; kw = (LW - 0.3) / 4
for i, (big, small) in enumerate(kp):
    x = LX + i * (kw + 0.1); box(x, ky, kw, 0.74, LIGHT, MID, rounded=True)
    tb(s, x + 0.03, ky + 0.03, kw - 0.06, 0.38, big, size=16, bold=True, color=ORANGE, font="Arial", align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE); tb(s, x + 0.03, ky + 0.42, kw - 0.06, 0.3, small, size=9, color=NAVY, align=PP_ALIGN.CENTER)
# river block
ry = ky + 0.84; rh = 6.66 - ry
box(LX, ry, LW, rh, RGBColor(0xFF, 0xF1, 0xE8), ORANGE, rounded=True)
mw = 2.7; mh = mw * 2.5 / 6.4
s.shapes.add_picture(os.path.join(IMG, f"rez_mini_{LANG}.png"), Inches(LX + 0.15), Inches(ry + (rh - mh) / 2), Inches(mw), Inches(mh))
tb(s, LX + 3.1, ry + 0.05, LW - 3.18, 0.3, T("Potok nie je „hneď vedľa“", "Potok nie jest „tuż obok”"), size=12, bold=True, color=ORANGE, font="Arial")
tb(s, LX + 3.1, ry + 0.36, LW - 3.18, rh - 0.4, T("Potok Jakubianka tečie v zahĺbenom koryte, orientačne 6–8 m pod úrovňou areálu a asi 40 m od haly. Letecký záber tento výškový rozdiel splošťuje.", "Potok Jakubianka płynie w zagłębionym korycie, orientacyjnie 6–8 m poniżej poziomu terenu i około 40 m od hali. Widok z lotu ptaka spłaszcza tę różnicę."), size=10, color=NAVY)
# ---- right: price
RX, RW = 6.8, 6.18
box(RX, 1.05, RW, 1.6, NAVY, rounded=True)
hw = (RW - 0.3) / 2
tb(s, RX + 0.2, 1.09, hw, 0.26, T("HODNOTA PROJEKTU", "WARTOŚĆ PROJEKTU"), size=10.5, bold=True, color=WHITE, font="Arial")
tb(s, RX + 0.2, 1.31, hw, 0.5, eur(V_SUM), size=26, bold=True, color=WHITE, font="Arial", anchor=MSO_ANCHOR.MIDDLE)
tb(s, RX + 0.2 + hw, 1.09, hw - 0.1, 0.26, T("ZĽAVA", "RABAT"), size=10.5, bold=True, color=WHITE, font="Arial", align=PP_ALIGN.RIGHT)
tb(s, RX + 0.2 + hw, 1.31, hw - 0.1, 0.5, "− " + eur(DISC), size=26, bold=True, color=ORANGE, font="Arial", align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)
box(RX + 0.1, 1.86, RW - 0.2, 0.7, ORANGE, rounded=True)
tb(s, RX + 0.25, 1.86, 2.0, 0.7, [T("CENA PO ZĽAVE", "CENA PO RABACIE"), T("bez DPH", "netto")], size=11.5, bold=True, color=WHITE, font="Arial", anchor=MSO_ANCHOR.MIDDLE, space=0)
tb(s, RX + 2.2, 1.86, RW - 2.45, 0.7, eur(V_FINAL), size=35, bold=True, color=WHITE, font="Arial", align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)
cards = [(mil(BUILD), T("odhad nákladov výstavby", "szacunek kosztów budowy sklepu")), ("≈ " + mil(TOTAL), T("areál + výstavba spolu", "teren + budowa razem")), (T("19–20 mes.", "19–20 mies."), T("od rozhodnutia po otvorenie", "od decyzji do otwarcia"))]
cw = (RW - 0.2) / 3
for i, (big, small) in enumerate(cards):
    x = RX + i * (cw + 0.1); box(x, 2.73, cw, 0.7, LIGHT, MID, rounded=True)
    tb(s, x + 0.05, 2.74, cw - 0.1, 0.4, big, size=17, bold=True, color=NAVY, font="Arial", align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE); tb(s, x + 0.05, 3.13, cw - 0.1, 0.27, small, size=9.5, color=GREY, align=PP_ALIGN.CENTER)
tb(s, RX, 3.47, RW, 0.28, T("Z čoho sa skladá hodnota projektu", "Z czego składa się wartość projektu"), size=12.5, bold=True, color=ORANGE, font="Arial")
rows = [[T(f"Pozemok {num(AREA)} m² × 150 €/m²", f"Grunt {num(AREA)} m² × 150 €/m²"), eur(LAND)],
        [T("Hala so základmi – stačí ju zrekonštruovať", "Hala z fundamentami – wystarczy ją zmodernizować"), eur(V_HALL)],
        [T("Zrekonštruované kancelárie a zázemie 300 m², prepojené s halou", "Wyremontowane biura i zaplecze 300 m², połączone z halą"), eur(V_OFF)],
        [T("Siete (trafo, elektrina, voda, plyn, kanalizácia) + povolenia – úspora 8–12 mes.", "Sieci (trafo, prąd, woda, gaz, kanalizacja) + uzgodnienia – oszczędność 8–12 mies."), eur(V_NET)],
        [T("Predplatené služby architekta – k dispozícii na ďalšie využitie", "Opłacone usługi architekta – do dalszego wykorzystania"), eur(V_ARCH)],
        [T("Hodnota projektu spolu", "Wartość projektu razem"), eur(V_SUM)]]
table(s, RX, 3.75, RW, rows, [4.85, 1.33], size=10, row_h=0.25, header=False, bold_last=True, align_right=(1,))
wy = 5.3
tb(s, RX, wy, RW, 0.28, T("Povolenia, čas a trh", "Pozwolenia, czas i rynek"), size=12.5, bold=True, color=ORANGE, font="Arial")
tb(s, RX, wy + 0.27, RW, 1.08, [[(T("Územné konanie trvalo 4 roky: ", "Postępowanie lokalizacyjne trwało 4 lata: "), True), (T("podané 2022, rozhodnuté v náš prospech 2026", "wniosek 2022, decyzja na naszą korzyść 2026"), False)],
    T("Rekonštrukcia haly môže ísť hneď na ohlásenie stavby; s povolením na dobudovanie haly sa zaväzujeme pomôcť v zrýchlenom postupe – sme domáci Staroľubovňania", "Modernizację hali można zacząć od razu na zgłoszenie; przy pozwoleniu na dobudowę hali zobowiązujemy się pomóc w trybie przyspieszonym – jesteśmy miejscowi"),
    T("Okres s 53 000 obyvateľmi bez veľkoplošnej predajne stavebnín", "Powiat 53 000 mieszkańców bez wielkopowierzchniowego sklepu budowlanego"),
    [(T("Termy Rauschenbach 8 km: ", "Termy Rauschenbach 8 km: "), True), (T("projekt A 8,3 mil. € (93 apartmánov) + projekt B 17,2 mil. € (182 apartmánov, wellness) – stavebniny chceme nakupovať hlavne v Merkury Market", "projekt A 8,3 mln € (93 apartamenty) + projekt B 17,2 mln € (182 apartamenty, wellness) – materiały budowlane chcemy kupować głównie w Merkury Market"), False)]], size=10, bullet=True, space=1)
# ---- disclaimer + footer band
tb(s, 0.35, 6.68, 12.63, 0.2, T("Pracovný podklad na rokovanie. Hodnoty areálu sú odhadom predávajúceho; náklady výstavby a výškový rozdiel k potoku sú orientačné. Vizualizácia je ilustračná.", "Materiał roboczy do negocjacji. Wartości terenu są szacunkiem sprzedającego; koszty budowy i różnica wysokości względem potoku są orientacyjne. Wizualizacja ma charakter ilustracyjny."), size=7.5, color=GREY, italic=True)
box(0, 6.92, 13.333, 0.58, NAVY)
tb(s, 0.4, 6.94, 7.0, 0.54, [[(T("Ďalší krok: ", "Kolejny krok: "), True), (T("potvrdenie záujmu → obhliadka areálu a prieskum haly", "potwierdzenie zainteresowania → wizja lokalna i ekspertyza hali"), False)]], size=12.5, color=WHITE, font="Arial", anchor=MSO_ANCHOR.MIDDLE)
tb(s, 7.4, 6.94, 5.58, 0.54, "BauHausEurope s. r. o. · Bc. Ľubomír Kruk · +421 904 027 703 · info@bauhauseurope.de", size=10.5, color=WHITE, align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)
prs.save(OUT); print("saved", OUT)
