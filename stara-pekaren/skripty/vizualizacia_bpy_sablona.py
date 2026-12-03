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

if KROK == 1:
    for ob in list(bpy.data.objects):
        if ob.name in ("Cube", "Light", "Camera"):
            bpy.data.objects.remove(ob, do_unlink=True)
    k_env = kolekcia("ENV_okolie")
    M = {
        "teren": material("MAT_teren", (0.42, 0.50, 0.33)),
        "areal": material("MAT_areal_zelen", (0.36, 0.55, 0.28)),
        "cesta": material("MAT_cesta", (0.33, 0.33, 0.34)),
        "chodnik": material("MAT_chodnik", (0.62, 0.61, 0.58)),
        "voda": material("MAT_voda", (0.20, 0.38, 0.50), 0.25),
        "okolie": material("MAT_okolie_budovy", (0.66, 0.65, 0.62)),
    }
    r = 330.0
    hranol("ENV_teren", [[sx - r, sy - r], [sx + r, sy - r], [sx + r, sy + r], [sx - r, sy + r]], -1.0, 1.0, M["teren"], k_env)
    hranol("ENV_areal", D["areal"], 0.0, 0.06, M["areal"], k_env)
    for i, c in enumerate(D["cesty"]):
        hranol("ENV_%s_%03d" % (c["t"], i), c["b"], 0.0, 0.03 if c["t"] == "cesta" else 0.04, M[c["t"]], k_env)
    for i, v in enumerate(D["voda"]):
        hranol("ENV_tok_%02d" % i, v["b"], 0.0, 0.02, M["voda"], k_env)
    for i, b in enumerate(D["okolie"]):
        hranol("ENV_budova_%03d" % i, b["b"], 0.0, b["h"], M["okolie"], k_env)

    # kamery
    k_cam = kolekcia("CAM_LGT")

    def kamera(meno, poloha, ciel, ohnisko):
        cd = bpy.data.cameras.new(meno)
        cd.lens = ohnisko
        cd.clip_end = 2000.0
        ob = bpy.data.objects.new(meno, cd)
        ob.location = poloha
        smer = Vector(ciel) - Vector(poloha)
        ob.rotation_euler = smer.to_track_quat("-Z", "Y").to_euler()
        k_cam.objects.link(ob)
        return ob

    cam = kamera("CAM_main", (sx - 150.0, sy - 125.0, 120.0), (sx + 2.0, sy + 4.0, 4.0), 40.0)       # nadhľad od juhozápadu
    kamera("CAM_ulica", (sx - 95.0, sy - 55.0, 16.0), (sx + 5.0, sy + 5.0, 9.0), 26.0)              # nízky pohľad od ulice
    kamera("CAM_vychod", (sx + 150.0, sy - 90.0, 85.0), (sx - 2.0, sy + 5.0, 5.0), 40.0)            # nadhľad od juhovýchodu (od toku)
    scene.camera = cam

    # svetlá: slnko od juhozápadu (popoludnie), mäkké doplnkové svetlo, obloha
    def slnko(meno, smer, sila, uhol):
        ld = bpy.data.lights.new(meno, "SUN")
        ld.energy = sila
        ld.angle = math.radians(uhol)
        ob = bpy.data.objects.new(meno, ld)
        ob.rotation_euler = Vector(smer).to_track_quat("-Z", "Y").to_euler()
        ob.location = (sx, sy, 150.0)
        k_cam.objects.link(ob)
        return ob

    nx, ny = D["sever_xy"]
    # smer lúčov: od juhozápadu k severovýchodu, výška slnka približne 38°
    jz = Vector((nx + ny, ny - nx, 0.0)).normalized()        # vodorovný smer na severovýchod
    slnko("LGT_key", (jz.x, jz.y, -0.78), 4.0, 2.0)
    slnko("LGT_fill", (-jz.x * 0.6, -jz.y * 0.2, -1.0), 0.9, 25.0)
    w = scene.world or bpy.data.worlds.new("World")
    scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs[0].default_value = (0.70, 0.80, 0.93, 1.0)
        bg.inputs[1].default_value = 0.9
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    result = {"krok": 1, "objektov": len(bpy.data.objects), "kamery": [o.name for o in bpy.data.objects if o.type == "CAMERA"]}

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
