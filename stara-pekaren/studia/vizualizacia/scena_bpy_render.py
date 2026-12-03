# Render pohľadu zo scény (Blender 5.x, EEVEE). KAMERA: CAM_main | CAM_ulica | CAM_vychod.
# V hostovanom prostredí je k dispozícii register `artifacts`; v bežnom Blenderi nastav CIEL na cestu k PNG.
import bpy
KAMERA = "CAM_main"
scene = bpy.context.scene
scene.camera = bpy.data.objects[KAMERA]
bpy.data.objects["LGT_key"].data.energy = 3.2
bpy.data.objects["LGT_fill"].data.energy = 0.25
bg = scene.world.node_tree.nodes.get("Background")
bg.inputs[0].default_value = (0.55, 0.68, 0.88, 1.0)
bg.inputs[1].default_value = 0.45
scene.view_settings.view_transform = "Standard"
scene.view_settings.exposure = -0.35
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1600
scene.render.resolution_y = 900
scene.eevee.taa_render_samples = 24
target = artifacts.file(name=KAMERA + ".png", media_type="image/png")
scene.render.filepath = str(target.path)
scene.render.image_settings.media_type = "IMAGE"
scene.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)
target.publish()
result = {"camera": KAMERA}
