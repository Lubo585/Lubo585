#!/usr/bin/env python3
"""Dostupnosť škôl a služieb z areálu Levočská 11.

1. Pešie trasy (a trasa autom do Kolačkova) z verejnej inštancie OSRM nad dátami OpenStreetMap
   (routing.openstreetmap.de). Odpovede sa ukladajú do podklady/poloha/trasy-cache.json,
   aby bol výpočet opakovateľný aj bez siete.
2. Izochróny 5 / 10 / 15 minút chôdze – vlastný výpočet (Dijkstra) nad sieťou ciest a chodníkov
   z podklady/osm/mesto.json.

Rýchlosť chôdze je ODHAD štúdie (vstup nižšie). Výstup: podklady/poloha/dostupnost.json
"""
import heapq
import json
import math
import os
import sys
import time
import urllib.request

from shapely.geometry import LineString, Point, mapping
from shapely.ops import unary_union, substring

sys.path.insert(0, os.path.dirname(__file__))
from osm_util import TR, TR_INV

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POL = os.path.join(KOREN, "podklady", "poloha")
CACHE = os.path.join(POL, "trasy-cache.json")

RYCHLOST_KMH = 4.5      # odhad – pomalšia chôdza (deti, rodičia s kočíkom); bežne sa uvádza 4 – 5 km/h
M_ZA_MIN = RYCHLOST_KMH * 1000 / 60
IZO_MIN = [5, 10, 15]

# Východisko: budova Levočská 345/11 (ťažisko pôdorysu v OSM); OSRM ho priradí k najbližšej ceste.
START = {"lat": 49.29576, "lon": 20.69027, "zdroj": "OSM / Nominatim – adresný bod Levočská 345/11"}

N = "Nominatim (OSM) – adresný bod"
O = "OSM – objekt školy"
# typ: ms, zs, spec, ss, ine (iné školské zariadenia), sluzba
CIELE = [
    # --- materské školy ---
    ("ms-tatranska", "MŠ Tatranská 21 (obvodná MŠ pre Levočskú ulicu)", "ms", "Tatranská 21", 49.29710, 20.68025, N),
    ("ms-zavodou", "MŠ Tatranská – elokované pracovisko Za vodou 14", "ms", "Za vodou 14", 49.29774, 20.69222, N),
    ("ms-vsetinska", "MŠ Vsetínska 36", "ms", "Vsetínska 36", 49.29315, 20.67773, N),
    ("ms-komenskeho", "MŠ Vsetínska – elokované pracovisko Komenského 8", "ms", "Komenského 8", 49.29700, 20.67883, N),
    ("ms-cirkevna", "MŠ sv. Cyrila a Metoda (cirkevná Spojená škola)", "ms", "Štúrova 383/3", 49.29452, 20.68773, N),
    # --- základné školy ---
    ("zs-levocska", "ZŠ Levočská 6 (obvodná ZŠ pre Levočskú 11)", "zs", "Levočská 6", 49.29986, 20.68946, O),
    ("zs-zavodou", "ZŠ Za vodou 14", "zs", "Za vodou 14", 49.29767, 20.69224, O),
    ("zs-komenskeho", "ZŠ Komenského 6", "zs", "Komenského 6", 49.29594, 20.67869, O),
    ("zs-cirkevna", "ZŠ sv. Cyrila a Metoda (cirkevná Spojená škola)", "zs", "Štúrova 383/3", 49.29457, 20.68783, O),
    ("zs-podsadek", "ZŠ Podsadek 140", "zs", "Podsadek 140", 49.30871, 20.70772, O),
    # --- špeciálne školy a triedy ---
    ("sp-levocska22", "ZŠ Podsadek – elokované pracovisko Levočská 22 (špeciálne triedy)", "spec", "Levočská 356/22", 49.29352, 20.68886, N),
    ("sp-anny", "Spojená škola sv. Anny (cirkevná špeciálna škola)", "spec", "Levočská 374/40", 49.28769, 20.68893, N),
    # --- stredné školy ---
    ("ss-cgsm", "Gymnázium sv. Mikuláša (cirkevná Spojená škola)", "ss", "Štúrova 383/3", 49.29457, 20.68783, O),
    ("ss-gtv", "Gymnázium Terézie Vansovej", "ss", "17. novembra 6", 49.30208, 20.68606, O),
    ("ss-jarmocna", "Spojená škola Jarmočná 108 (obchodná akadémia a SOŠ)", "ss", "Jarmočná 108", 49.30449, 20.69950, O),
    ("ss-bielavoda", "Súkromná spojená škola Biela voda – elokované pracovisko", "ss", "Podsadek 1346/32A", 49.30797, 20.70782, O),
    # --- iné školské zariadenia ---
    ("in-zus", "ZUŠ Jána Melkoviča", "ine", "Okružná 9", 49.29846, 20.68569, N),
    ("in-cvc", "Centrum voľného času", "ine", "Farbiarska 35", 49.30348, 20.69186, N),
    ("in-cpp", "Centrum poradenstva a prevencie", "ine", "Levočská 341/7", 49.30017, 20.69044, N),
    # --- služby ---
    ("sl-nemocnica", "Ľubovnianska nemocnica (areál, Obrancov mieru 3)", "sluzba", "Obrancov mieru 3", 49.29752, 20.68788, N),
    ("sl-poliklinika", "Poliklinika (detské ambulancie)", "sluzba", "Obrancov mieru 1500/23", 49.29768, 20.68867, N),
    ("sl-namestie", "Centrum – Námestie sv. Mikuláša", "sluzba", "Námestie sv. Mikuláša", 49.30210, 20.68970, "OSM – ulica Námestie sv. Mikuláša (stred)"),
    ("sl-msu", "Mestský úrad", "sluzba", "Obchodná 1", 49.30146, 20.68874, "OSM – objekt úradu"),
    ("sl-ou", "Okresný úrad", "sluzba", "Nám. gen. Štefánika 1", 49.29934, 20.68709, N),
    ("sl-upsvar", "Úrad práce, sociálnych vecí a rodiny", "sluzba", "Farbiarska 57", 49.30304, 20.68809, N),
    ("sl-kc", "Komunitné centrum mesta", "sluzba", "Továrenská 1", 49.30793, 20.68309, N),
    ("sl-bus", "Autobusová stanica", "sluzba", "Továrenská", 49.30840, 20.68429, "OSM – autobusová stanica"),
    ("sl-vlak", "Železničná stanica", "sluzba", "–", 49.30833, 20.68020, "OSM – stanica"),
    ("sl-zastavka", "Najbližšia autobusová zastávka na Levočskej ulici (podľa OSM)", "sluzba", "Levočská", 49.29891, 20.69035, "OSM – zastávka (bez názvu)"),
]
KOLACKOV = {"nazov": "Kolačkov (stred obce)", "lat": 49.26258, "lon": 20.62871, "zdroj": "OSM – sídlo Kolačkov"}
ZS_NOVA_LUBOVNA = {"nazov": "ZŠ s MŠ Nová Ľubovňa 493", "lat": 49.27760, "lon": 20.68231, "zdroj": O}

CHODZA = {"footway", "service", "residential", "track", "tertiary", "primary", "path", "steps", "cycleway",
          "pedestrian", "living_street", "unclassified", "tertiary_link", "primary_link", "secondary", "corridor"}


def osrm(profil, a, b, cache):
    kluc = f"{profil}:{a[0]:.5f},{a[1]:.5f};{b[0]:.5f},{b[1]:.5f}"
    if kluc in cache:
        return cache[kluc]
    url = (f"https://routing.openstreetmap.de/routed-{profil}/route/v1/{'foot' if profil == 'foot' else 'driving'}/"
           f"{a[1]:.5f},{a[0]:.5f};{b[1]:.5f},{b[0]:.5f}?overview=full&geometries=geojson")
    for pokus in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "studia-dostupnosti/1.0"})
            j = json.load(urllib.request.urlopen(req, timeout=40))
            r = j["routes"][0]
            cache[kluc] = {"vzdialenost_m": r["distance"], "trvanie_osrm_s": r["duration"],
                           "geometria": r["geometry"]["coordinates"]}
            json.dump(cache, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False)
            time.sleep(1.0)
            return cache[kluc]
        except Exception as e:  # sieť
            print("  opakujem", kluc, e)
            time.sleep(3 * (pokus + 1))
    return None


def graf_chodze():
    J = json.load(open(os.path.join(KOREN, "podklady", "osm", "mesto.json"), encoding="utf-8"))
    hrany = {}
    useky = []
    for e in J["elements"]:
        if e["type"] != "way" or e.get("tags", {}).get("highway") not in CHODZA:
            continue
        if e["tags"].get("access") in ("private", "no") or e["tags"].get("foot") == "no":
            continue
        g = e.get("geometry") or []
        pts = [TR.transform(p["lon"], p["lat"]) for p in g]
        for i in range(len(pts) - 1):
            a = (round(pts[i][0], 1), round(pts[i][1], 1))
            b = (round(pts[i + 1][0], 1), round(pts[i + 1][1], 1))
            d = math.dist(a, b)
            if d == 0:
                continue
            hrany.setdefault(a, []).append((b, d))
            hrany.setdefault(b, []).append((a, d))
            useky.append((a, b, d))
    return hrany, useky, J.get("osm3s", {}).get("timestamp_osm_base")


def izochrony(hrany, useky, start_xy):
    uzly = list(hrany)
    s = min(uzly, key=lambda n: math.dist(n, start_xy))
    dist = {s: math.dist(s, start_xy)}
    pq = [(dist[s], s)]
    lim = max(IZO_MIN) * M_ZA_MIN
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist.get(u, 1e18) or d > lim:
            continue
        for v, w in hrany[u]:
            nd = d + w
            if nd < dist.get(v, 1e18) and nd <= lim + 200:
                dist[v] = nd
                heapq.heappush(pq, (nd, v))
    vysl = {}
    for m in IZO_MIN:
        L = m * M_ZA_MIN
        ciary = []
        for a, b, d in useky:
            da, db = dist.get(a), dist.get(b)
            if da is None and db is None:
                continue
            da = 1e18 if da is None else da
            db = 1e18 if db is None else db
            if da <= L and db <= L:
                ciary.append(LineString([a, b]))
            elif da < L:
                ciary.append(substring(LineString([a, b]), 0, L - da))
            elif db < L:
                ciary.append(substring(LineString([b, a]), 0, L - db))
        plocha = unary_union(ciary).buffer(25).buffer(20).buffer(-20)   # 25 m pás okolo dosiahnuteľných úsekov
        if plocha.geom_type != "Polygon":
            plocha = max(plocha.geoms, key=lambda g: g.area)
        plocha = plocha.simplify(3)
        vysl[m] = {"polygon_wgs84": [[round(c, 6) for c in TR_INV.transform(x, y)] for x, y in plocha.exterior.coords],
                   "plocha_ha": round(plocha.area / 10000, 1), "dosah_m": round(L)}
    return vysl, dist


def main():
    os.makedirs(POL, exist_ok=True)
    cache = json.load(open(CACHE, encoding="utf-8")) if os.path.exists(CACHE) else {}
    a = (START["lat"], START["lon"])
    hrany, useky, osm_cas = graf_chodze()
    izo, _ = izochrony(hrany, useky, TR.transform(START["lon"], START["lat"]))

    ciele = []
    for kod, nazov, typ, adresa, lat, lon, zdroj in CIELE:
        r = osrm("foot", a, (lat, lon), cache)
        vzd_vzdusna = math.dist(TR.transform(START["lon"], START["lat"]), TR.transform(lon, lat))
        z = {"kod": kod, "nazov": nazov, "typ": typ, "adresa": adresa, "lat": lat, "lon": lon, "zdroj_polohy": zdroj,
             "vzdusna_ciara_m": round(vzd_vzdusna)}
        if r:
            z["pesia_trasa_m"] = int(round(r["vzdialenost_m"], -1))
            z["cas_min"] = int(math.ceil(r["vzdialenost_m"] / M_ZA_MIN))
            z["cas_osrm_min"] = round(r["trvanie_osrm_s"] / 60, 1)
            z["trasa_wgs84"] = [[round(x, 6), round(y, 6)] for x, y in r["geometria"]]
        ciele.append(z)
        print(f"{nazov[:55]:55s} {z.get('pesia_trasa_m', '–'):>6} m  {z.get('cas_min', '–'):>3} min  (vzdušne {z['vzdusna_ciara_m']} m)")

    kol = {}
    for profil in ("car", "foot"):
        r = osrm(profil, a, (KOLACKOV["lat"], KOLACKOV["lon"]), cache)
        if r:
            kol[profil] = {"vzdialenost_km": round(r["vzdialenost_m"] / 1000, 1), "trvanie_osrm_min": round(r["trvanie_osrm_s"] / 60)}
            if profil == "car":
                kol["trasa_wgs84"] = [[round(x, 6), round(y, 6)] for x, y in r["geometria"]]
    nl = osrm("car", a, (ZS_NOVA_LUBOVNA["lat"], ZS_NOVA_LUBOVNA["lon"]), cache)

    vysl = {
        "_poznamka": "Generované skriptom skripty/dostupnost.py. Trasy: OSRM nad dátami OpenStreetMap "
                     "(routing.openstreetmap.de), © prispievatelia OpenStreetMap (ODbL). Časy chôdze = dĺžka trasy / rýchlosť.",
        "start": START,
        "rychlost_chodze_kmh": {"hodnota": RYCHLOST_KMH, "zdroj": "odhad – pomalšia chôdza (deti, rodičia s kočíkom)"},
        "metre_za_minutu": M_ZA_MIN,
        "osm_stav_dat": osm_cas,
        "ciele": ciele,
        "kolackov": {**KOLACKOV, **kol},
        "zs_nova_lubovna": {**ZS_NOVA_LUBOVNA, "autom_km": round(nl["vzdialenost_m"] / 1000, 1) if nl else None},
        "izochrony": {str(k): v for k, v in izo.items()},
    }
    json.dump(vysl, open(os.path.join(POL, "dostupnost.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Kolačkov:", kol.get("car"), kol.get("foot"), "| izochróny ha:", {k: v["plocha_ha"] for k, v in izo.items()})


if __name__ == "__main__":
    main()
