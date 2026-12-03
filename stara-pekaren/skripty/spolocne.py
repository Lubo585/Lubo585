#!/usr/bin/env python3
"""Spoločné načítanie dát a formátovanie čísel pre texty štúdie.

Jediný zdroj čísel: vypocet/kapacita.json, podklady/poloha/dostupnost.json,
podklady/udaje-externe.json. Odvodené hodnoty (súčty, podiely) sa ukladajú do
studia/zdroj/odvodene.json, aby ich vedela overiť skripty/kontrola.py.
"""
import json
import os
import re
from collections import OrderedDict

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NBSP = " "


def nacitaj(*cesta):
    with open(os.path.join(KOREN, *cesta), encoding="utf-8") as f:
        return json.load(f, object_pairs_hook=OrderedDict)


K = nacitaj("vypocet", "kapacita.json")
D = nacitaj("podklady", "poloha", "dostupnost.json")
E = nacitaj("podklady", "udaje-externe.json")
VST = nacitaj("vypocet", "vstupy.json")
V = K["varianty"]
CIELE = OrderedDict((c["kod"], c) for c in D["ciele"])


def c(x, d=0):
    """Číslo po slovensky: desatinná čiarka, tisíce oddelené pevnou medzerou."""
    if x is None:
        return "–"
    s = f"{x:,.{d}f}".replace(",", NBSP).replace(".", ",")
    return s


def eur(x):
    return c(x, 0) + NBSP + "€"


def mil(x, d=1):
    return c(x / 1e6, d) + NBSP + "mil." + NBSP + "€"


def m2(x, d=0):
    return c(x, d) + NBSP + "m²"


def pct(x, d=1):
    return c(x, d) + NBSP + "%"


def e(kluc_cesta):
    """Hodnota z udaje-externe.json, napr. e('kolackov.ms_deti')."""
    o = E
    for k in kluc_cesta.split("."):
        o = o[k]
    return o["hodnota"] if isinstance(o, dict) and "hodnota" in o else o


def ez(kluc_cesta):
    o = E
    for k in kluc_cesta.split("."):
        o = o[k]
    return o["zdroj"]


# ---------------------------------------------------------------- odvodené hodnoty
def odvodene():
    sk = K["deti_podla_veku"]["skupiny"]
    vek = list(sk.values())            # 0-2, 3-5, 6-9, 10-14, 15-17
    zs = E["skoly"]["zs-levocska"]
    C = V["C"]
    o = OrderedDict()
    o["deti_6_14"] = {"hodnota": vek[2] + vek[3], "vypocet": "deti 6–9 + deti 10–14 (kapacita.json, deti_podla_veku)"}
    o["zs_levocska_po_prichode"] = {"hodnota": zs["ziaci"] + vek[2] + vek[3], "vypocet": "žiaci ZŠ Levočská 6 + deti 6–14"}
    o["zs_levocska_narast_pct"] = {"hodnota": round((vek[2] + vek[3]) / zs["ziaci"] * 100, 1), "vypocet": "deti 6–14 / žiaci ZŠ Levočská 6"}
    o["zs_levocska_ziakov_na_triedu"] = {"hodnota": round(zs["ziaci"] / zs["tried"], 1), "vypocet": "žiaci / triedy ZŠ Levočská 6"}
    o["zs_tried_naviac_odhad"] = {"hodnota": round((vek[2] + vek[3]) / (zs["ziaci"] / zs["tried"]), 1),
                                  "vypocet": "odhad – deti 6–14 / priemerný počet žiakov na triedu ZŠ Levočská 6"}
    o["ms_tried_odhad"] = {"hodnota": 3, "vypocet": "program materskej školy – 3 triedy (kapacita.json, vybavenost_program)"}
    o["chyba_do_1_stojiska_na_byt_C"] = {"hodnota": C["parkovanie"]["min_stojisk_vyhlaska_532"] - C["parkovanie"]["miest_navrh"],
                                        "vypocet": "byty − navrhnuté miesta (variant C)"}
    # orientačný strop oprávnených nákladov podľa vyhlášky 181/2019 (s DPH)
    f = E["financovanie"]
    strop = 0
    pl_nov = pl_rek = 0
    for ob in C["objekty"]:
        if not ob.get("bytov"):
            continue
        pl = ob["plocha_bytov_m2"] + K["limity_zakon"]["balkon_m2"] * ob["bytov"]
        if ob["stav"] == "novostavba":
            pl_nov += pl
        else:
            pl_rek += pl
    strop = pl_nov * f["opravneny_naklad_vystavba_s_dph"]["hodnota"] + pl_rek * f["opravneny_naklad_uprava_s_dph"]["hodnota"]
    o["podlahova_plocha_novostavby_C_m2"] = {"hodnota": round(pl_nov, 1), "vypocet": "podlahová plocha bytov vrátane balkónov v novostavbách (variant C)"}
    o["podlahova_plocha_rekonstrukcie_C_m2"] = {"hodnota": round(pl_rek, 1), "vypocet": "podlahová plocha bytov vrátane balkónov v domoch A a B (variant C)"}
    o["strop_opravnenych_nakladov_C_s_dph_eur"] = {"hodnota": round(strop), "vypocet": "podlahová plocha × oprávnený náklad na m² podľa vyhlášky č. 181/2019 Z. z. (s DPH)"}
    o["dotacia_md_max_pct"] = {"hodnota": f["dotacia_md_pct"]["hodnota"] + f["dotacia_nro_pct"]["hodnota"], "vypocet": "základná dotácia + zvýšenie v najmenej rozvinutom okrese"}
    o["rozdiel_polohy_m"] = {"hodnota": round(abs(D["start"]["lat"] - E["zadanie"]["predbezna_poloha"]["hodnota"][0]) * 111200 / 5) * 5,
                             "vypocet": "rozdiel zemepisnej šírky × 111,2 km na stupeň, zaokrúhlené na 5 m"}
    o["najvacsi_byt_s_balkonom_m2"] = {"hodnota": K["typy_bytov"]["4i"]["plocha_m2"] + K["limity_zakon"]["balkon_m2"], "vypocet": "4-izbový byt + balkón"}
    o["plochy_bytov_s_balkonom_m2"] = {"hodnota": OrderedDict((k, round(t["plocha_m2"] + K["limity_zakon"]["balkon_m2"], 1)) for k, t in K["typy_bytov"].items()),
                                       "vypocet": "plocha bytu + balkón (kapacita.json, typy_bytov a limity_zakon)"}
    o["etapy_1_2_bytov"] = {"hodnota": C["etapy"][2]["bytov_hotovych"], "vypocet": "byty hotové po etape 2 (variant C)"}
    o["etapy_1_2_osob"] = {"hodnota": C["etapy"][2]["osob_v_trvalych_bytoch"], "vypocet": "osoby v trvalých bytoch po etape 2 (variant C)"}
    o["podiel_4i_C_pct"] = {"hodnota": round(C["byty_podla_izieb"]["4i"] / C["bytov"] * 100, 1), "vypocet": "4-izbové byty / byty (variant C)"}
    o["naklady_C_mil_dolny"] = {"hodnota": round(C["naklady_odhad"]["spolu_eur"] / 1e6, 1), "vypocet": "zaokrúhlenie"}
    o["naklady_C_mil_horny"] = {"hodnota": round(C["naklady_odhad"]["spolu_horny_odhad_eur"] / 1e6, 1), "vypocet": "zaokrúhlenie"}
    for k in "AB":
        o[f"naklady_{k}_mil_dolny"] = {"hodnota": round(V[k]["naklady_odhad"]["spolu_eur"] / 1e6, 1), "vypocet": "zaokrúhlenie"}
        o[f"naklady_{k}_mil_horny"] = {"hodnota": round(V[k]["naklady_odhad"]["spolu_horny_odhad_eur"] / 1e6, 1), "vypocet": "zaokrúhlenie"}
    o["rozdiel_kapacity_A"] = {"hodnota": V["A"]["kapacita_osob"] - K["ciel"]["osoby"], "vypocet": "kapacita − cieľ"}
    o["rozdiel_kapacity_B"] = {"hodnota": V["B"]["kapacita_osob"] - K["ciel"]["osoby"], "vypocet": "kapacita − cieľ"}
    o["rozdiel_kapacity_C"] = {"hodnota": V["C"]["kapacita_osob"] - K["ciel"]["osoby"], "vypocet": "kapacita − cieľ"}
    o["max_zastavana_m2"] = {"hodnota": K["areal"]["max_zastavana_m2"], "vypocet": "50 % výmery"}
    o["hpp_vybavenost_haly_C_m2"] = {"hodnota": round(sum(x["hpp_m2"] for x in C["objekty"] if x["kod"] in ("VH", "MH"))), "vypocet": "plocha skrátených hál (variant C)"}
    return o


ODV = odvodene()


def od(k):
    return ODV[k]["hodnota"]


def uloz_odvodene():
    os.makedirs(os.path.join(KOREN, "studia", "zdroj"), exist_ok=True)
    with open(os.path.join(KOREN, "studia", "zdroj", "odvodene.json"), "w", encoding="utf-8") as f:
        json.dump(ODV, f, ensure_ascii=False, indent=1)


# ---------------------------------------------------------------- bloky → markdown / HTML
def _inline_html(t):
    t = t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"\[\[(.+?)\]\]", r'<span class="z">[\1]</span>', t)
    t = re.sub(r"`(.+?)`", r"<code>\1</code>", t)
    return t


def _inline_md(t):
    return re.sub(r"\[\[(.+?)\]\]", r"*[\1]*", t)


def do_md(bloky):
    out = []
    for b in bloky:
        typ = b[0]
        if typ == "h1":
            out.append(f"# {b[1]}\n")
        elif typ == "h2":
            out.append(f"## {b[1]}\n")
        elif typ == "h3":
            out.append(f"### {b[1]}\n")
        elif typ == "p":
            out.append(_inline_md(b[1]) + "\n")
        elif typ == "ul":
            out.append("\n".join("- " + _inline_md(x) for x in b[1]) + "\n")
        elif typ == "t":
            hl, riadky = b[1], b[2]
            out.append("| " + " | ".join(hl) + " |\n|" + "|".join("---" for _ in hl) + "|\n" +
                       "\n".join("| " + " | ".join(_inline_md(str(x)) for x in r) + " |" for r in riadky) + "\n")
        elif typ == "img":
            out.append(f"![{b[2]}]({b[1]})\n")
    return "\n".join(out)


def do_html(bloky, trieda_tab=""):
    out = []
    for b in bloky:
        typ = b[0]
        if typ in ("h1", "h2", "h3"):
            out.append(f"<{typ}>{_inline_html(b[1])}</{typ}>")
        elif typ == "p":
            out.append(f"<p>{_inline_html(b[1])}</p>")
        elif typ == "ul":
            out.append("<ul>" + "".join(f"<li>{_inline_html(x)}</li>" for x in b[1]) + "</ul>")
        elif typ == "t":
            hl, riadky = b[1], b[2]
            cls = b[3] if len(b) > 3 else trieda_tab
            out.append(f'<table class="{cls}"><thead><tr>' + "".join(f"<th>{_inline_html(h)}</th>" for h in hl) + "</tr></thead><tbody>" +
                       "".join("<tr>" + "".join(f"<td>{_inline_html(str(x))}</td>" for x in r) + "</tr>" for r in riadky) + "</tbody></table>")
        elif typ == "img":
            out.append(f'<figure><img src="{b[1]}" alt="{b[2]}"><figcaption>{_inline_html(b[2])}</figcaption></figure>')
        elif typ == "html":
            out.append(b[1])
    return "\n".join(out)
