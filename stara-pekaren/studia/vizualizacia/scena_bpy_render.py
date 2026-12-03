# Render pohľadu zo scény v troch prechodoch (Blender 5.x, EEVEE). VARIANT: A | B | C (podľa toho, ktorý variant je v scéne postavený).
# KAMERA: CAM_main (nadhľad od juhozápadu) | CAM_ulica (nízky pohľad od ulice) | CAM_vychod (nadhľad od juhovýchodu).
# Výstupy: <VARIANT>_<KAMERA>.png        obraz scény,
#          <VARIANT>_<KAMERA>_tien.png   tieňový prechod – terén v bielej farbe, na ňom vrhnuté tiene hmôt,
#          <VARIANT>_<KAMERA>_maska.png  maska terénu – zem, cesty, chodníky a tok mimo areálu sú biele, ostatné čierne.
# Tieňový prechod a maska slúžia na podloženie leteckého záberu pod render (skripty/okolie_z_fotky.py, funkcia podloz_zaber);
# ukladajú sa do studia/vizualizacia/surove/ ako <V>-render<pohľad>.png, -tien.png a -maska.png.
# Skript mení materiály objektov – spúšťaj ho nad kópiou scény alebo bez uloženia zmien.
# V hostovanom prostredí je k dispozícii register `artifacts`; v bežnom Blenderi nahraď funkciu `vystup` uložením do súboru.
import bpy
VARIANT = "C"
KAMERA = "CAM_main"
scene = bpy.context.scene
scene.camera = bpy.data.objects[KAMERA]
slnko = bpy.data.objects["LGT_key"].data
slnko.energy = 4.5
slnko.shadow_maximum_resolution = 0.25      # bez toho sa vrhnuté tiene v nadhľade nevykreslia
bpy.data.objects["LGT_fill"].data.energy = 0.15
bg = scene.world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[1].default_value = 0.35
try:
    scene.view_settings.view_transform = "Standard"
except Exception:
    pass
scene.view_settings.exposure = -0.45
scene.render.engine = "BLENDER_EEVEE"
scene.eevee.use_shadows = True
scene.eevee.use_raytracing = False           # s raytracingom trvá render 1600 × 900 niekoľkonásobne dlhšie
scene.eevee.taa_render_samples = 24
try:
    scene.eevee.shadow_pool_size = "1024"
except Exception:
    pass
scene.render.resolution_x = 1600
scene.render.resolution_y = 900
scene.render.resolution_percentage = 100
scene.render.image_settings.media_type = "IMAGE"
scene.render.image_settings.file_format = "PNG"


def vystup(meno):
    t = artifacts.file(name=meno, media_type="image/png")
    scene.render.filepath = str(t.path)
    bpy.ops.render.render(write_still=True)
    t.publish()


# 1. obraz scény
vystup(VARIANT + "_" + KAMERA + ".png")

# 2. tieňový prechod: terén mimo areálu v bielej matnej farbe
ZEM = ("ENV_teren", "ENV_cesta", "ENV_chodnik", "ENV_tok")


def emisia(meno, rgb):
    m = bpy.data.materials.new(meno)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs[0].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    e.inputs[1].default_value = 1.0
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(e.outputs[0], o.inputs[0])
    return m


biela = bpy.data.materials.new("TMP_biela")
biela.use_nodes = True
bs = biela.node_tree.nodes.get("Principled BSDF")
bs.inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1.0)
bs.inputs["Roughness"].default_value = 1.0
for ob in bpy.data.objects:
    if ob.type == "MESH" and ob.name in ZEM:
        for s in ob.material_slots:
            s.material = biela
scene.eevee.taa_render_samples = 12
vystup(VARIANT + "_" + KAMERA + "_tien.png")

# 3. maska terénu: terén svieti bielou, všetko ostatné čiernou, bez svetla oblohy
m1, m0 = emisia("TMP_m1", (1, 1, 1)), emisia("TMP_m0", (0, 0, 0))
for ob in bpy.data.objects:
    if ob.type == "MESH":
        for s in ob.material_slots:
            s.material = m1 if ob.name in ZEM else m0
if bg:
    bg.inputs[1].default_value = 0.0
scene.eevee.taa_render_samples = 8
vystup(VARIANT + "_" + KAMERA + "_maska.png")
result = {"variant": VARIANT, "kamera": KAMERA}
