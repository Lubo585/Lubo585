#!/usr/bin/env python3
"""Fotografie škôl do štúdie: zmenšené kópie fotografií, ktoré sú podľa záznamu zaradené do štúdie.

Vstup:  podklady/foto-skoly/zaznam.json   zoznam fotografií so zdrojom, autorom, stavom práv a poznámkou
        podklady/foto-skoly/<súbor>.jpg    stiahnuté fotografie (nie sú v repozitári – autorské práva tretích osôb)
Výstup: studia/foto-skoly/<kod>.jpg       kópie zmenšené na šírku najviac 900 px (nie sú v repozitári)

Fotografie sa neupravujú inak než zmenšením. Ak fotografia chýba, skript ju preskočí – štúdia sa potom
zostaví bez nej (pozri skripty/dokumenty.py, funkcia strana_okolie).
"""
import json
import os

from PIL import Image

KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZDROJ = os.path.join(KOREN, "podklady", "foto-skoly")
VON = os.path.join(KOREN, "studia", "foto-skoly")
SIRKA = 900


def zaznam():
    cesta = os.path.join(ZDROJ, "zaznam.json")
    if not os.path.exists(cesta):
        return []
    with open(cesta, encoding="utf-8") as f:
        return json.load(f)


def main():
    os.makedirs(VON, exist_ok=True)
    n = 0
    for r in zaznam():
        if not r.get("do_studie"):
            continue
        cesta = os.path.join(ZDROJ, r["subor"])
        if not os.path.exists(cesta):
            print(f"   {r['subor']}: fotografia nie je k dispozícii – preskočené")
            continue
        im = Image.open(cesta).convert("RGB")
        if im.size[0] > SIRKA:
            im = im.resize((SIRKA, round(im.size[1] * SIRKA / im.size[0])), Image.LANCZOS)
        im.save(os.path.join(VON, r["kod"] + ".jpg"), quality=86)
        n += 1
    print(f"   studia/foto-skoly/: {n} fotografií")


if __name__ == "__main__":
    main()
