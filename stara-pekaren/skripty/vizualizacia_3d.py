#!/usr/bin/env python3
"""Príprava 3D scény hmôt variantov A, B a C pre ilustračnú vizualizáciu (Blender / bpy).

Vstupy: vypocet/kapacita.json (hmoty a výšky), vypocet/vstupy.json (plochy v areáli),
podklady/geometria.json (orientačná hranica), podklady/osm/areal.osm (okolité budovy,
cesty a vodný tok – © prispievatelia OpenStreetMap, ODbL).

Výstup: studia/vizualizacia/scena.json (dáta scény) a skripty pre Blender 5.x: scena_bpy_1.py (okolie)
a scena_bpy_2_A.py, scena_bpy_2_B.py, scena_bpy_2_C.py (jeden variant návrhu; nahrádza predošlý).

Scéna neobsahuje adresu ani iné údaje o projekte – len geometriu v lokálnych súradniciach.
Výšky okolitých budov sú ODHAD (počet podlaží z OSM × 3 m, inak 6 m), tvar ich striech je ilustračný.
Fasády (okná, balkóny, vstupy), autá a stromy sú ilustračné.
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
KODY = ("A", "B", "C")
POLOMER = 230.0        # m – rozsah okolia okolo stredu areálu
SIRKY = {"primary": 9, "secondary": 8, "tertiary": 7.5, "residential": 6, "unclassified": 6, "service": 4,
         "living_street": 5, "footway": 2, "path": 1.6, "cycleway": 2.5, "track": 3, "pedestrian": 4}


def nacitaj(*c):
    with open(os.path.join(KOREN, *c), encoding="utf-8") as f:
        return json.load(f)


def main():
    K, V, G = nacitaj("vypocet", "kapacita.json"), nacitaj("vypocet", "vstupy.json"), nacitaj("podklady", "geometria.json")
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

    kv = V["modul"]["konstrukcna_vyska_m"]["hodnota"]

    def orez(o):
        g = obd(o).intersection(areal)
        return body(g, 0) if (not g.is_empty and g.geom_type == "Polygon") else None

    def typ_hmoty(o):
        if o["kod"] in ("VH", "MH"):
            return "hala_stara" if o["stav"].startswith("ponechan") else "hala"
        return "nova" if o["stav"] == "novostavba" else "rekon"

    def variant(kod):
        vk, var = K["varianty"][kod], V["varianty"][kod]
        hmoty = [{"kod": o["kod"], "b": body(obd(o["obd"]), 0), "h": o["vyska_m"], "np": o["np"], "typ": typ_hmoty(o)} for o in vk["objekty"]]
        plochy = []
        for typ, zoznam in (("komunikacia", var.get("komunikacie", []) + var.get("komunikacie_dalsie", [])),
                            ("parkovisko", [p["obd"] for p in var.get("parkoviska", [])]),
                            ("ms_zahrada", var.get("ms_zahrada", [])),
                            ("dvor", [d["obd"] for d in var.get("dvory", [])]),
                            ("odpad", var.get("odpad", []))):
            for o in zoznam:
                b = orez(o)
                if b:
                    plochy.append({"t": typ, "b": b})
        for i in var.get("ihriska", []):
            b = orez(i["obd"])
            if b:
                t = "ihrisko_multi" if "multifunk" in i["nazov"] else ("pobyt" if "pobytov" in i["nazov"] else "ihrisko")
                plochy.append({"t": t, "b": b})
        # státia podľa počtu miest z výpočtu; autá sú ilustračné (pevné semienko)
        random.seed(3 + ord(kod))
        parkoviska, n_stani, n_aut = [], 0, 0
        for p in var.get("parkoviska", []):
            u0, u1, v0, v1 = p["obd"]
            pozdlz_y = (u1 - u0) < (v1 - v0)          # auto stojí kolmo na dlhšiu stranu parkoviska
            dlzka = (v1 - v0) if pozdlz_y else (u1 - u0)
            sirka = dlzka / p["miest"]
            stav = ""                                 # po státiach: 0 = mimo areálu, 1 = voľné, 2–6 = auto (farba)
            for j in range(p["miest"]):
                s = (j + 0.5) * sirka
                cx, cy = (v0 + s, (u0 + u1) / 2) if pozdlz_y else ((v0 + v1) / 2, u0 + s)
                if not areal.buffer(-1.0).contains(Point(cx, cy)):
                    stav += "0"
                    continue
                n_stani += 1
                if random.random() < 0.55:
                    stav += str(2 + random.randrange(5))
                    n_aut += 1
                else:
                    stav += "1"
            parkoviska.append([round(v0, 2), round(u0, 2), 1 if pozdlz_y else 0, round(sirka, 3), round(((u0 + u1) if pozdlz_y else (v0 + v1)) / 2, 2), stav])
        # ilustračné stromy v zeleni areálu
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
        return {"hmoty": hmoty, "plochy": plochy, "parkoviska": parkoviska, "n_stani": n_stani, "n_aut": n_aut, "stromy": stromy}

    varianty = {kod: variant(kod) for kod in KODY}

    # tvar strechy okolitých budov: menšie domy šikmá (ilustračne), väčšie objekty plochá
    for b in okolie:
        g = Polygon(b["b"])
        b["sikma"] = 1 if (g.area < 450 and b["h"] <= 9.5 and len(b["b"]) <= 8) else 0

    # ilustračné stromy v okolí: popri toku a riedko v zeleni mimo ciest a budov
    random.seed(23)
    prekazky = unary_union([Polygon(b["b"]).buffer(3.5) for b in okolie] + [Polygon(c["b"]).buffer(2.0) for c in cesty] +
                           [Polygon(v["b"]).buffer(1.0) for v in voda] + [areal.buffer(3.0)])
    volne_okolie = okno.buffer(-8).difference(prekazky)
    stromy_okolie = []
    for v in voda:
        breh = Polygon(v["b"]).buffer(3.0).exterior
        d = 0.0
        while d < breh.length:
            p = breh.interpolate(d + random.uniform(-2, 2))
            if volne_okolie.contains(p) and random.random() < 0.7:
                stromy_okolie.append([round(p.x, 1), round(p.y, 1), round(random.uniform(7.0, 12.0), 1)])
            d += 11.0
    minx, miny, maxx, maxy = okno.bounds
    y = miny
    while y < maxy:
        x = minx
        while x < maxx:
            p = Point(x + random.uniform(-7, 7), y + random.uniform(-7, 7))
            if random.random() < 0.38 and volne_okolie.contains(p):
                stromy_okolie.append([round(p.x, 1), round(p.y, 1), round(random.uniform(6.0, 11.0), 1)])
            x += 19.0
        y += 19.0

    spolocne = {"konstrukcna_vyska_m": kv,
                "sever_xy": [round(math.sin(math.radians(360 - G["azimut_osi_u_stupne"])), 3), round(math.cos(math.radians(360 - G["azimut_osi_u_stupne"])), 3)],
                "stred": [round(stred.x, 1), round(stred.y, 1)], "areal": body(areal, 0.2)}
    scena = dict(spolocne)
    scena.update({
        "poznamka": "Lokálne súradnice v metroch: x = k východu (v), y = k severu (u). Zo štúdie je poloha, pôdorys, počet podlaží a výška hmôt "
                    "a plochy v areáli. Orientačná hranica areálu; výšky a strechy okolia sú odhad; fasády, autá a stromy sú ilustrácia.",
        "varianty": varianty, "okolie": okolie, "cesty": cesty, "voda": voda, "stromy_okolie": stromy_okolie})
    os.makedirs(VON, exist_ok=True)
    with open(os.path.join(VON, "scena.json"), "w", encoding="utf-8") as f:
        json.dump(scena, f, ensure_ascii=False, separators=(",", ":"))

    sablona = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "vizualizacia_bpy_sablona.py"), encoding="utf-8").read()
    hlava, zvysok = sablona.split("if KROK == 1:", 1)
    vetva1, vetva2 = zvysok.split("if KROK == 2:", 1)

    def zapis(meno, krok, d, vetva):
        with open(os.path.join(VON, meno), "w", encoding="utf-8") as f:
            f.write(f"KROK = {krok}\nD = " + json.dumps(d, ensure_ascii=True, separators=(",", ":")) + "\n" + hlava + vetva)

    d1 = dict(spolocne)
    d1.update({"okolie": okolie, "cesty": cesty, "voda": voda, "stromy_okolie": stromy_okolie})
    zapis("scena_bpy_1.py", 1, d1, "if KROK == 1:" + vetva1)
    for kod in KODY:
        d2 = dict(spolocne)
        d2["variant"] = kod
        d2.update(varianty[kod])
        zapis(f"scena_bpy_2_{kod}.py", 2, d2, "if KROK == 2:" + vetva2)
    stary = os.path.join(VON, "scena_bpy_2.py")
    if os.path.exists(stary):
        os.remove(stary)
    print(f"   studia/vizualizacia/scena.json: okolie {len(okolie)} budov, {len(cesty)} úsekov ciest, {len(voda)} úsekov toku, {len(stromy_okolie)} stromov")
    for kod in KODY:
        v = varianty[kod]
        print(f"   variant {kod}: {len(v['hmoty'])} hmôt, {len(v['plochy'])} plôch, {v['n_stani']} státí, {v['n_aut']} áut, {len(v['stromy'])} stromov")


if __name__ == "__main__":
    main()
