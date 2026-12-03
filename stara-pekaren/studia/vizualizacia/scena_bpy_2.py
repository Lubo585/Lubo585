KROK = 2
D = {"variant":"C","konstrukcna_vyska_m":3.1,"sever_xy":[0.166,0.986],"stred":[34.2,44.7],"hmoty":[{"kod":"DA","b":[[18.8,-17.3],[18.8,-4.2],[-6.0,-4.2],[-6.0,-17.3]],"h":9.3,"np":3,"typ":"rekon"},{"kod":"DB","b":[[28.4,67.8],[28.4,80.9],[3.4,80.9],[3.4,67.8]],"h":12.4,"np":4,"typ":"rekon"},{"kod":"VH","b":[[18.7,7.8],[18.7,55.8],[0.0,55.8],[0.0,7.8]],"h":6.0,"np":1,"typ":"hala"},{"kod":"MH","b":[[31.3,19.7],[31.3,55.8],[18.7,55.8],[18.7,19.7]],"h":6.0,"np":1,"typ":"hala"},{"kod":"N5","b":[[70.6,0.0],[70.6,24.8],[57.5,24.8],[57.5,0.0]],"h":18.6,"np":6,"typ":"nova"},{"kod":"N4","b":[[70.6,30.0],[70.6,54.8],[57.5,54.8],[57.5,30.0]],"h":18.6,"np":6,"typ":"nova"},{"kod":"N3","b":[[70.6,60.0],[70.6,84.8],[57.5,84.8],[57.5,60.0]],"h":18.6,"np":6,"typ":"nova"},{"kod":"N1","b":[[38.8,99.5],[38.8,112.6],[14.0,112.6],[14.0,99.5]],"h":18.6,"np":6,"typ":"nova"}],"plochy":[{"t":"komunikacia","b":[[47.0,90.5],[47.0,84.5],[1.0,84.5],[1.0,87.8],[2.0,90.5]]},{"t":"komunikacia","b":[[47.0,-21.0],[47.0,92.0],[52.5,92.0],[52.5,-19.9],[50.6,-21.0]]},{"t":"parkovisko","b":[[42.0,20.0],[42.0,65.0],[47.0,65.0],[47.0,20.0]]},{"t":"parkovisko","b":[[42.0,67.5],[42.0,84.5],[47.0,84.5],[47.0,67.5]]},{"t":"parkovisko","b":[[12.0,90.5],[12.0,95.5],[45.0,95.5],[45.0,90.5]]},{"t":"ihrisko","b":[[21.0,-14.0],[21.0,17.0],[45.0,17.0],[45.0,-14.0]]},{"t":"ihrisko","b":[[46.0,96.0],[46.0,111.0],[74.0,111.0],[74.0,96.0]]},{"t":"ihrisko","b":[[54.0,86.5],[54.0,94.5],[73.0,94.5],[73.0,86.5]]},{"t":"ms_zahrada","b":[[32.5,20.0],[32.5,55.8],[41.0,55.8],[41.0,20.0]]},{"t":"dvor","b":[[0.0,-4.2],[0.0,7.8],[18.7,7.8],[18.7,-4.2]]},{"t":"dvor","b":[[0.0,55.8],[0.0,67.8],[31.3,67.8],[31.3,55.8]]},{"t":"odpad","b":[[53.5,25.4],[53.5,29.4],[56.5,29.4],[56.5,25.4]]},{"t":"odpad","b":[[53.5,55.4],[53.5,59.4],[56.5,59.4],[56.5,55.4]]},{"t":"odpad","b":[[42.0,65.0],[42.0,67.5],[47.0,67.5],[47.0,65.0]]},{"t":"odpad","b":[[8.0,91.0],[8.0,95.0],[11.5,95.0],[11.5,91.0]]}],"stromy":[[23.2,-18.5,6.6],[27.2,-20.1,5.7],[35.9,-19.7,8.5],[40.8,-17.5,8.5],[56.2,-11.6,6.6],[55.6,-7.3,6.2],[61.8,-4.5,6.2],[-2.3,-0.8,8.0],[54.1,-1.6,6.1],[-3.9,5.3,5.6],[-3.7,12.7,7.5],[-5.5,21.3,7.8],[35.1,19.0,6.0],[39.4,27.5,6.3],[-6.2,32.6,8.0],[-3.3,47.1,7.9],[36.2,45.9,6.6],[-4.1,51.8,8.3],[34.9,57.3,6.2],[-2.2,66.8,6.0],[32.9,64.0,7.9],[34.7,71.8,7.0],[36.1,77.8,8.6],[43.0,98.6,7.1],[42.3,112.1,5.8]]}
# --- Šablóna scény pre Blender 5.x (bpy). Premenné KROK a D dopĺňa skripty/vizualizacia_3d.py. ---
# KROK 1: terén, okolie, cesty, tok, kamera a svetlá.  KROK 2: hmoty návrhu, plochy v areáli, stromy.
import math
import bpy
import bmesh
from mathutils import Vector


def material(meno, rgb, drsnost=0.85):
    m = bpy.data.materials.get(meno)
    if m is None:
        m = bpy.data.materials.new(meno)
        m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    if b is not None:
        b.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
        b.inputs["Roughness"].default_value = drsnost
    m.diffuse_color = (rgb[0], rgb[1], rgb[2], 1.0)
    return m


def kolekcia(meno):
    c = bpy.data.collections.get(meno)
    if c is None:
        c = bpy.data.collections.new(meno)
        bpy.context.scene.collection.children.link(c)
    return c


def hranol(meno, body, z0, h, mat, kol):
    """Zvislý hranol nad pôdorysom (zoznam [x, y]) od z0 do z0 + h."""
    stary = bpy.data.objects.get(meno)
    if stary is not None:
        bpy.data.objects.remove(stary, do_unlink=True)
    bm = bmesh.new()
    dole = [bm.verts.new((x, y, z0)) for x, y in body]
    hore = [bm.verts.new((x, y, z0 + h)) for x, y in body]
    n = len(body)
    try:
        bm.faces.new(hore)
        bm.faces.new(list(reversed(dole)))
    except ValueError:
        pass
    for i in range(n):
        j = (i + 1) % n
        try:
            bm.faces.new((dole[i], dole[j], hore[j], hore[i]))
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(meno)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(meno, me)
    ob.data.materials.append(mat)
    kol.objects.link(ob)
    return ob


def odsad(body, d):
    """Jednoduché zväčšenie pravouhlého pôdorysu o d (pre rímsy podlaží)."""
    cx = sum(p[0] for p in body) / len(body)
    cy = sum(p[1] for p in body) / len(body)
    return [[x + (d if x > cx else -d), y + (d if y > cy else -d)] for x, y in body]


scene = bpy.context.scene
sx, sy = D["stred"]

if KROK == 2:
    k_n = kolekcia("NAVRH_hmoty")
    k_p = kolekcia("NAVRH_plochy")
    k_s = kolekcia("NAVRH_zelen")
    M = {
        "nova": material("MAT_novostavba", (0.93, 0.93, 0.91), 0.7),
        "rekon": material("MAT_rekonstrukcia", (0.86, 0.80, 0.68), 0.8),
        "hala": material("MAT_hala_vybavenost", (0.80, 0.74, 0.62), 0.8),
        "rimsa": material("MAT_rimsa", (0.55, 0.55, 0.55), 0.8),
        "strecha": material("MAT_strecha", (0.72, 0.72, 0.70), 0.9),
        "komunikacia": material("MAT_komunikacia", (0.52, 0.52, 0.52)),
        "parkovisko": material("MAT_parkovisko", (0.44, 0.44, 0.46)),
        "ihrisko": material("MAT_ihrisko", (0.82, 0.62, 0.36)),
        "ms_zahrada": material("MAT_ms_zahrada", (0.55, 0.72, 0.38)),
        "dvor": material("MAT_dvor", (0.74, 0.72, 0.66)),
        "odpad": material("MAT_odpad", (0.35, 0.35, 0.35)),
        "kmen": material("MAT_kmen", (0.30, 0.22, 0.15)),
        "koruna": material("MAT_koruna", (0.20, 0.42, 0.18)),
    }
    kv = D["konstrukcna_vyska_m"]
    for h in D["hmoty"]:
        hranol("HMOTA_" + h["kod"], h["b"], 0.0, h["h"], M[h["typ"]], k_n)
        hranol("HMOTA_%s_atika" % h["kod"], odsad(h["b"], 0.10), h["h"], 0.25, M["strecha"], k_n)
        if h["typ"] != "hala":
            for i in range(1, h["np"]):
                hranol("HMOTA_%s_rimsa_%d" % (h["kod"], i), odsad(h["b"], 0.07), i * kv - 0.06, 0.12, M["rimsa"], k_n)
    for i, p in enumerate(D["plochy"]):
        v = {"odpad": 2.2, "komunikacia": 0.09, "parkovisko": 0.10, "dvor": 0.08, "ihrisko": 0.11, "ms_zahrada": 0.10}[p["t"]]
        hranol("PLOCHA_%s_%02d" % (p["t"], i), p["b"], 0.05, v, M[p["t"]], k_p)
    # ilustračné stromy: kmeň + guľová koruna
    for i, (x, y, vyska) in enumerate(D["stromy"]):
        for meno in ("STROM_%03d" % i, "STROM_%03d_kmen" % i):
            st = bpy.data.objects.get(meno)
            if st is not None:
                bpy.data.objects.remove(st, do_unlink=True)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.22, radius2=0.16, depth=vyska * 0.45)
        me = bpy.data.meshes.new("STROM_%03d_kmen" % i)
        bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new("STROM_%03d_kmen" % i, me)
        ob.location = (x, y, vyska * 0.225)
        ob.data.materials.append(M["kmen"])
        k_s.objects.link(ob)
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=vyska * 0.32)
        me = bpy.data.meshes.new("STROM_%03d" % i)
        bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new("STROM_%03d" % i, me)
        ob.location = (x, y, vyska * 0.68)
        ob.scale = (1.0, 1.0, 1.15)
        ob.data.materials.append(M["koruna"])
        k_s.objects.link(ob)
    result = {"krok": 2, "hmoty": {h["kod"]: h["h"] for h in D["hmoty"]}, "plochy": len(D["plochy"]), "stromy": len(D["stromy"]),
              "objektov": len(bpy.data.objects)}
