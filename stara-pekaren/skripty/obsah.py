#!/usr/bin/env python3
"""Obsah štúdie ako bloky (nadpis, odsek, zoznam, tabuľka). Čísla sa berú z JSON cez spolocne.py.

Značka [[...]] v texte = zdroj údaja (PDF s. N, potvrdenie MsÚ, predpis, web, výpočet, odhad).
"""
from spolocne import K, D, E, V, VST, CIELE, ODV, c, eur, mil, m2, pct, e, ez, od, NBSP

A, B, C = V["A"], V["B"], V["C"]
CIEL = K["ciel"]
LIM = K["limity_zakon"]
LZ = K["limity_zakon_zdroje"]
VEK = K["deti_podla_veku"]["skupiny"]
VEKL = list(VEK.values())
AREAL = K["areal"]
UP = AREAL["uzemny_plan"]
SK = E["skoly"]
F = E["financovanie"]
ET = C["etapy"]
MOD = K["moduly"]
NC = C["naklady_odhad"]
KOL = D["kolackov"]


def tr(kod):
    """Pešia trasa a čas k cieľu: '480 m / 7 min'."""
    x = CIELE[kod]
    return f"{c(x['pesia_trasa_m'])}{NBSP}m / {x['cas_min']}{NBSP}min"


def trm(kod):
    return f"{c(CIELE[kod]['pesia_trasa_m'])}{NBSP}m"


def cislo(kod):
    return list(CIELE).index(kod) + 1


def z(kod):
    s = SK.get(kod)
    return f"{c(s['ziaci'])} ({s['rok']})" if s else "nezistené"


def izby(v):
    b = v["byty_podla_izieb"]
    return f"{b['2i']} / {b['3i']} / {b['4i']}"


# ================================================================ 1 ZHRNUTIE
def zhrnutie():
    return [
        ("p", f"Štúdia overuje, či areál bývalej pekárne na Levočskej 11 v Starej Ľubovni ({m2(AREAL['vymera_m2'])}, parcely C KN 775/1 – 775/5, "
              f"LV č. {e('pdf_dlznika.lv')}) [[PDF s. 4; potvrdenie MsÚ s. 1]] unesie sociálne nájomné bývanie pre približne {c(CIEL['osoby'])} obyvateľov "
              f"osady v obci Kolačkov, z toho približne {c(CIEL['deti'])} detí [[zadanie]]. Je prílohou ponuky vlastníka na odkúpenie celého areálu."),
        ("ul", [
            f"**Kapacita:** odporúčaný variant C má {C['bytov']} bytov pre {c(C['kapacita_osob'])} osôb (pri najvyššom obsadení {c(C['kapacita_osob_max'])}), "
            f"v šiestich bytových domoch s najviac {C['max_np']} nadzemnými podlažiami, bez nadstavby existujúcich budov [[výpočet]].",
            f"**Čas:** dočasné modulové bývanie v areáli do {ET[0]['do_mes']} mesiacov, prvých {ET[1]['bytov_hotovych']} trvalých bytov v {C['cas']['byty_od_mes']}. mesiaci, "
            f"{ET[2]['bytov_hotovych']} bytov v {ET[2]['do_mes']}. mesiaci, všetky v {ET[3]['do_mes']}. mesiaci od rozhodnutia o kúpe – bez sťahovania mimo areál [[odhad – cieľ vlastníka z 8. 12. 2026; PDF s. 13]].",
            f"**Vybavenosť:** materská škola a komunitné centrum v halách, ambulancia a terénna sociálna práca v dome B, spolu {m2(C['vybavenost_hpp_m2'])} "
            f"podlažnej plochy; ihriská {m2(C['ihriska_m2'])}, t. j. {c(C['ihriska_na_dieta_m2'], 1)} m² na dieťa [[výpočet]].",
            f"**Poloha:** obvodná základná škola {trm('zs-levocska')} pešo, nemocnica {trm('sl-nemocnica')}, centrum mesta {trm('sl-namestie')}, "
            f"Kolačkov {c(KOL['car']['vzdialenost_km'], 1)} km po ceste [[výpočet – OSRM nad OpenStreetMap]].",
            f"**Regulatívy územného plánu** (do {AREAL['regulativy']['max_podlazi']} NP, zastavanosť do {AREAL['regulativy']['max_zastavanost_pct']} %, zeleň najmenej "
            f"{AREAL['regulativy']['min_zelen_pct']} %, polyfunkčná plocha) variant C plní: zastavanosť {pct(C['zastavanost_pct'])}, zeleň {pct(C['zelen_pct'])} "
            f"[[potvrdenie MsÚ s. 1; výpočet]]. **Neplní parkovanie:** {C['parkovanie']['miest_navrh']} miest oproti {C['parkovanie']['potreba_byty']} "
            f"požadovaným ({AREAL['regulativy']['parkovanie_na_byt']} státia na byt).",
            f"**Náklady – odhad:** {mil(NC['spolu_eur'])} až {mil(NC['spolu_horny_odhad_eur'])} bez DPH, bez kúpnej ceny areálu a bez dočasných modulov "
            f"({eur(NC['na_byt_eur'])} až {eur(NC['na_byt_horny_eur'])} na byt). Vychádza z jednotkových cien vlastníka bez rozpočtu a ponúk [[PDF s. 8, 12, 18]].",
            "**Kúpna cena areálu:** dohodou.",
        ]),
        ("h3", "Čo musí adresát vedieť vopred"),
        ("ul", [
            f"Ústredný krízový štáb {e('kolackov.uks_zasadnutie')} rozhodol o dočasnom núdzovom ubytovaní mimo ohrozeného územia a štát uviedol, že obyvateľov nechce "
            "presídľovať mimo územia obce [[web – MV SR, tlačová správa z 2. 12. 2026]]. Ponuka je preto alternatíva alebo doplnok – pre prípad, že sa v obci nenájde "
            "bezpečný pozemok, alebo pre časť domácností.",
            "Štát nie je oprávneným žiadateľom o dotáciu Ministerstva dopravy SR, o úver Štátneho fondu rozvoja bývania ani o príspevok z eurofondovej výzvy pre obce "
            "[[predpis – § 7 zákona č. 443/2010 Z. z.; zákon č. 150/2013 Z. z.]]. Vlastníkom bytov a žiadateľom má byť mesto, Prešovský samosprávny kraj alebo ich "
            "nezisková organizácia.",
            f"Sústredenie všetkých približne {c(CIEL['osoby'])} ľudí na jednom areáli ({c(C['hustota_osob_na_ha'])} osôb na hektár) je z hľadiska zásad desegregácie hlavná "
            "otvorená otázka. Štúdia preto ukazuje aj čiastočné riešenie a zmiešané obsadenie (kapitola 4).",
            "Podklady nie sú úplné: hranica pozemku je orientačná (kataster nebol dostupný), územné rozhodnutie nebolo predložené, statický posudok a kapacity škôl "
            "chýbajú (kapitola 7).",
        ]),
    ]


# ================================================================ 2 AREÁL A PRÁVNY STAV
def areal():
    P = E["pdf_dlznika"]
    ident = [
        ["Adresa", "Levočská 11, 064 01 Stará Ľubovňa", "PDF s. 4"],
        ["Pozemky", f"C KN 775/1, 775/2, 775/3, 775/4, 775/5, k. ú. Stará Ľubovňa; LV č. {P['lv']['hodnota']}", "potvrdenie MsÚ s. 1"],
        ["Výmera", m2(AREAL["vymera_m2"]), "PDF s. 4"],
        ["Vlastník podľa podkladu", f"BauHausEurope s.r.o., IČO {P['ico']['hodnota']}", "PDF s. 1"],
        ["Budovy", f"administratívna budova (3 NP), sklad (4 NP), výrobné haly {m2(P['haly_m2']['hodnota'][0])} a {m2(P['haly_m2']['hodnota'][1])}, garáže, kotolňa", "PDF s. 4, 7"],
        ["Rok výstavby, konštrukcia", f"{P['rok_vystavby']['hodnota']}, železobetónový montovaný skelet", "PDF s. 4"],
        ["Pôdorys domov", f"dom A {c(P['dom_A_m']['hodnota'][0], 2)} × {c(P['dom_A_m']['hodnota'][1], 2)} m; dom B {c(P['dom_B_m']['hodnota'][0], 2)} × {c(P['dom_B_m']['hodnota'][1], 2)} m", "PDF s. 9, 10"],
        ["Územný plán", f"{UP['dokument']['hodnota']}; urbanistický obvod {UP['urbanisticky_obvod']['hodnota']}", "potvrdenie MsÚ s. 1"],
        ["Funkčné využitie", UP["funkcne_vyuzitie"]["hodnota"], "potvrdenie MsÚ s. 1"],
        ["Vodný tok", "ľavý breh vodohospodársky významného toku Jakubianka; koryto upravené s kapacitou na Q100", "potvrdenie MsÚ s. 2"],
        ["Ťarchy", "záložné právo banky; spôsob výmazu pri prevode: [doplní vlastník]", "PDF s. 4"],
        ["Znalecký posudok", "č. 87/2024 z 22. 7. 2024, vypracovaný pre záložné právo banky; pre prevod bude potrebný aktuálny posudok", "PDF s. 4"],
    ]
    reg = [[r["regulativ"], r["studia"]] for r in AREAL["regulativy_dalsie"]]
    return [
        ("t", ["Údaj", "Hodnota", "Zdroj"], ident, "t3"),
        ("h3", "Záväzné regulatívy územného plánu a ako s nimi štúdia pracuje"),
        ("p", "Zdroj: Potvrdenie Mestského úradu Stará Ľubovňa o funkčnom využití pozemku č. MsÚ-SL-151/195/2025 z 9. 1. 2026 (2 strany). "
              "**Nejde o územné rozhodnutie** – je to územnoplánovacia informácia, ktorá podľa vlastného znenia nenahrádza rozhodnutia, súhlasy ani záväzné stanoviská. "
              "Územné rozhodnutie, ktoré podklad vlastníka označuje za platné [[PDF s. 4, 18]], predložené nebolo; jeho číslo, dátum a rozsah sú nezistené."),
        ("t", ["Regulatív (potvrdenie MsÚ s. 1 – 2)", "Riešenie v štúdii"], reg, "t2"),
    ]


def areal_poznamky():
    return [
        ("h3", "Čo z podkladov nevyplýva"),
        ("ul", [
            "**Hranica pozemku:** server katastra nebol dostupný; hranica vo výkresoch je orientačná (OpenStreetMap, kalibrovaná na výmeru z listu vlastníctva). "
            "Bilancie plôch sa počítajú z výmery, nie z nakreslenej hranice.",
            "**Ktorý dom je A a ktorý B:** štúdia predpokladá dom A = administratívna budova na juhu (3 NP), dom B = sklad na severe (4 NP) [[odhad z plôch nadstavby, PDF s. 12]].",
            "**Raster skeletu, konštrukčné výšky, stav hál:** v podkladoch nie sú; raster 6,0 × 6,0 m, výška podlažia 3,1 m a výška hál 6,0 m sú odhad [[odhad – z pôdorysov a rezu, PDF s. 9, 10]].",
            "**Statický posudok a ekologický audit** (olejové hospodárstvo, trafostanica, kotolňa) zatiaľ nie sú [[PDF s. 18]]; areál má septik [[PDF s. 18]].",
        ]),
    ]


# ================================================================ 3 POLOHA A ŠKOLY
def poloha_uvod():
    s = D["start"]
    return [
        ("p", f"Areál leží v zastavanom území okresného mesta, na východnej strane Levočskej ulice (cesta III/3146 podľa OpenStreetMap), južne od centra. "
              f"Poloha adresného bodu Levočská 345/11: {c(s['lat'], 4)}° s. š., {c(s['lon'], 4)}° v. d. [[web – OpenStreetMap / Nominatim]]. "
              f"Východnú hranicu tvorí obslužná komunikácia a tok Jakubianka. "
              f"Mestom prechádzajú cesty I/68 a I/77 [[web – OpenStreetMap]]."),
        ("p", f"Všetky vzdialenosti sú **pešie trasy po sieti ciest a chodníkov** zakreslenej v OpenStreetMap (výpočet OSRM), nie vzdušné čiary. "
              f"Čas = dĺžka trasy pri rýchlosti {c(D['rychlost_chodze_kmh']['hodnota'], 1)} km/h [[odhad – pomalšia chôdza, deti a rodičia s kočíkom]], zaokrúhlený nahor. "
              f"Izochróny: do 5 minút {c(D['izochrony']['5']['plocha_ha'], 1)} ha, do 10 minút {c(D['izochrony']['10']['plocha_ha'], 1)} ha, "
              f"do 15 minút {c(D['izochrony']['15']['plocha_ha'], 1)} ha [[výpočet]]."),
    ]


def tab_sluzby():
    kody = ["sl-zastavka", "sl-poliklinika", "sl-nemocnica", "in-cpp", "sl-ou", "sl-msu", "sl-namestie", "sl-upsvar", "sl-kc", "sl-bus", "sl-vlak"]
    r = [[cislo(k), CIELE[k]["nazov"], c(CIELE[k]["vzdusna_ciara_m"]), c(CIELE[k]["pesia_trasa_m"]), CIELE[k]["cas_min"]] for k in kody]
    return ("t", ["Č.", "Cieľ", "Vzdušne (m)", "Peši (m)", "Čas (min)"], r, "tnum")


def poloha_doprava():
    return [
        ("ul", [
            f"**Kolačkov:** {c(KOL['car']['vzdialenost_km'], 1)} km po ceste, autom približne {KOL['car']['trvanie_osrm_min']} minút, peši približne "
            f"{KOL['foot']['trvanie_osrm_min']} minút [[výpočet – OSRM]]. Prímestská linka 072813 Stará Ľubovňa – Kolačkov: {e('mesto.linka_kolackov_spojov')} spojov "
            f"v pracovný deň, zo zastávky „nemocnica“ {e('mesto.linka_kolackov_min_tam')} minút tam a {e('mesto.linka_kolackov_min_spat')} minút späť [[web – cestovný poriadok]].",
            f"**MHD:** dve linky; linka 1 vedie cez Levočskú ulicu, {e('mesto.mhd_linka_1_spojov')} spojov v pracovný deň [[web – cestovný poriadok MHD]]. "
            f"Najbližšia zastávka je podľa OpenStreetMap {trm('sl-zastavka')} od areálu (odporúčaná dochádzková vzdialenosť zastávky je {c(F['dochadzka_zastavka_m']['hodnota'])} m "
            "[[predpis – vyhláška č. 69/2024 Z. z.]]).",
            "**Dôsledok polohy:** rodiny ostávajú v dosahu pôvodnej obce, školy a príbuzných; práca, úrady a zdravotná starostlivosť sú dostupné pešo.",
        ]),
    ]


def poloha_strucne():
    """Kľúčové vzdialenosti na jednu stranu (podrobná tabuľka je v studia/02-poloha-a-skoly.md)."""
    return [
        ("ul", [
            f"**Školy:** obvodná základná škola na Levočskej ulici – {tr('zs-levocska')}; obvodná materská škola na Tatranskej ulici – {tr('ms-tatranska')}, "
            f"jej pracovisko Za vodou – {tr('ms-zavodou')} [[výpočet]].",
            f"**Zdravie a úrady:** poliklinika s detskými ambulanciami {tr('sl-poliklinika')}, nemocnica {tr('sl-nemocnica')}, mestský úrad {tr('sl-msu')}, "
            f"centrum mesta {tr('sl-namestie')}, úrad práce, sociálnych vecí a rodiny {tr('sl-upsvar')} [[výpočet]].",
            f"**Doprava:** najbližšia zastávka {tr('sl-zastavka')}, autobusová stanica {tr('sl-bus')}, železničná stanica {tr('sl-vlak')} [[výpočet]].",
            poloha_doprava()[0][1][0],
        ]),
        ("p", f"Vzdialenosti sú pešie trasy po sieti ciest a chodníkov, nie vzdušné čiary [[výpočet – OSRM nad OpenStreetMap]]; čas pri rýchlosti chôdze "
              f"{c(D['rychlost_chodze_kmh']['hodnota'], 1)} km/h [[odhad – deti a rodičia s kočíkom]]."),
    ]


def tab_skoly():
    kody = ["ms-zavodou", "ms-cirkevna", "ms-tatranska", "ms-komenskeho", "ms-vsetinska",
            "zs-levocska", "zs-zavodou", "zs-cirkevna", "zs-komenskeho", "zs-podsadek",
            "sp-levocska22", "sp-anny", "ss-gtv", "ss-cgsm", "ss-jarmocna", "ss-bielavoda", "in-zus", "in-cvc"]
    r = []
    for k in kody:
        x = CIELE[k]
        r.append([cislo(k), x["nazov"], c(x["vzdusna_ciara_m"]), c(x["pesia_trasa_m"]), x["cas_min"], z(k)])
    r.append(["–", "Spojená škola internátna, Levočská 24 (odborné učilište, praktická škola) – poloha v OpenStreetMap nezistená", "–", "–", "–", z("sp-internatna")])
    return ("t", ["Č.", "Škola (číslo zodpovedá mape)", "Vzdušne (m)", "Peši (m)", "Čas (min)", "Deti / žiaci (šk. rok)"], r, "tnum")


def skoly_overenie():
    return [
        ("h3", "Poznámky k vzdialenostiam a sieti škôl"),
        ("ul", [
            f"**Vzdialenosti:** pešie trasy sú výrazne dlhšie než vzdušné čiary. Cirkevná spojená škola na Štúrovej je vzdušne "
            f"{c(CIELE['zs-cirkevna']['vzdusna_ciara_m'])} m, pešo {trm('zs-cirkevna')}; ZŠ Za vodou vzdušne {c(CIELE['zs-zavodou']['vzdusna_ciara_m'])} m, pešo {trm('zs-zavodou')}. "
            "Dôvodom je areál nemocnice a tok Jakubianka; skratky, ktoré v OpenStreetMap nie sú, treba overiť na mieste [[výpočet – OSRM nad OpenStreetMap]].",
            "**Sieť škôl:** cirkevná materská škola, základná škola a gymnázium sú zložkami jednej Spojenej školy (Štúrova 383/3); Stredná odborná škola technická "
            "(Levočská 40) bola zrušená a v budove sídli Spojená škola sv. Anny; obchodná akadémia a stredná odborná škola sú zlúčené do Spojenej školy na Jarmočnej 108; "
            "samostatná materská škola Podsadek neexistuje; stredná zdravotnícka škola sa v registri za mesto nenašla [[web – register škôl CVTI, eduzoznam.sk]].",
            f"**Školský obvod:** Levočská 11 patrí do obvodu {e('mesto.skolsky_obvod_zs')} [[{ez('mesto.skolsky_obvod_zs')}]] a {e('mesto.skolsky_obvod_ms')} "
            f"[[{ez('mesto.skolsky_obvod_ms')}]]. Kolačkov nie je v žiadnom školskom obvode mesta.",
        ]),
    ]


def tab_deti():
    r = [
        ["0 – 2 roky", VEKL[0], "doma, detské centrum v areáli"],
        ["3 – 5 rokov", VEKL[1], f"materská škola; obvodná MŠ Tatranská je {tr('ms-tatranska')}"],
        ["6 – 9 rokov", VEKL[2], f"1. stupeň ZŠ; obvodná ZŠ Levočská 6 je {tr('zs-levocska')}"],
        ["10 – 14 rokov", VEKL[3], "2. stupeň ZŠ"],
        ["15 – 17 rokov", VEKL[4], f"stredná škola; Spojená škola Jarmočná {tr('ss-jarmocna')}"],
        ["Spolu", K["deti_podla_veku"]["spolu"], ""],
    ]
    return ("t", ["Vek", "Počet (odhad)", "Kam"], r, "tvek")


def skoly_kapacity():
    zs = SK["zs-levocska"]
    return [
        ("p", f"Vekové zloženie detí osady nie je zverejnené. Rozdelenie {c(CIEL['deti'])} detí je **odhad** podľa vekovej štruktúry marginalizovaných rómskych komunít "
              "[[web – EU SILC MRK 2020]]; skutočné počty treba získať od obce a školy."),
        tab_deti(),
        ("h3", "Kde kapacita chýba alebo nie je známa"),
        ("ul", [
            f"**Základná škola:** obvodná ZŠ Levočská 6 má {c(zs['ziaci'])} žiakov v {zs['tried']} triedach [[{zs['zdroj']}]], t. j. priemerne {c(od('zs_levocska_ziakov_na_triedu'), 1)} žiaka na triedu. "
            f"Príchod {c(od('deti_6_14'))} detí vo veku 6 – 14 rokov by znamenal nárast o {pct(od('zs_levocska_narast_pct'))} na {c(od('zs_levocska_po_prichode'))} žiakov, "
            f"pri dnešnej naplnenosti približne {c(od('zs_tried_naviac_odhad'), 1)} triedy naviac [[odhad]]. **Projektovaná kapacita školy sa zistiť nepodarila** – "
            "či sa žiaci zmestia, musí povedať mesto.",
            f"**Materská škola:** obvodná MŠ je vzdialená {trm('ms-tatranska')}, najbližšie pracovisko {trm('ms-zavodou')} – viac než odporúčaných {c(F['dochadzka_ms_m']['hodnota'])} m "
            f"[[predpis – vyhláška č. 69/2024 Z. z.]]. Mestské materské školy mali {c(e('mesto.mestske_ms_deti_2026_27'))} detí (2026/27) a mesto samo uvádza: "
            f"„{e('mesto.kapacity_ms_smark')}“ [[web – SMARK 2025]]. Pre {VEKL[1]} detí vo veku 3 – 5 rokov miesta nie sú.",
            "**Stredné školy:** kapacity sa nezisťovali; v meste sú dve gymnáziá, spojená škola s odbornými odbormi a odborné učilište.",
        ]),
        ("h3", "Navrhované riešenia"),
        ("ul", [
            f"**Materská škola priamo v areáli** – 3 triedy do 60 detí v malej hale ({m2(next(o['hpp_m2'] for o in C['objekty'] if o['kod'] == 'MH'))}) so záhradou "
            f"{m2(C['ms_zahrada_m2'])}; otvorená aj deťom z okolia. Do jej otvorenia (etapa 1) detské centrum vo veľkej hale [[výpočet; kapacita – odhad]].",
            f"**Rozdelenie žiakov medzi viac škôl** namiesto jednej: ZŠ Levočská 6 ({trm('zs-levocska')}), ZŠ Za vodou ({trm('zs-zavodou')}, {c(SK['zs-zavodou']['ziaci'])} žiakov), "
            f"ZŠ Komenského ({trm('zs-komenskeho')}, {c(SK['zs-komenskeho']['ziaci'])} žiakov) a po dohode so zriaďovateľom cirkevná ZŠ ({trm('zs-cirkevna')}). "
            "Vyžaduje úpravu všeobecne záväzného nariadenia o školských obvodoch [[výpočet; počty žiakov – web, mesto Stará Ľubovňa k 1. 9. 2026]].",
            f"**Nesústreďovať žiakov do ZŠ Podsadek** ({trm('zs-podsadek')}) ani do jej špeciálnych tried na Levočskej 22: škola vzdeláva takmer výlučne deti "
            "z marginalizovaných rómskych komunít a sústredenie ďalších žiakov by bolo v rozpore so zásadami desegregácie [[web – správa Štátnej školskej inšpekcie 2024]].",
            f"**Prechodné obdobie:** žiaci môžu dokončiť školský rok v doterajšej škole v Kolačkove ({c(e('kolackov.zs_ziaci'))} žiakov, z toho {c(e('kolackov.zs_specialne'))} "
            f"v špeciálnych triedach) [[web – CVTI 2025/26]] – prímestská linka má {e('mesto.linka_kolackov_spojov')} spojov denne. Pri prestupe odporúčame nové posúdenie "
            f"žiakov zo špeciálnych tried v centre poradenstva a prevencie ({trm('in-cpp')} od areálu).",
            "**Podporné profesie:** asistenti učiteľa a školský podporný tím v prijímajúcich školách; financovanie a počet určí mesto so štátom.",
        ]),
    ]


# ================================================================ 4 PROGRAM A VARIANTY
def program_domacnosti():
    r = []
    for s in K["domacnosti_scenare"]:
        dv, pb = s["domacnosti_podla_velkosti"], s["potreba_bytov"]
        r.append([c(s["priemer_osob"], 1), s["pocet_domacnosti"], dv["1-3"], dv["4-5"], dv["6-8"], dv["9+"], pb["2i"], pb["3i"], pb["4i"], s["potreba_bytov_spolu"]])
    return [
        ("p", f"Cieľ: {c(CIEL['osoby'])} osôb, z toho {c(CIEL['deti'])} detí ({pct(CIEL['podiel_deti_pct'])}) [[zadanie]]. Počet a zloženie domácností nie sú známe. "
              f"Oporné body: {CIEL['unimobunky']} unimobuniek, t. j. {c(CIEL['osob_na_unimobunku'], 2)} osoby na jednu [[web – médiá, 2. 12. 2026]]; "
              f"{c(CIEL['smark_2025_obyvatelia_osady'])} obyvateľov v {CIEL['smark_2025_obydlia']} obydliach, t. j. {c(CIEL['smark_2025_osob_na_obydlie'], 1)} osoby na obydlie "
              f"[[web – SMARK 2025]]; {c(e('kolackov.eu_silc_osob_na_domacnost'), 1)} osoby na domácnosť v marginalizovaných rómskych komunitách [[web – EU SILC MRK 2020]]. "
              "Štúdia preto počíta tri scenáre priemernej veľkosti domácnosti [[odhad – model rozdelenia veľkostí domácností]]."),
        ("t", ["Osôb na domácnosť", "Domácností", "1 – 3 os.", "4 – 5 os.", "6 – 8 os.", "9 a viac", "Potreba 2-izb.", "3-izb.", "4-izb.", "Bytov spolu"], r, "tnum"),
        ("p", "Priradenie: 1 – 3 osoby → 2-izbový byt, 4 – 5 osôb → 3-izbový, 6 – 8 osôb → 4-izbový, 9 a viac osôb → dvojica susediacich bytov 4-izbový + 2-izbový "
              "(viacgeneračná rodina) [[odhad]]. Skutočnú štruktúru domácností treba zistiť terénnym zisťovaním ešte pred projektom."),
    ]


def program_limity():
    lim = [
        ["Najväčší byt", f"{LIM['max_plocha_bytu_m2']} m² vrátane balkóna a lodžie", "§ 22 ods. 1, § 2 ods. 1 písm. f) zákona č. 443/2010 Z. z.", f"najväčší byt {c(od('najvacsi_byt_s_balkonom_m2'), 1)} m² (4-izbový s balkónom)"],
        ["Priemerná plocha bytov v dome", f"{LIM['max_priemerna_plocha_m2']} m²", "§ 8 ods. 1, § 11 ods. 1 písm. b) zákona č. 443/2010 Z. z.",
         f"najvyšší priemer domu vo variante C {c(C['zakon_443']['najvyssi_priemer_domu_m2'], 1)} m²"],
        ["Univerzálne navrhnuté byty", f"{LIM['univerzalne_byty_pct']} % bytov v budove s výťahom", "§ 11 ods. 1 písm. d) zákona č. 443/2010 Z. z.",
         f"potreba vo variante C {C['zakon_443']['univerzalne_byty_potreba']}; bezbariérových bytov na prízemí {C['byty_bezbarierove']}"],
        ["Výťah", "bytový dom s viac ako štyrmi nadzemnými podlažiami", "§ 33 ods. 2 vyhlášky č. 532/2002 Z. z.", "nové domy N1, N3, N4, N5 majú výťah; domy A a B (3 a 4 NP) ho mať nemusia"],
        ["Parkovanie", "najmenej 1 stojisko na byt", "§ 44 ods. 1 vyhlášky č. 532/2002 Z. z.", f"variant C: {C['parkovanie']['miest_navrh']} miest na {C['bytov']} bytov – neplní"],
        ["Obytná miestnosť", "najmenej 8 m²", "STN 73 4301 (znenie neoverené)", "najmenšia izba 9,2 m²"],
    ]
    tb = K["typy_bytov"]
    typy = []
    for k in ("2i-s", "2i", "2i-bb", "3i-m", "3i", "4i"):
        t = tb[k]
        typy.append([t["nazov"], c(t["plocha_m2"], 1), c(t["plocha_m2"] + LIM["balkon_m2"], 1), f"{t['osoby']} / {t['osoby_max']}", C["byty_podla_typu"][k],
                     "PDF s. 9, 10" if t["zdroj"].startswith("PDF") else "odhad – delenie modulu z PDF s. 9"])
    return [
        ("h3", "Limity pre sociálne nájomné byty a ako ich návrh plní"),
        ("t", ["Parameter", "Limit", "Predpis", "Návrh"], lim, "t4"),
        ("h3", "Typy bytov v module skeletu"),
        ("t", ["Typ", "Plocha (m²)", "S balkónom (m²)", "Osoby bežne / najviac", "Počet vo variante C", "Zdroj plochy"], typy, "tnum"),
        ("p", f"Zákonný limit {LIM['max_plocha_bytu_m2']} m² vrátane balkóna nedovoľuje byt väčší než 4-izbový. Pre domácnosti s deviatimi a viac členmi štúdia navrhuje "
              f"susediace dvojice bytov na podlažiach typu Q. Vo variante C je 4-izbových bytov {C['byty_podla_izieb']['4i']} ({pct(od('podiel_4i_C_pct'))}); pri scenári 4,6 osoby "
              f"ich chýba {abs(C['porovnanie_s_potrebou'][1]['rozdiel_podla_typu']['4i'])}, pri scenári 5,5 osoby {abs(C['porovnanie_s_potrebou'][2]['rozdiel_podla_typu']['4i'])} "
              "[[výpočet]] – ak sa potvrdia väčšie domácnosti, treba v projekte zmeniť skladbu podlaží v prospech typu Q."),
    ]


def program_vybavenost(strucne=False):
    r = [[v["nazov"], m2(v["plocha_m2"]), v["zdroj"]] for v in K["vybavenost_program"]]
    tab = ("t", ["Zariadenie", "Plocha", "Zdroj plochy"], r, "t3v")
    if strucne:
        tab = ("t", ["Zariadenie", "Plocha (odhad)"], [x[:2] for x in r], "t2v")
    haly = {o["kod"]: o for o in C["objekty"]}
    return [
        tab,
        ("p", ("Všetky plochy sú odhad; vychádzajú z vyhlášok MZ SR č. 75/2023 Z. z. a č. 236/2025 Z. z. a zo štandardov komunitných centier . "
               if strucne else "") + f"Vnútorné priestory spolu {m2(K['vybavenost_program_spolu_vnutorna_m2'])} [[odhad]]. Vo variante C sú umiestnené takto: komunitné centrum a viacúčelová hala "
              f"vo veľkej hale ({m2(haly['VH']['hpp_m2'])}), materská škola v malej hale ({m2(haly['MH']['hpp_m2'])}), ambulancia a terénna sociálna práca na prízemí domu B "
              f"({m2(haly['DB']['hpp_m2'] / haly['DB']['np'], 1)}); spolu {m2(C['vybavenost_hpp_m2'], 1)} podlažnej plochy. Vybavenosť má slúžiť aj obyvateľom okolia, nie len areálu."),
    ]


def tab_varianty(strucna=False):
    def n(v, k):
        return v["naklady_odhad"][k]
    riadky = [
        ("Počet bytov", lambda v: f"**{v['bytov']}**"),
        ("z toho 2- / 3- / 4-izbové", izby),
        ("Bezbariérové byty na prízemí", lambda v: v["byty_bezbarierove"]),
        ("Kapacita – osoby bežne / najviac", lambda v: f"**{c(v['kapacita_osob'])}** / {c(v['kapacita_osob_max'])}"),
        ("Rozdiel oproti cieľu 550 osôb", lambda v: f"{v['kapacita_osob'] - CIEL['osoby']:+d}".replace("-", "−")),
        ("Najviac podlaží (limit 8 NP)", lambda v: f"{v['max_np']} NP"),
        ("Podlažná plocha spolu", lambda v: m2(v["hpp_m2"]["spolu"])),
        ("z toho občianska vybavenosť / obchod", lambda v: f"{m2(v['hpp_m2']['vybavenost'])} / {m2(v['hpp_m2']['obchod']) if v['hpp_m2']['obchod'] else '–'}"),
        ("Zastavanosť (limit 50 %)", lambda v: f"{m2(v['zastavana_m2'])} · {pct(v['zastavanost_pct'])}"),
        ("Zeleň (limit najmenej 20 %)", lambda v: f"{m2(v['zelen_m2'])} · {pct(v['zelen_pct'])}"),
        ("Ihriská a pobytové plochy · na dieťa", lambda v: f"{m2(v['ihriska_m2'])} · {c(v['ihriska_na_dieta_m2'], 1)} m²"),
        ("Parkovanie: návrh / regulatív 2 na byt", lambda v: f"{v['parkovanie']['miest_navrh']} / {v['parkovanie']['potreba_spolu']}"),
        ("Hustota", lambda v: f"{c(v['hustota_osob_na_ha'])} osôb/ha"),
        ("Náklady – odhad, bez DPH", lambda v: f"{mil(n(v, 'spolu_eur'))} – {mil(n(v, 'spolu_horny_odhad_eur'))}"),
        ("Náklady na byt – odhad", lambda v: f"{eur(n(v, 'na_byt_eur'))} – {eur(n(v, 'na_byt_horny_eur'))}"),
        ("Prvé trvalé byty (mesiac od rozhodnutia)", lambda v: f"{v['cas']['byty_od_mes']}."),
        ("Dočasné bývanie počas výstavby", lambda v: "v areáli (moduly)" if v["docasne_moduly_v_areali"] else "mimo areálu"),
    ]
    if strucna:
        riadky = [x for i, x in enumerate(riadky) if i in (0, 3, 5, 8, 9, 11, 13, 15, 16)]
    r = [[nazov] + [f(v) for v in (A, B, C)] for nazov, f in riadky]
    return ("t", ["Ukazovateľ", "Variant A", "Variant B", "Variant C (odporúčaný)"], r, "tvar")


def tab_variant(kod):
    """Ukazovatele jedného variantu (rovnaké riadky ako v porovnávacej tabuľke)."""
    t = tab_varianty()
    i = "ABC".index(kod) + 1
    return ("t", ["Ukazovateľ", f"Variant {kod}"], [[r[0], r[i]] for r in t[2]], "t2v")


def varianty_popis():
    return [
        ("ul", [
            f"**Variant A – haly ostávajú na obchod.** Domy A a B sa nadstavia na 8 NP, prvé dve podlažia ostávajú nebytové (priliehajú k halám), dva nové 8-podlažné domy "
            f"na dnešnom parkovisku. Kapacita {c(A['kapacita_osob'])} osôb cieľ nedosahuje ({od('rozdiel_kapacity_A')}); nesie statické riziko nadstavby "
            f"na skelete z roku {e('pdf_dlznika.rok_vystavby')} [[PDF s. 18]].".replace("(-", "(−"),
            f"**Variant B – haly nahradené nižšími domami.** Haly sa zbúrajú; osem domov s 3 – 5 NP, materská škola a komunitné centrum na prízemiach. "
            f"Najviac zelene ({pct(B['zelen_pct'])}) a najnižšia zástavba, ale obyvatelia čakajú na byty mimo areálu do {B['cas']['byty_od_mes']}. mesiaca [[výpočet; čas – odhad]].",
            f"**Variant C – etapy bez sťahovania mimo areál.** Dočasné moduly ihneď na dvore za domom B, haly (skrátené o krajné polia, aby domy A a B dostali denné svetlo) "
            f"slúžia od začiatku ako vybavenosť; domy A a B sa len rekonštruujú; štyri nové domy so {C['max_np']} NP po etapách [[výpočet]].",
        ]),
    ]


def regulativy_a_parkovanie():
    p = C["parkovanie"]
    r = []
    for nazov in C["regulativy"]:
        r.append([nazov] + [f"{v['regulativy'][nazov]['hodnota']} – {'plní' if v['regulativy'][nazov]['plni'] else '**neplní**'}".replace(".", ",") for v in (A, B, C)])
    return [
        ("t", ["Regulatív (potvrdenie MsÚ z 9. 1. 2026)", "Variant A", "Variant B", "Variant C"], r, "tvar"),
        ("h3", "Parkovanie – čo treba dohodnúť s mestom"),
        ("p", f"Regulatív {AREAL['regulativy']['parkovanie_na_byt']} státia na byt je záväzná časť územného plánu. Pre variant C znamená {p['potreba_byty']} stojísk; "
              f"pri {VST['parkovanie']['plocha_na_stojisko_m2']['hodnota']} m² na stojisko vrátane príjazdu [[odhad]] by zabrali {m2(p['plocha_pre_regulativ_m2_odhad'])}, "
              f"t. j. {pct(p['plocha_pre_regulativ_pct_arealu_odhad'])} areálu – na teréne sa to nedá splniť bez straty bytov alebo ihrísk. Návrh má {p['miest_navrh']} miest "
              f"({c(p['miest_na_byt'], 2)} na byt); ani vyhláškové minimum 1 stojisko na byt ({p['min_stojisk_vyhlaska_532']}) nie je splnené, chýba {od('chyba_do_1_stojiska_na_byt_C')} miest. "
              "Štúdia vychádza z predpokladu nízkej motorizácie domácností [[odhad – bez údajov o počte áut]]. Postup, ktorým možno záväzný regulatív pre sociálne nájomné bývanie "
              "znížiť (zmena a doplnok územného plánu alebo iný postup), musí určiť mesto; bez toho je navrhnutá kapacita neuskutočniteľná. Stojiská pre občiansku vybavenosť "
              "podľa STN 73 6110 určí projekt a v bilancii nie sú."),
    ]


def desegregacia():
    return [
        ("p", "Posúdenie podľa Stratégie rovnosti, inklúzie a participácie Rómov do roku 2030 a metodického výkladu zásad desegregácie, degetoizácie a destigmatizácie "
              "(verzia 2.0 zo 17. 7. 2024) [[web – Úrad vlády SR, Úrad splnomocnenca vlády SR pre rómske komunity]]. Číselný limit koncentrácie v týchto dokumentoch nie je."),
        ("ul", [
            f"**V prospech zámeru:** areál je v zastavanom území okresného mesta, nie na jeho okraji; školy, zdravotná starostlivosť a úrady sú do 15 minút pešo; "
            f"bývanie má vodu, kanalizáciu a kúrenie, ktoré osada nemá [[web – SMARK 2025]]; fyzická izolácia sa oproti dnešnému stavu zmenšuje.",
            f"**Proti zámeru v plnom rozsahu:** všetkých približne {c(CIEL['osoby'])} ľudí na jednom areáli ({c(C['hustota_osob_na_ha'])} osôb/ha [[výpočet]]) môže vytvoriť novú "
            "sociálne homogénnu lokalitu. Stratégia odporúča sťahovanie do integrovaného prostredia; výklad zásad žiada, aby nevzniklo nové geto a aby služby neboli určené "
            "len jednej komunite.",
            f"**Opatrenia zapracované v návrhu:** vybavenosť otvorená okoliu (materská škola, ihriská, ambulancia, komunitné centrum), areál bez oplotenia, žiaci rozdelení "
            "do viacerých škôl, byty rôznych veľkostí v každom dome.",
            f"**Opatrenia na rozhodnutie štátu a mesta:** a) zmiešané obsadenie – časť bytov pre iných žiadateľov o nájomný byt z mesta; b) čiastočné riešenie – "
            f"etapy 1 a 2 dávajú {od('etapy_1_2_bytov')} bytov pre {c(od('etapy_1_2_osob'))} osôb a zvyšok domácností v iných lokalitách; c) asistenti bývania, terénna sociálna práca "
            "a správa domov od prvého dňa [[výpočet]].",
        ]),
    ]


def odporucanie():
    return [
        ("p", "**Odporúčame variant C.** Dôvody:"),
        ("ul", [
            f"je jediný, v ktorom ľudia bývajú v areáli od začiatku a nesťahujú sa dvakrát; prvé trvalé byty sú v {C['cas']['byty_od_mes']}. mesiaci "
            f"(variant A v {A['cas']['byty_od_mes']}., variant B v {B['cas']['byty_od_mes']}.);",
            f"nepotrebuje nadstavbu – odpadá statické riziko a položka {eur(A['naklady_odhad']['polozky_eur']['Statika nadstavby na 8 NP'])} [[PDF s. 12]];",
            "haly slúžia od prvého dňa (jedáleň, hygiena, výdaj pomoci, učebne) a potom natrvalo ako materská škola a komunitné centrum – rieši sa tým chýbajúca kapacita materských škôl;",
            f"má najnižší odhad nákladov ({mil(NC['spolu_eur'])} – {mil(NC['spolu_horny_odhad_eur'])}) a kapacitu {c(C['kapacita_osob'])} osôb s rezervnou sekciou N2;",
            f"najviac {C['max_np']} NP – nižšia zástavba než variant A.",
        ]),
        ("p", f"**Slabé miesta variantu C:** málo 4-izbových bytov ({C['byty_podla_izieb']['4i']}), parkovanie hlboko pod regulatívom, neznámy stav hál, byty v severnom trakte domov A, B a N1 "
              "s oknami len na sever (preslnenie), súbeh stavby a bývania v moduloch na jednom pozemku."),
    ]


# ================================================================ 6 ETAPY
def tab_etapy():
    r = []
    for x in ET:
        r.append([x["nazov"], f"{x['od_mes']} – {x['do_mes']}", x["bytov_v_etape"], x["bytov_hotovych"], c(min(x["osob_v_trvalych_bytoch"], CIEL["osoby"])),
                  c(x["osob_v_moduloch"]), x["modulov_potrebnych"]])
    return ("t", ["Etapa", "Mesiace", "Bytov v etape", "Bytov spolu", "Osôb v trvalých bytoch", "Osôb v moduloch", "Modulov treba"], r, "tnum")


def etapy_text():
    return [
        ("p", f"Mesiace sa počítajú od rozhodnutia o kúpe a odovzdania areálu. Trvania sú **odhad**. Prvé byty v {ET[1]['do_mes']}. a všetky v {ET[3]['do_mes']}. mesiaci sú cieľ vlastníka "
              f"z 8. 12. 2026 [[odhad]]. Predpokladá {e('zadanie.projekt_a_povolenie_mes')} mesiacov na projekt a povolenie, rekonštrukciu domov A a B za "
              f"{ET[1]['do_mes'] - ET[2]['od_mes']} mesiacov a stavbu nových domov spolu za {ET[3]['do_mes'] - ET[2]['od_mes']} mesiacov [[odhad]]; podklad vlastníka uvádza stavbu domov "
              f"{e('pdf_dlznika.stavba_domov_mes')} mesiacov a sanáciu hál do {e('pdf_dlznika.sanacia_hal_mes')} mesiacov [[PDF s. 13]]. Dom N1 možno začať až po uvoľnení plochy modulov "
              f"v {ET[3]['od_mes']}. mesiaci, na jeho stavbu ostáva {ET[3]['do_mes'] - ET[3]['od_mes']} mesiacov – toto rozdelenie je odhad štúdie a overí sa v pláne organizácie výstavby [[odhad]]."),
        tab_etapy(),
        ("ul", [
            f"**Etapa 0:** {MOD['pocet_modulov']} modulov {c(MOD['rozmer_m'][0], 2)} × {c(MOD['rozmer_m'][1], 2)} m v {MOD['podlazia']} úrovniach zaberie {m2(MOD['zastavana_plocha_modulov_m2'])} "
            f"zo zóny {m2(MOD['zona_etapa_0_m2'])} na dvore za domom B ({pct(MOD['vyuzitie_zony_pct'])}); na osobu {c(MOD['plocha_na_osobu_m2'], 1)} m² [[odhad – typ a počet modulov určí štát]]. "
            "Veľká hala: hygiena, jedáleň, výdaj pomoci, učebne, sociálna práca.",
            f"**Etapa 1:** rekonštrukcia domov A a B ({ET[1]['bytov_v_etape']} bytov), materská škola v malej hale, ambulancia [[výpočet]].",
            f"**Etapa 2:** domy N3, N4 a N5 mimo zóny modulov ({ET[2]['bytov_v_etape']} bytov); po nasťahovaní ostáva {ET[2]['modulov_potrebnych']} modulov [[výpočet]].",
            f"**Etapa 3:** zvyšné moduly sa sústredia do severovýchodného rohu ({m2(MOD['zona_etapa_3_m2'])}), na uvoľnenej ploche vznikne dom N1 ({ET[3]['bytov_v_etape']} bytov); "
            "potom ihriská a zeleň [[výpočet; plocha zóny – odhad]]. Rezervná sekcia N2 ostáva pre prípad väčšej potreby.",
            "**Podmienky:** požiarna bezpečnosť a odstupy modulov, oddelenie staveniska od obývanej časti, zimná prevádzka modulov a napojenie na siete sa overia v projekte.",
        ]),
    ]


def gantt_html():
    maxm = max(x["do_mes"] for x in ET)
    farby = ["#b07aa1", "#4e79a7", "#59a14f", "#f28e2b"]
    riadky = []
    for i, x in enumerate(ET):
        l = x["od_mes"] / maxm * 100
        w = (x["do_mes"] - x["od_mes"]) / maxm * 100
        riadky.append(f'<div class="gr"><div class="gn">{x["nazov"]}</div><div class="gt"><div class="gb" style="left:{l:.2f}%;width:{w:.2f}%;background:{farby[i]}">'
                      f'{x["od_mes"]} – {x["do_mes"]}</div></div></div>')
    os_ = "".join(f'<span style="left:{m / maxm * 100:.2f}%">{m}</span>' for m in range(0, maxm + 1, 6) if m <= maxm)
    return ("html", f'<div class="gantt">{"".join(riadky)}<div class="gr"><div class="gn">mesiac</div><div class="gt go">{os_}</div></div></div>')


# ================================================================ 7 NÁKLADY A FINANCOVANIE
def tab_naklady():
    vsetky = []
    for v in (A, B, C):
        for k in v["naklady_odhad"]["polozky_eur"]:
            if k not in vsetky:
                vsetky.append(k)
    poradie = ["Rekonštrukcia existujúcich podlaží domov A a B", "Nadstavba domov A a B", "Statika nadstavby na 8 NP", "Novostavby bytových domov",
               "Prestavba hál na vybavenosť", "Sanácia hál pre obchod", "Búranie vedľajších objektov", "Búranie hál", "Areálové úpravy, siete a prípojky"]
    zdroje = {"Rekonštrukcia existujúcich podlaží domov A a B": "600 €/m² – PDF s. 8, 12", "Nadstavba domov A a B": "1 200 €/m² – PDF s. 8, 12",
              "Statika nadstavby na 8 NP": "PDF s. 12", "Novostavby bytových domov": "1 200 €/m² – odhad podľa ceny nadstavby",
              "Prestavba hál na vybavenosť": "odhad z PDF s. 7", "Sanácia hál pre obchod": "PDF s. 7", "Búranie vedľajších objektov": "PDF s. 7, 12",
              "Búranie hál": "150 €/m² – odhad bez podkladu", "Areálové úpravy, siete a prípojky": "PDF s. 12"}
    r = []
    for k in [x for x in poradie if x in vsetky]:
        r.append([k, zdroje[k]] + [eur(v["naklady_odhad"]["polozky_eur"][k]) if k in v["naklady_odhad"]["polozky_eur"] else "–" for v in (A, B, C)])
    r.append(["Projekt, dozor, riadenie a rezerva", "25,1 % – odhad podľa pomeru v PDF s. 12"] + [eur(v["naklady_odhad"]["vedlajsie_a_rezerva_eur"]) for v in (A, B, C)])
    r.append(["**Spolu – dolný odhad**", ""] + [f"**{eur(v['naklady_odhad']['spolu_eur'])}**" for v in (A, B, C)])
    r.append(["**Spolu – horný odhad (+30 %)**", "odhad – ceny bez ponúk"] + [f"**{eur(v['naklady_odhad']['spolu_horny_odhad_eur'])}**" for v in (A, B, C)])
    r.append(["Na byt (dolný – horný odhad)", "výpočet"] + [f"{eur(v['naklady_odhad']['na_byt_eur'])} – {eur(v['naklady_odhad']['na_byt_horny_eur'])}" for v in (A, B, C)])
    return ("t", ["Položka (bez DPH)", "Jednotková cena a zdroj", "Variant A", "Variant B", "Variant C"], r, "tnakl")


def naklady_text():
    return [
        ("p", "**Celý výpočet je odhad.** Jednotkové ceny 600 a 1 200 €/m² sú údaje vlastníka bez rozpočtu a bez ponúk dodávateľov [[PDF s. 8, 12, 18]] a slúžia len ako referencia. "
              "Sumy sú bez DPH."),
        tab_naklady(),
        ("p", f"**V odhade nie je:** kúpna cena areálu – **dohodou**; dočasné moduly a ich prevádzka (zabezpečuje štát); vnútorné vybavenie materskej školy, ambulancie "
              "a komunitného centra; prevádzka (správa domov, asistenti bývania, terénna sociálna práca); vyvolané investície v školách; DPH. "
              f"Samotná stavba bytových domov vo variante C vychádza na {eur(NC['bytove_domy_stavba_na_m2_podlahovej_plochy_eur'])} na m² podlahovej plochy bytu bez DPH [[výpočet]]."),
    ]


def financovanie():
    r = [
        ["Dotácia Ministerstva dopravy SR na obstaranie nájomných bytov", "obec, vyšší územný celok, ich nezisková organizácia – **štát nie**",
         f"{F['dotacia_md_pct']['hodnota']} % oprávnených nákladov, v najmenej rozvinutom okrese +{F['dotacia_nro_pct']['hodnota']} % (okres Stará Ľubovňa je v zozname); "
         f"oprávnený náklad najviac {c(F['opravneny_naklad_vystavba_s_dph']['hodnota'])} €/m² pri výstavbe a {c(F['opravneny_naklad_uprava_s_dph']['hodnota'])} €/m² pri stavebnej úprave, "
         "oboje s DPH; žiadosti 15. 1. – 31. 5.; stavba nesmie byť začatá pred podaním žiadosti",
         "zákon č. 443/2010 Z. z., § 4, 7, 8, 10, 15; vyhláška č. 181/2019 Z. z."],
        ["Úver Štátneho fondu rozvoja bývania", "obec, vyšší územný celok, ich nezisková organizácia, iná právnická osoba – **štát nie**",
         f"do {F['sfrb_uver_pct']['hodnota']} % obstarávacieho nákladu, najviac {c(F['sfrb_limit_eur_m2']['hodnota'])} €/m², splatnosť do {F['sfrb_splatnost_rokov']['hodnota']} rokov, "
         f"v najmenej rozvinutom okrese úrok {F['sfrb_urok_nro_pct']['hodnota']} %; možno kombinovať s dotáciou",
         "zákon č. 150/2013 Z. z.; vyhláška č. 284/2013 Z. z."],
        ["Program Slovensko – výzva „Dostupné bývanie v obciach z Atlasu rómskych komunít“ (PSK-UV-015-2026-DV-EFRR)", "obce z Atlasu rómskych komunít",
         f"alokácia {mil(F['vyzva_ps_alokacia_eur']['hodnota'], 0)}; príspevok 100 %; benchmark {c(F['vyzva_ps_benchmark_nova_s_dph']['hodnota'])} €/m² nová výstavba "
         f"a {c(F['vyzva_ps_benchmark_rekon_s_dph']['hodnota'])} €/m² rekonštrukcia (s DPH); udržateľnosť {F['vyzva_ps_udrzatelnost_rokov']['hodnota']} rokov; pri podaní právoplatné "
         f"stavebné povolenie. Uzávierky boli {F['vyzva_ps_uzavierky']['hodnota']} – **ďalšie kolo je neoverené**",
         "web – výzva vyhlásená 13. 7. 2026, sprostredkovateľský orgán Úrad vlády SR"],
        ["Štátny rozpočet, rezerva vlády", "štát", f"Ústredný krízový štáb vyčlenil {mil(e('kolackov.uks_suma_eur'))} na dočasné núdzové ubytovanie; zdroj na trvalé bývanie určený nie je",
         "web – MV SR, 2. 12. 2026; možnosti použitia neoverené"],
    ]
    return [
        ("t", ["Zdroj", "Kto môže žiadať", "Parametre", "Predpis / zdroj"], r, "t4"),
        ("p", f"**Orientačný strop oprávnených nákladov** pre variant C podľa vyhlášky č. 181/2019 Z. z.: {m2(od('podlahova_plocha_novostavby_C_m2'), 1)} v novostavbách "
              f"a {m2(od('podlahova_plocha_rekonstrukcie_C_m2'), 1)} v domoch A a B, spolu {eur(od('strop_opravnenych_nakladov_C_s_dph_eur'))} **s DPH** [[výpočet]]. "
              "Vybavenosť v halách (materská škola, komunitné centrum) sa z dotácie na byty nefinancuje a potrebuje vlastný zdroj."),
        ("p", "**Dôsledok:** ak areál kúpi štát, nemôže na byty čerpať ani jeden z prvých troch zdrojov. Použiteľné modely: a) areál kúpi mesto, Prešovský samosprávny kraj "
              "alebo ich nezisková organizácia s finančnou podporou štátu a žiada o dotáciu a úver; b) štát areál kúpi a prevedie; c) štát financuje celú výstavbu zo štátneho rozpočtu. "
              "Nadobudnutie existujúcich stavieb a pozemkov je mimo pôsobnosti zákona o verejnom obstarávaní [[predpis – § 1 ods. 2 písm. c) zákona č. 343/2015 Z. z.]]."),
    ]


# ================================================================ 8 RIZIKÁ
def rizika(hlavne=False):
    r = [
        ["Stanovisko štátu k miestu riešenia", "štát uviedol, že obyvateľov nechce presídľovať mimo územia obce (2. 12. 2026)", "ponuku predkladať ako alternatívu alebo doplnok; rozhoduje štát s obcou a obyvateľmi"],
        ["Parkovanie", "záväzný regulatív 2 státia na byt nie je splnený v žiadnom variante", "dohoda s mestom o postupe ešte pred kúpou; inak nižšia kapacita alebo hromadná garáž"],
        ["Koncentrácia a zásady desegregácie", f"{c(C['hustota_osob_na_ha'])} osôb/ha na jednom areáli", "zmiešané obsadenie, čiastočné riešenie, otvorená vybavenosť, rozdelenie žiakov"],
        ["Vlastník bytov a financovanie", "štát nemôže žiadať dotáciu, úver ŠFRB ani eurofondy pre obce", "vopred určiť vlastníka a žiadateľa (mesto, kraj, nezisková organizácia)"],
        ["Kapacity škôl", "projektované kapacity nezistené; materské školy podľa mesta nestačia", "údaje od mesta; materská škola v areáli; rozdelenie žiakov"],
        ["Územné rozhodnutie", "podklad vlastníka ho označuje za platné, predložené nebolo", "dodať rozhodnutie alebo potvrdiť, že vydané nie je"],
        ["Hranica pozemku", "orientačná (OpenStreetMap), kataster nedostupný", "export parciel z katastra alebo geodetické zameranie; výkresy sa pregenerujú"],
        ["Statika a stav budov z roku 1989", "statický posudok nie je; stav hál, striech a rozvodov neznámy", "posudok aj pre rekonštrukciu bez nadstavby; variant C nadstavbu nepotrebuje"],
        ["Ekologická záťaž a siete", "olejové hospodárstvo, trafostanica, kotolňa; septik namiesto kanalizácie", "ekologický audit; overiť napojenie na verejnú kanalizáciu a kapacity prípojok"],
        ["Tok Jakubianka", "komunikáciu na ľavom brehu treba prerokovať so správcom toku; brehová čiara nie je zameraná", f"rokovanie so Slovenským vodohospodárskym podnikom; pobrežné pozemky do {F['pobrezne_pozemky_m']['hodnota']} m od brehovej čiary"],
        ["Hluk z Levočskej ulice", "mesto žiada posúdenie hlukovej záťaže pred výstavbou", "hluková štúdia v projekte; dispozície a zasklenie podľa výsledku"],
        ["Preslnenie a odstupy", "byty v severnom trakte domov A, B a N1 majú okná len na sever; štítové odstupy nových domov 5,2 m", "svetlotechnický posudok; prípadne byty cez celú hĺbku domu"],
        ["Náklady", "jednotkové ceny vlastníka bez rozpočtu a ponúk", "rozpočet podľa projektu; horný odhad +30 %"],
        ["Veľké domácnosti a limit 80 m²", "4-izbových bytov je menej než potreba pri väčších domácnostiach", "terénne zistenie štruktúry domácností; dvojice bytov; zmena skladby podlaží"],
        ["Čas", f"{C['cas']['byty_od_mes']} mesiacov do prvých bytov predpokladá projekt a povolenie do {e('zadanie.projekt_a_povolenie_mes')} mesiacov a rekonštrukciu za "
                f"{ET[1]['do_mes'] - ET[2]['od_mes']} mesiacov; na dom N1 ostáva {ET[3]['do_mes'] - ET[3]['od_mes']} mesiacov",
         "skoré rozhodnutie o vlastníkovi a postupe povoľovania; plán organizácie výstavby"],
        ["Súbeh stavby a bývania v moduloch", "požiarna bezpečnosť, odstupy, zimná prevádzka", "plán organizácie výstavby; oddelené vjazdy"],
        ["Prijatie zámeru v meste", "zámer mení zaťaženie škôl a služieb v štvrti", "včasné rokovanie s mestom a informovanie obyvateľov okolia"],
    ]
    if hlavne:       # skrátená štúdia: riziká, ktoré rozhodujú o kúpe; ostatné overí projekt
        vynechat = ("Hluk z Levočskej ulice", "Preslnenie a odstupy", "Veľké domácnosti a limit 80 m²", "Čas", "Súbeh stavby a bývania v moduloch")
        return [("t", ["Riziko", "Stav", "Čo s tým"], [x for x in r if x[0] not in vynechat], "t3r"),
                ("p", "Čísla v tabuľke: hustota a parkovanie [[výpočet]]; horný odhad nákladov [[odhad]]; pobrežné pozemky [[predpis – § 49 zákona č. 364/2004 Z. z.]]. "
                      "Ďalšie riziká – hluk z Levočskej ulice, preslnenie a odstupy, veľké domácnosti, lehoty a súbeh stavby s bývaním v moduloch – overí projekt.")]
    return [("t", ["Riziko", "Stav", "Čo s tým"], r, "t3r"),
            ("p", "Čísla v tabuľke: hustota, parkovanie, odstupy a časy [[výpočet]]; horný odhad nákladov a lehota na projekt [[odhad]]; limit plochy bytu a pobrežné pozemky "
                  "[[predpis – § 22 zákona č. 443/2010 Z. z.; § 49 zákona č. 364/2004 Z. z.]].")]


def otazky():
    return [
        ("h3", "Otvorené otázky"),
        ("p", "**Na vlastníka:** kúpna cena – dohodou, predmet rokovania; územné rozhodnutie; export parciel z katastra; aktuálny list vlastníctva; ktorý dom je A a ktorý B; zameranie budov; "
              "výmaz záložného práva; rozsah ponuky (len predaj, alebo aj príprava projektu)."),
        ("p", "**Na štát, kraj a mesto:** kto bude kupujúci a vlastník bytov; či sa zvažuje riešenie mimo obce a pre akú časť domácností; skutočná štruktúra domácností a vek detí; "
              "zmiešané obsadenie; postup pri regulatíve parkovania; kapacity škôl a školské obvody; typ a počet modulov; kto bude správcom a kto zabezpečí sociálnu prácu."),
        ("p", "Úplný zoznam otvorených otázok je v pracovných podkladoch štúdie; vlastník ho poskytne na vyžiadanie."),
    ]


# ================================================================ 9 ZDROJE
def zdroje():
    podkl = [
        "BauHausEurope s.r.o.: Stará pekáreň – prezentácia pre fond, 19 strán (v texte „PDF s. N“) – pracovný podklad vlastníka; nákladové údaje bez rozpočtu a ponúk.",
        "Mestský úrad Stará Ľubovňa: Potvrdenie o funkčnom využití pozemku, č. MsÚ-SL-151/195/2025 z 9. 1. 2026, 2 strany (v texte „potvrdenie MsÚ“).",
        "Výpočet štúdie: `vypocet/vstupy.json` → `vypocet/kapacita.py` → `vypocet/kapacita.json`; dostupnosť: `podklady/poloha/dostupnost.json` (v texte „výpočet“).",
        "OpenStreetMap (© prispievatelia, ODbL), stav dát 3. 12. 2026; smerovanie OSRM (routing.openstreetmap.de); geokódovanie Nominatim.",
    ]
    predp = [
        "Zákon č. 443/2010 Z. z. o dotáciách na rozvoj bývania a o sociálnom bývaní, znenie účinné od 1. 1. 2026 (slov-lex.sk).",
        "Vyhláška MDV SR č. 181/2019 Z. z. v znení č. 265/2025 Z. z.; zákon č. 150/2013 Z. z. o Štátnom fonde rozvoja bývania; vyhláška č. 284/2013 Z. z. v znení č. 264/2025 Z. z.",
        "Vyhláška MŽP SR č. 532/2002 Z. z. (§ 33, § 44, § 56 – 61); vyhláška č. 69/2024 Z. z.; vyhláška MZ SR č. 75/2023 Z. z.; vyhláška MZ SR č. 236/2025 Z. z.",
        "Zákon č. 364/2004 Z. z. o vodách (§ 49); zákon č. 343/2015 Z. z. o verejnom obstarávaní (§ 1 ods. 2 písm. c)).",
        "STN 73 4301 Bytové budovy, STN 73 6110 Projektovanie miestnych komunikácií, STN 73 0580 Denné osvetlenie budov – znenia neoverené, overí projekt.",
        "VZN mesta Stará Ľubovňa č. 9/2026 a č. 10/2026 o školských obvodoch (staralubovna.sk).",
    ]
    web = [
        "Ministerstvo vnútra SR: tlačové správy z 30. 11. 2026 a 2. 12. 2026 o situácii v obci Kolačkov a zasadnutí Ústredného krízového štábu (minv.sk).",
        "Úrad splnomocnenca vlády SR pre rómske komunity: Sociografické mapovanie rómskych komunít 2025; Atlas rómskych komunít 2019; EU SILC MRK 2020; "
        "Stratégia rovnosti, inklúzie a participácie Rómov do roku 2030; metodický výklad zásad 3D, verzia 2.0 (romovia.vlada.gov.sk).",
        "CVTI SR: zoznamy škôl a školských zariadení k 15. 9. 2025 (cvtisr.sk); register eduzoznam.sk; weby škôl; mesto Stará Ľubovňa – počty žiakov k 1. 9. 2026.",
        "Štátna školská inšpekcia: správa o inšpekcii v ZŠ Podsadek, 2024 (ssi.sk).",
        "Program Slovensko: výzva PSK-UV-015-2026-DV-EFRR, vyhlásená 13. 7. 2026.",
        "Cestovné poriadky MHD Stará Ľubovňa a linky 072813 Stará Ľubovňa – Kolačkov.",
        "Slovenský vodohospodársky podnik: často kladené otázky – pobrežné pozemky (svp.sk).",
    ]
    return [
        ("h3", "Podklady a výpočty"), ("ul", podkl),
        ("h3", "Predpisy a normy"), ("ul", predp),
        ("h3", "Verejné zdroje (stav k 3. 12. 2026)"), ("ul", web),
        ("p", "Úplné odkazy (URL) a doslovné citácie zdrojov sú v pracovných podkladoch štúdie; vlastník ich poskytne na vyžiadanie. "
              "Typy zdrojov v texte: PDF s. N · potvrdenie MsÚ · predpis · web · výpočet · odhad."),
    ]
