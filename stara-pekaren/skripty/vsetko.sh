#!/usr/bin/env bash
# Celý reťazec štúdie: geometria → kapacita → dostupnosť → mapa → výkresy → dáta 3D scény → texty a PDF → kontrola.
# Spúšťaj z koreňa priečinka stara-pekaren:  bash skripty/vsetko.sh
# Prepínač --offline preskočí kroky, ktoré sťahujú dáta (OpenStreetMap, OSRM), a použije uložené súbory.
set -euo pipefail
cd "$(dirname "$0")/.."

OFFLINE=0
[ "${1:-}" = "--offline" ] && OFFLINE=1

if [ "$OFFLINE" = 0 ]; then
  echo "1/8 Geometria parciel (orientačná, do dodania exportu z katastra)"
  python3 skripty/geometria.py
else
  echo "1/8 Geometria – preskočené (--offline), používa sa podklady/geometria.json"
fi

echo "2/8 Program a kapacita"
python3 vypocet/kapacita.py

if [ "$OFFLINE" = 0 ]; then
  echo "3/8 Dostupnosť škôl a služieb (OSRM nad OpenStreetMap)"
  python3 skripty/dostupnost.py
else
  echo "3/8 Dostupnosť – preskočené (--offline), používa sa podklady/poloha/dostupnost.json"
fi

echo "4/8 Mapa škôl"
python3 skripty/mapa_skoly.py

echo "5/8 Výkresy"
python3 skripty/vykresy.py

echo "6/8 Okolie podľa leteckého záberu, dáta 3D scény, označenie 3D obrazov (varianty A, B, C), fotografie škôl"
# okolie_z_fotky.py a foto_skoly.py pracujú s podkladmi, ktoré nie sú v repozitári (zábery Google Maps, fotografie škôl);
# ak chýbajú, nič nemenia a štúdia sa zostaví bez strany s leteckým záberom a fotografiami
python3 skripty/okolie_z_fotky.py
python3 skripty/vizualizacia_3d.py
python3 skripty/oznac_vizualizacie.py
python3 skripty/foto_skoly.py

echo "7/8 Texty, HTML a PDF"
python3 skripty/dokumenty.py

echo "8/8 Kontrola čísel a zdrojov"
python3 skripty/kontrola.py
