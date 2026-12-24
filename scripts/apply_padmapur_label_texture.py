"""Apply the high-resolution label texture to the bottle and refresh its GLB."""

import bpy
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BLEND = os.path.join(ROOT, "public", "padmapur-bottle.blend")
GLB = os.path.join(ROOT, "public", "padmapur-bottle.glb")
LABEL = os.path.join(ROOT, "public", "bottles", "padmapur-label.png")

bpy.ops.wm.open_mainfile(filepath=BLEND)
label = bpy.data.objects["Front_Label"]
mesh = label.data
uv_layer = mesh.uv_layers.get("LabelUV") or mesh.uv_layers.new(name="LabelUV")
cols = 28
rows = 28
for loop in mesh.loops:
    row, col = divmod(loop.vertex_index, cols + 1)
    uv_layer.data[loop.index].uv = (col / cols, row / rows)

mat = bpy.data.materials["Warm Ivory Label"]
mat.use_nodes = True
nodes = mat.node_tree.nodes
principled = nodes.get("Principled BSDF")
image_node = nodes.get("Padmapur Label Artwork") or nodes.new("ShaderNodeTexImage")
image_node.name = "Padmapur Label Artwork"
image_node.label = "High-resolution Nashik label"
image_node.image = bpy.data.images.load(LABEL, check_existing=True)
image_node.image.colorspace_settings.name = "sRGB"
image_node.interpolation = "Linear"
image_node.extension = "CLIP"
mat.node_tree.links.new(image_node.outputs["Color"], principled.inputs["Base Color"])
principled.inputs["Roughness"].default_value = .48
image_node.image.pack()

# Repeat the front label on the reverse so the branding remains present during a full spin.
if "Back_Label" not in bpy.data.objects:
    back_label = label.copy()
    back_label.data = label.data.copy()
    back_label.name = "Back_Label"
    back_label.data.name = "Reverse Heritage Label Mesh"
    bpy.context.collection.objects.link(back_label)
    back_label.rotation_euler[2] = 3.141592653589793

# The label's lettering is now baked into the mapped artwork; keep the editable
# raised draft lettering in the .blend but exclude it from the web export.
duplicate_draft_text = {"Padmapur Wordmark", "Collection Name", "River Origin", "Simhastha Edition", "Bottle Volume"}
for name in duplicate_draft_text:
    if name in bpy.data.objects:
        bpy.data.objects[name].hide_render = True

# Make the glass wall physical and opaque to alpha sorting while retaining strong transmission.
glass = bpy.data.materials["Clear River Glass"]
glass.diffuse_color = (.56, .74, .70, 1)
glass.use_nodes = True
glass_shader = glass.node_tree.nodes.get("Principled BSDF")
glass_shader.inputs["Base Color"].default_value = (.56, .74, .70, 1)
glass_shader.inputs["Roughness"].default_value = .16
if "Alpha" in glass_shader.inputs:
    glass_shader.inputs["Alpha"].default_value = 1
if "Transmission Weight" in glass_shader.inputs:
    glass_shader.inputs["Transmission Weight"].default_value = .48
elif "Transmission" in glass_shader.inputs:
    glass_shader.inputs["Transmission"].default_value = .48
glass.surface_render_method = "DITHERED"
body = bpy.data.objects["Bottle_Body"]
if not any(mod.name == "Glass wall thickness" for mod in body.modifiers):
    solidify = body.modifiers.new("Glass wall thickness", "SOLIDIFY")
    solidify.thickness = .025
    solidify.offset = -1
    solidify.use_rim = True

bpy.ops.wm.save_as_mainfile(filepath=BLEND)
bpy.ops.object.select_all(action="DESELECT")
draft_names = duplicate_draft_text
for obj in bpy.context.scene.objects:
    if obj.type in {"MESH", "CURVE", "FONT"} and obj.name != "Studio Floor" and obj.name not in draft_names:
        obj.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.export_scene.gltf(filepath=GLB, export_format="GLB", use_selection=True,
                           export_materials="EXPORT", export_cameras=False, export_lights=False,
                           export_apply=True)
print("Updated label texture and GLB:", GLB)
