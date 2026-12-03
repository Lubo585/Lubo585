#!/usr/bin/env python3
"""Označenie renderov a realistických obrazov z generátora pásom s popisom (pravidlo 6 v CLAUDE.md).

Vstup: studia/vizualizacia/surove/*.png
  <V>-render.png          render 3D modelu hmôt variantu V (A, B, C), nadhľad od juhozápadu
  C-render-vychod.png     render variantu C od juhovýchodu
  <V>-realisticky.png     realistický obraz, ktorý z renderu vytvoril generátor obrazu (AI)
  C-realisticky-vychod.png
Výstup: studia/vizualizacia/<meno>.jpg s pásom na spodnom okraji; pri renderoch navyše <meno>-maly.jpg
s jedným riadkom väčším písmom (na malé náhľady v štúdii). Surové súbory sa nemenia,
takže skript možno spúšťať opakovane. Ak surový súbor chýba, ponechá sa už označený obrázok.
"""
import os

from PIL import Image, ImageDraw, ImageFont

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZDROJ = os.path.join(KOREN, "studia", "vizualizacia", "surove")
VON = os.path.join(KOREN, "studia", "vizualizacia")
PISMO = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
PISMO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SIRKA_AI = 2400          # realistické obrazy sa zmenšia na túto šírku (veľkosť PDF)
OZN = "HMOTOVÁ ŠTÚDIA – NIE JE PROJEKTOVÁ DOKUMENTÁCIA"

POPIS_RENDER = ("render 3D modelu hmôt z dát štúdie. Hranica areálu je orientačná, výšky okolitých budov sú odhad, "
                "stromy a vozidlá sú ilustračné, terén je zobrazený ako rovina.")
POPIS_AI = ("realistický obraz vytvoril generátor obrazu (AI) z renderu 3D modelu. Zo štúdie sú prevzaté polohy, pôdorysy, výšky "
            "a počty podlaží domov, cesty a plochy v areáli. Fasády, okná, materiály, zeleň a okolie doplnil generátor – "
            "nie sú návrhom architekta a nezodpovedajú skutočnosti.")
POHLAD = {"": "nadhľad od juhozápadu", "-vychod": "nadhľad od juhovýchodu, spoza toku"}


def subory():
    von = []
    for v, pohlady in (("C", ("", "-vychod")), ("A", ("",)), ("B", ("",))):
        for p in pohlady:
            von.append((f"{v}-render{p}", f"Variant {v}, {POHLAD[p]} – {POPIS_RENDER}", f"Variant {v} – render 3D modelu hmôt", False))
            von.append((f"{v}-realisticky{p}", f"Variant {v}, {POHLAD[p]} – {POPIS_AI}", None, True))
    return von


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


def s_pasom(im, nadpis, popis, mierka=1.0):
    """Vráti obrázok s bielym pásom pod ním: červená linka, tučný nadpis, voliteľne popis."""
    w, h = im.size
    m = w / 1600.0 * mierka
    f1 = ImageFont.truetype(PISMO_B, round(21 * m))
    f2 = ImageFont.truetype(PISMO, round(18 * m))
    okraj = round(18 * w / 1600.0)
    d = ImageDraw.Draw(im)
    nadpisy = zalom(d, nadpis, f1, w - 2 * okraj)
    riadky = zalom(d, popis, f2, w - 2 * okraj) if popis else []
    vyska = round(12 * m) + len(nadpisy) * round(28 * m) + len(riadky) * round(24 * m) + round(10 * m)
    von = Image.new("RGB", (w, h + vyska), (255, 255, 255))
    von.paste(im, (0, 0))
    d = ImageDraw.Draw(von)
    d.rectangle([0, h, w, h + max(3, round(3 * m))], fill=(190, 40, 40))
    y = h + round(12 * m)
    for r in nadpisy:
        d.text((okraj, y), r, font=f1, fill=(150, 20, 20))
        y += round(28 * m)
    for r in riadky:
        d.text((okraj, y), r, font=f2, fill=(40, 40, 40))
        y += round(24 * m)
    return von


def main():
    for meno, popis, kratky, je_ai in subory():
        cesta = os.path.join(ZDROJ, meno + ".png")
        if not os.path.exists(cesta):
            stav = "ponechaný označený obrázok" if os.path.exists(os.path.join(VON, meno + ".jpg")) else "CHÝBA"
            print(f"   surový súbor {meno}.png nie je k dispozícii – {stav}")
            continue
        im = Image.open(cesta).convert("RGB")
        if je_ai and im.size[0] > SIRKA_AI:
            im = im.resize((SIRKA_AI, round(im.size[1] * SIRKA_AI / im.size[0])), Image.LANCZOS)
        nadpis = (OZN + " · ILUSTRAČNÝ OBRAZ Z GENERÁTORA (AI)") if je_ai else OZN
        von = s_pasom(im, nadpis, popis[0].upper() + popis[1:])
        von.save(os.path.join(VON, meno + ".jpg"), quality=88)
        print(f"   studia/vizualizacia/{meno}.jpg", von.size)
        if kratky:      # malý náhľad: jeden riadok väčším písmom
            maly = s_pasom(im, OZN + " · " + kratky, None, mierka=1.9)
            maly.save(os.path.join(VON, meno + "-maly.jpg"), quality=86)
            print(f"   studia/vizualizacia/{meno}-maly.jpg", maly.size)


if __name__ == "__main__":
    main()
