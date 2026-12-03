#!/usr/bin/env python3
"""Výkresy hmotovej štúdie – generované z geometrie areálu a z výpočtu.

Vstupy: podklady/geometria.json (skripty/geometria.py), vypocet/vstupy.json, vypocet/kapacita.json.
Výstupy: studia/vykresy/*.svg + *.png (formát A3 na šírku; mierka platí pri tlači na A3).

Každý výkres nesie označenie „hmotová štúdia – nie je projektová dokumentácia“.
Súradnice: u = pozdĺž hlavnej budovy (približne na sever), v = kolmo (približne na východ).
Na výkresoch je sever vpravo (ako v podkladovom PDF s. 6): x = u, y = −v.
"""
import json
import math
import os
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon as MP, Rectangle, FancyArrow
from matplotlib.lines import Line2D
from shapely.geometry import LineString, Polygon, box

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VYK = os.path.join(KOREN, "studia", "vykresy")
G = json.load(open(os.path.join(KOREN, "podklady", "geometria.json"), encoding="utf-8"))
V = json.load(open(os.path.join(KOREN, "vypocet", "vstupy.json"), encoding="utf-8"))
K = json.load(open(os.path.join(KOREN, "vypocet", "kapacita.json"), encoding="utf-8"))

plt.rcParams["font.family"] = ["Inter", "DejaVu Sans"]
plt.rcParams["svg.fonttype"] = "none"
plt.rcParams["hatch.linewidth"] = 0.5
MM = 1 / 25.4
A3 = (420, 297)
OZNACENIE = "HMOTOVÁ ŠTÚDIA – NIE JE PROJEKTOVÁ DOKUMENTÁCIA"
KV = V["modul"]["konstrukcna_vyska_m"]["hodnota"]
AREAL = Polygon(G["hranica_uv"])
ORIENTACNA = not G["presnost_hranice"].startswith("katastr")

F = {  # farby
    "rekonštrukcia": "#b9cbe0", "nadstavba": "#7f9cc4", "novostavba": "#ffffff", "hala_vyb": "#ead9b8",
    "hala_obchod": "#d6d6d6", "kom": "#d2d2d2", "park": "#e6e6e6", "ihr": "#f5e2a0", "msz": "#c8e0ae",
    "zelen": "#e8f1df", "dvor": "#d6e8c8", "moduly": "#7b3294", "hranica": "#c0392b", "ulica": "#bdbdbd",
}
FB = {"2i-s": "#fde0c5", "2i": "#fbc58f", "2i-bb": "#f6a04d", "3i-m": "#c6dbef", "3i": "#9ecae1", "4i": "#6aaed6"}
NAZOV_TYPU = {"2i-s": "2-izb. malý", "2i": "2-izb.", "2i-bb": "2-izb. bezbariérový", "3i-m": "3-izb. malý", "3i": "3-izb.", "4i": "4-izb."}


def sk(x, d=1):
    """Číslo po slovensky: desatinná čiarka, medzera medzi tisíckami."""
    s = f"{x:,.{d}f}".replace(",", " ").replace(".", ",")
    return s


def T(u, v):
    return (u, -v)


def obd_xy(o):
    u0, u1, v0, v1 = o
    return [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)]


def farba_objektu(o):
    if o["kod"] in ("VH", "MH"):
        return F["hala_obchod"] if "obchod" in o["podlazia"] else F["hala_vyb"]
    if o["stav"].startswith("nadstavba"):
        return F["nadstavba"]
    if o["stav"].startswith("rekon"):
        return F["rekonštrukcia"]
    return F["novostavba"]


def list_a3(nazov, cislo, mierka, variant=None):
    fig = plt.figure(figsize=(A3[0] * MM, A3[1] * MM))
    fig.patch.set_facecolor("white")
    ram = fig.add_axes([0, 0, 1, 1]); ram.set_xlim(0, A3[0]); ram.set_ylim(0, A3[1]); ram.axis("off")
    ram.add_patch(Rectangle((6, 6), A3[0] - 12, A3[1] - 12, fc="none", ec="#222", lw=0.8))
    # rozpiska
    x0, y0, w, h = A3[0] - 6 - 150, 6, 150, 34
    ram.add_patch(Rectangle((x0, y0), w, h, fc="white", ec="#222", lw=0.8, zorder=20))
    ram.add_patch(Rectangle((x0, y0 + h - 8), w, 8, fc="#222", ec="#222", zorder=21))
    ram.text(x0 + w / 2, y0 + h - 4, OZNACENIE, color="white", fontsize=7.6, fontweight="bold", ha="center", va="center", zorder=22)
    ram.text(x0 + 3, y0 + 20.5, "Sociálne nájomné bývanie – areál Levočská 11, Stará Ľubovňa", fontsize=7.4, va="center", zorder=22)
    ram.text(x0 + 3, y0 + 14, nazov, fontsize=10.5, fontweight="bold", va="center", zorder=22)
    ram.text(x0 + 3, y0 + 7.4, f"Výkres č. {cislo}   ·   {mierka}   ·   12/2026" + (f"   ·   variant {variant}" if variant else ""),
             fontsize=7.2, va="center", zorder=22)
    ram.text(x0 + 3, y0 + 2.8, "Hranica areálu a polohy budov sú orientačné (OpenStreetMap, výmera podľa LV)." if ORIENTACNA
             else "Hranica areálu podľa exportu z katastra.", fontsize=6.0, color="#555", va="center", zorder=22)
    return fig, ram


def uloz(fig, meno):
    os.makedirs(VYK, exist_ok=True)
    fig.savefig(os.path.join(VYK, meno + ".svg"))
    fig.savefig(os.path.join(VYK, meno + ".png"), dpi=150)
    plt.close(fig)
    print("  ", meno)


def os_mm(fig, x_mm, y_mm, w_mm, h_mm, xlim, ylim):
    ax = fig.add_axes([x_mm / A3[0], y_mm / A3[1], w_mm / A3[0], h_mm / A3[1]])
    ax.set_xlim(*xlim); ax.set_ylim(*ylim); ax.set_aspect("equal"); ax.axis("off")
    return ax


def sever(ax, x, y, dlzka=9):
    """Šípka severu: os u má azimut G['azimut_osi_u_stupne']; na výkrese x = u, y = −v."""
    a = math.radians(G["azimut_osi_u_stupne"])
    du = (math.sin(a), math.cos(a)); dv = (du[1], -du[0])           # v súradniciach (východ, sever)
    n_u, n_v = du[1], dv[1]                                           # sever vyjadrený v (u, v)
    dx, dy = n_u * dlzka, -n_v * dlzka
    ax.add_patch(FancyArrow(x, y, dx, dy, width=0.5, head_width=3.0, head_length=3.6, fc="#222", ec="#222", zorder=30,
                            length_includes_head=True))
    ax.text(x + dx * 1.28, y + dy * 1.28, "S", fontsize=11, fontweight="bold", ha="center", va="center", zorder=30)


def mierka_graficka(ax, x, y, krok=10, n=5):
    for i in range(n):
        ax.add_patch(Rectangle((x + i * krok, y), krok, 1.2, fc="#222" if i % 2 == 0 else "white", ec="#222", lw=0.5, zorder=30))
    for i in range(n + 1):
        ax.text(x + i * krok, y + 2.0, str(i * krok), fontsize=6.5, ha="center", va="bottom", zorder=30)
    ax.text(x + n * krok + 2.5, y + 2.0, "m", fontsize=6.5, va="bottom", zorder=30)


# ------------------------------------------------------------------ podklad situácie
def podklad(ax, var, kod, lw_h=1.2, popisy=True, zjednodusene=False):
    okno = box(-60, -40, 150, 110)
    lev = LineString(G["levocska_os_uv"]).buffer(3.5).intersection(okno)
    obs = LineString(G["obsluzna_os_uv"]).buffer(2.5).intersection(okno)
    ax.add_patch(MP([T(*p) for p in AREAL.exterior.coords], closed=True, fc=F["zelen"], ec="none", zorder=1))
    for g in (lev, obs):
        for part in getattr(g, "geoms", [g]):
            ax.add_patch(MP([T(*p) for p in part.exterior.coords], closed=True, fc=F["ulica"], ec="none", zorder=2))
    for d in var.get("dvory", []):
        ax.add_patch(MP(obd_xy(d["obd"]), closed=True, fc=F["dvor"], ec="#8aa97a", lw=0.4, zorder=3))
    for z in var.get("ms_zahrada", []):
        ax.add_patch(MP(obd_xy(z), closed=True, fc=F["msz"], ec="#6b8f4e", lw=0.5, zorder=3))
    for i in var.get("ihriska", []):
        ax.add_patch(MP(obd_xy(i["obd"]), closed=True, fc=F["ihr"], ec="#b8962e", lw=0.5, zorder=3))
    for k in var.get("komunikacie", []) + var.get("komunikacie_dalsie", []):
        g = box(k[0], k[2], k[1], k[3]).intersection(AREAL)
        if not g.is_empty:
            ax.add_patch(MP([T(*p) for p in g.exterior.coords], closed=True, fc=F["kom"], ec="none", zorder=4))
    for o in var.get("odpad", []):
        ax.add_patch(MP(obd_xy(o), closed=True, fc="#8c8c8c", ec="#333", lw=0.5, zorder=6))
    for p in var.get("parkoviska", []):
        o = p["obd"]
        ax.add_patch(MP(obd_xy(o), closed=True, fc=F["park"], ec="#999", lw=0.4, zorder=5))
        if not zjednodusene:
            dlhsia_u = (o[1] - o[0]) >= (o[3] - o[2])
            n = p["miest"]
            for j in range(1, n):
                if dlhsia_u:
                    uu = o[0] + (o[1] - o[0]) * j / n
                    ax.plot([uu, uu], [-o[2], -o[3]], color="#aaa", lw=0.3, zorder=6)
                else:
                    vv = o[2] + (o[3] - o[2]) * j / n
                    ax.plot([o[0], o[1]], [-vv, -vv], color="#aaa", lw=0.3, zorder=6)
        if popisy:
            ax.text((o[0] + o[1]) / 2, -(o[2] + o[3]) / 2, f"P {p['miest']}", fontsize=5.6, ha="center", va="center", zorder=16,
                    bbox=dict(fc="white", ec="none", pad=0.6, alpha=0.8))
    ax.add_patch(MP([T(*p) for p in AREAL.exterior.coords], closed=True, fc="none", ec=F["hranica"], lw=lw_h,
                    ls=(0, (6, 3)) if ORIENTACNA else "-", zorder=15))


def objekty_plan(ax, vk, popisy=True, fs=6.3, stav_filter=None):
    for o in vk["objekty"]:
        fc = farba_objektu(o)
        kw = dict(closed=True, fc=fc, ec="#111", lw=1.1, zorder=10)
        if o["stav"] == "novostavba":
            kw["hatch"] = None
        ax.add_patch(MP(obd_xy(o["obd"]), **kw))
        if not popisy:
            continue
        cu, cv = (o["obd"][0] + o["obd"][1]) / 2, (o["obd"][2] + o["obd"][3]) / 2
        if o["kod"] in ("VH", "MH"):
            t = ("Veľká hala" if o["kod"] == "VH" else "Malá hala") + f"\n{sk(o['zastavana_m2'], 0)} m²"
        else:
            t = f"{'Dom A' if o['kod'] == 'DA' else 'Dom B' if o['kod'] == 'DB' else o['kod']}\n{o['np']} NP · {o['bytov']} bytov"
        rot = 0 if (o["obd"][1] - o["obd"][0]) >= (o["obd"][3] - o["obd"][2]) else 90
        ax.text(cu, -cv, t, fontsize=fs, ha="center", va="center", zorder=12, rotation=rot, fontweight="bold", linespacing=1.25)


def situacia(kod, cislo, plna=True):
    var, vk = V["varianty"][kod], K["varianty"][kod]
    fig, ram = list_a3(f"Situácia – variant {kod}", cislo, "M 1 : 500", kod)
    xlim, ylim = (-32, 122), (-88, 20)
    ax = os_mm(fig, 10, 64, 308, 216, xlim, ylim)
    podklad(ax, var, kod)
    # pôdorys podľa OSM (referencia) a búrané vedľajšie objekty
    ax.add_patch(MP([T(*p) for p in G["budova_osm_uv"]], closed=True, fc="none", ec="#666", lw=0.5, ls=(0, (1.5, 1.5)), zorder=9))
    for w, pts in G["vedlajsie_osm_uv"].items():
        ax.add_patch(MP([T(*p) for p in pts], closed=True, fc="none", ec="#a33", lw=0.6, ls=(0, (3, 2)), hatch="xx", zorder=8, alpha=0.3))
    objekty_plan(ax, vk)
    for r in var.get("rezerva", []):
        ax.add_patch(MP(obd_xy(r["obd"]), closed=True, fc="none", ec="#111", lw=0.9, ls=(0, (4, 2)), zorder=11))
        ax.text((r["obd"][0] + r["obd"][1]) / 2, -(r["obd"][2] + r["obd"][3]) / 2, f"{r['kod']}\nrezerva", fontsize=5.8, ha="center",
                va="center", rotation=90, zorder=12, color="#333")
    for z in var.get("moduly_zony", {}).get("etapa_0_1_2", []):
        ax.add_patch(MP(obd_xy(z), closed=True, fc="none", ec=F["moduly"], lw=1.0, ls=(0, (2, 2)), zorder=14))
        ax.text(z[1] + 4.6, -(z[2] + z[3]) / 2, "zóna dočasných modulov (etapy 0 – 2)", fontsize=5.6, color=F["moduly"], ha="center", va="center",
                rotation=90, zorder=16)
    # popisy plôch
    for i in var.get("ihriska", []):
        o = i["obd"]
        zvislo = (o[1] - o[0]) < (o[3] - o[2])
        ax.text(o[0] + 2.2 if zvislo else (o[0] + o[1]) / 2, -(o[2] + o[3]) / 2, i["nazov"], fontsize=5.6, ha="center", va="center", zorder=13,
                color="#6b5510", rotation=90 if zvislo else 0)
    for z in var.get("ms_zahrada", []):
        ax.text((z[0] + z[1]) / 2, -(z[2] + z[3]) / 2, "záhrada materskej školy", fontsize=5.6, ha="center", va="center", zorder=7,
                color="#3c5a25", rotation=0 if (z[1] - z[0]) >= (z[3] - z[2]) else 90)
    for d in var.get("dvory", []):
        o = d["obd"]
        ax.text((o[0] + o[1]) / 2, -(o[2] + (o[3] - o[2]) * 0.2), d["nazov"], fontsize=5.0, ha="center",
                va="center", zorder=7, color="#3c5a25", rotation=90)
    ax.text(40, 13.5, "Levočská ulica", fontsize=7.5, color="#444", ha="center", va="center", style="italic", zorder=16)
    ax.text(40, -80.5, "obslužná komunikácia · rieka Jakubianka východne od areálu", fontsize=6.2, color="#444", ha="center", va="center",
            style="italic", zorder=16)
    # odstupy
    if plna:
        kody = {o["kod"]: o for o in vk["objekty"]}
        for od in vk["odstupy"]:
            if not od["okna_obytnych_miestnosti"] or od["odstup_m"] < 0.5 or od["odstup_m"] > 31:
                continue
            a, b = [kody[k] for k in od["objekty"].split(" – ")]
            ra, rb = a["obd"], b["obd"]
            if min(ra[3], rb[3]) - max(ra[2], rb[2]) > 1 and min(ra[1], rb[1]) - max(ra[0], rb[0]) <= 0:      # medzera v smere u
                vv = (max(ra[2], rb[2]) + min(ra[3], rb[3])) / 2
                p, q = (min(ra[1], rb[1]), vv), (max(ra[0], rb[0]), vv)
            else:
                uu = (max(ra[0], rb[0]) + min(ra[1], rb[1])) / 2
                p, q = (uu, min(ra[3], rb[3])), (uu, max(ra[2], rb[2]))
            ok = od["stav"].startswith("vyhovuje")
            c = "#1a6b2a" if ok else "#b00020"
            ax.annotate("", T(*p), T(*q), arrowprops=dict(arrowstyle="<->", color=c, lw=0.7, shrinkA=0, shrinkB=0), zorder=17)
            ax.text((p[0] + q[0]) / 2, -(p[1] + q[1]) / 2, f"{sk(od['odstup_m'])} m", fontsize=5.4, color=c, ha="center", va="center",
                    zorder=18, bbox=dict(fc="white", ec="none", pad=0.5, alpha=0.9))
        # stopy rezov
        for meno, p, q in (("A", (-30, 16), (120, 16)), ("B", (42, -19), (42, 86))):
            if kod != "C":
                break
            ax.plot(*zip(T(*p), T(*q)), color="#222", lw=0.6, ls=(0, (8, 2, 1.5, 2)), zorder=19)
            for pt, ha in ((p, "right"), (q, "left")):
                ax.text(*T(*pt), f" {meno}{'' if pt == p else chr(39)} ", fontsize=8.5, fontweight="bold",
                        ha="center", va="center", zorder=20, bbox=dict(fc="white", ec="#222", lw=0.6, boxstyle="circle,pad=0.15"))
    sever(ax, 108, 6)
    mierka_graficka(ax, -28, -86)
    # --- legenda a bilancia (pravý pás) ---
    lx = 326
    ram.text(lx, 276, f"Variant {kod}", fontsize=13, fontweight="bold", va="center")
    y = 268
    for riadok in zalom(vk["nazov"].split("–", 1)[1].strip(), 46):
        ram.text(lx, y, riadok, fontsize=6.8, va="center", color="#333"); y -= 4.2
    y -= 3
    leg = [("rekonštrukcia existujúcej budovy", F["rekonštrukcia"], None), ("nadstavba", F["nadstavba"], None),
           ("novostavba", F["novostavba"], None), ("hala – vybavenosť", F["hala_vyb"], None), ("hala – obchod", F["hala_obchod"], None),
           ("komunikácia", F["kom"], None), ("parkovisko (P + počet miest)", F["park"], None), ("stojisko na odpad (odhad)", "#8c8c8c", None),
           ("ihrisko, pobytová plocha", F["ihr"], None),
           ("záhrada materskej školy", F["msz"], None), ("zeleň", F["zelen"], None)]
    pouzite = {farba_objektu(o) for o in vk["objekty"]}
    for t, c, _ in leg:
        if c in (F["rekonštrukcia"], F["nadstavba"], F["novostavba"], F["hala_vyb"], F["hala_obchod"]) and c not in pouzite:
            continue
        if c == F["msz"] and not var.get("ms_zahrada"):
            continue
        ram.add_patch(Rectangle((lx, y - 1.6), 6, 3.2, fc=c, ec="#333", lw=0.5)); ram.text(lx + 8, y, t, fontsize=6.4, va="center"); y -= 5
    for t, kw in (("hranica areálu (orientačná)" if ORIENTACNA else "hranica areálu", dict(color=F["hranica"], lw=1.2, ls=(0, (6, 3)))),
                  ("pôdorys podľa OpenStreetMap", dict(color="#666", lw=0.5, ls=(0, (1.5, 1.5)))),
                  ("búrané vedľajšie objekty (PDF s. 6)", dict(color="#a33", lw=0.6, ls=(0, (3, 2)))),
                  ("zóna dočasných modulov", dict(color=F["moduly"], lw=1.0, ls=(0, (2, 2)))),
                  ("rezervná sekcia (nezapočítaná)", dict(color="#111", lw=0.9, ls=(0, (4, 2)))),
                  ("odstup protiľahlých stien (m)", dict(color="#1a6b2a", lw=0.7))):
        if "modulov" in t and not var.get("moduly_zony"):
            continue
        if "odstup" in t and not plna:
            continue
        if "rezerv" in t and not var.get("rezerva"):
            continue
        ram.add_line(Line2D([lx, lx + 6], [y, y], **kw)); ram.text(lx + 8, y, t, fontsize=6.4, va="center"); y -= 5
    y -= 3
    ram.text(lx, y, "Bilancia (výpočet)", fontsize=8.5, fontweight="bold", va="center"); y -= 6
    p = vk["parkovanie"]
    bil = [("Výmera areálu", f"{sk(K['areal']['vymera_m2'], 0)} m²"), ("Byty", f"{vk['bytov']}"), ("Kapacita", f"{vk['kapacita_osob']} osôb"),
           ("Podlažná plocha", f"{sk(vk['hpp_m2']['spolu'], 0)} m²"),
           ("Zastavaná plocha", f"{sk(vk['zastavana_m2'], 0)} m² · {sk(vk['zastavanost_pct'])} %"),
           ("Zeleň", f"{sk(vk['zelen_m2'], 0)} m² · {sk(vk['zelen_pct'])} %"), ("Ihriská", f"{sk(vk['ihriska_m2'], 0)} m²"),
           ("Parkovanie", f"{p['miest_navrh']} miest ({sk(p['miest_na_byt'], 2)} na byt)"), ("Najviac podlaží", f"{vk['max_np']} NP")]
    for a, b in bil:
        ram.text(lx, y, a, fontsize=6.6, va="center"); ram.text(412, y, b, fontsize=6.6, va="center", ha="right", fontweight="bold"); y -= 4.6
    y -= 2
    for riadok in zalom("Regulatívy ÚPN (potvrdenie MsÚ z 9. 1. 2026): polyfunkčná plocha, do 8 NP bez ustúpeného podlažia, "
                        "zastavanosť do 50 %, zeleň najmenej 20 %, 2 státia na byt, detské ihrisko, stojisko na odpad. "
                        "Parkovanie regulatív neplní – rieši sa s mestom.", 54):
        ram.text(lx, y, riadok, fontsize=5.8, va="center", color="#444"); y -= 3.6
    # poznámka dole
    pozn = ("Odstupy: orientačné kritérium – odstup protiľahlých stien s oknami obytných miestností ≥ výška protiľahlej steny "
            "(STN 73 4301, znenie neoverené). Preslnenie, denné osvetlenie, požiarne odstupy, hluk z Levočskej ulice, "
            "odstupy od hraníc pozemku, statiku a siete overí projekt. Polohy existujúcich budov sú zakreslené podľa rozmerov "
            "z PDF (s. 7, 9, 10) a podľa OpenStreetMap. " +
            ("Dvory pri domoch A a B vzniknú odstránením krajných polí hál (odhad 12 m). " if kod == "C" else "") +
            "Podľa potvrdenia MsÚ z 9. 1. 2026: pred výstavbou posúdiť hluk z cestnej dopravy; technický návrh komunikácie "
            "na ľavom brehu Jakubianky prerokovať so Slovenským vodohospodárskym podnikom; odstup od brehovej čiary nie je zameraný.")
    yy = 56
    for riadok in zalom(pozn, 165):
        ram.text(10, yy, riadok, fontsize=6.0, color="#444", va="center"); yy -= 3.8
    uloz(fig, f"0{cislo.split('.')[0]}-situacia-{kod}" if "." not in cislo else f"01{cislo.split('.')[1]}-situacia-{kod}")


def zalom(text, n):
    slova, riadky, r = text.split(), [], ""
    for s in slova:
        if len(r) + len(s) + 1 > n:
            riadky.append(r); r = s
        else:
            r = (r + " " + s).strip()
    if r:
        riadky.append(r)
    return riadky


# ------------------------------------------------------------------ schéma podlaží
def schema_podlazi(kod, cislo, meno):
    vk = K["varianty"][kod]
    fig, ram = list_a3(f"Schéma podlaží – variant {kod}", cislo, "bez mierky (schéma)", kod)
    obj = vk["objekty"]
    n = len(obj)
    sirka = min(46, (400 - 4 * (n - 1)) / n)
    max_np = max(o["np"] for o in obj)
    vyska = min(22, 165 / max_np)
    y_zem = 82
    ram.text(12, 282, f"Variant {kod} – skladba podlaží a bytov po objektoch", fontsize=12, fontweight="bold", va="center")
    ram.text(12, 275.5, "Každý riadok je jedno nadzemné podlažie; každé pole jeden byt (typ, podlahová plocha bez balkóna v m²). "
             "Plochy bytov: PDF s. 9 a 10 a návrh štúdie (odhad).", fontsize=7, color="#444", va="center")
    x = 12
    for o in obj:
        w = sirka
        ram.text(x + w / 2, y_zem - 5, {"DA": "Dom A", "DB": "Dom B", "VH": "Veľká hala", "MH": "Malá hala"}.get(o["kod"], "Dom " + o["kod"]),
                 fontsize=8.5, fontweight="bold", ha="center", va="center")
        ram.text(x + w / 2, y_zem - 9.5, o["stav"], fontsize=5.8, ha="center", va="center", color="#444")
        if o["bytov"]:
            ram.text(x + w / 2, y_zem - 14, f"{o['bytov']} bytov · {o['osoby']} osôb", fontsize=6.4, ha="center", va="center")
            ram.text(x + w / 2, y_zem - 18, f"priemer {sk(o['priemer_zakon_m2'])} m² s balkónom", fontsize=5.6, ha="center", va="center", color="#444")
            if o.get("vytah_povinny"):
                ram.text(x + w / 2, y_zem - 21.8, f"výťah · univerzálne byty: {o['univerzalne_byty_potreba']}", fontsize=5.6, ha="center",
                         va="center", color="#444")
        else:
            ram.text(x + w / 2, y_zem - 14, f"{sk(o['zastavana_m2'], 0)} m²", fontsize=6.4, ha="center", va="center")
        for i, pk in enumerate(o["podlazia"]):
            y = y_zem + i * vyska
            hh = vyska if o["kod"] not in ("VH", "MH") else vyska * 1.6
            if pk in ("vyb", "obchod"):
                ram.add_patch(Rectangle((x, y), w, hh, fc=F["hala_obchod"] if pk == "obchod" else F["hala_vyb"], ec="#222", lw=0.6))
                txt = "obchod" if pk == "obchod" else o["funkcia_1np"]
                if pk == "vyb" and "(1. NP)" in txt and o["kod"] not in ("VH", "MH"):
                    casti = [c.strip() for c in txt.split(",")]
                    txt = next((c for c in casti if f"({i + 1}. NP)" in c), txt)
                rr = zalom(txt, int(w / 1.25))[:max(2, int(hh / 3.0))]
                ram.text(x + w / 2, y + hh / 2, "\n".join(rr), fontsize=5.4, ha="center", va="center", linespacing=1.15)
            else:
                byty = K["typy_podlazi"][pk]["byty"]
                bw = w / len(byty)
                for j, b in enumerate(byty):
                    ram.add_patch(Rectangle((x + j * bw, y), bw, hh, fc=FB[b["typ"]], ec="#222", lw=0.5))
                    ram.text(x + j * bw + bw / 2, y + hh / 2, f"{b['typ'].split('-')[0]}{'*' if b['typ'] == '2i-bb' else ''}\n{sk(b['plocha_m2'])}",
                             fontsize=5.8 if len(byty) < 5 else 5.0, ha="center", va="center", linespacing=1.15)
            ram.text(x - 1.2, y + hh / 2, f"{i + 1}.", fontsize=5.6, ha="right", va="center", color="#555")
        x += w + 4
    ram.add_line(Line2D([8, 412], [y_zem, y_zem], color="#222", lw=1.0))
    # legenda
    lx, ly = 12, 50
    ram.text(lx, ly, "Typy bytov:", fontsize=7, fontweight="bold", va="center")
    xx = lx + 24
    for t in ("2i-s", "2i", "2i-bb", "3i-m", "3i", "4i"):
        ram.add_patch(Rectangle((xx, ly - 1.8), 6, 3.6, fc=FB[t], ec="#222", lw=0.5))
        tb = K["typy_bytov"][t]
        ram.text(xx + 7.5, ly, f"{NAZOV_TYPU[t]}{'*' if t == '2i-bb' else ''} – {tb['osoby']} os.", fontsize=6.2, va="center")
        xx += 40
    ram.text(lx, ly - 6, f"Spolu {vk['bytov']} bytov: " + ", ".join(f"{NAZOV_TYPU[t]} {c}" for t, c in vk["byty_podla_typu"].items() if c) +
             f"; kapacita {vk['kapacita_osob']} osôb (najviac {vk['kapacita_osob_max']}).", fontsize=6.6, va="center")
    ram.text(lx, ly - 11, "* bezbariérový byt. Limity: byt najviac 80 m², priemer v dome najviac 60 m², oboje vrátane balkóna "
             "(zákon č. 443/2010 Z. z., § 22 ods. 1 a § 11 ods. 1 písm. b)); v štúdii balkón 4,0 m² (odhad).", fontsize=6.0, va="center", color="#444")
    ram.text(lx, ly - 15.5, "Výťah: bytový dom s viac ako štyrmi nadzemnými podlažiami (vyhláška č. 532/2002 Z. z., § 33 ods. 2). "
             "Univerzálne navrhnuté byty: 15 % v budove s výťahom (zákon č. 443/2010 Z. z., § 11 ods. 1 písm. d)).", fontsize=6.0, va="center", color="#444")
    uloz(fig, meno)


# ------------------------------------------------------------------ rezy
def rezy(kod="C"):
    vk = K["varianty"][kod]
    fig, ram = list_a3(f"Rezy A–A' a B–B' – variant {kod}", "3", "M 1 : 500", kod)
    slnko = K["slnko"]
    alfa = math.radians(slnko["vyska_slnka_poludnie_rovnodennost_stupne"])

    def rez(ax, smer, poloha, od, do, nadpis, popis_osi, tiene):
        ax.plot([od, do], [0, 0], color="#222", lw=1.0)
        ax.add_patch(Rectangle((od, -3), do - od, 3, fc="#efe9dd", ec="none", hatch="////", alpha=0.6))
        prierezy = []
        for o in vk["objekty"]:
            r = o["obd"]
            if smer == "u" and r[2] <= poloha <= r[3]:
                a, b = r[0], r[1]
            elif smer == "v" and r[0] <= poloha <= r[1]:
                a, b = r[2], r[3]
            else:
                continue
            prierezy.append((a, b, o))
            ax.add_patch(Rectangle((a, 0), b - a, o["vyska_m"], fc=farba_objektu(o), ec="#111", lw=1.0, zorder=5))
            if o["kod"] not in ("VH", "MH"):
                for i in range(1, o["np"]):
                    ax.plot([a, b], [i * KV, i * KV], color="#555", lw=0.35, zorder=6)
            ax.text((a + b) / 2, o["vyska_m"] + 1.2, f"{ {'DA': 'Dom A', 'DB': 'Dom B', 'VH': 'Veľká hala', 'MH': 'Malá hala'}.get(o['kod'], o['kod']) }"
                    f"\n{o['np']} NP · {sk(o['vyska_m'])} m", fontsize=6.2, ha="center", va="bottom", zorder=7, linespacing=1.2)
        prierezy.sort()
        for (a1, b1, o1), (a2, b2, o2) in zip(prierezy, prierezy[1:]):
            if a2 - b1 > 0.5:
                ax.annotate("", (b1, 1.6), (a2, 1.6), arrowprops=dict(arrowstyle="<->", color="#1a6b2a", lw=0.6, shrinkA=0, shrinkB=0), zorder=8)
                ax.text((b1 + a2) / 2, 2.4, f"{sk(a2 - b1)} m", fontsize=5.8, color="#1a6b2a", ha="center", va="bottom", zorder=8)
        if tiene:
            for a, b, o in prierezy:        # slnko na juhu: tieň smeruje na sever (+u)
                d = o["vyska_m"] / math.tan(alfa)
                if b + d > do:
                    continue
                ax.plot([b, b + d], [o["vyska_m"], 0], color="#e08a00", lw=0.7, ls=(0, (4, 2)), zorder=9)
                ax.text(b + d, -3.4, f"tieň {sk(d)} m", fontsize=5.2, color="#a36400", ha="center", va="top", zorder=9)
        # hranica areálu
        cut = LineString([(od, poloha), (do, poloha)]) if smer == "u" else LineString([(poloha, od), (poloha, do)])
        pr = cut.intersection(AREAL.exterior)
        for pt in getattr(pr, "geoms", [pr]):
            xx = pt.x if smer == "u" else pt.y
            ax.plot([xx, xx], [-3, 24], color=F["hranica"], lw=0.8, ls=(0, (6, 3)), zorder=4)
            ax.text(xx, 24.6, "hranica areálu\n(orientačná)" if ORIENTACNA else "hranica areálu", fontsize=5.2, color=F["hranica"], ha="center", va="bottom")
        ax.text(od, 30, nadpis, fontsize=10, fontweight="bold", va="bottom")
        ax.text(od, 27.2, popis_osi, fontsize=6.4, color="#444", va="bottom")
        for i in range(0, 25, 5):
            ax.plot([od - 1.5, od], [i, i], color="#222", lw=0.5); ax.text(od - 2.2, i, f"{i}", fontsize=5.4, ha="right", va="center")
        ax.text(od - 2.2, 26.5, "m", fontsize=5.4, ha="right", va="center")

    ax1 = os_mm(fig, 14, 168, 320, 80, (-36, 124), (-6, 34))
    rez(ax1, "u", 16, -30, 122, "Rez A–A' (pozdĺžny, v = 16 m)", "juh  →  sever · Dom A – dvor – veľká hala – dvor – Dom B – obslužná cesta – N1", True)
    ax2 = os_mm(fig, 14, 62, 320, 80, (-36, 124), (-6, 34))
    rez(ax2, "v", 42, -22, 88, "Rez B–B' (priečny, u = 42 m)", "západ (Levočská ulica)  →  východ · veľká hala – malá hala – záhrada materskej školy – parkovisko a cesta – N4", False)
    ax2.text(-16, 0.8, "Levočská\nulica", fontsize=5.6, ha="center", va="bottom", color="#444")
    mierka_graficka(ax2, 66, 27)
    y = 250
    lx = 340
    ram.text(lx, y, "Čo rezy ukazujú", fontsize=9, fontweight="bold", va="center"); y -= 6
    body = [
        f"Konštrukčná výška bytového podlažia {sk(KV)} m – odhad; výšky existujúcich podlaží nie sú známe.",
        f"Výška hál {sk(V['modul']['vyska_haly_m']['hodnota'])} m – odhad; v podkladoch nie je.",
        "Terén je kreslený ako rovina – výškopis nie je k dispozícii.",
        f"Oranžová čiara: dĺžka tieňa na poludnie v deň rovnodennosti (výška Slnka {sk(slnko['vyska_slnka_poludnie_rovnodennost_stupne'])}°, "
        f"tieň = {sk(slnko['dlzka_tiena_nasobok_vysky'], 2)} × výška; výpočet). Je to orientačná pomôcka.",
        "Zelené kóty: odstupy medzi objektmi v rovine rezu.",
        "Až v projekte sa overí: preslnenie bytov (STN 73 4301 – najmenej 1,5 h v dňoch 21. 3. – 22. 9., znenie neoverené), "
        "denné osvetlenie (STN 73 0580), odstupy podľa požiarnej bezpečnosti, hluk z Levočskej ulice, zakladanie a statika "
        "existujúceho skeletu.",
        "Byty v severnom trakte domov A, B a N1 majú okná len na sever – na ich preslnenie upozorňuje už PDF s. 10; "
        "v projekte treba dispozíciu overiť alebo upraviť (napr. byty cez celú hĺbku domu).",
    ]
    for b in body:
        rr = zalom(b, 50)
        ram.text(lx - 2.5, y, "•", fontsize=6.4, va="center")
        for r in rr:
            ram.text(lx, y, r, fontsize=6.2, va="center", color="#333"); y -= 3.9
        y -= 1.6
    uloz(fig, "03-rezy-" + kod)


# ------------------------------------------------------------------ axonometria
def axo_p(u, v, z=0.0):
    c, s = math.cos(math.radians(30)), math.sin(math.radians(30))
    return ((v - u) * c * -1, (u + v) * s + z) if False else ((u - v) * c * -1 + 0, (u + v) * s + z)


def axonometria_os(ax, kod, popisy=True, fs=6.2):
    var, vk = V["varianty"][kod], K["varianty"][kod]
    # pohľad od juhozápadu (od Levočskej ulice): východ je vpravo hore, sever vľavo hore
    P = lambda u, v, z=0.0: ((v - u) * math.cos(math.radians(30)), (u + v) * math.sin(math.radians(30)) + z)
    okno = box(-34, -21, 121, 84)
    ax.add_patch(MP([P(*p) for p in AREAL.exterior.coords], closed=True, fc=F["zelen"], ec=F["hranica"], lw=0.8,
                    ls=(0, (6, 3)) if ORIENTACNA else "-", zorder=1))
    for g in (LineString(G["levocska_os_uv"]).buffer(3.5).intersection(okno), LineString(G["obsluzna_os_uv"]).buffer(2.5).intersection(okno)):
        for part in getattr(g, "geoms", [g]):
            ax.add_patch(MP([P(*p) for p in part.exterior.coords], closed=True, fc="#dcdcdc", ec="none", zorder=0))

    def plocha(o, fc, ec="none", z=2):
        g = box(o[0], o[2], o[1], o[3]).intersection(AREAL)
        if not g.is_empty:
            ax.add_patch(MP([P(*p) for p in g.exterior.coords], closed=True, fc=fc, ec=ec, lw=0.3, zorder=z))
    for d in var.get("dvory", []):
        plocha(d["obd"], F["dvor"])
    for z in var.get("ms_zahrada", []):
        plocha(z, F["msz"])
    for i in var.get("ihriska", []):
        plocha(i["obd"], F["ihr"])
    for k in var.get("komunikacie", []) + var.get("komunikacie_dalsie", []):
        plocha(k, F["kom"])
    for p in var.get("parkoviska", []):
        plocha(p["obd"], F["park"], "#aaa")
    # hmoty – od najvzdialenejších (najväčšie u + v)
    for o in sorted(vk["objekty"], key=lambda o: -(o["obd"][0] + o["obd"][2])):
        u0, u1, v0, v1 = o["obd"]; h = o["vyska_m"]
        nove = o["stav"] == "novostavba"
        top, juh, zap = ("#ffffff", "#e9e9e9", "#d2d2d2") if nove else ("#f4efe6", "#e2dccf", "#cbc3b2")
        zo = 10 + (300 - (u0 + v0)) / 10
        ax.add_patch(MP([P(u0, v0), P(u0, v1), P(u0, v1, h), P(u0, v0, h)], closed=True, fc=juh, ec="#222", lw=0.6, zorder=zo))      # južná stena
        ax.add_patch(MP([P(u0, v0), P(u1, v0), P(u1, v0, h), P(u0, v0, h)], closed=True, fc=zap, ec="#222", lw=0.6, zorder=zo))      # západná stena
        ax.add_patch(MP([P(u0, v0, h), P(u1, v0, h), P(u1, v1, h), P(u0, v1, h)], closed=True, fc=top, ec="#222", lw=0.6, zorder=zo))
        if o["kod"] not in ("VH", "MH"):
            for i in range(1, o["np"]):
                z = i * KV
                ax.plot(*zip(P(u0, v0, z), P(u0, v1, z)), color="#888", lw=0.25, zorder=zo + 0.01)
                ax.plot(*zip(P(u0, v0, z), P(u1, v0, z)), color="#888", lw=0.25, zorder=zo + 0.01)
        if popisy:
            cx, cy = P((u0 + u1) / 2, (v0 + v1) / 2, h)
            t = {"DA": "A", "DB": "B", "VH": "veľká hala", "MH": "malá hala"}.get(o["kod"], o["kod"])
            ax.text(cx, cy, t if o["kod"] in ("VH", "MH") else f"{t}\n{o['np']} NP", fontsize=fs, ha="center", va="center", zorder=200,
                    fontweight="bold", linespacing=1.1)
    for r in var.get("rezerva", []):
        u0, u1, v0, v1 = r["obd"]
        ax.add_patch(MP([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], closed=True, fc="none", ec="#222", lw=0.6, ls=(0, (3, 2)), zorder=5))
        if popisy:
            ax.text(*P((u0 + u1) / 2, (v0 + v1) / 2), f"{r['kod']}\nrezerva", fontsize=fs - 1, ha="center", va="center", zorder=6)
    if popisy:
        ax.text(*P(30, -22), "Levočská ulica", fontsize=fs, color="#555", rotation=-30, ha="center", va="center", style="italic")
    return P


def axonometria():
    fig, ram = list_a3("Axonometria – variant C (odporúčaný)", "4", "bez mierky (axonometria)", "C")
    ax = os_mm(fig, 10, 44, 400, 226, (-124, 108), (-27, 104.1))
    P = axonometria_os(ax, "C")
    ram.text(12, 282, "Axonometria – variant C: pohľad od juhozápadu (od Levočskej ulice)", fontsize=12, fontweight="bold", va="center")
    ram.text(12, 275.5, "Biele hmoty = novostavby; tónované = existujúce budovy (rekonštrukcia, prestavba hál na vybavenosť). "
             "Výšky: 3,1 m na podlažie a 6,0 m haly (odhad).", fontsize=7, color="#444", va="center")
    uloz(fig, "04-axonometria-C")
    fig, ram = list_a3("Axonometria – varianty A a B (zjednodušene)", "4.a", "bez mierky (axonometria)")
    for i, kod in enumerate("AB"):
        ax = os_mm(fig, 10 + i * 202, 58, 198, 196, (-124, 108), (-56, 173.6))
        axonometria_os(ax, kod, fs=5.6)
        vk = K["varianty"][kod]
        ram.text(14 + i * 202, 270, f"Variant {kod}", fontsize=12, fontweight="bold", va="center")
        ram.text(14 + i * 202, 264, f"{vk['bytov']} bytov · {vk['kapacita_osob']} osôb · najviac {vk['max_np']} NP · zastavanosť "
                 f"{sk(vk['zastavanost_pct'])} %", fontsize=7.4, va="center", color="#333")
    uloz(fig, "04a-axonometria-A-B")


# ------------------------------------------------------------------ typické byty
def plan_bytu(ax, x0, y0, typ):
    """Schéma bytu: fasáda hore, chodba domu dole. Jednotky: metre."""
    m = K["miestnosti"][typ]
    Th = K["miestnosti"]["hlbka_traktu_m"]
    plocha = sum(a for _, a in m["fasada"] + m["vnutro"])
    W = plocha / Th

    def miestnost(x, y, w, h, nazov, a, fc="#ffffff"):
        ax.add_patch(Rectangle((x, y), w, h, fc=fc, ec="#222", lw=0.7, zorder=3))
        if w < 1.3:
            ax.text(x + w / 2, y + h / 2, f"{nazov} · {sk(a)} m²", fontsize=4.3, ha="center", va="center", zorder=4, rotation=90)
            return
        rr = zalom(nazov, max(8, int(w * 4.6)))
        fs = 5.6 if w > 2.4 and h > 1.5 else 4.6
        ax.text(x + w / 2, y + h / 2, "\n".join(rr) + f"\n{sk(a)} m²", fontsize=fs, ha="center", va="center", zorder=4, linespacing=1.15)

    (nL, aL), ostatne = m["fasada"][0], m["fasada"][1:]
    wL = aL / Th
    miestnost(x0, y0, wL, Th, nL, aL, "#fff8e8")
    vstup_x = None
    if m["schema"] == "dvojzonova":
        Wr = W - wL
        Sr = sum(a for _, a in ostatne)
        dr = Sr / Wr
        x = x0 + wL
        for n_, a in ostatne:
            w = a / dr
            miestnost(x, y0 + Th - dr, w, dr, n_, a, "#eef5fb"); x += w
        x = x0 + wL
        for i, (n_, a) in enumerate(m["vnutro"]):
            w = a / (Th - dr)
            miestnost(x, y0, w, Th - dr, n_, a, "#f1f1f1")
            if i == 0:
                vstup_x = x + w / 2
            x += w
        okna = [(x0 + 0.5, x0 + wL - 0.5)]
        x = x0 + wL
        for n_, a in ostatne:
            w = a / dr; okna.append((x + 0.5, x + w - 0.5)); x += w
    else:   # stredový pás
        Ss = sum(a for _, a in m["vnutro"])
        ws = Ss / Th
        y = y0
        for i, (n_, a) in enumerate(m["vnutro"]):
            h = a / ws
            miestnost(x0 + wL, y, ws, h, n_, a, "#f1f1f1"); y += h
        vstup_x = x0 + wL + ws / 2
        (n2, a2) = ostatne[0]
        miestnost(x0 + wL + ws, y0, W - wL - ws, Th, n2, a2, "#eef5fb")
        okna = [(x0 + 0.5, x0 + wL - 0.5), (x0 + wL + ws + 0.5, x0 + W - 0.5)]
    # obvod, fasáda, okná, vstup
    ax.add_patch(Rectangle((x0, y0), W, Th, fc="none", ec="#111", lw=1.6, zorder=5))
    for a, b in okna:
        ax.plot([a, b], [y0 + Th, y0 + Th], color="#3b8fd1", lw=2.6, zorder=6, solid_capstyle="butt")
    ax.plot([vstup_x - 0.45, vstup_x + 0.45], [y0, y0], color="white", lw=2.4, zorder=6, solid_capstyle="butt")
    ax.plot([vstup_x - 0.45, vstup_x + 0.45], [y0, y0], color="#c0392b", lw=1.0, zorder=7)
    ax.annotate("", (vstup_x, y0 + 0.25), (vstup_x, y0 - 0.9), arrowprops=dict(arrowstyle="-|>", color="#c0392b", lw=0.8), zorder=7)
    # raster skeletu 6,0 m (odhad)
    r = V["modul"]["raster_skeletu_m"]["hodnota"][0]
    k = 0
    while k * r <= W + 0.01:
        ax.plot([x0 + k * r, x0 + k * r], [y0 - 0.6, y0 + Th + 0.9], color="#888", lw=0.4, ls=(0, (6, 2, 1, 2)), zorder=1)
        ax.add_patch(Rectangle((x0 + k * r - 0.2, y0 + Th - 0.2), 0.4, 0.4, fc="#333", ec="none", zorder=8))
        k += 1
    # kóty a názov
    ax.annotate("", (x0, y0 + Th + 1.3), (x0 + W, y0 + Th + 1.3), arrowprops=dict(arrowstyle="<->", color="#333", lw=0.5, shrinkA=0, shrinkB=0))
    ax.text(x0 + W / 2, y0 + Th + 1.42, f"{sk(W, 2)} m", fontsize=5.6, ha="center", va="bottom")
    ax.annotate("", (x0 - 0.7, y0), (x0 - 0.7, y0 + Th), arrowprops=dict(arrowstyle="<->", color="#333", lw=0.5, shrinkA=0, shrinkB=0))
    ax.text(x0 - 0.95, y0 + Th / 2, f"{sk(Th)} m", fontsize=5.6, ha="right", va="center", rotation=90)
    tb = K["typy_bytov"][typ]
    ax.text(x0, y0 + Th + 3.0, f"{tb['nazov']} byt – {sk(plocha)} m²", fontsize=8.6, fontweight="bold", va="bottom")
    ax.text(x0, y0 + Th + 2.3, f"{tb['osoby']} osoby (najviac {tb['osoby_max']}) · s balkónom {sk(plocha + K['limity_zakon']['balkon_m2'])} m² · "
            f"zdroj plôch: {'PDF s. 9' if typ == '3i' else 'odhad štúdie'}", fontsize=5.6, va="bottom", color="#444")
    ax.text(x0 + W / 2, y0 + Th + 0.45, "fasáda (okná, balkón)", fontsize=4.8, ha="center", va="bottom", color="#2b6ea3")
    ax.text(x0 + W / 2 + 2.2, y0 - 0.35, "spoločná chodba domu", fontsize=4.8, ha="center", va="top", color="#a33")
    return W


def typicke_byty():
    fig, ram = list_a3("Typické pôdorysy bytov v module skeletu", "5", "M 1 : 100 (byty), 1 : 250 (podlažia)")
    ax = os_mm(fig, 8, 44, 404, 240, (0, 40.4), (0, 24.0))       # 1 m = 10 mm → 1 : 100
    x = 1.6
    for typ in ("2i", "3i", "4i"):
        x += plan_bytu(ax, x, 14.4, typ) + 1.6
    x = 1.6
    for typ in ("2i-s", "2i-bb"):
        x += plan_bytu(ax, x, 3.6, typ) + 2.0
    # schémy podlaží 1 : 250 (1 m = 4 mm = 0,4 jednotky osi)
    s = 0.4
    Th = K["miestnosti"]["hlbka_traktu_m"]
    D, S = V["modul"]["dom_A_podorys_m"]["hodnota"]
    bx = x + 0.6
    for idx, pk in enumerate(("Q", "R")):
        by = 7.0 - idx * 6.3
        ax.add_patch(Rectangle((bx, by), D * s, S * s, fc="#f4f4f4", ec="#111", lw=1.2, zorder=3))
        byty = K["typy_podlazi"][pk]["byty"]
        # južný trakt = posledné byty (súčet 123,0 m²), severný trakt = prvé dva (120,2 m²)
        sev = byty[:2]; juz = byty[2:]
        for trakt, y_t in ((sev, by + (S - Th - 0.4) * s), (juz, by + 0.4 * s)):
            sp = sum(b["plocha_m2"] for b in trakt)
            xx = bx + 0.4 * s
            for b in trakt:
                w = (D - 0.8) * s * b["plocha_m2"] / sp
                ax.add_patch(Rectangle((xx, y_t), w, Th * s, fc=FB[b["typ"]], ec="#222", lw=0.5, zorder=4))
                ax.text(xx + w / 2, y_t + Th * s / 2, f"{b['typ'].split('-')[0]}\n{sk(b['plocha_m2'])}", fontsize=5.2, ha="center", va="center", zorder=5,
                        linespacing=1.1)
                xx += w
        ax.text(bx + D * s * 0.375, by + S * s / 2, "chodba · schodisko · výťah", fontsize=4.8, ha="center", va="center", zorder=5, color="#555")
        for kx in range(5):
            for ky in range(3):
                ax.add_patch(Rectangle((bx + (0.4 + kx * 6.0) * s - 0.06, by + (0.55 + ky * 6.0) * s - 0.06), 0.12, 0.12, fc="#333", ec="none", zorder=6))
        ax.text(bx, by + S * s + 0.25, f"Podlažie typu {pk}: {K['typy_podlazi'][pk]['pocet_bytov']} byty{'' if pk == 'Q' else 'ov'}, "
                f"{sk(K['typy_podlazi'][pk]['plocha_bytov_m2'])} m², priemer s balkónom {sk(K['typy_podlazi'][pk]['priemer_zakon_m2'])} m²",
                fontsize=5.8, va="bottom", fontweight="bold")
    ram.text(12, 46.5, "Schémy, nie dispozičné riešenie. Raster skeletu 6,0 × 6,0 m a hĺbka traktu 5,3 m sú odhad (z rozmerov 24,80 × 13,10 m, PDF s. 9) – overiť zameraním; "
             "poloha bytu voči rastru je ilustračná.", fontsize=6.2, va="center", color="#444")
    ram.text(12, 42.4, "Obytná miestnosť najmenej 8 m² (STN 73 4301, znenie neoverené). Preslnenie, denné osvetlenie, vetranie, akustiku a bezbariérové parametre "
             "(vyhláška č. 532/2002 Z. z., § 56 – 61) overí projekt. Schémy podlaží 1 : 250: pôdorys domu 24,80 × 13,10 m (PDF s. 9).", fontsize=6.2, va="center", color="#444")
    uloz(fig, "05-typicke-byty")


# ------------------------------------------------------------------ etapy
def etapy(kod="C"):
    var, vk = V["varianty"][kod], K["varianty"][kod]
    fig, ram = list_a3("Schéma etáp – variant C", "6", "M 1 : 1000", kod)
    ram.text(12, 284, "Etapy výstavby bez sťahovania mimo areál – stav na konci každej etapy", fontsize=12, fontweight="bold", va="center")
    kody = {o["kod"]: o for o in vk["objekty"]}
    hotove = set()
    poz = [(10, 160), (168, 160), (10, 44), (168, 44)]
    for e, (px, py) in zip(vk["etapy"], poz):
        ax = os_mm(fig, px, py, 154, 100, (-32, 122), (-88, 12))
        vv = dict(var)
        if e["kod"] < 3:
            vv = {k: (v if k not in ("ihriska", "parkoviska", "ms_zahrada", "dvory", "komunikacie") else []) for k, v in var.items()}
            vv["komunikacie"] = var["komunikacie"]
            if e["kod"] >= 1:
                vv["dvory"] = var.get("dvory", []); vv["ms_zahrada"] = var.get("ms_zahrada", [])
                vv["ihriska"] = var["ihriska"][:1]
                vv["parkoviska"] = var["parkoviska"][:2]
        podklad(ax, vv, kod, lw_h=0.8, popisy=False, zjednodusene=True)
        v_etape = set(e["objekty"])
        for o in vk["objekty"]:
            k = o["kod"]
            if k in hotove or k in v_etape:
                fc = "#2e7d32" if k in v_etape else "#9ccc9f"
                if k in ("VH", "MH") and e["kod"] == 0:
                    pts = obd_xy(V["existujuce"][k]["obd"]) if k == "VH" else obd_xy(o["obd"])
                    ax.add_patch(MP(obd_xy(V["existujuce"]["VH"]["obd"]), closed=True, fc=fc, ec="#111", lw=0.8, zorder=10))
                else:
                    ax.add_patch(MP(obd_xy(o["obd"]), closed=True, fc=fc, ec="#111", lw=0.8, zorder=10))
            else:
                if e["kod"] == 0 and k in ("DA", "DB", "MH"):
                    r = V["existujuce"][k]["obd"]
                    ax.add_patch(MP(obd_xy(r), closed=True, fc="#dddddd", ec="#555", lw=0.6, zorder=9))
                else:
                    ax.add_patch(MP(obd_xy(o["obd"]), closed=True, fc="none", ec="#777", lw=0.6, ls=(0, (2, 2)), zorder=9))
            cu, cv = (o["obd"][0] + o["obd"][1]) / 2, (o["obd"][2] + o["obd"][3]) / 2
            ax.text(cu, -cv, {"DA": "A", "DB": "B"}.get(k, k), fontsize=5.4, ha="center", va="center", zorder=12,
                    color="white" if k in v_etape else "#222", fontweight="bold")
        hotove |= v_etape
        zona = var["moduly_zony"]["etapa_0_1_2"] if e["kod"] < 3 else var["moduly_zony"]["etapa_3"]
        if e["modulov_potrebnych"] or e["kod"] == 3:
            for z in zona:
                pocet = e["modulov_potrebnych"] if e["kod"] < 3 else vk["etapy"][2]["modulov_potrebnych"]
                ax.add_patch(MP(obd_xy(z), closed=True, fc="#e7d4ee" if e["kod"] < 3 else "none", ec=F["moduly"], lw=0.9,
                                ls="-" if e["kod"] < 3 else (0, (2, 2)), zorder=13, alpha=0.9))
                ax.text((z[0] + z[1]) / 2, -(z[2] + z[3]) / 2, (f"moduly\n{pocet} ks" if e["kod"] < 3 else f"moduly do\nnasťahovania\n({pocet} ks),\npotom ihrisko"),
                        fontsize=5.2, ha="center", va="center", color=F["moduly"], zorder=14, rotation=90, fontweight="bold")
        ram.text(px + 2, py + 108, f"{e['nazov']}", fontsize=8.6, fontweight="bold", va="center")
        ram.text(px + 2, py + 103.4, f"mesiac {e['od_mes']} – {e['do_mes']} · trvalé byty spolu {e['bytov_hotovych']} · v trvalých bytoch "
                 f"{e['osob_v_trvalych_bytoch'] if e['osob_v_trvalych_bytoch'] <= K['ciel']['osoby'] else K['ciel']['osoby']} osôb · v moduloch {e['osob_v_moduloch']} osôb",
                 fontsize=6.2, va="center", color="#333")
        if e["kod"] == 0:
            sever(ax, 106, 4, 6)
            mierka_graficka(ax, -28, -86, krok=20, n=3)
    lx, y = 328, 262
    ram.text(lx, y, "Legenda", fontsize=9, fontweight="bold", va="center"); y -= 7
    for t, fc, ec, ls in (("dokončené v tejto etape", "#2e7d32", "#111", "-"), ("dokončené skôr", "#9ccc9f", "#111", "-"),
                          ("existujúca budova pred úpravou", "#dddddd", "#555", "-"), ("budúca etapa", "none", "#777", (0, (2, 2))),
                          ("dočasné moduly (2 úrovne)", "#e7d4ee", F["moduly"], "-")):
        ram.add_patch(Rectangle((lx, y - 1.8), 7, 3.6, fc=fc, ec=ec, lw=0.7, ls=ls)); ram.text(lx + 9.5, y, t, fontsize=6.6, va="center"); y -= 5.6
    y -= 4
    ram.text(lx, y, "Postup", fontsize=9, fontweight="bold", va="center"); y -= 6
    for e in vk["etapy"]:
        for i, r in enumerate(zalom(f"{e['nazov']}: {e['popis']}.", 54)):
            ram.text(lx, y, r, fontsize=5.9, va="center", color="#222", fontweight="bold" if i == 0 else "normal"); y -= 3.7
        y -= 2.2
    for r in zalom("Časy sú odhad v mesiacoch od rozhodnutia o kúpe; vychádzajú z PDF s. 13 (stavba domov 18 mesiacov, sanácia hál do 10 mesiacov). "
                   "Počet a typ modulov určí dodávka štátu; zostavu, odstupy a požiarnu bezpečnosť overí projekt. "
                   f"Kapacita po dokončení: {vk['kapacita_osob']} osôb v {vk['bytov']} bytoch.", 56):
        ram.text(lx, y, r, fontsize=5.8, va="center", color="#555"); y -= 3.6
    uloz(fig, "06-etapy-C")


# ------------------------------------------------------------------ tabuľka bilancií
def bilancie():
    fig, ram = list_a3("Tabuľka bilancií – varianty A, B, C", "7", "–")
    ram.text(12, 283, "Bilancie variantov", fontsize=13, fontweight="bold", va="center")
    ram.text(12, 276.5, f"Výmera areálu {sk(K['areal']['vymera_m2'], 0)} m² (PDF s. 4); regulatívy podľa potvrdenia MsÚ z 9. 1. 2026. Všetky hodnoty sú výstup skriptu vypocet/kapacita.py; "
             "náklady sú odhad bez DPH, bez kúpnej ceny areálu a bez dočasných modulov.", fontsize=7, va="center", color="#444")
    va = K["varianty"]

    def n(v, kluc):
        return v["naklady_odhad"]["polozky_eur"].get(kluc, 0)
    R = [
        ("PROGRAM", None),
        ("Počet bytov", lambda v: f"{v['bytov']}"),
        ("  z toho 2-izbové / 3-izbové / 4-izbové", lambda v: " / ".join(str(v["byty_podla_izieb"][k]) for k in ("2i", "3i", "4i"))),
        ("  bezbariérové byty (prízemie)", lambda v: f"{v['byty_bezbarierove']}"),
        ("Kapacita – osoby (bežné / najvyššie obsadenie)", lambda v: f"{v['kapacita_osob']} / {v['kapacita_osob_max']}"),
        (f"Rozdiel oproti cieľu {K['ciel']['osoby']} osôb", lambda v: f"{v['kapacita_osob'] - K['ciel']['osoby']:+d}"),
        ("Priemerná podlahová plocha bytu s balkónom (limit 60 m²)", lambda v: f"{sk(v['priemer_zakon_m2'])} m²"),
        ("Občianska vybavenosť – podlažná plocha", lambda v: f"{sk(v['vybavenost_hpp_m2'], 0)} m²"),
        ("Obchod v halách", lambda v: f"{sk(v['obchod_m2'], 0)} m²" if v["obchod_m2"] else "–"),
        ("PLOCHY", None),
        ("Podlažná plocha spolu", lambda v: f"{sk(v['hpp_m2']['spolu'], 0)} m²"),
        ("Zastavaná plocha · zastavanosť (limit 50 %)", lambda v: f"{sk(v['zastavana_m2'], 0)} m² · {sk(v['zastavanost_pct'])} %"),
        ("Zeleň (limit najmenej 20 %)", lambda v: f"{sk(v['zelen_m2'], 0)} m² · {sk(v['zelen_pct'])} %"),
        ("Spevnené plochy", lambda v: f"{sk(v['spevnene_m2'], 0)} m²"),
        ("Ihriská a pobytové plochy · na dieťa", lambda v: f"{sk(v['ihriska_m2'], 0)} m² · {sk(v['ihriska_na_dieta_m2'])} m²"),
        ("Záhrada materskej školy", lambda v: f"{sk(v['ms_zahrada_m2'], 0)} m²" if v["ms_zahrada_m2"] else "–"),
        ("Najviac podlaží (limit 8)", lambda v: f"{v['max_np']} NP"),
        ("Hustota", lambda v: f"{v['hustota_osob_na_ha']} osôb/ha"),
        ("PARKOVANIE", None),
        ("Navrhnuté miesta · na byt", lambda v: f"{v['parkovanie']['miest_navrh']} · {sk(v['parkovanie']['miest_na_byt'], 2)}"),
        ("Potreba podľa regulatívu mesta (2 na byt; A aj obchod – odhad)", lambda v: f"{v['parkovanie']['potreba_spolu']}"),
        ("Chýba do regulatívu", lambda v: f"{v['parkovanie']['chyba_miest']}"),
        ("NÁKLADY – ODHAD, BEZ DPH", None),
        ("Rekonštrukcia existujúcich podlaží (600 €/m²)", lambda v: f"{sk(n(v, 'Rekonštrukcia existujúcich podlaží domov A a B'), 0)} €"),
        ("Nadstavba (1 200 €/m²) a statika nadstavby", lambda v: (f"{sk(n(v, 'Nadstavba domov A a B') + n(v, 'Statika nadstavby na 8 NP'), 0)} €"
                                                                  if n(v, "Nadstavba domov A a B") else "–")),
        ("Novostavby bytových domov (1 200 €/m²)", lambda v: f"{sk(n(v, 'Novostavby bytových domov'), 0)} €"),
        ("Haly (sanácia / prestavba na vybavenosť)", lambda v: (f"{sk(n(v, 'Prestavba hál na vybavenosť') + n(v, 'Sanácia hál pre obchod'), 0)} €"
                                                               if n(v, "Prestavba hál na vybavenosť") + n(v, "Sanácia hál pre obchod") else "–")),
        ("Búranie (vedľajšie objekty, haly)", lambda v: f"{sk(n(v, 'Búranie vedľajších objektov') + n(v, 'Búranie hál'), 0)} €"),
        ("Areálové úpravy, siete a prípojky", lambda v: f"{sk(n(v, 'Areálové úpravy, siete a prípojky'), 0)} €"),
        ("Projekt, dozor, riadenie a rezerva", lambda v: f"{sk(v['naklady_odhad']['vedlajsie_a_rezerva_eur'], 0)} €"),
        ("Spolu (dolný odhad)", lambda v: f"{sk(v['naklady_odhad']['spolu_eur'], 0)} €"),
        ("Spolu (horný odhad +30 %)", lambda v: f"{sk(v['naklady_odhad']['spolu_horny_odhad_eur'], 0)} €"),
        ("Na byt (dolný – horný odhad)", lambda v: f"{sk(v['naklady_odhad']['na_byt_eur'], 0)} – {sk(v['naklady_odhad']['na_byt_horny_eur'], 0)} €"),
        ("ČAS", None),
        ("Prvé trvalé byty (mesiac od rozhodnutia)", lambda v: f"{v['cas']['byty_od_mes']}."),
        ("Dočasné bývanie v areáli", lambda v: "áno – moduly" if v["docasne_moduly_v_areali"] else "nie – mimo areálu"),
    ]
    x_n, x_c = 12, [226, 300, 374]
    y = 268
    ram.add_patch(Rectangle((10, y - 3.2), 400, 7.4, fc="#222", ec="none"))
    ram.text(x_n, y + 0.5, "Ukazovateľ", fontsize=7.6, color="white", fontweight="bold", va="center")
    for kod, xc in zip("ABC", x_c):
        ram.text(xc, y + 0.5, f"Variant {kod}" + (" (odporúčaný)" if kod == "C" else ""), fontsize=7.6, color="white", fontweight="bold", va="center", ha="center")
    y -= 7.2
    krok = 5.45
    for i, (nazov, fn) in enumerate(R):
        if fn is None:
            ram.add_patch(Rectangle((10, y - 2.6), 400, 5.2, fc="#e6e6e6", ec="none"))
            ram.text(x_n, y, nazov, fontsize=6.6, fontweight="bold", va="center")
        else:
            if i % 2 == 0:
                ram.add_patch(Rectangle((10, y - 2.7), 400, 5.4, fc="#f7f7f7", ec="none"))
            ram.text(x_n, y, nazov, fontsize=6.8, va="center")
            for kod, xc in zip("ABC", x_c):
                tucne = nazov.startswith("Spolu") or nazov.startswith("Počet bytov") or nazov.startswith("Kapacita")
                ram.text(xc, y, fn(va[kod]), fontsize=6.8, va="center", ha="center", fontweight="bold" if tucne else "normal")
        y -= krok
    ram.add_patch(Rectangle((337, y + krok - 2.7), 73, 268 + 4.2 - (y + krok - 2.7), fc="none", ec="#1a6b2a", lw=1.2))
    for r in zalom("Zdroje jednotkových cien: 600 a 1 200 €/m² sú údaje vlastníka bez rozpočtu a ponúk (PDF s. 8, 12, 18) – len referencia; "
                   "statika 685 025 €, haly do 1 000 000 €, búranie do 25 000 €, areál a siete 472 580 € (PDF s. 12); novostavba 1 200 €/m² a búranie hál "
                   "150 €/m² sú odhad štúdie; vedľajšie náklady a rezerva 25,1 % stavebných nákladov podľa pomeru v PDF s. 12.", 205):
        y -= 0.2
        ram.text(12, y, r, fontsize=5.8, va="center", color="#555"); y -= 3.5
    uloz(fig, "07-bilancie")

def podklad_vizualizacie(kod="C"):
    """Čistá axonometria bez popisov a rozpisky – vstup pre ilustračnú vizualizáciu."""
    cesta = os.path.join(KOREN, "studia", "vizualizacia")
    os.makedirs(cesta, exist_ok=True)
    fig = plt.figure(figsize=(16, 9), dpi=150)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(-124, 108); ax.set_ylim(-27, 104.1); ax.set_aspect("equal"); ax.axis("off")
    axonometria_os(ax, kod, popisy=False)
    fig.savefig(os.path.join(cesta, f"podklad-axonometria-{kod}.png"), dpi=150, facecolor="white")
    plt.close(fig)
    print(f"   studia/vizualizacia/podklad-axonometria-{kod}.png")


def main():
    print("Výkresy:")
    situacia("C", "1", True)
    situacia("A", "1.a", False)
    situacia("B", "1.b", False)
    schema_podlazi("C", "2", "02-schema-podlazi-C")
    schema_podlazi("A", "2.a", "02a-schema-podlazi-A")
    schema_podlazi("B", "2.b", "02b-schema-podlazi-B")
    rezy("C")
    axonometria()
    typicke_byty()
    etapy("C")
    bilancie()
    podklad_vizualizacie("C")


if __name__ == "__main__":
    main()
