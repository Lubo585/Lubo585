#!/usr/bin/env python3
"""Mapa škôl a dostupnosti – studia/mapa-skoly.svg + .png

Vstupy: podklady/poloha/dostupnost.json (skripty/dostupnost.py), podklady/osm/mesto.json,
podklady/parcely-775.geojson. Podklad © prispievatelia OpenStreetMap (ODbL).
"""
import json
import math
import os
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.patches import Patch, Polygon as MplPolygon, FancyArrow

sys.path.insert(0, os.path.dirname(__file__))
from osm_util import TR

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
plt.rcParams["font.family"] = ["Inter", "DejaVu Sans"]
plt.rcParams["svg.fonttype"] = "none"

TYPY = {
    "ms": ("Materská škola", "#E69F00", "o"),
    "zs": ("Základná škola", "#0072B2", "s"),
    "spec": ("Špeciálna škola / špeciálne triedy", "#CC79A7", "D"),
    "ss": ("Stredná škola", "#009E73", "^"),
    "ine": ("Iné školské zariadenie", "#7A7A7A", "p"),
    "sluzba": ("Služby a úrady", "#333333", "h"),
}
IZO_FARBA = {"15": "#cfe3f1", "10": "#9ec5e0", "5": "#5d9fca"}


def xy(lon, lat):
    return TR.transform(lon, lat)


def main():
    D = json.load(open(os.path.join(KOREN, "podklady", "poloha", "dostupnost.json"), encoding="utf-8"))
    J = json.load(open(os.path.join(KOREN, "podklady", "osm", "mesto.json"), encoding="utf-8"))
    P = json.load(open(os.path.join(KOREN, "podklady", "parcely-775.geojson"), encoding="utf-8"))

    x0, y0 = xy(20.6735, 49.2853)
    x1, y1 = xy(20.7120, 49.3108)
    fig = plt.figure(figsize=(16.5, 11.7))        # A3 na šírku
    ax = fig.add_axes([0.02, 0.03, 0.62, 0.91])
    ax.set_xlim(x0, x1); ax.set_ylim(y0, y1); ax.set_aspect("equal")
    ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values():
        s.set_color("#888"); s.set_linewidth(0.8)
    ax.set_facecolor("#fbfaf7")

    # --- podklad OSM ---
    cesty = {"primary": (2.6, "#c9c2b4"), "primary_link": (1.8, "#c9c2b4"), "tertiary": (2.0, "#d6d0c4"),
             "tertiary_link": (1.4, "#d6d0c4"), "residential": (1.3, "#dedad0"), "unclassified": (1.3, "#dedad0"),
             "living_street": (1.2, "#dedad0"), "service": (0.7, "#e3dfd6"), "pedestrian": (1.0, "#e3dfd6"),
             "footway": (0.4, "#d8d2c6"), "path": (0.4, "#d8d2c6"), "cycleway": (0.4, "#d8d2c6"), "steps": (0.4, "#d8d2c6")}
    for e in J["elements"]:
        if e["type"] != "way" or "geometry" not in e:
            continue
        t = e.get("tags", {})
        pts = [xy(p["lon"], p["lat"]) for p in e["geometry"]]
        if t.get("landuse") in ("residential",) and len(pts) > 3:
            ax.add_patch(MplPolygon(pts, closed=True, fc="#f1eee7", ec="none", zorder=1))
        elif t.get("landuse") in ("forest", "meadow", "grass") or t.get("natural") == "wood" or t.get("leisure") == "park":
            if len(pts) > 3:
                ax.add_patch(MplPolygon(pts, closed=True, fc="#e7efdf", ec="none", zorder=1))
        elif t.get("waterway") in ("river", "stream"):
            ax.plot(*zip(*pts), color="#a9cbe3", lw=2.2 if t["waterway"] == "river" else 0.9, zorder=2, solid_capstyle="round")
        elif t.get("railway") == "rail":
            ax.plot(*zip(*pts), color="#9a9a9a", lw=1.0, ls=(0, (6, 3)), zorder=3)
        elif t.get("highway") in cesty:
            lw, c = cesty[t["highway"]]
            ax.plot(*zip(*pts), color=c, lw=lw, zorder=3, solid_capstyle="round")

    # --- izochróny ---
    for m in ("15", "10", "5"):
        pts = [xy(lo, la) for lo, la in D["izochrony"][m]["polygon_wgs84"]]
        ax.add_patch(MplPolygon(pts, closed=True, fc=IZO_FARBA[m], ec="#2f6f9f", lw=0.9, alpha=0.55, zorder=4))
        # popis na severnom okraji izochróny
        px, py = max(pts, key=lambda p: p[1])
        ax.text(px, py + 12, f"{m} min", fontsize=8, color="#1f4e73", ha="center", va="bottom", zorder=9,
                bbox=dict(fc="white", ec="none", alpha=0.7, pad=0.8))

    # --- trasy ---
    for c in D["ciele"]:
        if "trasa_wgs84" in c and c["typ"] != "sluzba":
            pts = [xy(lo, la) for lo, la in c["trasa_wgs84"]]
            ax.plot(*zip(*pts), color=TYPY[c["typ"]][1], lw=1.1, alpha=0.85, zorder=5, ls=(0, (3, 1.5)))

    # --- areál ---
    for f in P["features"]:
        ring = f["geometry"]["coordinates"][0]
        pts = [xy(lo, la) for lo, la in ring]
        ax.add_patch(MplPolygon(pts, closed=True, fc="#d7301f", ec="#7f0000", lw=1.4, alpha=0.9, zorder=8))
    sx, sy = xy(D["start"]["lon"], D["start"]["lat"])
    ax.annotate("AREÁL\nLevočská 11", (sx, sy), xytext=(sx + 230, sy - 250), fontsize=10, fontweight="bold", color="#7f0000",
                arrowprops=dict(arrowstyle="-", color="#7f0000", lw=0.9), zorder=10,
                bbox=dict(fc="white", ec="#7f0000", lw=0.6, pad=2.5))

    # --- body ---
    posuny = {}
    cislo = 0
    riadky = []
    for c in D["ciele"]:
        cislo += 1
        nazov, farba, znak = TYPY[c["typ"]]
        px, py = xy(c["lon"], c["lat"])
        kluc = (round(px / 40), round(py / 40))
        k = posuny.get(kluc, 0)
        posuny[kluc] = k + 1
        px += k * 42
        ax.plot(px, py, marker=znak, ms=12.5, mfc=farba, mec="white", mew=1.1, zorder=11, ls="none")
        ax.text(px, py - 0.5, str(cislo), fontsize=6.6, color="white", ha="center", va="center", fontweight="bold", zorder=12)
        riadky.append((cislo, c))

    # --- mierka, sever ---
    mx, my = x0 + 120, y0 + 110
    for i in range(4):
        ax.add_patch(plt.Rectangle((mx + i * 250, my), 250, 22, fc="#222" if i % 2 == 0 else "white", ec="#222", lw=0.7, zorder=12))
    for i in range(5):
        ax.text(mx + i * 250, my + 34, f"{i * 250}", fontsize=7.5, ha="center", va="bottom", zorder=12)
    ax.text(mx + 1000 + 35, my + 34, "m", fontsize=7.5, ha="left", va="bottom", zorder=12)
    nx, ny = x1 - 170, y1 - 420
    ax.add_patch(FancyArrow(nx, ny, 0, 190, width=10, head_width=62, head_length=85, fc="#222", ec="#222", zorder=12))
    ax.text(nx, ny + 290, "S", fontsize=13, fontweight="bold", ha="center", va="bottom", zorder=12)
    ax.text(x1 - 20, y0 + 20, "Podklad: © prispievatelia OpenStreetMap (ODbL), stav dát " + (D.get("osm_stav_dat") or "")[:10] +
            " · sever je hore · mapa je v mierke grafickej (pozri mierku)", fontsize=6.5, color="#555", ha="right", va="bottom", zorder=12)

    fig.text(0.02, 0.965, "Školy a dostupnosť z areálu Levočská 11, Stará Ľubovňa", fontsize=17, fontweight="bold", va="center")
    fig.text(0.02, 0.946, f"Pešie trasy podľa siete OpenStreetMap (OSRM); izochróny 5 / 10 / 15 minút pri rýchlosti chôdze "
             f"{str(D['rychlost_chodze_kmh']['hodnota']).replace('.', ',')} km/h (odhad)", fontsize=9.5, color="#444", va="center")

    # --- legenda a zoznam ---
    lx = 0.655
    fig.text(lx, 0.93, "Legenda", fontsize=12, fontweight="bold")
    handles = [Patch(fc="#d7301f", ec="#7f0000", label="Areál Levočská 11 (hranica orientačná)")]
    for m in ("5", "10", "15"):
        handles.append(Patch(fc=IZO_FARBA[m], ec="#2f6f9f", alpha=0.75,
                             label=f"do {m} min chôdze (do {D['izochrony'][m]['dosah_m']} m po sieti ciest)"))
    for k, (nazov, farba, znak) in TYPY.items():
        handles.append(Line2D([], [], marker=znak, ms=10, mfc=farba, mec="white", ls="none", label=nazov))
    handles.append(Line2D([], [], color="#555", lw=1.1, ls=(0, (3, 1.5)), label="pešia trasa k škole (farba podľa typu školy)"))
    fig.legend(handles=handles, loc="upper left", bbox_to_anchor=(lx - 0.004, 0.928), frameon=False, fontsize=8.6, ncol=2,
               columnspacing=1.2, handlelength=1.6, labelspacing=0.4)

    y = 0.775
    fig.text(lx, y, "Č.", fontsize=8.2, fontweight="bold")
    fig.text(lx + 0.018, y, "Škola / zariadenie", fontsize=8.2, fontweight="bold")
    fig.text(0.925, y, "peši", fontsize=8.2, fontweight="bold", ha="right")
    fig.text(0.975, y, "čas", fontsize=8.2, fontweight="bold", ha="right")
    y -= 0.008
    fig.add_artist(Line2D([lx, 0.98], [y, y], color="#999", lw=0.6))
    posledny_typ = None
    for cislo, c in riadky:
        if c["typ"] != posledny_typ:
            y -= 0.0205
            fig.text(lx, y, TYPY[c["typ"]][0].upper(), fontsize=7.2, color=TYPY[c["typ"]][1], fontweight="bold")
            posledny_typ = c["typ"]
        y -= 0.0178
        fig.text(lx, y, str(cislo), fontsize=7.8)
        n = c["nazov"]
        fig.text(lx + 0.018, y, n if len(n) < 62 else n[:60] + "…", fontsize=7.8)
        fig.text(0.925, y, f"{c['pesia_trasa_m']:,} m".replace(",", " ") if "pesia_trasa_m" in c else "–", fontsize=7.8, ha="right")
        fig.text(0.975, y, f"{c['cas_min']} min" if "cas_min" in c else "–", fontsize=7.8, ha="right")
    y -= 0.03
    k = D["kolackov"]
    pozn = [
        f"Kolačkov (stred obce): {str(k['car']['vzdialenost_km']).replace('.', ',')} km po ceste, autom cca {k['car']['trvanie_osrm_min']} min (OSRM); mimo výrezu mapy.",
        "Časy = dĺžka pešej trasy / rýchlosť chôdze, zaokrúhlené nahor. Trasy vedú po sieti zakreslenej",
        "v OpenStreetMap; skratky, ktoré v nej nie sú (napr. cez areál nemocnice), treba overiť na mieste.",
        "Spojená škola internátna (Levočská 24): poloha v OpenStreetMap nezistená – nezakreslená.",
        "Hmotová štúdia – nie je projektová dokumentácia.",
    ]
    for p in pozn:
        fig.text(lx, y, p, fontsize=7.2, color="#444")
        y -= 0.0165

    out = os.path.join(KOREN, "studia", "mapa-skoly")
    fig.savefig(out + ".svg")
    fig.savefig(out + ".png", dpi=170)
    print("uložené", out + ".svg/.png", "| posledné y", round(y, 3))


if __name__ == "__main__":
    main()
