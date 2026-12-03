"""Pomocné funkcie: načítanie OSM XML a prevod do lokálnych metrických súradníc (UTM 34N, EPSG:32634)."""
import xml.etree.ElementTree as ET
from pyproj import Transformer

TR = Transformer.from_crs(4326, 32634, always_xy=True)
TR_INV = Transformer.from_crs(32634, 4326, always_xy=True)


def load_osm(path):
    root = ET.parse(path).getroot()
    nodes = {n.get("id"): (float(n.get("lon")), float(n.get("lat"))) for n in root.findall("node")}
    node_tags = {}
    for n in root.findall("node"):
        tg = {t.get("k"): t.get("v") for t in n.findall("tag")}
        if tg:
            node_tags[n.get("id")] = tg
    ways = []
    for w in root.findall("way"):
        tags = {t.get("k"): t.get("v") for t in w.findall("tag")}
        refs = [n.get("ref") for n in w.findall("nd")]
        ll = [nodes[r] for r in refs if r in nodes]
        ways.append({"id": w.get("id"), "tags": tags, "refs": refs, "lonlat": ll,
                     "xy": [TR.transform(*p) for p in ll]})
    return nodes, node_tags, ways
