#!/usr/bin/env python3
"""Označenie renderov a ilustračného AI obrazu pásom s popisom (pravidlo 6 v CLAUDE.md).

Vstup: studia/vizualizacia/surove/*.png (rendery zo scény a výstup generátora obrazu).
Výstup: studia/vizualizacia/<meno>.jpg s pásom na spodnom okraji. Surové súbory sa nemenia,
takže skript možno spúšťať opakovane.
Navyše uloží render-titul.jpg (render č. 1 bez pásu) pre titulnú stranu štúdie, kde popis nesie text pod obrázkom.
"""
import os

from PIL import Image, ImageDraw, ImageFont

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZDROJ = os.path.join(KOREN, "studia", "vizualizacia", "surove")
VON = os.path.join(KOREN, "studia", "vizualizacia")
PISMO = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
PISMO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

RENDER = ("HMOTOVÁ ŠTÚDIA – NIE JE PROJEKTOVÁ DOKUMENTÁCIA",
          "Variant C – render hmôt z dát štúdie (vypocet/kapacita.json). Hranica areálu orientačná; "
          "výšky okolitých budov odhad; stromy ilustračné; terén zobrazený ako rovina.")
AI = ("ILUSTRAČNÝ OBRAZ VYTVORENÝ GENERÁTOROM (AI) – NIE JE NÁVRH ARCHITEKTA ANI PROJEKTOVÁ DOKUMENTÁCIA",
      "Zo štúdie je prevzatá len poloha, pôdorys a výška hmôt variantu C. Fasády, okná, strechy, okolitú zástavbu, "
      "lávku cez tok, zeleň a ďalšie detaily doplnil generátor – nezodpovedajú skutočnosti ani návrhu.")
TITUL = "3d-01-nadhlad-juhozapad.png"
SUBORY = {
    "3d-01-nadhlad-juhozapad.png": ("Nadhľad od juhozápadu", RENDER),
    "3d-02-pohlad-z-urovne-ulice.png": ("Pohľad z úrovne ulice od juhozápadu", RENDER),
    "3d-03-nadhlad-juhovychod.png": ("Nadhľad od juhovýchodu, spoza toku", RENDER),
    "ai-01-ilustracia-nadhlad.png": ("Nadhľad od juhozápadu", AI),
}


def zalom(d, text, font, sirka):
    riadky, r = [], ""
    for slovo in text.split():
        skus = (r + " " + slovo).strip()
        if d.textlength(skus, font=font) <= sirka:
            r = skus
        else:
            riadky.append(r)
            r = slovo
    return riadky + [r]


def main():
    for meno, (pohlad, (nadpis, popis)) in SUBORY.items():
        cesta = os.path.join(ZDROJ, meno)
        if not os.path.exists(cesta):
            print("   chýba:", meno)
            continue
        im = Image.open(cesta).convert("RGB")
        w, h = im.size
        m = w / 1600.0
        f1 = ImageFont.truetype(PISMO_B, round(17 * m))
        f2 = ImageFont.truetype(PISMO, round(14 * m))
        okraj = round(18 * m)
        d = ImageDraw.Draw(im)
        riadky = zalom(d, pohlad + ". " + popis, f2, w - 2 * okraj)
        vyska = round(14 * m) + round(24 * m) + len(riadky) * round(20 * m) + round(10 * m)
        von = Image.new("RGB", (w, h + vyska), (255, 255, 255))
        von.paste(im, (0, 0))
        d = ImageDraw.Draw(von)
        d.rectangle([0, h, w, h + round(3 * m)], fill=(190, 40, 40))
        y = h + round(14 * m)
        d.text((okraj, y), nadpis, font=f1, fill=(150, 20, 20))
        y += round(26 * m)
        for r in riadky:
            d.text((okraj, y), r, font=f2, fill=(40, 40, 40))
            y += round(20 * m)
        ciel = os.path.join(VON, os.path.splitext(meno)[0] + ".jpg")
        von.save(ciel, quality=90)
        print("   studia/vizualizacia/" + os.path.basename(ciel), von.size)
        if meno == TITUL:      # render bez pásu – popis nesie titulná strana štúdie
            im.save(os.path.join(VON, "render-titul.jpg"), quality=90)
            print("   studia/vizualizacia/render-titul.jpg", im.size)


if __name__ == "__main__":
    main()
