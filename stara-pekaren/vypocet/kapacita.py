#!/usr/bin/env python3
"""Stavebný program a kapacitný výpočet – Levočská 11, Stará Ľubovňa.

Vstup:  vypocet/vstupy.json (každá hodnota má zdroj), podklady/geometria.json
Výstup: vypocet/kapacita.json – jediný zdroj čísel pre texty, výkresy a PDF.

Spustenie:  python3 vypocet/kapacita.py
Hmotová štúdia – nie je projektová dokumentácia. Sumy bez DPH.
"""
import json
import math
import os
from collections import OrderedDict

from shapely.geometry import Polygon, box
from shapely.ops import unary_union

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = json.load(open(os.path.join(KOREN, "vypocet", "vstupy.json"), encoding="utf-8"))
G = json.load(open(os.path.join(KOREN, "podklady", "geometria.json"), encoding="utf-8"))

VYMERA = V["areal"]["vymera_m2"]["hodnota"]
REG = {k: v["hodnota"] for k, v in V["areal"]["regulativy"].items()}
OSOBY = V["ciel"]["osoby"]["hodnota"]
DETI = V["ciel"]["deti"]["hodnota"]
TYPY = V["typy_bytov"]
PODL = V["typy_podlazi"]
EX = V["existujuce"]
NK = {k: v["hodnota"] for k, v in V["naklady"].items() if isinstance(v, dict)}
PORADIE_TYPOV = ["2i-s", "2i", "2i-bb", "3i-m", "3i", "4i"]
LIM = {k: v["hodnota"] for k, v in V["limity_zakon"].items()}
BALKON = LIM["balkon_m2"]
AREAL = Polygon(G["hranica_uv"])
NOVA_PLOCHA = round(V["modul"]["nova_sekcia_podorys_m"]["hodnota"][0] * V["modul"]["nova_sekcia_podorys_m"]["hodnota"][1], 2)
KV = V["modul"]["konstrukcna_vyska_m"]["hodnota"]
OKAP = 2.0  # m – spevnený pás okolo budov (odhad)


def r1(x):
    return round(x + 1e-9, 1)


def obd(o):
    return box(o[0], o[2], o[1], o[3])


# ---------------------------------------------------------------- typy podlaží
def podlazie_info(kod):
    p = PODL[kod]
    byty = p["byty"]
    return {
        "popis": p["popis"],
        "zdroj": p["zdroj"],
        "pocet_bytov": len(byty),
        "plocha_bytov_m2": r1(sum(b[1] for b in byty)),
        "podlahova_plocha_zakon_m2": r1(sum(b[1] + BALKON for b in byty)),
        "priemer_zakon_m2": r1(sum(b[1] + BALKON for b in byty) / len(byty)),
        "najvacsi_byt_zakon_m2": r1(max(b[1] for b in byty) + BALKON),
        "osoby": sum(TYPY[b[0]]["osoby"] for b in byty),
        "osoby_max": sum(TYPY[b[0]]["osoby_max"] for b in byty),
        "byty": [{"typ": b[0], "plocha_m2": b[1], "osoby": TYPY[b[0]]["osoby"]} for b in byty],
    }


TYPY_PODLAZI = OrderedDict((k, podlazie_info(k)) for k in PODL)


# ---------------------------------------------------------------- domácnosti
def poisson(k, lam):
    return math.exp(-lam) * lam ** k / math.factorial(k)


def najvacsi_zvysok(podiely, n):
    surove = {k: v * n for k, v in podiely.items()}
    cele = {k: int(math.floor(v)) for k, v in surove.items()}
    zv = n - sum(cele.values())
    for k in sorted(surove, key=lambda k: surove[k] - cele[k], reverse=True)[:zv]:
        cele[k] += 1
    return cele


def scenare_domacnosti():
    out = []
    for m in V["domacnosti"]["scenare_priemer_osob"]["hodnota"]:
        n = math.ceil(OSOBY / m - 1e-9)
        lam = m - 1
        p = {"1-3": sum(poisson(k, lam) for k in range(0, 3)),
             "4-5": sum(poisson(k, lam) for k in range(3, 5)),
             "6-8": sum(poisson(k, lam) for k in range(5, 8))}
        p["9+"] = 1 - sum(p.values())
        poc = najvacsi_zvysok(p, n)
        potreba = {"2i": poc["1-3"] + poc["9+"], "3i": poc["4-5"], "4i": poc["6-8"] + poc["9+"]}
        out.append({
            "priemer_osob": m,
            "pocet_domacnosti": n,
            "podiely_pct": {k: r1(v * 100) for k, v in p.items()},
            "domacnosti_podla_velkosti": poc,
            "potreba_bytov": potreba,
            "potreba_bytov_spolu": sum(potreba.values()),
            "poznamka": "odhad – model posunutého Poissonovho rozdelenia; domácnosti 9+ = prepojená dvojica 4i + 2i",
        })
    return out


DOMACNOSTI = scenare_domacnosti()


# ---------------------------------------------------------------- deti podľa veku
def deti_vek():
    cele = najvacsi_zvysok(V["deti_vek"]["podiely"], DETI)
    return {"spolu": DETI, "skupiny": cele, "zdroj": V["deti_vek"]["zdroj"]}


# ---------------------------------------------------------------- varianty
def objekt_geom(o):
    if o["kod"] in EX:
        e = EX[o["kod"]]
        if "obd" in o:      # skrátená hala – plocha úmerne dĺžke
            g = obd(o["obd"])
            return g, round(e["plocha_m2"] * g.area / obd(e["obd"]).area, 1)
        return obd(e["obd"]), e["plocha_m2"]
    return obd(o["obd"]), NOVA_PLOCHA


def odstupy(objekty):
    """Orientačná kontrola odstupov protiľahlých stien (STN 73 4301 čl. 6.2.2 – znenie neoverené)."""
    vysl = []
    for i in range(len(objekty)):
        for j in range(i + 1, len(objekty)):
            a, b = objekty[i], objekty[j]
            ra, rb = a["obd"], b["obd"]
            prekr_v = min(ra[3], rb[3]) - max(ra[2], rb[2])
            prekr_u = min(ra[1], rb[1]) - max(ra[0], rb[0])
            if prekr_v > 1 and prekr_u <= 0:
                smer, medzera = "u", max(ra[0], rb[0]) - min(ra[1], rb[1])
            elif prekr_u > 1 and prekr_v <= 0:
                smer, medzera = "v", max(ra[2], rb[2]) - min(ra[3], rb[3])
            else:
                continue
            if medzera > 45:
                continue

            def okna(o):
                r = o["obd"]
                pozdlzna_os = "u" if (r[1] - r[0]) > (r[3] - r[2]) else "v"
                return o["bytov"] > 0 and pozdlzna_os != smer
            oa, ob_ = okna(a), okna(b)
            medzera = round(medzera, 2)
            # okná objektu tieni protiľahlá stena druhého objektu
            h = max([b["vyska_m"]] * oa + [a["vyska_m"]] * ob_ + [0]) or max(a["vyska_m"], b["vyska_m"])
            if medzera < 0.5:
                stav = "priliehajú (existujúci stav)"
            elif not (oa or ob_):
                stav = "štít – štít alebo nebytové steny; požiarne odstupy overí projekt"
            elif medzera >= h:
                stav = "vyhovuje orientačne (odstup ≥ výška protiľahlej steny)"
            else:
                stav = "overiť v projekte (odstup < výška protiľahlej steny)"
            vysl.append(OrderedDict([("objekty", a["kod"] + " – " + b["kod"]), ("odstup_m", r1(medzera)),
                                     ("vyska_protilahlej_steny_m", h), ("okna_obytnych_miestnosti", oa or ob_), ("stav", stav)]))
    return vysl


def spocitaj_variant(kod, var):
    objekty = []
    byty_typ = OrderedDict((t, 0) for t in PORADIE_TYPOV)
    hpp = {"byty": 0.0, "vybavenost": 0.0, "obchod": 0.0}
    hpp_stav = {"rekonstrukcia": 0.0, "nadstavba": 0.0, "novostavba": 0.0, "hala_vybavenost": 0.0, "hala_obchod": 0.0}
    geoms = []
    zast = 0.0
    osoby = osoby_max = plocha_bytov = 0
    bb = 0
    max_np = 0
    for o in var["objekty"]:
        g, pl = objekt_geom(o)
        geoms.append(g)
        zast += pl
        max_np = max(max_np, o["np"])
        ob = {"kod": o["kod"], "nazov": EX[o["kod"]]["nazov"] if o["kod"] in EX else "Nový bytový dom " + o["kod"],
              "stav": o["stav"], "np": o["np"], "zastavana_m2": pl, "hpp_m2": r1(pl * o["np"]),
              "vyska_m": r1(o["np"] * KV) if o["kod"] not in ("VH", "MH") else V["modul"]["vyska_haly_m"]["hodnota"],
              "obd": o.get("obd", EX.get(o["kod"], {}).get("obd")),
              "podlazia": o["podlazia"], "funkcia_1np": o.get("funkcia_1np", "byty"), "etapa": o.get("etapa"),
              "bytov": 0, "osoby": 0, "plocha_bytov_m2": 0.0, "byty_typ": OrderedDict((t, 0) for t in PORADIE_TYPOV)}
        for i, pk in enumerate(o["podlazia"]):
            np_cislo = i + 1
            if pk == "vyb":
                hpp["vybavenost"] += pl
            elif pk == "obchod":
                hpp["obchod"] += pl
            else:
                hpp["byty"] += pl
                info = TYPY_PODLAZI[pk]
                ob["bytov"] += info["pocet_bytov"]
                ob["osoby"] += info["osoby"]
                ob["plocha_bytov_m2"] += info["plocha_bytov_m2"]
                ob["najvacsi_byt_zakon_m2"] = max(ob.get("najvacsi_byt_zakon_m2", 0), info["najvacsi_byt_zakon_m2"])
                osoby_max += info["osoby_max"]
                plocha_bytov += info["plocha_bytov_m2"]
                for b in info["byty"]:
                    ob["byty_typ"][b["typ"]] += 1
                    byty_typ[b["typ"]] += 1
                    if TYPY[b["typ"]]["bezbarierovy"]:
                        bb += 1
            # stavebný stav podlažia
            if o["kod"] in ("VH", "MH"):
                hpp_stav["hala_obchod" if pk == "obchod" else "hala_vybavenost"] += pl
            elif "np_dnes" in o:
                hpp_stav["rekonstrukcia" if np_cislo <= o["np_dnes"] else "nadstavba"] += pl
            else:
                hpp_stav["novostavba"] += pl
        osoby += ob["osoby"]
        if ob["bytov"]:
            ob["plocha_bytov_m2"] = r1(ob["plocha_bytov_m2"])
            ob["priemer_zakon_m2"] = r1((ob["plocha_bytov_m2"] + BALKON * ob["bytov"]) / ob["bytov"])
            ob["plni_priemer_60"] = ob["priemer_zakon_m2"] <= LIM["max_priemerna_plocha_m2"]
            ob["plni_max_80"] = ob["najvacsi_byt_zakon_m2"] <= LIM["max_plocha_bytu_m2"]
            ob["vytah_povinny"] = o["np"] >= LIM["vytah_od_np"]
            ob["univerzalne_byty_potreba"] = math.ceil(ob["bytov"] * LIM["univerzalne_byty_pct"] / 100 - 1e-9) if ob["vytah_povinny"] else 0
        objekty.append(ob)

    bytov = sum(byty_typ.values())
    budovy = unary_union(geoms)

    # --- plochy pozemku (z orientačnej geometrie, vztiahnuté na výmeru LV) ---
    kom = [obd(k) for k in var.get("komunikacie", [])] + [obd(k) for k in var.get("komunikacie_dalsie", [])]
    park = [obd(p["obd"]) for p in var.get("parkoviska", [])]
    ihr = [obd(i["obd"]) for i in var.get("ihriska", [])]
    msz = [obd(z) for z in var.get("ms_zahrada", [])]
    odp = [obd(o) for o in var.get("odpad", [])]
    spev = unary_union(kom + park + odp + [budovy.buffer(OKAP, join_style=2)]).intersection(AREAL).difference(budovy)
    ihriska = unary_union(ihr).intersection(AREAL).difference(budovy) if ihr else Polygon()
    spev = spev.difference(ihriska)
    ms_z = unary_union(msz).intersection(AREAL).difference(budovy).difference(spev) if msz else Polygon()
    zelen = VYMERA - zast - spev.area - ihriska.area
    miest = sum(p["miest"] for p in var.get("parkoviska", []))
    potreba_byty = REG["parkovanie_na_byt"] * bytov
    potreba_obchod = V["parkovanie"]["obchod_potreba_miest"]["hodnota"] if var.get("obchod_m2", 0) else 0

    # --- náklady (ODHAD) ---
    n = OrderedDict()
    n["Rekonštrukcia existujúcich podlaží domov A a B"] = hpp_stav["rekonstrukcia"] * NK["rekonstrukcia_eur_m2"]
    n["Nadstavba domov A a B"] = hpp_stav["nadstavba"] * NK["nadstavba_eur_m2"]
    n["Novostavby bytových domov"] = hpp_stav["novostavba"] * NK["novostavba_eur_m2"]
    n["Prestavba hál na vybavenosť"] = hpp_stav["hala_vybavenost"] * NK["hala_na_vybavenost_eur_m2"]
    n["Sanácia hál pre obchod"] = hpp_stav["hala_obchod"] * NK["hala_na_vybavenost_eur_m2"]
    n["Búranie vedľajších objektov"] = NK["buranie_vedlajsich_eur"]
    zburane_haly = sum(EX[k]["plocha_m2"] for k in var.get("buranie", []) if k in EX)
    zburane_haly += sum(EX[o["kod"]]["plocha_m2"] - o["zastavana_m2"] for o in objekty if o["kod"] in ("VH", "MH"))
    n["Búranie hál"] = zburane_haly * NK["buranie_hal_eur_m2"]
    n["Statika nadstavby na 8 NP"] = NK["statika_nadstavby_eur"] if max(o["np"] for o in var["objekty"] if o["kod"] in ("DA", "DB")) >= 8 else 0
    n["Areálové úpravy, siete a prípojky"] = NK["areal_siete_eur"]
    n = OrderedDict((k, round(v)) for k, v in n.items() if v)
    stavebne = sum(n.values())
    vedl = round(stavebne * NK["vedlajsie_a_rezerva_pct"] / 100)
    spolu = stavebne + vedl
    horny = round(spolu * (1 + NK["citlivost_horny_odhad_pct"] / 100))

    # --- porovnanie s potrebou bytov podľa scenárov domácností ---
    ponuka = {"2i": byty_typ["2i"] + byty_typ["2i-bb"] + byty_typ["2i-s"], "3i": byty_typ["3i"] + byty_typ["3i-m"], "4i": byty_typ["4i"]}
    porovnanie = []
    for d in DOMACNOSTI:
        porovnanie.append({
            "priemer_osob": d["priemer_osob"], "pocet_domacnosti": d["pocet_domacnosti"],
            "potreba_bytov_spolu": d["potreba_bytov_spolu"], "ponuka_bytov": bytov,
            "rozdiel_spolu": bytov - d["potreba_bytov_spolu"],
            "rozdiel_podla_typu": {t: ponuka[t] - d["potreba_bytov"][t] for t in ("2i", "3i", "4i")},
        })

    zast_pct = zast / VYMERA * 100
    zelen_pct = zelen / VYMERA * 100
    hpp_spolu = sum(hpp.values())
    plni = OrderedDict()
    plni["podlažnosť (max. %d NP)" % REG["max_podlazi"]] = {"hodnota": "%d NP" % max_np, "plni": max_np <= REG["max_podlazi"]}
    plni["zastavanosť (max. %d %%)" % REG["max_zastavanost_pct"]] = {"hodnota": "%.1f %%" % zast_pct, "plni": zast_pct <= REG["max_zastavanost_pct"]}
    plni["zeleň (min. %d %%)" % REG["min_zelen_pct"]] = {"hodnota": "%.1f %%" % zelen_pct, "plni": zelen_pct >= REG["min_zelen_pct"]}
    plni["parkovanie (%d miesta na byt)" % REG["parkovanie_na_byt"]] = {
        "hodnota": "%d z %d miest" % (miest, potreba_byty + potreba_obchod), "plni": miest >= potreba_byty + potreba_obchod}

    vyb_hpp = hpp["vybavenost"]
    funkcie = ["bývanie"] + (["občianska vybavenosť"] if vyb_hpp > 0 else []) + (["obchod"] if var.get("obchod_m2", 0) else [])
    plni["polyfunkčnosť (najmenej 2 funkcie)"] = {"hodnota": " + ".join(funkcie), "plni": len(funkcie) >= 2}
    plni["bez ustúpeného podlažia"] = {"hodnota": "hmoty bez ustúpených podlaží", "plni": True}
    plni["detské ihrisko v zámere"] = {"hodnota": ("{:,d} m²".format(round(ihriska.area))).replace(",", "\u00a0"), "plni": ihriska.area > 0}
    plni["stojisko na odpad v zámere"] = {"hodnota": "%d stojiská (odhad)" % len(odp), "plni": len(odp) > 0}
    plocha_stojisko = V["parkovanie"]["plocha_na_stojisko_m2"]["hodnota"]
    return OrderedDict([
        ("nazov", var["nazov"]),
        ("objekty", objekty),
        ("rezerva", var.get("rezerva", [])),
        ("bytov", bytov),
        ("byty_podla_typu", byty_typ),
        ("byty_podla_izieb", ponuka),
        ("byty_bezbarierove", bb),
        ("byty_bezbarierove_pct", r1(bb / bytov * 100)),
        ("kapacita_osob", osoby),
        ("kapacita_osob_max", osoby_max),
        ("osob_na_byt", round(osoby / bytov, 2)),
        ("plocha_bytov_m2", r1(plocha_bytov)),
        ("priemerna_plocha_bytu_m2", r1(plocha_bytov / bytov)),
        ("plocha_bytu_na_osobu_m2", r1(plocha_bytov / osoby)),
        ("podlahova_plocha_zakon_m2", r1(plocha_bytov + BALKON * bytov)),
        ("priemer_zakon_m2", r1((plocha_bytov + BALKON * bytov) / bytov)),
        ("zakon_443", OrderedDict([
            ("vsetky_domy_priemer_do_60", all(o.get("plni_priemer_60", True) for o in objekty)),
            ("vsetky_byty_do_80", all(o.get("plni_max_80", True) for o in objekty)),
            ("najvyssi_priemer_domu_m2", max(o["priemer_zakon_m2"] for o in objekty if o["bytov"])),
            ("univerzalne_byty_potreba", sum(o.get("univerzalne_byty_potreba", 0) for o in objekty)),
            ("domy_s_vytahom", [o["kod"] for o in objekty if o.get("vytah_povinny")])])),
        ("min_stojisk_vyhlaska", LIM["min_stojisk_na_byt_vyhlaska"] * bytov),
        ("hpp_m2", OrderedDict([("byty", r1(hpp["byty"])), ("vybavenost", r1(hpp["vybavenost"])), ("obchod", r1(hpp["obchod"])), ("spolu", r1(hpp_spolu))])),
        ("hpp_podla_stavu_m2", OrderedDict((k, r1(v)) for k, v in hpp_stav.items())),
        ("index_podlaznych_ploch", round(hpp_spolu / VYMERA, 2)),
        ("max_np", max_np),
        ("zastavana_m2", r1(zast)),
        ("zastavanost_pct", r1(zast_pct)),
        ("spevnene_m2", r1(spev.area)),
        ("ihriska_m2", r1(ihriska.area)),
        ("ihriska_zoznam", [{"nazov": i["nazov"], "plocha_m2": r1(obd(i["obd"]).intersection(AREAL).area)} for i in var.get("ihriska", [])]),
        ("ihriska_na_dieta_m2", r1(ihriska.area / DETI)),
        ("ms_zahrada_m2", r1(ms_z.area)),
        ("zelen_m2", r1(zelen)),
        ("zelen_pct", r1(zelen_pct)),
        ("hustota_osob_na_ha", round(osoby / (VYMERA / 10000))),
        ("vybavenost_hpp_m2", r1(vyb_hpp)),
        ("obchod_m2", var.get("obchod_m2", 0)),
        ("parkovanie", OrderedDict([
            ("miest_navrh", miest), ("potreba_byty", potreba_byty), ("potreba_obchod_odhad", potreba_obchod),
            ("potreba_spolu", potreba_byty + potreba_obchod), ("chyba_miest", max(0, potreba_byty + potreba_obchod - miest)),
            ("miest_na_byt", round(miest / bytov, 2)), ("plnenie_pct", r1(miest / (potreba_byty + potreba_obchod) * 100)),
            ("min_stojisk_vyhlaska_532", LIM["min_stojisk_na_byt_vyhlaska"] * bytov),
            ("plocha_pre_regulativ_m2_odhad", round((potreba_byty + potreba_obchod) * plocha_stojisko)),
            ("plocha_pre_regulativ_pct_arealu_odhad", r1((potreba_byty + potreba_obchod) * plocha_stojisko / VYMERA * 100))])),
        ("odpad_stojiska", len(odp)),
        ("regulativy", plni),
        ("naklady_odhad", OrderedDict([
            ("polozky_eur", n), ("stavebne_spolu_eur", stavebne),
            ("vedlajsie_a_rezerva_eur", vedl), ("spolu_eur", spolu), ("spolu_horny_odhad_eur", horny),
            ("na_byt_eur", round(spolu / bytov)), ("na_byt_horny_eur", round(horny / bytov)),
            ("na_osobu_eur", round(spolu / osoby)),
            ("na_m2_plochy_bytov_eur", round(spolu / plocha_bytov)),
            ("bytove_domy_stavba_eur", n.get("Rekonštrukcia existujúcich podlaží domov A a B", 0) + n.get("Nadstavba domov A a B", 0) + n.get("Novostavby bytových domov", 0)),
            ("bytove_domy_stavba_na_m2_podlahovej_plochy_eur", round(
                (n.get("Rekonštrukcia existujúcich podlaží domov A a B", 0) + n.get("Nadstavba domov A a B", 0) + n.get("Novostavby bytových domov", 0))
                * hpp["byty"] / (hpp_stav["rekonstrukcia"] + hpp_stav["nadstavba"] + hpp_stav["novostavba"]) / (plocha_bytov + BALKON * bytov))),
            ("poznamka", "ODHAD. Jednotkové ceny 600 a 1 200 €/m² sú údaje dlžníka bez rozpočtu a ponúk (PDF s. 8, 12, 18). "
                         "Bez kúpnej ceny areálu, bez dočasných modulov, bez DPH.")])),
        ("porovnanie_s_potrebou", porovnanie),
        ("odstupy", odstupy(objekty)),
        ("dvory", var.get("dvory", [])),
        ("zburana_plocha_hal_m2", r1(zburane_haly)),
        ("cas", var["cas"]),
        ("etapy", etapy_vypocet(var.get("etapy", []), objekty)),
        ("docasne_moduly_v_areali", var.get("docasne_moduly_v_areali", False)),
    ])


def etapy_vypocet(etapy, objekty):
    """Doplní počet bytov a osôb dokončených v etape a kumulatívne."""
    if len(etapy) > 1:      # variant C: etapy musia sedieť s cieľom vlastníka vo vstupoch
        assert etapy[1]["do_mes"] == V["cas"]["ciel_prve_byty_mes"]["hodnota"], "etapa 1 nesedí s cieľom prvých bytov"
        assert etapy[-1]["do_mes"] == V["cas"]["ciel_vsetky_byty_mes"]["hodnota"], "posledná etapa nesedí s cieľom všetkých bytov"
        assert etapy[1]["do_mes"] == V["cas"]["priprava_mes"]["hodnota"] + V["cas"]["rekonstrukcia_domov_mes"]["hodnota"], "etapa 1 ≠ príprava + rekonštrukcia"
    podla_kodu = {o["kod"]: o for o in objekty}
    vysl, kum_b, kum_o = [], 0, 0
    for e in etapy:
        b = sum(podla_kodu[k]["bytov"] for k in e.get("objekty", []) if k in podla_kodu)
        os_ = sum(podla_kodu[k]["osoby"] for k in e.get("objekty", []) if k in podla_kodu)
        kum_b += b
        kum_o += os_
        ee = OrderedDict(e)
        ee["bytov_v_etape"] = b
        ee["osob_v_etape"] = os_
        ee["bytov_hotovych"] = kum_b
        ee["osob_v_trvalych_bytoch"] = kum_o
        ee["osob_v_moduloch"] = max(0, OSOBY - kum_o)
        ee["modulov_potrebnych"] = math.ceil(ee["osob_v_moduloch"] / (OSOBY / V["ciel"]["unimobunky_stat"]["hodnota"]) - 1e-9)
        vysl.append(ee)
    return vysl


def moduly_kontrola():
    m = V["moduly"]
    a, b = m["rozmer_m"]["hodnota"]
    pocet = m["pocet"]["hodnota"]
    podl = m["podlazia"]["hodnota"]
    stop = math.ceil(pocet / podl)
    zona = unary_union([obd(z) for z in V["varianty"]["C"]["moduly_zony"]["etapa_0_1_2"]]).intersection(AREAL)
    zona3 = unary_union([obd(z) for z in V["varianty"]["C"]["moduly_zony"]["etapa_3"]]).intersection(AREAL)
    return OrderedDict([
        ("pocet_modulov", pocet), ("rozmer_m", [a, b]), ("plocha_modulu_m2", round(a * b, 1)),
        ("podlazia", podl), ("pocet_stop", stop), ("zastavana_plocha_modulov_m2", r1(stop * a * b)),
        ("zona_etapa_0_m2", r1(zona.area)), ("vyuzitie_zony_pct", r1(stop * a * b / zona.area * 100)),
        ("zona_etapa_3_m2", r1(zona3.area)),
        ("plocha_na_osobu_m2", r1(pocet * a * b / OSOBY)),
        ("poznamka", "odhad – typ, rozmery a zostavu modulov určí dodávka štátu; odstupy a požiarna bezpečnosť sa overia v projekte"),
    ])


def main():
    vysl = OrderedDict()
    vysl["_poznamka"] = ("Generované skriptom vypocet/kapacita.py zo vstupov vypocet/vstupy.json. Hmotová štúdia – nie je projektová "
                         "dokumentácia. Sumy bez DPH. Plochy pozemku sú z orientačnej geometrie (pozri podklady/geometria.json).")
    vysl["areal"] = OrderedDict([
        ("vymera_m2", VYMERA),
        ("max_zastavana_m2", r1(VYMERA * REG["max_zastavanost_pct"] / 100)),
        ("min_zelen_m2", r1(VYMERA * REG["min_zelen_pct"] / 100)),
        ("regulativy", REG),
        ("regulativy_zdroj", V["areal"]["regulativy"]["max_podlazi"]["zdroj"]),
        ("uzemny_plan", V["areal"]["uzemny_plan"]),
        ("regulativy_dalsie", V["areal"]["regulativy_dalsie"]),
        ("geometria", G["presnost_hranice"]),
        ("vymera_geometrie_m2", G["vymera_geometrie_m2"]),
        ("existujuca_zastavana_pdf_m2", r1(sum(e["plocha_m2"] for e in EX.values()))),
        ("existujuca_zastavana_osm_m2", r1(G["budova_osm_plocha_m2"] + sum(G["vedlajsie_osm_plocha_m2"].values()))),
    ])
    vysl["ciel"] = OrderedDict([("osoby", OSOBY), ("deti", DETI), ("dospeli", OSOBY - DETI),
                                ("podiel_deti_pct", r1(DETI / OSOBY * 100)),
                                ("unimobunky", V["ciel"]["unimobunky_stat"]["hodnota"]),
                                ("osob_na_unimobunku", round(OSOBY / V["ciel"]["unimobunky_stat"]["hodnota"], 2)),
                                ("smark_2025_obyvatelia_osady", V["ciel"]["kontext_smark_2025"]["obyvatelia_osady"]),
                                ("smark_2025_obydlia", V["ciel"]["kontext_smark_2025"]["obydlia"]),
                                ("smark_2025_osob_na_obydlie", round(V["ciel"]["kontext_smark_2025"]["obyvatelia_osady"] / V["ciel"]["kontext_smark_2025"]["obydlia"], 1))])
    vysl["domacnosti_scenare"] = DOMACNOSTI
    vysl["deti_podla_veku"] = deti_vek()
    vysl["limity_zakon"] = LIM
    vysl["limity_zakon_zdroje"] = {k: v["zdroj"] for k, v in V["limity_zakon"].items()}
    vysl["typy_bytov"] = TYPY
    vysl["typy_podlazi"] = TYPY_PODLAZI
    fi = V["slnko"]["zemepisna_sirka_stupne"]
    vysl["slnko"] = OrderedDict([("zemepisna_sirka_stupne", fi), ("vyska_slnka_poludnie_rovnodennost_stupne", r1(90 - fi)),
                                 ("dlzka_tiena_nasobok_vysky", round(1 / math.tan(math.radians(90 - fi)), 2)),
                                 ("zdroj", V["slnko"]["zdroj"])])
    vysl["miestnosti"] = {k: v for k, v in V["miestnosti"].items() if not k.startswith("_")}
    vysl["modul"] = OrderedDict([
        ("dom_A_hruba_plocha_podlazia_m2", round(24.80 * 13.10, 2)),
        ("dom_B_hruba_plocha_podlazia_m2", round(25.00 * 13.10, 2)),
        ("nova_sekcia_hruba_plocha_podlazia_m2", NOVA_PLOCHA),
        ("podiel_bytovej_plochy_podlazia_pct", r1(243.2 / (24.80 * 13.10) * 100)),
        ("kontrola_pdf_nadstavba_m2", round(5 * 24.80 * 13.10 + 4 * 25.00 * 13.10, 1)),
    ])
    vysl["vybavenost_program"] = V["vybavenost_program"]["polozky"]
    vysl["vybavenost_program_spolu_vnutorna_m2"] = sum(p["plocha_m2"] for p in V["vybavenost_program"]["polozky"] if p["kod"] != "IHR")
    vysl["varianty"] = OrderedDict((k, spocitaj_variant(k, v)) for k, v in V["varianty"].items())
    vysl["moduly"] = moduly_kontrola()
    json.dump(vysl, open(os.path.join(KOREN, "vypocet", "kapacita.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # stručný výpis
    print("Domácnosti:", [(d["priemer_osob"], d["pocet_domacnosti"], d["potreba_bytov"]) for d in DOMACNOSTI])
    for k, v in vysl["varianty"].items():
        print(f"\n{k}: bytov {v['bytov']} {dict(v['byty_podla_typu'])} | osôb {v['kapacita_osob']} (max {v['kapacita_osob_max']}) | "
              f"HPP {v['hpp_m2']['spolu']} | zast. {v['zastavana_m2']} m² = {v['zastavanost_pct']} % | zeleň {v['zelen_m2']} m² = {v['zelen_pct']} % | "
              f"spevnené {v['spevnene_m2']} | ihriská {v['ihriska_m2']} ({v['ihriska_na_dieta_m2']} m²/dieťa) | MŠ záhrada {v['ms_zahrada_m2']} | "
              f"parkovanie {v['parkovanie']['miest_navrh']}/{v['parkovanie']['potreba_spolu']} | "
              f"náklady {v['naklady_odhad']['spolu_eur']:,} – {v['naklady_odhad']['spolu_horny_odhad_eur']:,} € | na byt {v['naklady_odhad']['na_byt_eur']:,} €")
        print("   regulatívy:", {a: (b['hodnota'], b['plni']) for a, b in v["regulativy"].items()})
        print("   potreba:", [(p['priemer_osob'], p['rozdiel_spolu'], p['rozdiel_podla_typu']) for p in v['porovnanie_s_potrebou']])
    print("\nModuly:", dict(vysl["moduly"]))


if __name__ == "__main__":
    main()
