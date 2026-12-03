#!/usr/bin/env python3
"""Geometria areálu Levočská 11.

Katastrálna geometria parciel 775/1–775/5 (ZBGIS / kataster.skgeodesy.sk) nebola z prostredia,
v ktorom štúdia vznikla, dostupná. Tento skript preto:

1. ak existuje `podklady/parcely-775-kataster.geojson` (export dodaný vlastníkom), použije ho;
2. inak zostaví ORIENTAČNÚ hranicu areálu z OpenStreetMap (os Levočskej ulice, obslužná
   komunikácia na juhu a východe) a kalibruje jej severný okraj tak, aby plocha zodpovedala
   výmere z LV (10 789 m², PDF s. 4).

Výstupy: podklady/parcely-775.geojson (WGS84), podklady/budovy-osm.geojson,
         podklady/geometria.json (lokálny súradnicový systém areálu pre výkresy).
"""
import json
import math
import os
import sys

from shapely.geometry import LineString, Polygon, mapping, shape, box
from shapely.ops import unary_union

sys.path.insert(0, os.path.dirname(__file__))
from osm_util import TR, TR_INV, load_osm

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OSM = os.path.join(KOREN, "podklady", "osm", "areal.osm")
KATASTER = os.path.join(KOREN, "podklady", "parcely-775-kataster.geojson")
VYMERA_LV = 10789.0  # m², PDF s. 4

# OSM identifikátory (stav OSM k dátumu stiahnutia)
WAY_BUDOVA = "62036930"       # Levočská 345/11 – hlavná budova
WAYS_VEDLAJSIE = ["62037126", "62036914", "62036950"]  # vedľajšie objekty v areáli (garáže, kotolňa – typ z OSM nevyplýva)
WAYS_LEVOCSKA = ["65047203", "1571924281"]
WAY_OBSLUZNA = "808153121"


def main():
    _, _, ways = load_osm(OSM)
    by_id = {w["id"]: w for w in ways}

    budova = Polygon(by_id[WAY_BUDOVA]["xy"])
    # --- os budovy: západná fasáda hlavného traktu (najdlhšia hrana pôdorysu) ---
    xy = by_id[WAY_BUDOVA]["xy"]
    hrany = [(math.dist(xy[i], xy[i + 1]), xy[i], xy[i + 1]) for i in range(len(xy) - 1)]
    _, p0, p1 = max(hrany)
    if p1[1] < p0[1]:
        p0, p1 = p1, p0  # p0 juh, p1 sever
    dl = math.dist(p0, p1)
    du = ((p1[0] - p0[0]) / dl, (p1[1] - p0[1]) / dl)   # smer u (pozdĺž budovy, k severu)
    dv = (du[1], -du[0])                                  # smer v (kolmo, k východu)
    azimut_u = (math.degrees(math.atan2(du[0], du[1]))) % 360

    def do_uv(p):
        dx, dy = p[0] - p0[0], p[1] - p0[1]
        return (dx * du[0] + dy * du[1], dx * dv[0] + dy * dv[1])

    def z_uv(q):
        return (p0[0] + q[0] * du[0] + q[1] * dv[0], p0[1] + q[0] * du[1] + q[1] * dv[1])

    if os.path.exists(KATASTER):
        gj = json.load(open(KATASTER, encoding="utf-8"))
        polys = [shape(f["geometry"]) for f in gj["features"]]
        areal_ll = unary_union(polys)
        from shapely.ops import transform
        areal = transform(lambda x, y, z=None: TR.transform(x, y), areal_ll)
        zdroj = "kataster (export dodaný vlastníkom)"
        presnost = "katastrálna"
        parcely = gj["features"]
    else:
        # --- orientačná hranica z OSM ---
        lev = []
        for wid in WAYS_LEVOCSKA:
            lev.append(LineString(by_id[wid]["xy"]))
        obs = LineString(by_id[WAY_OBSLUZNA]["xy"])
        # pás medzi Levočskou (západ) a obslužnou komunikáciou (východ, juh)
        zapad = unary_union(lev).buffer(5.0)     # os cesty + 5 m (krajnica, chodník) – odhad
        vychod = obs.buffer(3.0)                  # os obslužnej cesty + 3 m – odhad
        cx, cy = budova.centroid.x, budova.centroid.y
        okno = box(cx - 150, cy - 110, cx + 150, cy + 200)
        volne = okno.difference(zapad).difference(vychod)
        # komponent obsahujúci budovu
        kandidati = [g for g in getattr(volne, "geoms", [volne]) if g.contains(budova.centroid)]
        pas = kandidati[0]

        # severný okraj: kolmica na os budovy vo vzdialenosti u = N, kalibrácia na výmeru LV
        def orez(n):
            a = z_uv((n, -300)); b = z_uv((n, 300)); c = z_uv((-400, 300)); d = z_uv((-400, -300))
            return pas.intersection(Polygon([a, b, c, d]))
        lo, hi = 60.0, 220.0
        for _ in range(60):
            mid = (lo + hi) / 2
            if orez(mid).area < VYMERA_LV:
                lo = mid
            else:
                hi = mid
        areal = orez((lo + hi) / 2)
        if areal.geom_type != "Polygon":
            areal = max(areal.geoms, key=lambda g: g.area)
        areal = areal.simplify(0.3)
        zdroj = ("ORIENTAČNÁ hranica: os Levočskej ulice +5 m, obslužná komunikácia −3 m (OpenStreetMap), "
                 "severný okraj kalibrovaný na výmeru 10 789 m² z LV č. 1382 (PDF s. 4). NIE JE to katastrálna hranica.")
        presnost = "orientačná (± niekoľko metrov)"
        parcely = None

    # --- GeoJSON výstupy (WGS84) ---
    def ll(poly):
        return [[round(c, 7) for c in TR_INV.transform(x, y)] for x, y in poly.exterior.coords]

    feat = {
        "type": "Feature",
        "properties": {
            "nazov": "Areál Levočská 11, Stará Ľubovňa – parcely 775/1 až 775/5 (LV č. 1382)",
            "vymera_LV_m2": VYMERA_LV,
            "vymera_geometrie_m2": round(areal.area, 1),
            "zdroj": zdroj,
            "presnost": presnost,
            "delenie_na_parcely": "nezistené – hranice jednotlivých parciel 775/1–775/5 nie sú k dispozícii" if parcely is None else "podľa exportu",
        },
        "geometry": {"type": "Polygon", "coordinates": [ll(areal)]},
    }
    fc = {"type": "FeatureCollection", "name": "parcely-775", "features": [feat] if parcely is None else parcely}
    json.dump(fc, open(os.path.join(KOREN, "podklady", "parcely-775.geojson"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    bfeats = []
    for wid, popis in [(WAY_BUDOVA, "hlavná budova Levočská 345/11 (haly + administratívna budova + sklad)")] + \
                      [(w, "vedľajší objekt v areáli (typ z OSM nevyplýva)") for w in WAYS_VEDLAJSIE]:
        p = Polygon(by_id[wid]["xy"])
        bfeats.append({"type": "Feature",
                       "properties": {"osm_way": wid, "popis": popis, "plocha_m2": round(p.area, 1),
                                      "zdroj": "© prispievatelia OpenStreetMap (ODbL)"},
                       "geometry": {"type": "Polygon", "coordinates": [ll(p)]}})
    json.dump({"type": "FeatureCollection", "name": "budovy-osm", "features": bfeats},
              open(os.path.join(KOREN, "podklady", "budovy-osm.geojson"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # --- lokálny systém (u, v) pre výkresy ---
    c_ll = TR_INV.transform(areal.centroid.x, areal.centroid.y)
    geo = {
        "poznamka": "Lokálny systém: počiatok = južný koniec západnej fasády hlavného traktu budovy; "
                    "u = pozdĺž budovy (k severu), v = kolmo (k východu). Jednotky: metre.",
        "zdroj_hranice": zdroj,
        "presnost_hranice": presnost,
        "vymera_LV_m2": VYMERA_LV,
        "vymera_geometrie_m2": round(areal.area, 1),
        "azimut_osi_u_stupne": round(azimut_u, 2),
        "pociatok_wgs84": [round(c, 7) for c in TR_INV.transform(*p0)],
        "taziskove_wgs84": [round(c_ll[0], 6), round(c_ll[1], 6)],
        "hranica_uv": [[round(a, 2), round(b, 2)] for a, b in map(do_uv, areal.exterior.coords)],
        "budova_osm_uv": [[round(a, 2), round(b, 2)] for a, b in map(do_uv, budova.exterior.coords)],
        "budova_osm_plocha_m2": round(budova.area, 1),
        "vedlajsie_osm_uv": {w: [[round(a, 2), round(b, 2)] for a, b in map(do_uv, by_id[w]["xy"])] for w in WAYS_VEDLAJSIE},
        "vedlajsie_osm_plocha_m2": {w: round(Polygon(by_id[w]["xy"]).area, 1) for w in WAYS_VEDLAJSIE},
        "levocska_os_uv": [[round(a, 2), round(b, 2)] for wid in WAYS_LEVOCSKA for a, b in map(do_uv, by_id[wid]["xy"])],
        "obsluzna_os_uv": [[round(a, 2), round(b, 2)] for a, b in map(do_uv, by_id[WAY_OBSLUZNA]["xy"])],
    }
    json.dump(geo, open(os.path.join(KOREN, "podklady", "geometria.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("hranica:", presnost, "| plocha geometrie", geo["vymera_geometrie_m2"], "m² | azimut osi u", geo["azimut_osi_u_stupne"],
          "| ťažisko", geo["taziskove_wgs84"], "| budova OSM", geo["budova_osm_plocha_m2"], "m²")


if __name__ == "__main__":
    main()
