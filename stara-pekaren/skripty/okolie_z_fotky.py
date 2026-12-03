#!/usr/bin/env python3
"""Okolie areálu podľa leteckého záberu z Google Maps (satelitná vrstva).

Vstupy (nie sú v repozitári – chránené autorským právom, pozri podklady/foto-okolie/README.md):
  podklady/foto-okolie/sat-okolie-detail.png + .json   záber cca 900 × 900 m, sever hore, stred v areáli
  podklady/foto-okolie/sat-okolie-siroke.png + .json   záber cca 3,5 × 3,5 km (pozadie scény)
  podklady/osm/budovy-okolie.json                       pôdorysy budov (OpenStreetMap, ODbL)

Výstupy:
  podklady/okolie-z-fotky.json            odvodené údaje pre 3D scénu: poloha záberov v súradniciach scény,
                                          trieda farby strechy každej budovy, polohy stromov (ODHAD z farby záberu)
  studia/letecky-zaber-okolie.jpg         záber okolia s vyznačeným areálom a školami (obrázok do štúdie)
  studia/letecky-zaber-areal.jpg          záber areálu a bezprostredného okolia zblízka (obrázok do štúdie)
  studia/foto-skoly/<kod>-zaber.jpg       výrez záberu pri škole, ku ktorej sa nenašla fotografia (podklady/foto-okolie/sat-<kod>.png)
  studia/vizualizacia/surove/<V>-zaber*.png   render 3D modelu s leteckým záberom podloženým pod terén (funkcia podloz_zaber);
                                          vyžaduje prechody <V>-render*-maska.png a <V>-render*-tien.png z renderu scény

Ak záber chýba, skript nič nemení – reťazec potom použije uložený súbor podklady/okolie-z-fotky.json.
"""
import json
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from osm_util import TR                         # noqa: E402
from vizualizacia_3d import lokalna_sustava     # noqa: E402

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOTO = os.path.join(KOREN, "podklady", "foto-okolie")
SUROVE = os.path.join(KOREN, "studia", "vizualizacia", "surove")
PISMO = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
PISMO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
# triedy farby strechy (index → farba materiálu v šablóne scény)
STRECHY = ["červená škridla", "svetlá škridla", "tmavohnedá", "tmavosivá", "sivá", "svetlá"]


def nacitaj(*c):
    with open(os.path.join(KOREN, *c), encoding="utf-8") as f:
        return json.load(f)


class Zaber:
    """Záber so severom hore: prevod medzi pixelmi a súradnicami scény."""

    def __init__(self, meno, uv, z_uv):
        self.info = nacitaj("podklady", "foto-okolie", meno + ".json")
        self.im = Image.open(os.path.join(FOTO, meno + ".png")).convert("RGB")
        self.n = self.im.size[0]
        text, px = self.info["mierka"]["text"], float(self.info["mierka"]["px"])
        metrov = float(text.replace("km", "").replace("m", "").replace(",", ".").strip()) * (1000 if "km" in text else 1)
        self.mpp = metrov / px                      # metrov na pixel podľa mierky mapy
        lat, lon = self.info["stred_wgs84"]
        self.x0, self.y0 = TR.transform(lon, lat)
        self.kon = math.radians((lon - 21.0) * math.sin(math.radians(lat)))     # meridiánová konvergencia UTM 34N
        self.uv, self.z_uv = uv, z_uv

    def px(self, q):                                # súradnice scény → pixel
        x, y = self.z_uv(q)
        dx, dy = x - self.x0, y - self.y0
        e = dx * math.cos(self.kon) - dy * math.sin(self.kon)
        n = dx * math.sin(self.kon) + dy * math.cos(self.kon)
        return (self.n / 2 + e / self.mpp, self.n / 2 - n / self.mpp)

    def scena(self, p):                             # pixel → súradnice scény
        e, n = (p[0] - self.n / 2) * self.mpp, (self.n / 2 - p[1]) * self.mpp
        dx = e * math.cos(self.kon) + n * math.sin(self.kon)
        dy = -e * math.sin(self.kon) + n * math.cos(self.kon)
        return self.uv((self.x0 + dx, self.y0 + dy))

    def rohy(self, x0=0, y0=0, x1=None, y1=None):   # rohy výrezu v scéne: ľavý dolný, pravý dolný, pravý horný, ľavý horný
        x1, y1 = self.n if x1 is None else x1, self.n if y1 is None else y1
        return [[round(c, 2) for c in self.scena(p)] for p in ((x0, y1), (x1, y1), (x1, y0), (x0, y0))]


def trieda_strechy(rgb):
    r, g, b = [c / 255.0 for c in rgb]
    jas = (r + g + b) / 3
    if r > g * 1.15 and r > b * 1.12:               # teplé odtiene – škridla
        if jas < 0.27:
            return 2
        return 1 if jas > 0.50 else 0
    if jas < 0.30:
        return 3
    return 4 if jas < 0.58 else 5


def budovy_scena(uv):
    d = nacitaj("podklady", "osm", "budovy-okolie.json")
    von = []
    for b in d["budovy"]:
        pts = [uv(TR.transform(lon, lat)) for lon, lat in b["ll"]]
        if len(pts) >= 4:
            g = Polygon(pts).buffer(0)
            if not g.is_empty and g.geom_type == "Polygon":
                von.append((b, g))
    return von


def main():
    if not os.path.exists(os.path.join(FOTO, "sat-okolie-detail.png")):
        print("   záber podklady/foto-okolie/sat-okolie-detail.png nie je k dispozícii – ponechávam podklady/okolie-z-fotky.json")
        return
    ways, uv, z_uv = lokalna_sustava()
    G = nacitaj("podklady", "geometria.json")
    areal = Polygon([(v, u) for u, v in G["hranica_uv"]])
    Z = Zaber("sat-okolie-detail", uv, z_uv)
    A = np.asarray(Z.im, dtype=np.float32)
    stvorec = Polygon(Z.rohy())
    budovy = budovy_scena(uv)

    # --- farba striech: priemer farby záberu vnútri pôdorysu ---
    strechy, pocty, nie_su = {}, [0] * len(STRECHY), []
    for b, g in budovy:
        if not g.centroid.within(stvorec):
            continue
        vn = g.buffer(-1.0)
        vn = g if vn.is_empty or vn.geom_type != "Polygon" else vn
        body = [Z.px(p) for p in vn.exterior.coords]
        x0, y0 = int(min(p[0] for p in body)), int(min(p[1] for p in body))
        x1, y1 = int(max(p[0] for p in body)) + 1, int(max(p[1] for p in body)) + 1
        if x0 < 0 or y0 < 0 or x1 > Z.n or y1 > Z.n:
            continue
        maska = Image.new("L", (x1 - x0, y1 - y0), 0)
        ImageDraw.Draw(maska).polygon([(p[0] - x0, p[1] - y0) for p in body], fill=255)
        mk = np.asarray(maska) > 0
        if mk.sum() < 4:
            continue
        vyrez = A[y0:y1, x0:x1][mk]
        zelen = ((vyrez[:, 1] > vyrez[:, 0] * 1.05) & (vyrez[:, 1] > vyrez[:, 2] * 1.05)).mean()
        if zelen > 0.7:                             # v pôdoryse je na zábere zeleň – budova na zábere nie je (alebo je pod stromami)
            nie_su.append(b["id"])
            continue
        t = trieda_strechy(vyrez.mean(axis=0))
        strechy[b["id"]] = t
        pocty[t] += 1

    # --- stromy: ODHAD z farby záberu (tmavá sýta zeleň = koruny), mimo budov a areálu ---
    random.seed(41)
    R, Gc, Bc = A[..., 0], A[..., 1], A[..., 2]
    jas = (R + Gc + Bc) / 3.0
    koruna = (Gc > R * 1.15) & (Gc > Bc * 1.08) & (jas > 25) & (jas < 88)
    # podiel „korunových“ pixelov v okne 11 × 11 px (integrálny obraz)
    k = 5
    I = np.pad(koruna.astype(np.float32), ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    prekazky = unary_union([g.buffer(2.0) for _, g in budovy] + [areal.buffer(4.0)])
    stromy, krok = [], 9.0
    n_kr = int(Z.n * Z.mpp / krok)
    for iy in range(n_kr):
        for ix in range(n_kr):
            px = ((ix + 0.5 + random.uniform(-0.3, 0.3)) * krok / Z.mpp, (iy + 0.5 + random.uniform(-0.3, 0.3)) * krok / Z.mpp)
            cx, cy = int(px[0]), int(px[1])
            if cx - k < 0 or cy - k < 0 or cx + k + 1 > Z.n or cy + k + 1 > Z.n:
                continue
            podiel = (I[cy + k + 1, cx + k + 1] - I[cy - k, cx + k + 1] - I[cy + k + 1, cx - k] + I[cy - k, cx - k]) / (2 * k + 1) ** 2
            if podiel < 0.55:
                continue
            q = Z.scena(px)
            if prekazky.contains(Point(q)):
                continue
            stromy.append([round(q[0], 1), round(q[1], 1), round(random.uniform(8.0, 14.0), 1)])

    S = Zaber("sat-okolie-siroke", uv, z_uv) if os.path.exists(os.path.join(FOTO, "sat-okolie-siroke.png")) else None
    von = {
        "poznamka": "Údaje odvodené z leteckého záberu Google Maps (satelitná vrstva) pre ilustračnú 3D scénu. Súradnice scény v metroch "
                    "(x k východu, y k severu). Trieda farby strechy = priemer farby záberu v pôdoryse budovy z OpenStreetMap; "
                    "budovy_mimo_zaberu = pôdorysy z OpenStreetMap, v ktorých je na zábere zeleň (do scény sa neberú); "
                    "polohy stromov sú ODHAD z farby záberu (tmavá zeleň), výšky stromov sú ilustračné.",
        "zdroj": {"url": Z.info["url"], "stiahnute": Z.info["stiahnute"], "prava": Z.info["prava"], "datum_snimania": "nezistené"},
        "triedy_striech": STRECHY,
        "foto": {"detail": {"rohy": Z.rohy(), "m_na_px": round(Z.mpp, 4), "strana_m": round(Z.n * Z.mpp, 1)}},
        "strechy": strechy, "budovy_mimo_zaberu": nie_su, "stromy": stromy}
    if S is not None:
        von["foto"]["siroke"] = {"rohy": S.rohy(), "m_na_px": round(S.mpp, 4), "strana_m": round(S.n * S.mpp, 1)}
    with open(os.path.join(KOREN, "podklady", "okolie-z-fotky.json"), "w", encoding="utf-8") as f:
        json.dump(von, f, ensure_ascii=False, separators=(",", ":"))
    print(f"   podklady/okolie-z-fotky.json: záber {von['foto']['detail']['strana_m']} m, strechy {len(strechy)} budov "
          f"({', '.join(f'{STRECHY[i]} {n}' for i, n in enumerate(pocty))}), mimo záberu {len(nie_su)}, stromov {len(stromy)}")

    podloz_vsetky(uv, z_uv)
    obrazok_do_studie(uv, z_uv, areal)
    obrazok_areal(Z, areal)
    obrazky_skol()


# --- letecký záber podložený pod render 3D modelu ---
POHLADY = (("C", "", "CAM_main"), ("C", "-vychod", "CAM_vychod"), ("A", "", "CAM_main"), ("B", "", "CAM_main"))


def premietanie(stred, kamera, w, h):
    """Stredové premietanie kamery scény (snímač 36 mm na šírku): bod scény → pixel obrazu w × h."""
    (px, py, pz), (cx, cy, cz), ohnisko = kamera
    c = np.array([stred[0] + px, stred[1] + py, pz])
    f = np.array([stred[0] + cx, stred[1] + cy, cz]) - c
    f /= np.linalg.norm(f)
    r = np.cross(f, [0.0, 0.0, 1.0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    fp = ohnisko / 36.0 * w

    def pr(bod):
        d = np.asarray(bod, float) - c
        z = d @ f
        return (w / 2 + fp * (d @ r) / z, h / 2 - fp * (d @ u) / z)
    return pr


def koeficienty(vstup, vystup):
    """Koeficienty perspektívnej transformácie pre PIL (pixel výstupu → pixel vstupu) zo štyroch dvojíc bodov."""
    a, b = [], []
    for (x, y), (xv, yv) in zip(vystup, vstup):
        a.append([x, y, 1, 0, 0, 0, -xv * x, -xv * y])
        b.append(xv)
        a.append([0, 0, 0, x, y, 1, -yv * x, -yv * y])
        b.append(yv)
    return tuple(np.linalg.solve(np.array(a, float), np.array(b, float)))


def podloz_zaber(zabery, stred, kamera, render, maska, tien, von, nasobok=2):
    """Pod render podloží letecký záber: tam, kde je v maske terén (zem, cesty, tok mimo areálu), sa namiesto
    schematického terénu vloží záber premietnutý do pohľadu kamery; tiene hmôt sa prenesú z tieňového prechodu.
    Budovy, stromy a plochy v areáli ostávajú z 3D modelu."""
    r_im = Image.open(render).convert("RGB")
    w, h = r_im.size
    m = np.asarray(Image.open(maska).convert("L"), np.float32)
    m = np.clip(m / max(1.0, m.max()), 0.0, 1.0)
    t = np.asarray(Image.open(tien).convert("L"), np.float32)
    pr = premietanie(stred, kamera, w * nasobok, h * nasobok)
    zem = [(stred[0] - 150, stred[1] - 100), (stred[0] + 200, stred[1] - 120), (stred[0] + 180, stred[1] + 220), (stred[0] - 160, stred[1] + 180)]
    podklad = Image.new("RGB", (w * nasobok, h * nasobok), (90, 110, 80))
    for z in zabery:                                            # od najširšieho po najpodrobnejší
        k = koeficienty([z.px(q) for q in zem], [pr((q[0], q[1], 0.0)) for q in zem])
        vrstva = z.im.convert("RGBA").transform((w * nasobok, h * nasobok), Image.PERSPECTIVE, k, Image.BICUBIC)
        podklad.paste(vrstva, (0, 0), vrstva.split()[3])
    podklad = podklad.resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    p = np.asarray(podklad, np.float32)
    svetlo = np.percentile(t[m > 0.9], 90) if (m > 0.9).any() else 255.0
    s = 1.0 - 0.55 * (1.0 - np.clip(t / svetlo, 0.0, 1.0))      # vrhnuté tiene hmôt (zoslabené – záber má vlastné tiene)
    p = np.clip(p * 1.12 + 6, 0, 255) * s[..., None]
    vysl = np.asarray(r_im, np.float32) * (1 - m[..., None]) + p * m[..., None]
    Image.fromarray(vysl.astype(np.uint8)).save(von)


def podloz_vsetky(uv, z_uv):
    """Pre každý pohľad štúdie, ku ktorému sú v surove/ render, maska a tieňový prechod, vytvorí <V>-zaber<pohľad>.png."""
    from vizualizacia_3d import KAMERY
    stred = nacitaj("studia", "vizualizacia", "scena.json")["stred"]
    zabery = [Zaber(n, uv, z_uv) for n in ("sat-okolie-siroke", "sat-okolie-stredne", "sat-okolie-detail")
              if os.path.exists(os.path.join(FOTO, n + ".png"))]
    for v, pohlad, kam in POHLADY:
        zaklad = os.path.join(SUROVE, f"{v}-render{pohlad}")
        if not all(os.path.exists(zaklad + k + ".png") for k in ("", "-maska", "-tien")):
            print(f"   {v}-render{pohlad}: chýba render, maska alebo tieňový prechod – záber sa nepodkladá")
            continue
        von = os.path.join(SUROVE, f"{v}-zaber{pohlad}.png")
        podloz_zaber(zabery, stred, KAMERY[kam], zaklad + ".png", zaklad + "-maska.png", zaklad + "-tien.png", von)
        print(f"   studia/vizualizacia/surove/{v}-zaber{pohlad}.png")




FARBY_TYPOV = {"ms": (230, 159, 0), "zs": (0, 114, 178), "spec": (204, 121, 167), "ss": (0, 158, 115), "ine": (122, 122, 122), "sluzba": (51, 51, 51)}
# krátke popisy pri značkách (plné názvy sú v tabuľkách štúdie a na mape škôl); číslo = číslo na mape škôl
KRATKE = {"zs-levocska": "ZŠ Levočská 6", "zs-zavodou": "ZŠ a MŠ Za vodou 14", "zs-cirkevna": "cirkevná spojená škola (MŠ, ZŠ, gymnázium)",
          "sp-levocska22": "ZŠ Podsadek – pracovisko Levočská 22", "in-zus": "ZUŠ", "in-cpp": "centrum poradenstva", "sl-nemocnica": "nemocnica",
          "sl-poliklinika": "poliklinika", "sl-ou": "okresný úrad", "sl-zastavka": "zastávka", "ss-gtv": "Gymnázium T. Vansovej",
          "sl-msu": "mestský úrad", "sl-namestie": "námestie", "ms-tatranska": "MŠ Tatranská 21", "ms-komenskeho": "MŠ Komenského 8",
          "zs-komenskeho": "ZŠ Komenského 6"}
VLAVO = {"sl-nemocnica", "in-zus"}          # popis vľavo od značky (aby sa neprekrýval so susedným)
SPOLOCNE = {"ms-zavodou": "zs-zavodou", "ms-cirkevna": "zs-cirkevna", "ss-cgsm": "zs-cirkevna"}     # tá istá budova – jedna značka


def obrazok_do_studie(uv, z_uv, areal):
    """Letecký záber s vyznačeným areálom, školami a službami v okolí (polohy z podklady/poloha/dostupnost.json)."""
    meno = "sat-okolie-stredne" if os.path.exists(os.path.join(FOTO, "sat-okolie-stredne.png")) else "sat-okolie-detail"
    Z = Zaber(meno, uv, z_uv)
    D = nacitaj("podklady", "poloha", "dostupnost.json")
    strana_m = min(1300.0, Z.n * Z.mpp)
    vyrez = int(strana_m / Z.mpp)
    ox, oy = (Z.n - vyrez) // 2, (Z.n - vyrez) // 2 - int(min(90.0, (Z.n * Z.mpp - strana_m) / 2) / Z.mpp)     # výrez posunutý k severu (školy)
    im = Z.im.crop((ox, oy, ox + vyrez, oy + vyrez))
    m = 1800 / vyrez
    im = im.resize((1800, 1800), Image.LANCZOS)
    d = ImageDraw.Draw(im, "RGBA")
    f1, f2, f3 = ImageFont.truetype(PISMO_B, 30), ImageFont.truetype(PISMO, 24), ImageFont.truetype(PISMO_B, 21)

    def p(q):
        x, y = Z.px(q)
        return ((x - ox) * m, (y - oy) * m)

    def p_ll(lon, lat):
        return p(uv(TR.transform(lon, lat)))

    hr = [p(q) for q in areal.exterior.coords]
    d.polygon(hr, fill=(255, 225, 0, 46))
    d.line(hr + [hr[0]], fill=(255, 225, 0, 255), width=6)

    def stitok(x, y, text, pismo=f2, farba=(255, 255, 255)):
        w = d.textlength(text, font=pismo)
        x = min(max(8, x), 1800 - w - 14)
        d.rectangle([x - 6, y - 5, x + w + 6, y + pismo.size + 7], fill=(0, 0, 0, 175))
        d.text((x, y), text, font=pismo, fill=farba)

    c = p((areal.centroid.x, areal.centroid.y))
    stitok(c[0] + 62, c[1] - 20, "areál Levočská 11", f1, (255, 230, 60))
    n_znaciek = 0
    for cislo, cl in enumerate(D["ciele"], 1):
        if cl["kod"] in SPOLOCNE:
            continue
        x, y = p_ll(cl["lon"], cl["lat"])
        if not (25 < x < 1775 and 25 < y < 1775):
            continue
        cisla = [str(cislo)] + [str(i) for i, c2 in enumerate(D["ciele"], 1) if SPOLOCNE.get(c2["kod"]) == cl["kod"]]
        r = 19
        d.ellipse([x - r, y - r, x + r, y + r], fill=FARBY_TYPOV[cl["typ"]] + (255,), outline=(255, 255, 255, 255), width=3)
        t = cisla[0]
        d.text((x - d.textlength(t, font=f3) / 2, y - 13), t, font=f3, fill=(255, 255, 255))
        popis = KRATKE.get(cl["kod"])
        if popis:
            if len(cisla) > 1:
                popis += " (na mape škôl č. " + ", ".join(sorted(cisla, key=int)) + ")"
            stitok(x - r - 16 - d.textlength(popis, font=f2) if cl["kod"] in VLAVO else x + r + 10, y - 16, popis)
        n_znaciek += 1
    # mierka a sever
    mx, my, dl = 40, 1800 - 70, 200.0 / Z.mpp * m
    d.rectangle([mx - 14, my - 44, mx + dl + 70, my + 30], fill=(0, 0, 0, 175))
    d.rectangle([mx, my, mx + dl / 2, my + 12], fill=(255, 255, 255, 255))
    d.rectangle([mx + dl / 2, my, mx + dl, my + 12], fill=(60, 60, 60, 255), outline=(255, 255, 255, 255), width=2)
    d.text((mx, my - 36), "0", font=f2, fill=(255, 255, 255))
    d.text((mx + dl - 20, my - 36), "200 m", font=f2, fill=(255, 255, 255))
    d.rectangle([1800 - 84, 30, 1800 - 30, 130], fill=(0, 0, 0, 175))
    d.polygon([(1800 - 57, 40), (1800 - 72, 84), (1800 - 42, 84)], fill=(255, 255, 255, 255))
    d.text((1800 - 66, 90), "S", font=f1, fill=(255, 255, 255))
    # pás so zdrojom a právami
    from oznac_vizualizacie import s_pasom
    den, mes, rok = int(Z.info["stiahnute"][8:10]), int(Z.info["stiahnute"][5:7]), Z.info["stiahnute"][:4]
    von = s_pasom(im.convert("RGB"), "LETECKÝ ZÁBER OKOLIA – Google Maps (satelitná vrstva)",
                  f"Stiahnuté {den}. {mes}. {rok}, dátum snímania nezistený; sever je hore. {Z.info['prava']}. "
                  "Žltá čiara = orientačná hranica areálu (nie je katastrálna). Značky a popisy doplnila štúdia; čísla zodpovedajú mape škôl.",
                  mierka=1.25)
    von.save(os.path.join(KOREN, "studia", "letecky-zaber-okolie.jpg"), quality=88)
    print(f"   studia/letecky-zaber-okolie.jpg {von.size}: výrez {round(strana_m)} m zo záberu {meno}, značiek {n_znaciek}")


def mierka_a_sever(d, strana, dlzka_m, px_na_m, f1, f2):
    """Grafická mierka vľavo dole a značka severu vpravo hore (sever je hore)."""
    mx, my, dl = 40, strana - 70, dlzka_m * px_na_m
    d.rectangle([mx - 14, my - 44, mx + dl + 70, my + 30], fill=(0, 0, 0, 175))
    d.rectangle([mx, my, mx + dl / 2, my + 12], fill=(255, 255, 255, 255))
    d.rectangle([mx + dl / 2, my, mx + dl, my + 12], fill=(60, 60, 60, 255), outline=(255, 255, 255, 255), width=2)
    d.text((mx, my - 36), "0", font=f2, fill=(255, 255, 255))
    d.text((mx + dl - 20, my - 36), f"{round(dlzka_m)} m", font=f2, fill=(255, 255, 255))
    d.rectangle([strana - 84, 30, strana - 30, 130], fill=(0, 0, 0, 175))
    d.polygon([(strana - 57, 40), (strana - 72, 84), (strana - 42, 84)], fill=(255, 255, 255, 255))
    d.text((strana - 66, 90), "S", font=f1, fill=(255, 255, 255))


def obrazok_areal(Z, areal, strana_m=440.0, strana=1500):
    """Záber areálu a bezprostredného okolia zblízka: hranica areálu, ulica, tok, mierka, sever, pás s právami."""
    from oznac_vizualizacie import s_pasom
    vyrez = int(strana_m / Z.mpp)
    c0 = Z.px((areal.centroid.x, areal.centroid.y))
    ox, oy = int(c0[0] - vyrez / 2), int(c0[1] - vyrez / 2)
    m = strana / vyrez
    im = Z.im.crop((ox, oy, ox + vyrez, oy + vyrez)).resize((strana, strana), Image.LANCZOS)
    d = ImageDraw.Draw(im, "RGBA")
    f1, f2 = ImageFont.truetype(PISMO_B, 30), ImageFont.truetype(PISMO, 24)

    def p(q):
        x, y = Z.px(q)
        return ((x - ox) * m, (y - oy) * m)

    hr = [p(q) for q in areal.exterior.coords]
    d.line(hr + [hr[0]], fill=(255, 225, 0, 255), width=5)

    def stitok(q, text, pismo=f2, farba=(255, 255, 255)):
        x, y = p(q)
        w = d.textlength(text, font=pismo)
        x = min(max(8, x - w / 2), strana - w - 14)
        d.rectangle([x - 6, y - 5, x + w + 6, y + pismo.size + 7], fill=(0, 0, 0, 175))
        d.text((x, y), text, font=pismo, fill=farba)

    x0, y0, x1, y1 = areal.bounds
    stitok(((x0 + x1) / 2, y1 + 22), "areál Levočská 11", f1, (255, 230, 60))
    stitok((x0 - 48, (y0 + y1) / 2 - 30), "Levočská ulica")
    stitok((x1 + 62, (y0 + y1) / 2 + 40), "tok Jakubianka")
    mierka_a_sever(d, strana, 50.0, m / Z.mpp, f1, f2)
    den, mes, rok = int(Z.info["stiahnute"][8:10]), int(Z.info["stiahnute"][5:7]), Z.info["stiahnute"][:4]
    von = s_pasom(im.convert("RGB"), "LETECKÝ ZÁBER AREÁLU – Google Maps (satelitná vrstva)",
                  f"Stiahnuté {den}. {mes}. {rok}, dátum snímania nezistený; sever je hore. {Z.info['prava']}. "
                  "Žltá čiara = orientačná hranica areálu (nie je katastrálna). Popisy doplnila štúdia.", mierka=1.25)
    von.save(os.path.join(KOREN, "studia", "letecky-zaber-areal.jpg"), quality=88)
    print(f"   studia/letecky-zaber-areal.jpg {von.size}: výrez {round(strana_m)} m")


def obrazky_skol(sirka_m=240.0, pomer=1.5, sirka=900):
    """Výrez leteckého záberu pri škole, ku ktorej sa nenašla fotografia budovy (záber sat-<kod>.png má stred v adresnom bode školy)."""
    von_dir = os.path.join(KOREN, "studia", "foto-skoly")
    for meno in sorted(os.listdir(FOTO)):
        if not (meno.startswith("sat-") and meno.endswith(".png")) or meno.startswith("sat-okolie") or meno[4:6].isdigit():
            continue
        kod = meno[4:-4]
        info = nacitaj("podklady", "foto-okolie", meno[:-4] + ".json")
        im = Image.open(os.path.join(FOTO, meno)).convert("RGB")
        text, px = info["mierka"]["text"], float(info["mierka"]["px"])
        mpp = float(text.replace("km", "").replace("m", "").replace(",", ".").strip()) * (1000 if "km" in text else 1) / px
        w, h = int(sirka_m / mpp), int(sirka_m / pomer / mpp)
        cx, cy = im.size[0] // 2, im.size[1] // 2
        v = im.crop((cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2)).resize((sirka, round(sirka / pomer)), Image.LANCZOS)
        d = ImageDraw.Draw(v, "RGBA")
        r = 26
        d.ellipse([sirka / 2 - r, sirka / pomer / 2 - r, sirka / 2 + r, sirka / pomer / 2 + r], outline=(255, 225, 0, 255), width=5)
        os.makedirs(von_dir, exist_ok=True)
        # bez pásu: v štúdii sa výrez orezáva na jednotnú výšku, práva Google sú preto v popise priamo pod obrazom
        v.save(os.path.join(von_dir, kod + "-zaber.jpg"), quality=86)
        print(f"   studia/foto-skoly/{kod}-zaber.jpg: výrez {round(sirka_m)} m, krúžok = adresný bod")


if __name__ == "__main__":
    main()
