"""Deck: land prices in Stará Ľubovňa – 3 most expensive listings per m² on nehnutelnosti.sk (SK / PL). Reuses the helpers of the Variant B deck builder."""
import sys, os, json
MY = os.path.dirname(os.path.abspath(__file__)); DB = os.path.join(MY, "..", "deckB")
src = open(os.path.join(DB, "build_deck.py")).read().split("# ============ 1 title")[0].replace("os.path.dirname(os.path.abspath(__file__))", repr(os.path.abspath(DB)))
exec(src)
L = json.load(open(os.path.join(MY, "listings.json"))); TOP = L["top"]
OUT = os.path.join(MY, "Ceny_pozemkov_Stara_Lubovna_SK.pptx" if LANG == "sk" else "Ceny_dzialek_Stara_Lubovna_PL.pptx")
AREA = 10789; AVG = sum(t["ppm"] for t in TOP) / 3
NOTE = T("Zdroj: nehnutelnosti.sk, pozemky na predaj v meste Stará Ľubovňa, stav k 5. 12. 2026. Ide o ponukové ceny z inzerátov, nie o ceny dosiahnuté pri predaji.", "Źródło: nehnutelnosti.sk, działki na sprzedaż w mieście Stará Ľubovňa, stan na 5.12.2026. Są to ceny ofertowe z ogłoszeń, a nie ceny transakcyjne.")
def e2(v): return num(v, 2) + " €/m²"
# ---- 1 title
s = prs.slides.add_slide(L_DARK); n_slide[0] += 1
s.shapes.add_picture(os.path.join(DB, "logo_white.png"), Emu(548640), Emu(457200), Emu(2011680), Emu(603504))
tb(s, 0.6, 1.6, 7.4, 1.4, T("Ceny pozemkov v Starej Ľubovni", "Ceny działek w Starej Ľubovni"), size=34, bold=True, color=WHITE, font="Arial")
tb(s, 0.6, 2.95, 7.2, 0.9, T("3 najdrahšie aktuálne inzeráty podľa ceny za m²", "3 najdroższe aktualne ogłoszenia według ceny za m²"), size=22, bold=True, color=ORANGE, font="Arial")
tb(s, 0.6, 3.95, 6.6, 1.0, T("Portál nehnutelnosti.sk · pozemky na predaj v meste Stará Ľubovňa · stav k 5. decembru 2026", "Portal nehnutelnosti.sk · działki na sprzedaż w mieście Stará Ľubovňa · stan na 5 grudnia 2026"), size=15, color=WHITE)
bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.6), Inches(5.35), Inches(1.2), Inches(0.06)); bar.fill.solid(); bar.fill.fore_color.rgb = ORANGE; bar.line.fill.background()
tb(s, 0.6, 5.55, 6.6, 0.4, T("BauHausEurope s. r. o. · december 2026 · podklad pre rokovanie", "BauHausEurope s. r. o. · grudzień 2026 · materiał do negocjacji"), size=12, color=WHITE)
for i, t in enumerate(TOP):
    r = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(8.4), Inches(1.5 + i * 1.75), Inches(4.3), Inches(1.5)); r.fill.solid(); r.fill.fore_color.rgb = RGBColor(0x12, 0x14, 0x3A); r.line.color.rgb = ORANGE; r.line.width = Pt(1); r.adjustments[0] = 0.08; r.shadow.inherit = False
    tb(s, 8.6, 1.58 + i * 1.75, 3.9, 0.75, e2(t["ppm"]), size=30, bold=True, color=ORANGE, font="Arial", anchor=MSO_ANCHOR.MIDDLE); tb(s, 8.6, 2.33 + i * 1.75, 3.9, 0.6, f"{t['rank']}. Šibeničná hora · {num(t['area'])} m² · {eur(t['price'])}", size=13, color=WHITE)
# ---- 2 the three listings
s = content(T("Tri najdrahšie inzeráty pozemkov podľa ceny za m²", "Trzy najdroższe ogłoszenia działek według ceny za m²"), note=False, k=1.0)
desc = [
 (T("Stavebný pozemok pre rodinný dom", "Działka budowlana pod dom jednorodzinny"), [T("Siete: elektrina, voda, plyn, kanalizácia", "Media: prąd, woda, gaz, kanalizacja"), T("Prístupová cesta, bez tiarch", "Droga dojazdowa, bez obciążeń"), T("Predáva: BeMi realitná kancelária", "Sprzedaje: BeMi realitná kancelária (biuro nieruchomości)")], T("cena za m² uvedená na portáli", "cena za m² podana na portalu")),
 (T("Stavebný pozemok pre rodinný dom, parc. č. 6266/92", "Działka budowlana pod dom jednorodzinny, dz. nr 6266/92"), [T("Siete a prípojky: voda, elektrina, kanalizácia, plyn", "Media i przyłącza: woda, prąd, kanalizacja, gaz"), T("Vybudovaný oporný múr, výhľad na hrad", "Wykonany mur oporowy, widok na zamek"), T("Predáva: súkromný predajca", "Sprzedaje: osoba prywatna")], T("cena za m² prepočítaná z ceny a výmery v inzeráte", "cena za m² przeliczona z ceny i powierzchni w ogłoszeniu")),
 (T("Stavebný pozemok pre rodinný dom", "Działka budowlana pod dom jednorodzinny"), [T("Všetky inžinierske siete na pozemku", "Wszystkie media na działce"), T("Asfaltová cesta, chodníky, osvetlenie; bez tiarch", "Droga asfaltowa, chodniki, oświetlenie; bez obciążeń"), T("Predáva: Nové bývanie (realitná kancelária)", "Sprzedaje: Nové bývanie (biuro nieruchomości)")], T("cena za m² prepočítaná z ceny a výmery v inzeráte", "cena za m² przeliczona z ceny i powierzchni w ogłoszeniu"))]
for i, t in enumerate(TOP):
    x = 0.5 + i * 4.2; r = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(1.5), Inches(4.0), Inches(0.5)); r.fill.solid(); r.fill.fore_color.rgb = NAVY; r.line.fill.background(); r.shadow.inherit = False
    tb(s, x + 0.1, 1.5, 3.8, 0.5, f"{t['rank']}. Šibeničná hora", size=14, bold=True, color=WHITE, font="Arial", anchor=MSO_ANCHOR.MIDDLE)
    card(s, x, 2.1, 4.0, 1.35, e2(t["ppm"]), desc[i][2], 30)
    table(s, x, 3.6, 4.0, [[T("Výmera", "Powierzchnia"), f"{num(t['area'])} m²"], [T("Ponuková cena", "Cena ofertowa"), eur(t["price"])], [T("Lokalita", "Lokalizacja"), T(t["loc"], t["loc"].replace("parc. č.", "dz. nr"))]], [1.5, 2.5], size=11, row_h=0.42, header=False)
    tb(s, x, 4.95, 4.0, 1.5, [desc[i][0]] + desc[i][1], size=11.5, bullet=True, space=3)
    tb(s, x, 6.45, 4.0, 0.5, T(f"Číslo inzerátu: {t['id']}", f"Numer ogłoszenia: {t['id']}"), size=9, color=GREY, italic=True)
tb(s, 0.5, 7.05, 11.6, 0.3, NOTE, size=8, color=GREY, italic=True)
# ---- 3 summary + projection
s = content(T("Zhrnutie a prepočet na areál Stará Pekáreň", "Podsumowanie i przeliczenie na teren Stará Pekáreň"), note=False, k=1.0)
cd = CategoryChartData(); cd.categories = [f"{t['rank']}. · {num(t['area'])} m²" for t in TOP][::-1] ; cd.add_series("€/m²", [round(t["ppm"], 2) for t in TOP][::-1])
gf = s.shapes.add_chart(XL_CHART_TYPE.BAR_CLUSTERED, Inches(0.5), Inches(1.5), Inches(5.6), Inches(2.9), cd); ch = gf.chart; ch.has_legend = False; ch.has_title = True; ch.chart_title.text_frame.text = T("Ponuková cena v €/m²", "Cena ofertowa w €/m²"); ch.chart_title.text_frame.paragraphs[0].runs[0].font.size = Pt(11)
pl_ = ch.plots[0]; pl_.gap_width = 60; pl_.has_data_labels = True; pl_.data_labels.font.size = Pt(11); pl_.data_labels.font.bold = True; pl_.data_labels.number_format = "0.00"; pl_.data_labels.number_format_is_linked = False; pl_.data_labels.position = XL_LABEL_POSITION.OUTSIDE_END; pl_.series[0].format.fill.solid(); pl_.series[0].format.fill.fore_color.rgb = ORANGE
ch.category_axis.tick_labels.font.size = Pt(11); ch.value_axis.minimum_scale = 0; ch.value_axis.maximum_scale = 175; ch.value_axis.visible = False; ch.value_axis.has_major_gridlines = False
card(s, 0.5, 4.55, 2.7, 1.5, e2(AVG), T("priemer troch najdrahších inzerátov", "średnia trzech najdroższych ogłoszeń"), 24); card(s, 3.4, 4.55, 2.7, 1.5, f"{num(TOP[2]['ppm'], 0)}–{num(TOP[0]['ppm'], 0)} €/m²", T("rozpätie troch najdrahších inzerátov", "rozpiętość trzech najdroższych ogłoszeń"), 24)
h2(s, 6.5, 1.5, 6.3, T(f"Prepočet na areál Stará Pekáreň ({num(AREA)} m²)", f"Przeliczenie na teren Stará Pekáreň ({num(AREA)} m²)"))
rows = [[T("Cena za m²", "Cena za m²"), T("Zdroj", "Źródło"), T("Hodnota pozemku", "Wartość gruntu")]] + [[e2(t["ppm"]), T(f"{t['rank']}. inzerát", f"{t['rank']}. ogłoszenie"), eur(t["ppm"] * AREA)] for t in TOP] + [[e2(AVG), T("priemer", "średnia"), eur(AVG * AREA)]]
table(s, 6.5, 1.95, 6.35, rows, [1.7, 1.9, 2.0], size=12, row_h=0.42, bold_last=True, align_right=(2,))
tb(s, 6.5, 4.25, 6.35, 2.7, [T("Znalecký posudok z roku 2024 ocenil celý areál vrátane stavieb na 1 850 000 €", "Operat szacunkowy z 2024 r. wycenił cały teren z zabudowaniami na 1 850 000 €"),
    T("Do projektu bolo navyše preinvestovaných 120 000 € bez DPH na architekta", "W projekt zainwestowano dodatkowo 120 000 € netto na architekta"),
    T("Areál leží pri hlavnom ťahu (Levočská, III/3146), má vlastnú trafostanicu a všetky siete", "Teren leży przy głównej trasie (ul. Levočská, III/3146), ma własną stację trafo i wszystkie media"),
    T("Porovnávané inzeráty sú stavebné pozemky pre rodinné domy s výmerou 600–645 m²; prepočet na väčší komerčný areál je orientačný", "Porównywane ogłoszenia to działki pod domy jednorodzinne o powierzchni 600–645 m²; przeliczenie na większy teren komercyjny jest orientacyjne")], size=12, bullet=True, space=6)
tb(s, 0.5, 7.05, 11.6, 0.3, NOTE, size=8, color=GREY, italic=True)
# ---- 4 method + links
s = content(T("Zdroj a postup", "Źródło i metoda"), note=False, k=1.0)
tb(s, 0.5, 1.5, 12.3, 2.3, [T("Portál nehnutelnosti.sk, vyhľadávanie „Pozemky na predaj, Stará Ľubovňa“, stav k 5. 12. 2026", "Portal nehnutelnosti.sk, wyszukiwanie „Działki na sprzedaż, Stará Ľubovňa”, stan na 5.12.2026"),
    T(f"V ponuke bolo {L['n_listings']} inzerátov, z toho {L['n_priced']} s uvedenou cenou aj výmerou; zvyšné majú cenu dohodou", f"W ofercie było {L['n_listings']} ogłoszeń, z czego {L['n_priced']} z podaną ceną i powierzchnią; pozostałe mają cenę do uzgodnienia"),
    T("Inzeráty sme zoradili podľa ceny za m² a vybrali tri najvyššie; kde portál cenu za m² neuvádza, je prepočítaná z ceny a výmery v texte inzerátu", "Ogłoszenia uporządkowano według ceny za m² i wybrano trzy najwyższe; tam, gdzie portal nie podaje ceny za m², przeliczono ją z ceny i powierzchni w treści ogłoszenia"),
    T("Všetky tri pozemky sú v lokalite Šibeničná hora a sú určené na výstavbu rodinných domov", "Wszystkie trzy działki leżą w rejonie Šibeničná hora i są przeznaczone pod domy jednorodzinne"),
    T("Ceny sú ponukové, tak ako ich uvádza inzerát; skutočná predajná cena sa môže líšiť", "Ceny są ofertowe, tak jak podaje je ogłoszenie; rzeczywista cena sprzedaży może się różnić")], size=13, bullet=True, space=7)
h2(s, 0.5, 4.5, 12, T("Odkazy na inzeráty", "Linki do ogłoszeń"))
for i, t in enumerate(TOP):
    box = tb(s, 0.5, 4.95 + i * 0.5, 12.3, 0.45, [[(f"{t['rank']}.  ", True), (t["url"], False)]], size=11, color=NAVY)
    run = box.text_frame.paragraphs[0].runs[1]; run.hyperlink.address = t["url"]
tb(s, 0.5, 6.5, 12.3, 0.4, [[(T("Zoznam: ", "Lista: "), True), (L["list_url"], False)]], size=11, color=NAVY)
prs.save(OUT); print("saved", OUT, n_slide[0])
