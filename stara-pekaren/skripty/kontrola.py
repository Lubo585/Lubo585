#!/usr/bin/env python3
"""Kontrola: každé číslo vo výslednom dokumente musí sedieť s JSON a mať zdroj.

1. ČÍSLA – z HTML zdrojov štúdie a sprievodného listu sa vyberú všetky čísla a
   porovnajú sa s množinou hodnôt z dátových súborov:
     vypocet/kapacita.json, vypocet/vstupy.json, podklady/poloha/dostupnost.json,
     podklady/udaje-externe.json, studia/zdroj/odvodene.json.
   Povolené sú aj zaokrúhlenia týchto hodnôt (na 0, 1 a 2 miesta, na milióny,
   na desiatky a stovky) a čísla zapísané v textových poliach JSON.
   Odkazy na predpisy (§, č. predpisu, STN), strany podkladov, čísla výkresov,
   kapitol a strán sa nekontrolujú – nie sú to údaje štúdie.
2. ZDROJE – každý odsek alebo odrážka s číslom musí niesť značku zdroja
   [PDF s. N | potvrdenie MsÚ | predpis | web | výpočet | odhad | zadanie], alebo
   byť v tabuľke so stĺpcom zdroja, alebo v bloku, ktorý zdroj uvádza inde
   (zoznam výnimiek nižšie je vymenovaný a zdôvodnený).

Obmedzenie: malé celé čísla (počty podlaží, etáp) sú v dátach bežné, takže zámena
dvoch malých čísel by kontrolou prešla. Kontrola je spoľahlivá pre plochy, sumy,
percentá, vzdialenosti a počty nad 20.

Koniec s kódom 1, ak sa nájde číslo bez opory v dátach alebo blok bez zdroja.
"""
import html as htmllib
import json
import os
import re
import sys

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = ["vypocet/kapacita.json", "vypocet/vstupy.json", "podklady/poloha/dostupnost.json",
        "podklady/udaje-externe.json", "studia/zdroj/odvodene.json"]
# údaje predkladateľa (IČO, sídlo) – súbor nie je vo verejnom repozitári, kontroluje sa, len ak existuje
if os.path.exists(os.path.join(KOREN, "podklady", "predkladatel.json")):
    DATA.append("podklady/predkladatel.json")
HTML = ["studia/zdroj/Hmotova-studia-Levocska-11.html", "studia/zdroj/Sprievodny-list-UKS.html"]

CISLO = re.compile(r"(?<![\w,.])\d{1,3}(?:[   ]\d{3})+(?:,\d+)?(?![\d])|(?<![\w,.])\d+(?:,\d+)?")

# časti textu, ktoré nie sú údajmi štúdie (odkazy, označenia)
VYNECHAT = [
    r"§\s*\d+[a-z]?(?:\s*(?:–|-|a|až|,)\s*§?\s*\d+[a-z]?)*",          # paragrafy
    r"ods\.\s*\d+", r"písm\.\s*[a-z]\)",
    r"\b\d+/\d{4}(?:\s*Z\.\s*z\.)?",                                    # čísla predpisov, VZN
    r"STN\s*\d\d\s*\d{4}",                                              # normy
    r"PDF\s*s\.\s*\d+(?:\s*,\s*\d+)*", r"\bs\.\s*\d+(?:\s*(?:,|–|-|a)\s*\d+)*",  # strany podkladov
    r"strana\s*\d+\s*/\s*\d+", r"\(\d+\s*str[áa]n\w*\)", r"\b\d+\s*str[áa]n\w*\b", r"\b\d+\s*listov\b", r"Obrázok\w*\s*\d+", r"obrázku\s*\d+",
    r"\b[123]\.\s(?=Hmotová|Výkresová|Ilustračná)",                      # číslovanie príloh v liste
    r"[Vv]ýkres\w*\s*č\.\s*\d+(?:\.[\da-z]+)?", r"\(č\.\s*[\d.,\sa-z]+\)",  # čísla výkresov
    r"kapitol\w*\s*\d+", r"\bbod\w*\s*\d+",
    r"verzia\s*\d+\.\d+", r"Q100", r"III/\d+", r"\bI/\d+",
    r"MsÚ-SL-[\d/]+", r"PSK-UV-[\w-]+", r"C\s*KN\s*775/\d(?:\s*(?:,|–|-|až)\s*(?:775/)?\d)*", r"775/\d",
    r"\b[A-Z]\d\b(?:\s*,\s*[A-Z]\d\b)*",                                # označenia domov N1, E0
    r"\d+\s*:\s*\d+",                                                   # mierky
    r"\d-\s*,\s*\d-\s*a\s*\d-izbov\w*", r"\d-\s*a\s*\d-izbov\w*", r"\d-izb\w*", r"\d\+", r"\b\di\b",
    r"1\.\s*stupeň|2\.\s*stupeň",
    r"\b\d{1,2}\.\s*\d{1,2}\.\s*(?:\d{4})?",                            # dátumy (deň a mesiac)
    r"\b(?:19|20)\d\d(?:/\d\d)?\b",                                     # roky a školské roky
    r"[abc]\)",
]

# bloky s číslom, ktoré zdroj nenesú priamo – a prečo je to v poriadku
BEZ_ZDROJA_OK = [
    (r"^Hmotová štúdia využitia areálu", "titulná strana – údaje zo zadania, zdroj v kapitole 1"),
    (r"^Sústredenie všetkých", "odkaz na kapitolu 4, kde je zdroj"),
    (r"^Podklady nie sú úplné", "zhrnutie – výpočet toho, čo chýba, bez údajov"),
    (r"^Kúpna cena", "pole pre vlastníka"),
    (r"^BauHausEurope s\.\s?r\.\s?o\., ", "titulná strana – identifikačné údaje predkladateľa (údaj vlastníka)"),
    (r"^výkresová príloha vo formáte", "titulná strana – zoznam príloh"),
    (r"^Úplný zoznam|^Úplné odkazy|^Ďalšie výkresy", "odkaz na súbory"),
    (r"^Priradenie:", "nesie značku odhad"),
    (r"^1 Zhrnutie · 2 Areál", "obsah – čísla kapitol"),
    (r"^Úrad splnomocnenca vlády SR pre rómske komunity: Sociografické|^Cestovné poriadky MHD", "kapitola 7 – samotný zoznam zdrojov"),
    (r"^Slabé miesta variantu C", "zhrnutie údajov z tabuľky variantov a kapitoly 7"),
    (r"^je jediný, v ktorom|^má najnižší odhad|^najviac 6 NP", "odporúčanie – údaje z tabuľky variantov na tej istej strane"),
]


def cislo(t):
    return float(t.replace(" ", "").replace(" ", "").replace(" ", "").replace(",", "."))


def zbieraj(o, von):
    if isinstance(o, bool) or o is None:
        return
    if isinstance(o, (int, float)):
        von.add(round(float(o), 6))
    elif isinstance(o, str):
        for m in CISLO.finditer(o):
            von.add(round(cislo(m.group()), 6))
        for m in re.finditer(r"\d+\.\d+", o):           # desatinná bodka v technických poliach
            von.add(round(float(m.group()), 6))
    elif isinstance(o, dict):
        for k, v in o.items():
            zbieraj(k, von)
            zbieraj(v, von)
    elif isinstance(o, list):
        for v in o:
            zbieraj(v, von)


def povolene():
    zaklad = set()
    for d in DATA:
        with open(os.path.join(KOREN, d), encoding="utf-8") as f:
            zbieraj(json.load(f), zaklad)
    von = set(zaklad)
    for x in zaklad:
        for d in (0, 1, 2):
            von.add(round(x, d))
        von.add(round(x / 1e6, 1))
        von.add(round(x, -1))
        von.add(round(x, -2))
        von.add(abs(x))
        von.add(round(abs(x), 1))
    return von


def bloky(src):
    """Vráti textové bloky (odsek, odrážka, bunka tabuľky…) s príznakom zdroja."""
    von = []
    # tabuľky: zdroj je stĺpec „Zdroj/Predpis“ alebo značka v tabuľke či v texte pred/za ňou
    for m in re.finditer(r"<(p|li|td|th|figcaption|h1|h2|h3|div class=\"gn\"|div class=\"gb[^\"]*\"|span)[^>]*>(.*?)</(?:p|li|td|th|figcaption|h1|h2|h3|div|span)>", src, flags=re.S):
        znacka, vnutro = m.group(1), m.group(2)
        if znacka == "span" and 'class="z"' in m.group(0)[:20]:
            continue
        ma_zdroj = 'class="z"' in vnutro
        text = re.sub(r'<span class="z">.*?</span>', " ", vnutro, flags=re.S)
        text = htmllib.unescape(re.sub(r"<[^>]+>", " ", text))
        text = re.sub(r"[ \t\r\n]+", " ", text).strip()
        von.append((znacka, text, ma_zdroj, m.start()))
    return von


def cisla_v(text):
    for vz in VYNECHAT:
        text = re.sub(vz, " ", text)
    return [(m.group(), cislo(m.group())) for m in CISLO.finditer(text)]


def main():
    ok = povolene()
    chyby, bez_zdroja, pocet = [], [], 0
    for h in HTML:
        with open(os.path.join(KOREN, h), encoding="utf-8") as f:
            src = f.read()
        src = re.sub(r"<style.*?</style>", "", src, flags=re.S)
        src = re.sub(r"<title>.*?</title>", "", src, flags=re.S)
        src = re.sub(r'<div class="pat">.*?</div>', "", src, flags=re.S)      # päta strany
        src = re.sub(r'<div class="gantt">.*?</div>\s*(?=<p>)', "", src, flags=re.S)  # graf – čísla sú aj v tabuľke etáp
        # rozsah tabuliek – bunky dedia zdroj z tabuľky (stĺpec zdroja alebo značka v nej)
        tab = [(m.start(), m.end(), bool(re.search(r"<th>[^<]*(Zdroj|Predpis|zdroj)", m.group())) or 'class="z"' in m.group())
               for m in re.finditer(r"<table.*?</table>", src, flags=re.S)]
        # tabuľka bez vlastného zdroja ho dedí z najbližšieho odseku pred alebo za ňou
        odseky_so_zdrojom = [m.start() for m in re.finditer(r"<p>(?:(?!</p>).)*class=\"z\"(?:(?!</p>).)*</p>", src, flags=re.S)]
        strany = [m.start() for m in re.finditer(r'<section class="(?:p|l)', src)] + [len(src)]

        def strana_od_do(poz):
            for a, b in zip(strany, strany[1:]):
                if a <= poz < b:
                    return a, b
            return 0, len(src)

        for znacka, text, ma_zdroj, poz in bloky(src):
            cc = cisla_v(text)
            if not cc:
                continue
            for zapis, hod in cc:
                pocet += 1
                if round(hod, 6) not in ok:
                    chyby.append((os.path.basename(h), zapis, text[:110]))
            if ma_zdroj or znacka in ("h1", "h2", "h3", "figcaption"):
                continue
            if znacka in ("td", "th"):
                t = next((x for x in tab if x[0] <= poz < x[1]), None)
                a, b = strana_od_do(poz)
                if t and (t[2] or any(a <= o < b for o in odseky_so_zdrojom)):
                    continue
            if any(re.search(vz, text) for vz, _ in BEZ_ZDROJA_OK):
                continue
            if h.endswith("Sprievodny-list-UKS.html"):
                continue        # list preberá čísla zo štúdie, na ktorú odkazuje ako na prílohu
            bez_zdroja.append((os.path.basename(h), znacka, text[:120]))

    print(f"Kontrolovaných čísel: {pocet}; povolených hodnôt z JSON: {len(ok)}")
    if chyby:
        print(f"\nČÍSLA BEZ OPORY V JSON ({len(chyby)}):")
        for s, z, t in chyby:
            print(f"  [{s}] {z}  ←  {t}")
    if bez_zdroja:
        print(f"\nBLOKY S ČÍSLOM BEZ ZNAČKY ZDROJA ({len(bez_zdroja)}):")
        for s, z, t in bez_zdroja:
            print(f"  [{s}] <{z.split()[0]}> {t}")
    if not chyby and not bez_zdroja:
        print("V poriadku: každé číslo má oporu v JSON a každý blok s číslom má zdroj.")
    return 1 if (chyby or bez_zdroja) else 0


if __name__ == "__main__":
    sys.exit(main())
