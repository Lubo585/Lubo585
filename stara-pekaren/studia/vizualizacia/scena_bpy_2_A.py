KROK = 2
D = {"konstrukcna_vyska_m":3.1,"sever_xy":[0.166,0.986],"stred":[34.2,44.7],"areal":[[-4.3,70.0],[-1.2,81.7],[2.8,92.8],[12.3,115.4],[78.1,115.4],[74.0,83.0],[73.6,52.4],[76.2,7.9],[74.8,2.2],[71.9,-3.2],[66.2,-10.7],[60.4,-15.2],[47.3,-23.0],[36.6,-25.6],[23.5,-25.8],[-10.7,-19.1],[-8.2,44.9]],"variant":"A","hmoty":[{"kod":"DA","b":[[18.8,-17.3],[18.8,-4.2],[-6.0,-4.2],[-6.0,-17.3]],"h":24.8,"np":8,"typ":"rekon"},{"kod":"DB","b":[[28.4,67.8],[28.4,80.9],[3.4,80.9],[3.4,67.8]],"h":24.8,"np":8,"typ":"rekon"},{"kod":"VH","b":[[18.7,-4.2],[18.7,67.8],[0.0,67.8],[0.0,-4.2]],"h":6.0,"np":1,"typ":"hala_stara"},{"kod":"MH","b":[[31.3,19.7],[31.3,67.8],[18.7,67.8],[18.7,19.7]],"h":6.0,"np":1,"typ":"hala_stara"},{"kod":"N4","b":[[70.6,30.0],[70.6,54.8],[57.5,54.8],[57.5,30.0]],"h":24.8,"np":8,"typ":"nova"},{"kod":"N3","b":[[70.6,60.0],[70.6,84.8],[57.5,84.8],[57.5,60.0]],"h":24.8,"np":8,"typ":"nova"}],"plochy":[{"t":"komunikacia","b":[[47.0,90.5],[47.0,84.5],[1.0,84.5],[1.0,87.8],[2.0,90.5]]},{"t":"komunikacia","b":[[47.0,-21.0],[47.0,92.0],[52.5,92.0],[52.5,-19.9],[50.6,-21.0]]},{"t":"komunikacia","b":[[10.0,100.5],[10.0,106.5],[76.0,106.5],[76.0,100.5]]},{"t":"komunikacia","b":[[57.5,0.0],[57.5,25.0],[63.5,25.0],[63.5,0.0]]},{"t":"parkovisko","b":[[42.0,-16.0],[42.0,18.0],[47.0,18.0],[47.0,-16.0]]},{"t":"parkovisko","b":[[42.0,20.0],[42.0,65.0],[47.0,65.0],[47.0,20.0]]},{"t":"parkovisko","b":[[8.0,90.5],[8.0,95.5],[45.5,95.5],[45.5,90.5]]},{"t":"parkovisko","b":[[11.0,95.5],[11.0,100.5],[73.5,100.5],[73.5,95.5]]},{"t":"parkovisko","b":[[14.0,106.5],[14.0,111.5],[74.0,111.5],[74.0,106.5]]},{"t":"parkovisko","b":[[52.5,0.0],[52.5,25.0],[57.5,25.0],[57.5,0.0]]},{"t":"parkovisko","b":[[63.5,0.0],[63.5,25.0],[68.5,25.0],[68.5,0.0]]},{"t":"odpad","b":[[53.5,25.4],[53.5,29.4],[56.5,29.4],[56.5,25.4]]},{"t":"odpad","b":[[53.5,55.4],[53.5,59.4],[56.5,59.4],[56.5,55.4]]},{"t":"odpad","b":[[42.0,18.0],[42.0,20.0],[47.0,20.0],[47.0,18.0]]},{"t":"ihrisko","b":[[21.0,-14.0],[21.0,17.0],[40.0,17.0],[40.0,-14.0]]}],"parkoviska":[[42.0,-16.0,0,2.615,44.5,"1111654661161"],[42.0,20.0,0,2.5,44.5,"463556111125615542"],[8.0,90.5,1,2.5,93.0,"531411161156541"],[11.0,95.5,1,2.5,98.0,"6131314114143161441353151"],[14.0,106.5,1,2.5,109.0,"112153626161411516241615"],[52.5,0.0,0,2.5,55.0,"4415316131"],[63.5,0.0,0,2.5,66.0,"1121211611"]],"n_stani":115,"n_aut":64,"stromy":[[23.2,-18.5,6.6],[27.2,-20.1,5.7],[35.9,-19.7,8.5],[40.8,-17.5,8.5],[56.2,-11.6,6.6],[55.6,-7.3,6.2],[61.8,-4.5,6.2],[-3.6,7.5,7.5],[-5.0,20.4,6.2],[36.5,21.2,6.8],[-3.7,26.2,6.6],[36.0,24.3,6.0],[67.8,26.8,8.3],[-5.5,30.7,7.2],[36.4,31.0,8.8],[-3.3,47.1,7.9],[36.2,45.9,6.6],[-4.1,51.8,8.3],[34.9,57.3,6.2],[35.5,63.3,6.2],[42.0,66.8,8.9],[34.7,71.8,7.0],[41.7,69.8,8.0],[54.1,72.7,6.9],[36.4,79.7,7.9],[42.4,79.3,6.9],[60.0,89.3,6.4],[65.5,89.8,8.1],[8.5,97.6,8.9]]}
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
