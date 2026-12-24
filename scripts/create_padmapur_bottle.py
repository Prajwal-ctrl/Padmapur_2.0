"""Build a presentation-ready Padmapur bottle in Blender and export BLEND + GLB.

Run from Blender: Scripting > Open > this file > Run Script.
The files are written to public/models/ beside this script's project root.
"""

import bpy
import math
import os
from mathutils import Vector


PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT_DIR = os.path.join(PROJECT_ROOT, "public", "models")
os.makedirs(OUTPUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for block in list(datablocks):
            if block.users == 0:
                datablocks.remove(block)


def material(name, color, metallic=0.0, roughness=0.35, alpha=1.0, transmission=0.0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, alpha)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, alpha)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    if "Alpha" in shader.inputs:
        shader.inputs["Alpha"].default_value = alpha
    if "Transmission Weight" in shader.inputs:
        shader.inputs["Transmission Weight"].default_value = transmission
    elif "Transmission" in shader.inputs:
        shader.inputs["Transmission"].default_value = transmission
    if alpha < 1:
        try:
            mat.surface_render_method = "DITHERED"
        except Exception:
            try:
                mat.blend_method = "HASHED"
            except Exception:
                pass
    return mat


def lathe(name, profile, mat, segments=96, location=(0, 0, 0)):
    verts = []
    faces = []
    for z, radius in profile:
        for i in range(segments):
            a = 2 * math.pi * i / segments
            verts.append((radius * math.cos(a), radius * math.sin(a), z))
    for row in range(len(profile) - 1):
        for i in range(segments):
            a = row * segments + i
            b = row * segments + (i + 1) % segments
            c = (row + 1) * segments + (i + 1) % segments
            d = (row + 1) * segments + i
            faces.append((a, b, c, d))
    faces.append(tuple(reversed(range(segments))))
    faces.append(tuple((len(profile) - 1) * segments + i for i in range(segments)))
    mesh = bpy.data.meshes.new(name + " Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    for poly in mesh.polygons:
        poly.use_smooth = len(poly.vertices) == 4
    return obj


def curve_line(name, points, mat, bevel=0.006, cyclic=False):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 2
    curve.bevel_depth = bevel
    curve.resolution_u = 12
    curve.bevel_resolution = 3
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for p, co in zip(spline.points, points):
        p.co = (*co, 1)
    spline.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def add_text(name, body, size, location, mat, extrude=0.0008):
    data = bpy.data.curves.new(name, "FONT")
    data.body = body
    data.size = size
    data.align_x = "CENTER"
    data.align_y = "CENTER"
    data.extrude = extrude
    data.bevel_depth = 0.0003
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    # Text faces local +Z; turn it toward the front (-Y) of the bottle.
    obj.rotation_euler[0] = math.radians(90)
    obj.data.materials.append(mat)
    return obj


def front_surface(x, z, radius=None):
    # Follow the changing shoulder radius so label details stay on the glass.
    if radius is None:
        if z <= 1.52:
            body_radius = .475
        elif z <= 1.74:
            body_radius = .475 - (z - 1.52) * (.010 / .22)
        elif z <= 1.88:
            body_radius = .465 - (z - 1.74) * (.035 / .14)
        else:
            body_radius = .43 - min(1, (z - 1.88) / .14) * .07
        radius = body_radius + .012
        theta = x / body_radius
    else:
        theta = x / .49
    return (radius * math.sin(theta), -radius * math.cos(theta), z)


def add_label(paper, gold, maroon, ink):
    # Curved, softly shouldered label patch with UV-ready topology.
    rows, cols = 28, 28
    verts, faces = [], []
    for j in range(rows + 1):
        v = j / rows
        z = 0.78 + v * 1.25
        for i in range(cols + 1):
            u = i / cols
            x = (u - 0.5) * 0.82
            verts.append(front_surface(x, z))
    for j in range(rows):
        for i in range(cols):
            a = j * (cols + 1) + i
            faces.append((a, a + 1, a + cols + 2, a + cols + 1))
    mesh = bpy.data.meshes.new("Heritage Label Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(paper)
    mesh.update()
    label = bpy.data.objects.new("Front_Label", mesh)
    bpy.context.collection.objects.link(label)
    for poly in mesh.polygons:
        poly.use_smooth = True

    # Double ornamental border on the curved face.
    for w, h, bevel in ((0.77, 1.19, 0.007), (0.735, 1.15, 0.0025)):
        pts = []
        for i in range(101):
            t = 2 * math.pi * i / 100
            x = (w / 2) * math.cos(t)
            z = 1.405 + (h / 2) * math.sin(t)
            pts.append(front_surface(x, z))
        curve_line("Gold Label Border", pts, gold, bevel, True)

    # Lotus mark, brand, collection name, and edition details.
    lotus = [
        [(-.07, 1.57), (-.045, 1.66), (0, 1.72), (.045, 1.66), (.07, 1.57)],
        [(-.14, 1.57), (-.10, 1.64), (-.04, 1.61), (0, 1.57)],
        [(0, 1.57), (.04, 1.61), (.10, 1.64), (.14, 1.57)],
    ]
    for petal in lotus:
        curve_line("Lotus Emblem", [front_surface(x, z) for x, z in petal], gold, 0.004)
    add_text("Padmapur Wordmark", "PADMAPUR", .105, front_surface(0, 1.47), maroon, .001)
    curve_line("Label Divider", [front_surface(-.22, 1.385), front_surface(.22, 1.385)], gold, .002)
    add_text("Collection Name", "KUMBHA JAL", .073, front_surface(0, 1.30), ink, .0008)
    add_text("River Origin", "GODAVARI · NASHIK", .034, front_surface(0, 1.21), ink, .0005)

    # Simplified engraved ghats and temple skyline as raised gold linework.
    skyline = [
        (-.31, 1.02), (-.31, 1.10), (-.25, 1.10), (-.25, 1.02),
        (-.21, 1.02), (-.21, 1.15), (-.15, 1.15), (-.15, 1.02),
        (-.11, 1.02), (-.11, 1.20), (-.07, 1.26), (-.03, 1.20), (-.03, 1.02),
        (.02, 1.02), (.02, 1.12), (.08, 1.12), (.08, 1.02),
        (.13, 1.02), (.13, 1.17), (.19, 1.17), (.19, 1.02),
        (.24, 1.02), (.24, 1.10), (.31, 1.10), (.31, 1.02),
    ]
    curve_line("Nashik Temple Skyline", [front_surface(x, z) for x, z in skyline], gold, .004)
    for x in (-.18, -.055, .16):
        curve_line("Temple Arch", [front_surface(x - .025, .99), front_surface(x - .025, 1.06), front_surface(x, 1.08), front_surface(x + .025, 1.06), front_surface(x + .025, .99)], gold, .0025)
    for wave in range(3):
        z = .94 - wave * .035
        pts = []
        for i in range(41):
            x = -.31 + .62 * i / 40
            zz = z + .012 * math.sin(i / 40 * 8 * math.pi + wave * .6)
            pts.append(front_surface(x, zz))
        curve_line("Godavari Wave", pts, gold if wave != 1 else maroon, .003)
    add_text("Simhastha Edition", "SIMHASTHA 2027", .042, front_surface(0, .84), maroon, .0005)
    add_text("Bottle Volume", "500 ml", .038, front_surface(0, .805), ink, .0005)


def add_studio():
    # Camera and a dark warm studio setup for a ready-to-open .blend preview.
    bpy.ops.object.camera_add(location=(4.2, -7.3, 3.25))
    camera = bpy.context.object
    camera.name = "Product Camera"
    camera.data.lens = 56
    direction = Vector((0, 0, 1.48)) - camera.location
    camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = camera
    for name, loc, energy, size, color in [
        ("Key Softbox", (2.6, -3.8, 5.1), 520, 3.2, (1.0, .82, .58)),
        ("Cool Rim", (-3.0, 1.0, 3.4), 650, 2.5, (.48, .72, .82)),
        ("Front Fill", (-2.4, -4.0, 1.8), 240, 2.3, (1.0, .91, .75)),
    ]:
        bpy.ops.object.light_add(type="AREA", location=loc)
        light = bpy.context.object
        light.name = name
        light.data.energy = energy
        light.data.shape = "DISK"
        light.data.size = size
        light.data.color = color
        light.rotation_euler = (Vector((0, 0, 1.4)) - light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.015))
    floor = bpy.context.object
    floor.name = "Studio Floor"
    floor_mat = material("Warm Studio Backdrop", (.055, .018, .022), .08, .4)
    floor.data.materials.append(floor_mat)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.render.resolution_x = 1100
    scene.render.resolution_y = 1300
    scene.render.resolution_percentage = 100
    scene.world.color = (.12, .07, .05)
    scene.view_settings.view_transform = "AgX"


def build():
    clear_scene()
    glass = material("Clear River Glass", (.72, .88, .85), .0, .11, .27, .72)
    water = material("Godavari Water", (.16, .51, .57), .05, .17, .24, .34)
    gold = material("Antique Gold", (.73, .48, .16), .72, .23)
    gold_light = material("Foil Highlight", (.94, .75, .36), .58, .2)
    maroon = material("Heritage Maroon", (.25, .018, .045), .28, .26)
    paper = material("Warm Ivory Label", (.91, .82, .62), .0, .48)
    ink = material("Deep Brown Ink", (.14, .055, .035), .0, .4)

    bottle_profile = [
        (.08, .38), (.10, .43), (.15, .46), (.22, .46), (.27, .435),
        (.34, .445), (.48, .47), (.72, .475), (1.52, .475), (1.74, .465),
        (1.88, .43), (2.02, .36), (2.15, .275), (2.24, .205), (2.31, .18),
        (2.58, .18), (2.61, .19),
    ]
    body = lathe("Bottle_Body", bottle_profile, glass)
    body.modifiers.new("Polished glass normals", "WEIGHTED_NORMAL")
    # Small inner volume, deliberately inset so the label remains readable through the glass.
    inner_profile = [(.30, .405), (.34, .42), (1.82, .42), (2.03, .33), (2.18, .19), (2.26, .15)]
    lathe("Godavari_Water", inner_profile, water, 72)

    # A distinct, removable crown cap with machined flutes and foil bands.
    cap_profile = [(0, .205), (.015, .225), (.035, .23)]
    for i in range(36):
        z = .045 + i * .0065
        radius = .224 if i % 2 == 0 else .211
        cap_profile.append((z, radius))
    cap_profile += [(.29, .224), (.315, .22), (.33, .19)]
    cap = lathe("Cap", cap_profile, gold, 96, (0, 0, 2.60))
    cap.modifiers.new("Cap highlights", "WEIGHTED_NORMAL")
    lathe("Cap Foil Band", [(.07, .232), (.075, .234), (.12, .234), (.125, .232)], gold_light, 96, (0, 0, 2.60))
    lathe("Cap Lower Rim", [(.015, .228), (.025, .232), (.045, .232), (.05, .228)], gold_light, 96, (0, 0, 2.60))

    # Separate maroon tamper ribbon across the cap and upper neck.
    # Rebuild as a vertical ribbon projected onto the front axis.
    ribbon_verts = [(-.07, -.238, 2.90), (.07, -.238, 2.90), (.07, -.195, 2.47), (0, -.194, 2.42), (-.07, -.195, 2.47)]
    ribbon_mesh = bpy.data.meshes.new("Tamper Seal Mesh")
    ribbon_mesh.from_pydata(ribbon_verts, [], [(0, 4, 3, 2, 1)])
    ribbon_mesh.materials.append(maroon)
    ribbon = bpy.data.objects.new("Tamper_Seal", ribbon_mesh)
    bpy.context.collection.objects.link(ribbon)
    curve_line("Seal Gold Edge", [(-.067, -.241, 2.88), (.067, -.241, 2.88), (.067, -.197, 2.47), (0, -.196, 2.43), (-.067, -.197, 2.47)], gold_light, .002)
    add_label(paper, gold, maroon, ink)

    # Tiny lotus on the neck seal.
    for points in [
        [(-.035, -.243, 2.67), (0, -.246, 2.72), (.035, -.243, 2.67)],
        [(-.06, -.243, 2.66), (-.035, -.246, 2.68), (0, -.247, 2.66)],
        [(0, -.247, 2.66), (.035, -.246, 2.68), (.06, -.243, 2.66)],
    ]:
        curve_line("Seal Lotus", points, gold_light, .003)
    add_text("Seal Brand", "P", .045, (0, -.244, 2.80), gold_light, .0005)

    # Add engraved-looking lotus base petals as shallow curves around the foot.
    for i in range(12):
        a = 2 * math.pi * i / 12
        pts = []
        for j in range(13):
            t = j / 12
            r = .34 + .11 * math.sin(math.pi * t)
            z = .115 + .105 * t
            theta = a + (t - .5) * .18
            pts.append((r * math.cos(theta), r * math.sin(theta), z))
        curve_line("Lotus Base Engraving", pts, gold_light, .0025)

    add_studio()

    # Save a fully editable Blender scene.
    blend_path = os.path.join(OUTPUT_DIR, "padmapur-bottle.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    # Export just the bottle assembly, leaving camera, lights and stage in the .blend.
    for obj in list(bpy.context.scene.objects):
        if obj.type in {"CURVE", "FONT"} and obj.name != "Studio Floor":
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.convert(target="MESH")
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type in {"MESH", "CURVE", "FONT"} and obj.name != "Studio Floor":
            obj.select_set(True)
    bpy.context.view_layer.objects.active = body
    glb_path = os.path.join(OUTPUT_DIR, "padmapur-bottle.glb")
    bpy.ops.export_scene.gltf(filepath=glb_path, export_format="GLB", use_selection=True,
                              export_materials="EXPORT", export_cameras=False, export_lights=False)
    print("Padmapur bottle created:", blend_path, glb_path)


build()
