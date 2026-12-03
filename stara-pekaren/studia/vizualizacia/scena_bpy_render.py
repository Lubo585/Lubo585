# Render pohľadu zo scény (Blender 5.x, EEVEE). VARIANT: A | B | C (podľa toho, ktorý variant je v scéne postavený).
# KAMERA: CAM_main (nadhľad od juhozápadu) | CAM_ulica (nízky pohľad od ulice) | CAM_vychod (nadhľad od juhovýchodu).
# V hostovanom prostredí je k dispozícii register `artifacts`; v bežnom Blenderi nahraď `target` cestou k výstupnému PNG.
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
target = artifacts.file(name=VARIANT + "_" + KAMERA + ".png", media_type="image/png")
scene.render.filepath = str(target.path)
scene.render.image_settings.media_type = "IMAGE"
scene.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)
target.publish()
result = {"variant": VARIANT, "kamera": KAMERA}
