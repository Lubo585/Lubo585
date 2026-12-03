# Fotografie škôl v okolí areálu

Fotografie budov škôl a školských zariadení stiahnuté 3. 12. 2026 z verejných webových
stránok. Samotné fotografie (`*.jpg`) **nie sú v repozitári** – autorské práva patria ich
autorom a prevádzkovateľom webov. V repozitári je len záznam `zaznam.json`.

## Záznam (`zaznam.json`)

Pre každú školu: názov, súbor, adresa stránky a obrázka, autor (ak je uvedený), stav práv,
dátum stiahnutia, rozmer, poznámka o tom, čo fotografia zobrazuje a ako bola budova
identifikovaná. Polia pre štúdiu: `ciel` (kód cieľa v `podklady/poloha/dostupnost.json`),
`do_studie`, `popis`, `zdroj_kratko`, `rok`, `poznamka_studia`, pri nezaradených `dovod`.

## Stav

- Stiahnutých je 13 fotografií; do štúdie je zaradených 9 (strana 4), pri ktorých je
  identifikácia budovy spoľahlivá.
- Nezaradené: ZŠ Podsadek 140 (nepriama identifikácia), Spojená škola sv. Anny (fotografia
  z obdobia predchádzajúceho užívateľa budovy, štylizovaná), Spojená škola Jarmočná 108
  (adresa pri fotografii nie je uvedená), Centrum voľného času (fotografia zobrazuje Kino Tatra).
- MŠ Komenského 8: fotografia budovy sa nenašla.
- Hľadalo sa na weboch škôl, mesta, regionálnych médií a na Wikimedia Commons; fotografia
  s voľnou licenciou sa nenašla ani pri jednej škole.
- Fotografie s rozpoznateľnými osobami alebo čitateľnými evidenčnými číslami vozidiel sa
  nepoužili.

## Práva

**Žiadna fotografia nemá voľnú licenciu.** Uvedenie zdroja pri fotografii súhlas nositeľa
práv nenahrádza. Pred odoslaním štúdie si vlastník vyžiada súhlas, fotografie nahradí
vlastnými, alebo ich vypustí prepínačom `FOTO_SKOL = False` v `skripty/dokumenty.py`
(`studia/PRED-ODOSLANIM.md`, bod 3).

## Použitie

`skripty/foto_skoly.py` vytvorí zmenšené kópie zaradených fotografií v `studia/foto-skoly/`
(tiež mimo repozitára); `skripty/dokumenty.py` ich vloží na stranu „Okolie areálu – letecký
záber a školy“. Ak fotografie chýbajú, strana sa zostaví bez nich.
