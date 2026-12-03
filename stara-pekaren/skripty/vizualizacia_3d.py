#!/usr/bin/env python3
"""Príprava 3D scény hmôt variantu C pre ilustračnú vizualizáciu (Blender / bpy).

Vstupy: vypocet/kapacita.json (hmoty a výšky), vypocet/vstupy.json (plochy v areáli),
podklady/geometria.json (orientačná hranica), podklady/osm/areal.osm (okolité budovy,
cesty a vodný tok – © prispievatelia OpenStreetMap, ODbL).

Výstup: studia/vizualizacia/scena.json (dáta scény) a studia/vizualizacia/scena_bpy_1.py,
scena_bpy_2.py (skripty pre Blender 5.x; dajú sa spustiť aj v bežnom Blenderi).

Scéna neobsahuje adresu ani iné údaje o projekte – len geometriu v lokálnych súradniciach.
Výšky okolitých budov sú ODHAD (počet podlaží z OSM × 3 m, inak 6 m). Stromy sú ilustračné.
"""
import json
import math
import os
import random
import sys

from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geometria as GEO            # noqa: E402
from osm_util import load_osm      # noqa: E402

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VON = os.path.join(KOREN, "studia", "vizualizacia")
KOD = "C"
POLOMER = 230.0        # m – rozsah okolia okolo stredu areálu
SIRKY = {"primary": 9, "secondary": 8, "tertiary": 7.5, "residential": 6, "unclassified": 6, "service": 4,
         "living_street": 5, "footway": 2, "path": 1.6, "cycleway": 2.5, "track": 3, "pedestrian": 4}


def nacitaj(*c):
    with open(os.path.join(KOREN, *c), encoding="utf-8") as f:
        return json.load(f)


def main():
    K, V, G = nacitaj("vypocet", "kapacita.json"), nacitaj("vypocet", "vstupy.json"), nacitaj("podklady", "geometria.json")
    vk, var = K["varianty"][KOD], V["varianty"][KOD]
    _, _, ways = load_osm(GEO.OSM)
    by_id = {w["id"]: w for w in ways}
    xy = by_id[GEO.WAY_BUDOVA]["xy"]
    _, p0, p1 = max((math.dist(xy[i], xy[i + 1]), xy[i], xy[i + 1]) for i in range(len(xy) - 1))
    if p1[1] < p0[1]:
        p0, p1 = p1, p0
    dl = math.dist(p0, p1)
    du = ((p1[0] - p0[0]) / dl, (p1[1] - p0[1]) / dl)
    dv = (du[1], -du[0])

    def uv(p):                      # → (x = v k východu, y = u k severu)
        dx, dy = p[0] - p0[0], p[1] - p0[1]
        return (dx * dv[0] + dy * dv[1], dx * du[0] + dy * du[1])

    def obd(o):                     # [u0, u1, v0, v1] → polygón v (x, y)
        return box(o[2], o[0], o[3], o[1])

    def body(g, zj=0.3):
        g = g.simplify(zj)
        return [[round(x, 1), round(y, 1)] for x, y in list(g.exterior.coords)[:-1]]

    areal = Polygon([(v, u) for u, v in G["hranica_uv"]])
    stred = areal.centroid
    okno = stred.buffer(POLOMER)
    na_pozemku = {GEO.WAY_BUDOVA} | set(G["vedlajsie_osm_uv"].keys())

    okolie, cesty, voda = [], [], []
    for w in ways:
        t = w["tags"]
        pts = [uv(p) for p in w["xy"]]
        if len(pts) < 2:
            continue
        if "building" in t and w["id"] not in na_pozemku and len(pts) >= 4:
            g = Polygon(pts).buffer(0)
            if g.is_empty or g.geom_type != "Polygon" or not g.centroid.within(okno) or g.intersects(areal.buffer(-1)):
                continue
            try:
                h = float(t.get("building:levels", "")) * 3.0
            except ValueError:
                h = 6.0
            okolie.append({"b": body(g), "h": round(h, 1)})
        elif t.get("highway") in SIRKY:
            g = LineString(pts).intersection(okno)
            if g.is_empty:
                continue
            g = g.buffer(SIRKY[t["highway"]] / 2, cap_style=2, join_style=2)
            for cast in getattr(g, "geoms", [g]):
                if cast.geom_type == "Polygon" and cast.area > 4:
                    cesty.append({"b": body(cast, 0.2), "t": "chodnik" if t["highway"] in ("footway", "path", "cycleway", "pedestrian") else "cesta"})
        elif t.get("waterway") in ("river", "stream"):
            g = LineString(pts).intersection(okno)
            if g.is_empty:
                continue
            g = g.buffer(5.0 if t["waterway"] == "river" else 2.0)
            for cast in getattr(g, "geoms", [g]):
                if cast.geom_type == "Polygon":
                    voda.append({"b": body(cast, 0.4)})

    hmoty = [{"kod": o["kod"], "b": body(obd(o["obd"]), 0), "h": o["vyska_m"], "np": o["np"],
              "typ": "nova" if o["stav"] == "novostavba" else ("hala" if o["kod"] in ("VH", "MH") else "rekon")} for o in vk["objekty"]]
    kv = V["modul"]["konstrukcna_vyska_m"]["hodnota"]

    def orez(o):
        g = obd(o).intersection(areal)
        return body(g, 0) if (not g.is_empty and g.geom_type == "Polygon") else None

    plochy = []
    for typ, zoznam in (("komunikacia", var.get("komunikacie", []) + var.get("komunikacie_dalsie", [])),
                        ("parkovisko", [p["obd"] for p in var.get("parkoviska", [])]),
                        ("ihrisko", [i["obd"] for i in var.get("ihriska", [])]),
                        ("ms_zahrada", var.get("ms_zahrada", [])),
                        ("dvor", [d["obd"] for d in var.get("dvory", [])]),
                        ("odpad", var.get("odpad", []))):
        for o in zoznam:
            b = orez(o)
            if b:
                plochy.append({"t": typ, "b": b})

    # ilustračné stromy v zeleni areálu a pri toku (pevné semienko, aby bol výstup opakovateľný)
    random.seed(11)
    obsadene = unary_union([obd(o["obd"]).buffer(3.0) for o in vk["objekty"]] +
                           [Polygon(p["b"]).buffer(1.5) for p in plochy if p["t"] != "ms_zahrada"])
    volne = areal.buffer(-2.5).difference(obsadene)
    stromy = []
    minx, miny, maxx, maxy = areal.bounds
    y = miny
    while y < maxy:
        x = minx
        while x < maxx:
            p = Point(x + random.uniform(-2, 2), y + random.uniform(-2, 2))
            if volne.contains(p):
                stromy.append([round(p.x, 1), round(p.y, 1), round(random.uniform(5.5, 9.0), 1)])
            x += 6.5
        y += 6.5

    scena = {
        "poznamka": "Lokálne súradnice v metroch: x = k východu (v), y = k severu (u). Orientačná hranica areálu; výšky okolia a stromy sú odhad / ilustrácia.",
        "variant": KOD, "konstrukcna_vyska_m": kv,
        "sever_xy": [round(math.sin(math.radians(360 - G["azimut_osi_u_stupne"])), 3), round(math.cos(math.radians(360 - G["azimut_osi_u_stupne"])), 3)],
        "areal": body(areal, 0.2), "stred": [round(stred.x, 1), round(stred.y, 1)],
        "hmoty": hmoty, "plochy": plochy, "stromy": stromy, "okolie": okolie, "cesty": cesty, "voda": voda,
    }
    os.makedirs(VON, exist_ok=True)
    with open(os.path.join(VON, "scena.json"), "w", encoding="utf-8") as f:
        json.dump(scena, f, ensure_ascii=False, separators=(",", ":"))

    sablona = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "vizualizacia_bpy_sablona.py"), encoding="utf-8").read()
    hlava, zvysok = sablona.split("if KROK == 1:", 1)
    vetva1, vetva2 = zvysok.split("if KROK == 2:", 1)
    spolocne = ("poznamka", "variant", "konstrukcna_vyska_m", "sever_xy", "stred")
    casti = {1: ("if KROK == 1:" + vetva1, spolocne + ("areal", "okolie", "cesty", "voda")),
             2: ("if KROK == 2:" + vetva2, spolocne + ("hmoty", "plochy", "stromy"))}
    for krok, (vetva, kluce) in casti.items():
        d = {k: scena[k] for k in kluce if k != "poznamka"}
        with open(os.path.join(VON, f"scena_bpy_{krok}.py"), "w", encoding="utf-8") as f:
            f.write(f"KROK = {krok}\nD = " + json.dumps(d, ensure_ascii=True, separators=(",", ":")) + "\n" + hlava + vetva)
    print(f"   studia/vizualizacia/scena.json: {len(hmoty)} hmôt, {len(plochy)} plôch, {len(stromy)} stromov, "
          f"{len(okolie)} okolitých budov, {len(cesty)} úsekov ciest, {len(voda)} úsekov toku")


if __name__ == "__main__":
    main()
