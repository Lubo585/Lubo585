#!/usr/bin/env python3
"""Príprava 3D scény hmôt variantov A, B a C pre ilustračnú vizualizáciu (Blender / bpy).

Vstupy: vypocet/kapacita.json (hmoty a výšky), vypocet/vstupy.json (plochy v areáli),
podklady/geometria.json (orientačná hranica), podklady/osm/areal.osm (okolité budovy,
cesty a vodný tok – © prispievatelia OpenStreetMap, ODbL).

Výstup: studia/vizualizacia/scena.json (dáta scény) a skripty pre Blender 5.x: scena_bpy_1.py (okolie)
a scena_bpy_2_A.py, scena_bpy_2_B.py, scena_bpy_2_C.py (jeden variant návrhu; nahrádza predošlý).

Scéna neobsahuje adresu ani iné údaje o projekte – len geometriu v lokálnych súradniciach.
Okolie: pôdorysy budov z OpenStreetMap (podklady/osm/budovy-okolie.json); farby striech a polohy stromov podľa leteckého
záberu (podklady/okolie-z-fotky.json, skripty/okolie_z_fotky.py). Výšky okolitých budov sú ODHAD (počet podlaží z OSM × 3 m;
bez údaja 3 m garáže a drobné stavby, 12 m bytové domy, inak 6 m), tvar ich striech je ilustračný.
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
POLOMER = 230.0        # m – rozsah okolia okolo stredu areálu (ak nie je k dispozícii okolie podľa leteckého záberu)
# kamery: meno → (poloha voči stredu areálu, cieľ voči stredu, ohnisko v mm); snímač 36 mm, obraz 16 : 9
KAMERY = {"CAM_main": ((-150.0, -125.0, 120.0), (2.0, 4.0, 4.0), 40.0),       # nadhľad od juhozápadu
          "CAM_ulica": ((-95.0, -55.0, 16.0), (5.0, 5.0, 9.0), 26.0),         # nízky pohľad od ulice
          "CAM_vychod": ((150.0, -90.0, 85.0), (-2.0, 5.0, 5.0), 40.0)}       # nadhľad od juhovýchodu (od toku)
KAMERY_STUDIE = ("CAM_main", "CAM_vychod")
DOHLAD = 620.0         # m – najväčšia vzdialenosť okolia od kamery, ktorá sa do scény berie
SIRKY = {"primary": 9, "secondary": 8, "tertiary": 7.5, "residential": 6, "unclassified": 6, "service": 4,
         "living_street": 5, "footway": 2, "path": 1.6, "cycleway": 2.5, "track": 3, "pedestrian": 4}


def nacitaj(*c):
    with open(os.path.join(KOREN, *c), encoding="utf-8") as f:
        return json.load(f)


def lokalna_sustava():
    """Vráti (ways, uv, z_uv): uv prevádza UTM (x, y) do súradníc scény (x k východu, y k severu), z_uv späť."""
    _, _, ways = load_osm(GEO.OSM)
    by_id = {w["id"]: w for w in ways}
    xy = by_id[GEO.WAY_BUDOVA]["xy"]
    _, p0, p1 = max((math.dist(xy[i], xy[i + 1]), xy[i], xy[i + 1]) for i in range(len(xy) - 1))
    if p1[1] < p0[1]:
        p0, p1 = p1, p0
    dl = math.dist(p0, p1)
    du = ((p1[0] - p0[0]) / dl, (p1[1] - p0[1]) / dl)
    dv = (du[1], -du[0])

    def uv(p):                      # UTM → (x = v k východu, y = u k severu)
        dx, dy = p[0] - p0[0], p[1] - p0[1]
        return (dx * dv[0] + dy * dv[1], dx * du[0] + dy * du[1])

    def z_uv(q):                    # (x, y) scény → UTM
        return (p0[0] + q[0] * dv[0] + q[1] * du[0], p0[1] + q[0] * dv[1] + q[1] * du[1])

    return ways, uv, z_uv


def stopa_kamery(stred, kamera, okraj=30.0):
    """Mnohouholník terénu (z = 0), ktorý kamera vidí; lúče nad obzor a ďaleké sa skrátia na DOHLAD."""
    (px, py, pz), (cx, cy, cz), ohnisko = kamera
    f = (cx - px, cy - py, cz - pz)
    d = math.sqrt(sum(c * c for c in f))
    f = tuple(c / d for c in f)
    r = (f[1], -f[0], 0.0)
    dr = math.hypot(r[0], r[1])
    r = (r[0] / dr, r[1] / dr, 0.0)
    u = (r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0])
    a, b = 18.0 / ohnisko, 18.0 / ohnisko * 9 / 16
    body = []
    for i in range(49):                                  # obvod obrazu
        t = i / 48 * 4
        k = int(t) % 4
        z = t - int(t)
        sx_, sy_ = ((-1 + 2 * z, -1), (1, -1 + 2 * z), (1 - 2 * z, 1), (-1, 1 - 2 * z))[k]
        luc = tuple(f[j] + a * sx_ * r[j] + b * sy_ * u[j] for j in range(3))
        vod = math.hypot(luc[0], luc[1])
        dl = DOHLAD / vod if luc[2] >= -1e-6 else min(-pz / luc[2], DOHLAD / vod)
        body.append((stred.x + px + luc[0] * dl, stred.y + py + luc[1] * dl))
    return Polygon(body).buffer(0).buffer(okraj)


def vyska_okolia(typ, podlazia, plocha):
    """ODHAD výšky okolitej budovy: podlažia z OSM × 3 m; bez údaja 3 m (garáže, drobné stavby), 12 m (bytové domy), inak 6 m."""
    try:
        return float(podlazia) * 3.0
    except (TypeError, ValueError):
        pass
    if typ in ("garage", "garages", "shed", "roof", "carport", "hut") or plocha < 45:
        return 3.0
    return 12.0 if typ == "apartments" else 6.0


def main():
    K, V, G = nacitaj("vypocet", "kapacita.json"), nacitaj("vypocet", "vstupy.json"), nacitaj("podklady", "geometria.json")
    ways, uv, _ = lokalna_sustava()

    def obd(o):                     # [u0, u1, v0, v1] → polygón v (x, y)
        return box(o[2], o[0], o[3], o[1])

    def body(g, zj=0.3):
        g = g.simplify(zj)
        return [[round(x, 1), round(y, 1)] for x, y in list(g.exterior.coords)[:-1]]

    areal = Polygon([(v, u) for u, v in G["hranica_uv"]])
    stred = areal.centroid
    okno = stred.buffer(POLOMER)
    na_pozemku = {GEO.WAY_BUDOVA} | set(G["vedlajsie_osm_uv"].keys())

    # okolie podľa leteckého záberu (skripty/okolie_z_fotky.py): rozsah záberu, farby striech, polohy stromov
    cesta_f = os.path.join(KOREN, "podklady", "okolie-z-fotky.json")
    F = nacitaj("podklady", "okolie-z-fotky.json") if os.path.exists(cesta_f) else None
    if F:
        okno = unary_union([stopa_kamery(stred, KAMERY[k]) for k in KAMERY_STUDIE]).intersection(Polygon(F["foto"]["detail"]["rohy"]).buffer(-6.0))
    cesta_b = os.path.join(KOREN, "podklady", "osm", "budovy-okolie.json")
    if os.path.exists(cesta_b):
        from osm_util import TR
        kandidati = [(b["id"], b.get("typ"), b.get("podlazia"), [uv(TR.transform(lon, lat)) for lon, lat in b["ll"]])
                     for b in nacitaj("podklady", "osm", "budovy-okolie.json")["budovy"]]
    else:
        kandidati = [(w["id"], w["tags"].get("building"), w["tags"].get("building:levels"), [uv(p) for p in w["xy"]])
                     for w in ways if "building" in w["tags"]]
    okolie, cesty, voda = [], [], []
    for bid, typ, podlazia, pts in kandidati:
        if bid in na_pozemku or len(pts) < 4 or (F and bid in F.get("budovy_mimo_zaberu", [])):
            continue
        g = Polygon(pts).buffer(0)
        if g.is_empty or g.geom_type != "Polygon" or not g.centroid.within(okno) or g.intersects(areal.buffer(-1)):
            continue
        b = {"b": body(g), "h": round(vyska_okolia(typ, podlazia, g.area), 1)}
        if len(b["b"]) < 3:
            continue
        if F:
            b["k"] = F["strechy"].get(bid, 4)
        okolie.append(b)
    # cesty a vodný tok ako osi so šírkou (šírky sú ODHAD podľa kategórie cesty v OSM)
    cesta_m = os.path.join(KOREN, "podklady", "osm", "mesto.json")
    if os.path.exists(cesta_m):
        from osm_util import TR
        ciary = [(e["tags"], [uv(TR.transform(g["lon"], g["lat"])) for g in e["geometry"]])
                 for e in nacitaj("podklady", "osm", "mesto.json")["elements"] if e["type"] == "way" and "geometry" in e]
    else:
        ciary = [(w["tags"], [uv(p) for p in w["xy"]]) for w in ways]

    def useky(pts, zj):
        g = LineString(pts).intersection(okno)
        for cast in getattr(g, "geoms", [g]):
            if cast.geom_type == "LineString" and cast.length > 6:
                yield [round(c, 1) for xy_ in cast.simplify(zj).coords for c in xy_]

    for t, pts in ciary:
        if len(pts) < 2:
            continue
        hw = t.get("highway")
        if hw in SIRKY and (F is None or hw not in ("footway", "path", "track")):
            for u in useky(pts, 0.5):
                cesty.append([SIRKY[hw], 1 if hw in ("footway", "path", "cycleway", "pedestrian") else 0] + u)
        elif t.get("waterway") in ("river", "stream"):
            for u in useky(pts, 0.8):
                voda.append([10.0 if t["waterway"] == "river" else 4.0] + u)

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

    def os_(c):
        return LineString(list(zip(c[0::2], c[1::2])))

    # tvar strechy okolitých budov: menšie domy šikmá (ilustračne), väčšie objekty plochá
    for b in okolie:
        g = Polygon(b["b"])
        b["sikma"] = 1 if (g.area < 450 and b["h"] <= 9.5 and len(b["b"]) <= 10) else 0

    if F:      # polohy stromov odhadnuté z leteckého záberu (tmavá zeleň); výšky ilustračné
        stromy_okolie = [st for st in F["stromy"] if okno.contains(Point(st[0], st[1]))]
    else:
        # ilustračné stromy v okolí: popri toku a riedko v zeleni mimo ciest a budov
        random.seed(23)
        prekazky = unary_union([Polygon(b["b"]).buffer(3.5) for b in okolie] + [os_(c[2:]).buffer(c[0] / 2 + 2.0) for c in cesty] +
                               [os_(v[1:]).buffer(v[0] / 2 + 1.0) for v in voda] + [areal.buffer(3.0)])
        volne_okolie = okno.buffer(-8).difference(prekazky)
        stromy_okolie = []
        for v in voda:
            breh = os_(v[1:]).buffer(v[0] / 2 + 3.0).exterior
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
                    "a plochy v areáli. Orientačná hranica areálu; výšky a strechy okolia sú odhad; fasády, autá a stromy sú ilustrácia. "
                    "Cesty a tok: [šírka, (chodník 0/1), x, y, …] – osi z OpenStreetMap, šírky sú odhad. Kamery: poloha a cieľ voči stredu, ohnisko v mm.",
        "kamery": {k: [list(v[0]), list(v[1]), v[2]] for k, v in KAMERY.items()},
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

    # krok 1 – kompaktný zápis: budova = [výška, krytina, šikmá strecha, x, y, x, y, …], strom = x, y (výšky sa volia v šablóne)
    def cislo(c):
        return int(c) if float(c).is_integer() else c

    d1 = dict(spolocne)
    d1.update({"okolie": [[cislo(b["h"]), b.get("k", (0, 3, 2)[i % 3]), b["sikma"]] + [cislo(c) for xy_ in b["b"] for c in xy_] for i, b in enumerate(okolie)],
               "cesty": cesty, "voda": voda, "stromy_okolie": [cislo(round(c * 2) / 2) for st in stromy_okolie for c in st[:2]],
               "kamery": {k: [list(v[0]), list(v[1]), v[2]] for k, v in KAMERY.items()},
               "polomer_terenu": 900 if F else 360})
    if F:      # slnko ako na leteckom zábere: azimut a výška nad obzorom v stupňoch (ODHAD podľa tieňov na zábere)
        d1["slnko"] = [165, 36]
    zapis("scena_bpy_1.py", 1, d1, "if KROK == 1:" + vetva1)
    for kod in KODY:
        d2 = dict(spolocne)
        d2["variant"] = kod
        d2.update(varianty[kod])
        zapis(f"scena_bpy_2_{kod}.py", 2, d2, "if KROK == 2:" + vetva2)
    stary = os.path.join(VON, "scena_bpy_2.py")
    if os.path.exists(stary):
        os.remove(stary)
    print(f"   studia/vizualizacia/scena.json: okolie {len(okolie)} budov, {len(cesty)} úsekov ciest, {len(voda)} úsekov toku, {len(stromy_okolie)} stromov"
          f" ({'podľa leteckého záberu' if F else 'bez leteckého záberu'}); scena_bpy_1.py {os.path.getsize(os.path.join(VON, 'scena_bpy_1.py')) // 1024} kB")
    for kod in KODY:
        v = varianty[kod]
        print(f"   variant {kod}: {len(v['hmoty'])} hmôt, {len(v['plochy'])} plôch, {v['n_stani']} státí, {v['n_aut']} áut, {len(v['stromy'])} stromov")


if __name__ == "__main__":
    main()
