# --- Šablóna scény pre Blender 5.x (bpy). Premenné KROK a D dopĺňa skripty/vizualizacia_3d.py. ---
# KROK 1: terén, okolie (budovy so strechami; cesty, tok a stromy – alebo podklad z leteckého záberu), kamery a svetlá.
# KROK 2: jeden variant návrhu – domy s oknami, balkónmi a vstupmi, plochy v areáli, státia, stromy.
# Fasády (okná, balkóny, vstupy), autá a stromy sú ILUSTRAČNÉ; zo štúdie je poloha, pôdorys, počet podlaží a výška hmôt.
import math
import random
import bpy
import bmesh
from mathutils import Matrix, Vector


def material(meno, rgb, drsnost=0.85, kov=0.0, rgb2=None, mierka=40.0):
    """Jednoduchý materiál; s rgb2 pridá jemnú procedurálnu premenlivosť farby (tráva, asfalt)."""
    m = bpy.data.materials.get(meno)
    if m is None:
        m = bpy.data.materials.new(meno)
    m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    if b is not None:
        b.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
        b.inputs["Roughness"].default_value = drsnost
        b.inputs["Metallic"].default_value = kov
        if rgb2 is not None and not m.get("premenlive"):
            try:
                nt = m.node_tree
                sum_ = nt.nodes.new("ShaderNodeTexNoise")
                sum_.inputs["Scale"].default_value = mierka
                ramp = nt.nodes.new("ShaderNodeValToRGB")
                ramp.color_ramp.elements[0].position = 0.35
                ramp.color_ramp.elements[0].color = (rgb[0], rgb[1], rgb[2], 1.0)
                ramp.color_ramp.elements[1].position = 0.70
                ramp.color_ramp.elements[1].color = (rgb2[0], rgb2[1], rgb2[2], 1.0)
                nt.links.new(sum_.outputs[0], ramp.inputs[0])
                nt.links.new(ramp.outputs[0], b.inputs["Base Color"])
                m["premenlive"] = 1
            except Exception:
                pass
    m.diffuse_color = (rgb[0], rgb[1], rgb[2], 1.0)
    return m


def kolekcia(meno):
    c = bpy.data.collections.get(meno)
    if c is None:
        c = bpy.data.collections.new(meno)
        bpy.context.scene.collection.children.link(c)
    return c


def objekt(meno, bm, mats, kol, hladke=False):
    stary = bpy.data.objects.get(meno)
    if stary is not None:
        bpy.data.objects.remove(stary, do_unlink=True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if hladke:
        for f in bm.faces:
            f.smooth = True
    me = bpy.data.meshes.new(meno)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(meno, me)
    kol.objects.link(ob)
    return ob


def hranol_bm(bm, body, z0, h, mi=0, strecha=None):
    """Zvislý hranol nad pôdorysom; strecha = (zúženie 0–1, výška, index materiálu) pridá valbovú strechu."""
    n = len(body)
    dole = [bm.verts.new((x, y, z0)) for x, y in body]
    hore = [bm.verts.new((x, y, z0 + h)) for x, y in body]
    try:
        bm.faces.new(list(reversed(dole))).material_index = mi
    except ValueError:
        pass
    for i in range(n):
        j = (i + 1) % n
        try:
            bm.faces.new((dole[i], dole[j], hore[j], hore[i])).material_index = mi
        except ValueError:
            pass
    if strecha is None:
        try:
            bm.faces.new(hore).material_index = mi
        except ValueError:
            pass
        return
    k, vs, ms = strecha
    cx = sum(p[0] for p in body) / n
    cy = sum(p[1] for p in body) / n
    hreben = [bm.verts.new((cx + (x - cx) * k, cy + (y - cy) * k, z0 + h + vs)) for x, y in body]
    try:
        bm.faces.new(hreben).material_index = ms
    except ValueError:
        pass
    for i in range(n):
        j = (i + 1) % n
        try:
            bm.faces.new((hore[i], hore[j], hreben[j], hreben[i])).material_index = ms
        except ValueError:
            pass


def kvader(bm, x0, y0, z0, x1, y1, z1, mi):
    v = [bm.verts.new(p) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                                   (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1))]
    for idx in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        bm.faces.new([v[i] for i in idx]).material_index = mi


def panel(bm, F, s0, s1, z0, z1, d0, d1, mi):
    """Kváder na fasáde F = (ox, oy, dx, dy, nx, ny): s pozdĺž fasády, d von z roviny steny."""
    ox, oy, dx, dy, nx, ny = F
    xa, xb = ox + dx * s0 + nx * d0, ox + dx * s1 + nx * d1
    ya, yb = oy + dy * s0 + ny * d0, oy + dy * s1 + ny * d1
    kvader(bm, min(xa, xb), min(ya, yb), z0, max(xa, xb), max(ya, yb), z1, mi)


scene = bpy.context.scene
sx, sy = D["stred"]

if KROK == 1:
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for me in list(bpy.data.meshes):
        if me.users == 0:
            bpy.data.meshes.remove(me)
    k_env = kolekcia("ENV_okolie")
    M = {
        "teren": material("MAT_teren", (0.24, 0.36, 0.14), 0.95, 0.0, (0.34, 0.44, 0.19), 55.0),
        "cesta": material("MAT_cesta", (0.21, 0.21, 0.22), 0.9, 0.0, (0.26, 0.26, 0.27), 90.0),
        "chodnik": material("MAT_chodnik", (0.55, 0.54, 0.51), 0.9),
        "voda": material("MAT_voda", (0.10, 0.22, 0.26), 0.12),
        "strecha_plocha": material("MAT_okolie_strecha_plocha", (0.42, 0.42, 0.42), 0.9),
        "koruna1": material("MAT_koruna_1", (0.13, 0.30, 0.10), 0.9),
        "koruna2": material("MAT_koruna_2", (0.20, 0.38, 0.13), 0.9),
        "kmen": material("MAT_kmen", (0.22, 0.16, 0.11), 0.9),
    }
    steny = [material("MAT_okolie_stena_%d" % i, c, 0.85) for i, c in enumerate(
        ((0.86, 0.82, 0.73), (0.80, 0.78, 0.74), (0.88, 0.85, 0.76), (0.74, 0.69, 0.60)))]
    # krytiny: 0 červená škridla, 1 svetlá škridla, 2 tmavohnedá, 3 tmavosivá, 4 sivá, 5 svetlá (trieda podľa leteckého záberu)
    krytiny = [material("MAT_okolie_krytina_%d" % i, c, 0.8) for i, c in enumerate(
        ((0.46, 0.17, 0.12), (0.62, 0.33, 0.22), (0.24, 0.16, 0.12), (0.16, 0.16, 0.18), (0.40, 0.40, 0.41), (0.70, 0.70, 0.68)))]
    r = D.get("polomer_terenu", 360.0)
    bm = bmesh.new()
    hranol_bm(bm, [[sx - r, sy - r], [sx + r, sy - r], [sx + r, sy + r], [sx - r, sy + r]], -1.5, 1.5)
    objekt("ENV_teren", bm, [M["teren"]], k_env)

    def pas(bm, c, sirka, z):
        """Pás danej šírky pozdĺž osi c = [x, y, x, y, …]; úseky sa na koncoch predĺžia, aby sa v lomoch prekryli."""
        for i in range(0, len(c) - 3, 2):
            x0, y0, x1, y1 = c[i], c[i + 1], c[i + 2], c[i + 3]
            dl = math.hypot(x1 - x0, y1 - y0)
            if dl < 0.05:
                continue
            tx, ty = (x1 - x0) / dl, (y1 - y0) / dl
            nx_, ny_, p = -ty * sirka / 2, tx * sirka / 2, sirka * 0.35
            x0, y0, x1, y1 = x0 - tx * p, y0 - ty * p, x1 + tx * p, y1 + ty * p
            bm.faces.new([bm.verts.new(q) for q in ((x0 - nx_, y0 - ny_, z), (x1 - nx_, y1 - ny_, z), (x1 + nx_, y1 + ny_, z), (x0 + nx_, y0 + ny_, z))])

    bc, bch, bv = bmesh.new(), bmesh.new(), bmesh.new()
    for c in D["cesty"]:
        pas(bch if c[1] else bc, c[2:], c[0], 0.045 if c[1] else 0.03)
    for v in D["voda"]:
        pas(bv, v[1:], v[0], 0.02)
    objekt("ENV_cesta", bc, [M["cesta"]], k_env)
    objekt("ENV_chodnik", bch, [M["chodnik"]], k_env)
    objekt("ENV_tok", bv, [M["voda"]], k_env)
    # okolité budovy v spoločných sieťach podľa (farba steny, krytina, tvar strechy); budova = [výška, krytina, šikmá, x, y, …]
    skupiny = {}
    for i, b in enumerate(D["okolie"]):
        vys, kr, sik = b[0], b[1], b[2]
        body = [[b[j], b[j + 1]] for j in range(3, len(b) - 1, 2)]
        xs, ys = [p[0] for p in body], [p[1] for p in body]
        sir = min(max(xs) - min(xs), max(ys) - min(ys))
        kluc = (i % len(steny), kr, sik)
        bm = skupiny.get(kluc)
        if bm is None:
            bm = skupiny[kluc] = bmesh.new()
        if sik:
            hranol_bm(bm, body, 0.0, vys, 0, (0.30, max(1.6, min(4.0, sir * 0.36)), 1))
        else:
            hranol_bm(bm, body, 0.0, vys, 0)
            cx, cy = sum(xs) / len(xs), sum(ys) / len(ys)
            hranol_bm(bm, [[cx + (x - cx) * 0.96, cy + (y - cy) * 0.96] for x, y in body], vys, 0.12, 1)
    for (st, kr, sik), bm in skupiny.items():
        objekt("ENV_budovy_%d_%d_%d" % (st, kr, sik), bm, [steny[st], krytiny[kr]], k_env)

    # ilustračné stromy v okolí (kmene a koruny v spoločných sieťach)
    random.seed(5)
    bk, b1, b2 = bmesh.new(), bmesh.new(), bmesh.new()
    so = D["stromy_okolie"]
    for i in range(len(so) // 2):
        x, y, vyska = so[2 * i], so[2 * i + 1], random.uniform(7.5, 13.5)
        bmesh.ops.create_cone(bk, cap_ends=True, segments=6, radius1=0.25, radius2=0.16, depth=vyska * 0.5,
                              matrix=Matrix.Translation((x, y, vyska * 0.25)))
        ciel = b1 if i % 2 else b2
        for _ in range(2 if len(so) > 800 else 3):
            rr = vyska * random.uniform(0.24, 0.32)
            bmesh.ops.create_icosphere(ciel, subdivisions=2, radius=rr, matrix=Matrix.Translation(
                (x + random.uniform(-0.9, 0.9), y + random.uniform(-0.9, 0.9), vyska * random.uniform(0.58, 0.78))))
    objekt("ENV_stromy_kmene", bk, [M["kmen"]], k_env)
    objekt("ENV_stromy_koruny_1", b1, [M["koruna1"]], k_env, True)
    objekt("ENV_stromy_koruny_2", b2, [M["koruna2"]], k_env, True)

    k_cam = kolekcia("CAM_LGT")

    def kamera(meno, poloha, ciel, ohnisko):
        cd = bpy.data.cameras.new(meno)
        cd.lens = ohnisko
        cd.clip_start = 5.0
        cd.clip_end = 8000.0
        ob = bpy.data.objects.new(meno, cd)
        ob.location = poloha
        ob.rotation_euler = (Vector(ciel) - Vector(poloha)).to_track_quat("-Z", "Y").to_euler()
        k_cam.objects.link(ob)
        return ob

    for meno, (pol, ciel, ohn) in D["kamery"].items():
        kamera(meno, (sx + pol[0], sy + pol[1], pol[2]), (sx + ciel[0], sy + ciel[1], ciel[2]), ohn)
    scene.camera = bpy.data.objects["CAM_main"]

    def slnko(meno, smer, sila, uhol):
        ld = bpy.data.lights.new(meno, "SUN")
        ld.energy = sila
        ld.angle = math.radians(uhol)
        try:
            ld.use_shadow = True
            ld.shadow_cascade_max_distance = 700.0
            ld.shadow_cascade_count = 4
        except Exception:
            pass
        ob = bpy.data.objects.new(meno, ld)
        ob.rotation_euler = Vector(smer).to_track_quat("-Z", "Y").to_euler()
        ob.location = (sx, sy, 150.0)
        k_cam.objects.link(ob)
        return ob

    nx, ny = D["sever_xy"]
    jz = Vector((nx + ny, ny - nx, 0.0)).normalized()        # vodorovný smer na severovýchod (slnko svieti od juhozápadu)
    if D.get("slnko"):        # slnko ako na leteckom zábere (azimut a výška v stupňoch); lúče smerujú od slnka
        az = math.radians(D["slnko"][0] + 180.0)
        smer = Vector((nx * math.cos(az) + ny * math.sin(az), ny * math.cos(az) - nx * math.sin(az), 0.0)).normalized()
        slnko("LGT_key", (smer.x, smer.y, -math.tan(math.radians(D["slnko"][1]))), 3.4, 1.5)
    else:
        slnko("LGT_key", (jz.x, jz.y, -0.85), 3.4, 1.5)
    fill = slnko("LGT_fill", (-jz.x * 0.6, -jz.y * 0.2, -1.0), 0.3, 30.0)
    fill.data.use_shadow = False
    w = scene.world or bpy.data.worlds.new("World")
    scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs[0].default_value = (0.55, 0.68, 0.88, 1.0)
        bg.inputs[1].default_value = 0.5
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    result = {"krok": 1, "objektov": len(bpy.data.objects), "kamery": [o.name for o in bpy.data.objects if o.type == "CAMERA"]}

if KROK == 2:
    for ob in list(bpy.data.objects):
        if ob.name.startswith("NAVRH_"):
            bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes):
        if me.users == 0:
            bpy.data.meshes.remove(me)
    k_n = kolekcia("NAVRH")
    scene["variant"] = D["variant"]
    kv = D["konstrukcna_vyska_m"]
    S = {
        "nova": material("MAT_stena_novostavba", (0.90, 0.89, 0.85), 0.8),
        "rekon": material("MAT_stena_rekonstrukcia", (0.82, 0.73, 0.56), 0.85),
        "hala": material("MAT_stena_vybavenost", (0.78, 0.76, 0.71), 0.8),
        "hala_stara": material("MAT_stena_hala", (0.56, 0.56, 0.54), 0.85),
    }
    SP = [None,
          material("MAT_sokel", (0.36, 0.35, 0.34), 0.9),
          material("MAT_sklo", (0.06, 0.09, 0.13), 0.08, 0.7),
          material("MAT_ram", (0.93, 0.93, 0.92), 0.6),
          material("MAT_balkon_doska", (0.84, 0.83, 0.80), 0.8),
          material("MAT_zabradlie", (0.42, 0.33, 0.24), 0.6),
          material("MAT_strecha_strk", (0.46, 0.45, 0.43), 0.95),
          material("MAT_dvere", (0.16, 0.15, 0.15), 0.5)]
    P = {
        "areal": material("MAT_areal_travnik", (0.25, 0.42, 0.14), 0.95, 0.0, (0.33, 0.50, 0.19), 30.0),
        "komunikacia": material("MAT_komunikacia", (0.27, 0.27, 0.28), 0.9),
        "parkovisko": material("MAT_parkovisko", (0.33, 0.33, 0.34), 0.9),
        "ihrisko": material("MAT_ihrisko_detske", (0.70, 0.36, 0.20), 0.9),
        "ihrisko_multi": material("MAT_ihrisko_multifunkcne", (0.16, 0.42, 0.32), 0.85),
        "pobyt": material("MAT_pobytova_plocha", (0.66, 0.63, 0.57), 0.9),
        "ms_zahrada": material("MAT_ms_zahrada", (0.36, 0.56, 0.20), 0.95),
        "dvor": material("MAT_dvor_dlazba", (0.62, 0.60, 0.55), 0.9),
        "odpad": material("MAT_stojisko_odpad", (0.30, 0.30, 0.30), 0.8),
        "ciara": material("MAT_ciara", (0.90, 0.90, 0.88), 0.7),
    }
    bm = bmesh.new()
    hranol_bm(bm, D["areal"], 0.0, 0.06)
    objekt("NAVRH_areal_travnik", bm, [P["areal"]], k_n)

    def fasady(x0, y0, x1, y1):
        return [(x0, y0, 1, 0, 0, -1, x1 - x0), (x0, y1, 1, 0, 0, 1, x1 - x0),
                (x0, y0, 0, 1, -1, 0, y1 - y0), (x1, y0, 0, 1, 1, 0, y1 - y0)]

    def k_stredu(F):
        """Vzdialenosť stredu fasády od stredu areálu – vstup je na dlhej fasáde bližšej k stredu."""
        ox, oy, dx, dy, nx_, ny_, dl = F
        return math.hypot(ox + dx * dl / 2 - sx, oy + dy * dl / 2 - sy)

    for h in D["hmoty"]:
        xs, ys = [p[0] for p in h["b"]], [p[1] for p in h["b"]]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        H, np_, typ = h["h"], h["np"], h["typ"]
        bm = bmesh.new()
        kvader(bm, x0, y0, 0.0, x1, y1, H, 0)
        kvader(bm, x0 - 0.04, y0 - 0.04, 0.0, x1 + 0.04, y1 + 0.04, 0.55, 1)
        kvader(bm, x0 + 0.3, y0 + 0.3, H, x1 - 0.3, y1 - 0.3, H + 0.08, 6)
        for a0, b0, a1, b1 in ((x0, y0, x1, y0 + 0.3), (x0, y1 - 0.3, x1, y1), (x0, y0, x0 + 0.3, y1), (x1 - 0.3, y0, x1, y1)):
            kvader(bm, a0, b0, H, a1, b1, H + 0.45, 0)
        FS = fasady(x0, y0, x1, y1)
        dlha = max(f[6] for f in FS)
        vstupna = min((f for f in FS if f[6] >= dlha - 0.01), key=k_stredu)
        for F in FS:
            dl = F[6]
            f6 = F[:6]
            je_dlha = dl >= dlha - 0.01
            if typ in ("nova", "rekon"):
                n = max(1, int(round(dl / (3.1 if je_dlha else 4.4))))
                sb = dl / n
                for i in range(np_):
                    zf = i * kv
                    for j in range(n):
                        sc = (j + 0.5) * sb
                        if i == 0 and F is vstupna and j == n // 2:
                            panel(bm, f6, sc - 0.95, sc + 0.95, 0.0, 2.45, 0.0, 0.05, 7)
                            panel(bm, f6, sc - 1.7, sc + 1.7, 2.65, 2.80, 0.0, 1.6, 4)
                        elif je_dlha and i >= 1 and j % 3 == 1:
                            panel(bm, f6, sc - 1.05, sc + 1.05, zf + 0.10, zf + 2.50, 0.0, 0.03, 3)
                            panel(bm, f6, sc - 0.95, sc + 0.95, zf + 0.18, zf + 2.42, 0.0, 0.05, 2)
                            a, b = sc - sb * 0.47, sc + sb * 0.47
                            panel(bm, f6, a, b, zf - 0.13, zf + 0.03, 0.0, 1.30, 4)
                            panel(bm, f6, a, b, zf + 0.03, zf + 1.08, 1.25, 1.30, 5)
                            panel(bm, f6, a, a + 0.05, zf + 0.03, zf + 1.08, 0.0, 1.30, 5)
                            panel(bm, f6, b - 0.05, b, zf + 0.03, zf + 1.08, 0.0, 1.30, 5)
                        else:
                            panel(bm, f6, sc - 0.85, sc + 0.85, zf + 0.88, zf + 2.52, 0.0, 0.03, 3)
                            panel(bm, f6, sc - 0.75, sc + 0.75, zf + 0.98, zf + 2.42, 0.0, 0.05, 2)
            elif typ == "hala":
                n = max(1, int(round(dl / 4.6)))
                sb = dl / n
                for j in range(n):
                    sc = (j + 0.5) * sb
                    if F is vstupna and j == n // 2:
                        panel(bm, f6, sc - 1.3, sc + 1.3, 0.0, 2.6, 0.0, 0.05, 7)
                        panel(bm, f6, sc - 2.4, sc + 2.4, 2.9, 3.08, 0.0, 2.0, 4)
                    else:
                        panel(bm, f6, sc - sb * 0.42, sc + sb * 0.42, 0.55, 3.75, 0.0, 0.03, 3)
                        panel(bm, f6, sc - sb * 0.42 + 0.1, sc + sb * 0.42 - 0.1, 0.65, 3.65, 0.0, 0.05, 2)
            else:           # hala ponechaná v pôvodnom stave: pásové okná pod atikou, vráta na strane k stredu areálu
                n = max(1, int(round(dl / 6.0)))
                sb = dl / n
                for j in range(n):
                    sc = (j + 0.5) * sb
                    if F is vstupna and j == n // 2:
                        panel(bm, f6, sc - 1.8, sc + 1.8, 0.0, 4.0, 0.0, 0.05, 7)
                    else:
                        panel(bm, f6, sc - sb * 0.38, sc + sb * 0.38, 3.7, 4.9, 0.0, 0.05, 2)
        objekt("NAVRH_dom_" + h["kod"], bm, [S[typ]] + SP[1:], k_n)

    # plochy v areáli
    vysky = {"odpad": 1.8, "komunikacia": 0.09, "parkovisko": 0.10, "dvor": 0.08, "ihrisko": 0.11, "ihrisko_multi": 0.11,
             "pobyt": 0.09, "ms_zahrada": 0.07}
    for typ in vysky:
        bm = bmesh.new()
        for p in D["plochy"]:
            if p["t"] == typ:
                hranol_bm(bm, p["b"], 0.05, vysky[typ])
        if bm.verts:
            objekt("NAVRH_plocha_" + typ, bm, [P[typ]], k_n)
        else:
            bm.free()
    # čiary: obvod ihrísk, deliace čiary státí; nízky plot záhrady materskej školy
    bm = bmesh.new()
    for p in D["plochy"]:
        if p["t"] in ("ihrisko_multi", "ms_zahrada") and len(p["b"]) == 4:
            xs, ys = [q[0] for q in p["b"]], [q[1] for q in p["b"]]
            a0, a1, b0, b1 = min(xs), max(xs), min(ys), max(ys)
            if p["t"] == "ihrisko_multi":
                z0, z1, t, o = 0.16, 0.17, 0.10, 1.0
                kvader(bm, a0 + o, (b0 + b1) / 2 - 0.05, z0, a1 - o, (b0 + b1) / 2 + 0.05, z1, 0)
            else:
                z0, z1, t, o = 0.05, 1.15, 0.05, 0.0
            kvader(bm, a0 + o, b0 + o, z0, a1 - o, b0 + o + t, z1, 0)
            kvader(bm, a0 + o, b1 - o - t, z0, a1 - o, b1 - o, z1, 0)
            kvader(bm, a0 + o, b0 + o, z0, a0 + o + t, b1 - o, z1, 0)
            kvader(bm, a1 - o - t, b0 + o, z0, a1 - o, b1 - o, z1, 0)
    stania, auta = [], []
    for x0, y0, pozdlz_y, sirka, os_, stav in D["parkoviska"]:
        for j, zn in enumerate(stav):
            if zn == "0":
                continue
            s = (j + 0.5) * sirka
            cx, cy = (x0 + s, os_) if pozdlz_y else (os_, y0 + s)
            stania.append((cx, cy, pozdlz_y, sirka))
            if zn != "1":
                auta.append((cx, cy, pozdlz_y, int(zn) - 2))
    for cx, cy, pozdlz_y, sirka in stania:
        if pozdlz_y:
            kvader(bm, cx - sirka / 2 - 0.05, cy - 2.3, 0.15, cx - sirka / 2 + 0.05, cy + 2.3, 0.16, 0)
        else:
            kvader(bm, cx - 2.3, cy - sirka / 2 - 0.05, 0.15, cx + 2.3, cy - sirka / 2 + 0.05, 0.16, 0)
    if bm.verts:
        objekt("NAVRH_ciary", bm, [P["ciara"]], k_n)
    else:
        bm.free()
    # ilustračné autá na časti státí
    farby = [material("MAT_auto_%d" % i, c, 0.35, 0.3) for i, c in enumerate(
        ((0.75, 0.75, 0.76), (0.12, 0.12, 0.13), (0.45, 0.07, 0.07), (0.16, 0.22, 0.34), (0.85, 0.85, 0.83)))]
    bm = bmesh.new()
    for cx, cy, pozdlz_y, fi in auta:
        a, b = (0.88, 2.1) if pozdlz_y else (2.1, 0.88)
        kvader(bm, cx - a, cy - b, 0.32, cx + a, cy + b, 0.95, fi)
        a, b = (0.80, 1.15) if pozdlz_y else (1.15, 0.80)
        kvader(bm, cx - a, cy - b, 0.95, cx + a, cy + b, 1.45, 5)
    if bm.verts:
        objekt("NAVRH_auta", bm, farby + [SP[2]], k_n)
    else:
        bm.free()
    # ilustračné stromy v areáli
    random.seed(7)
    K1, K2, KM = bpy.data.materials.get("MAT_koruna_1"), bpy.data.materials.get("MAT_koruna_2"), bpy.data.materials.get("MAT_kmen")
    bk, b1, b2 = bmesh.new(), bmesh.new(), bmesh.new()
    for i, (x, y, vyska) in enumerate(D["stromy"]):
        bmesh.ops.create_cone(bk, cap_ends=True, segments=6, radius1=0.22, radius2=0.15, depth=vyska * 0.5,
                              matrix=Matrix.Translation((x, y, vyska * 0.25)))
        ciel = b1 if i % 2 else b2
        for _ in range(2 if len(D["stromy_okolie"]) > 400 else 3):
            rr = vyska * random.uniform(0.24, 0.32)
            bmesh.ops.create_icosphere(ciel, subdivisions=2, radius=rr, matrix=Matrix.Translation(
                (x + random.uniform(-0.8, 0.8), y + random.uniform(-0.8, 0.8), vyska * random.uniform(0.58, 0.78))))
    objekt("NAVRH_stromy_kmene", bk, [KM], k_n)
    objekt("NAVRH_stromy_koruny_1", b1, [K1], k_n, True)
    objekt("NAVRH_stromy_koruny_2", b2, [K2], k_n, True)
    result = {"krok": 2, "variant": D["variant"], "hmoty": {h["kod"]: [h["np"], h["h"]] for h in D["hmoty"]},
              "plochy": len(D["plochy"]), "stania": len(stania), "auta": len(auta), "stromy": len(D["stromy"]),
              "objektov": len(bpy.data.objects)}
