"""Render the free KayKit Furniture Bits and the original wall TV.

Run with Blender in background mode. See docs/furniture-pipeline.md.
The resulting uncropped sprites and anchors are processed by crop-furniture.py.
"""
import argparse
import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


# id, source, Turkish, English, category, layer, width, depth, height, tabletop, room tags
ITEMS = [
    ("kayCouch", "couch_pillows", "Yastıklı Kanepe", "Cushioned Couch", "sofas_lounge", "floor", 2.5, 1.25, 1.25, False, ["living"]),
    ("kayArmchair", "armchair_pillows", "Yastıklı Berjer", "Cushioned Armchair", "chairs_stools", "floor", 1.25, 1.25, 1.25, False, ["living"]),
    ("kayBedDouble", "bed_double_A", "Çift Kişilik Yatak", "Double Bed", "beds_bedroom", "floor", 2, 2.5, 1.25, False, ["bedroom"]),
    ("kayBedSingle", "bed_single_B", "Tek Kişilik Yatak", "Single Bed", "beds_bedroom", "floor", 1.25, 2.5, 1.25, False, ["bedroom"]),
    ("kayCabinet", "cabinet_medium", "Orta Boy Dolap", "Medium Cabinet", "cabinets_storage", "floor", 1.5, 0.75, 1.5, True, ["living", "bedroom"]),
    ("kaySideboard", "cabinet_small_decorated", " Dekorlu Konsol", "Decorated Sideboard", "cabinets_storage", "floor", 1.25, 0.75, 1, True, ["living", "dining"]),
    ("kayShelf", "shelf_B_large", "Duvar Rafı", "Floating Wall Shelf", "bookcases_shelves", "wall", 1.5, 0.25, 0.5, False, ["living", "office"]),
    ("kayCoffeeTable", "table_low", "Alçak Sehpa", "Low Coffee Table", "tables_desks", "floor", 1.5, 1, 0.75, True, ["living"]),
    ("kayDiningTable", "table_medium_long", "Uzun Yemek Masası", "Long Dining Table", "tables_desks", "floor", 2.5, 1.25, 1.25, True, ["dining", "kitchen"]),
    ("kayDesk", "table_medium", "Çalışma Masası", "Work Desk", "tables_desks", "floor", 1.75, 1, 1.25, True, ["office", "bedroom"]),
    ("kayChair", "chair_A_wood", "Ahşap Sandalye", "Wooden Chair", "chairs_stools", "floor", 0.75, 0.75, 1.25, False, ["dining", "office"]),
    ("kayStandingLamp", "lamp_standing", "Ayaklı Lamba", "Floor Lamp", "floor_lighting", "floor", 0.75, 0.75, 2, False, ["living", "bedroom"]),
    ("kayTableLamp", "lamp_table", "Masa Lambası", "Table Lamp", "tabletop_accessories", "tabletop", 0.5, 0.5, 0.75, False, ["office", "bedroom"]),
    ("kayPicture", "pictureframe_large_A", "Büyük Duvar Tablosu", "Large Wall Picture", "plants_decor", "wall", 1.5, 0.25, 1, False, ["living", "bedroom"]),
    ("kayCactus", "cactus_medium_A", "Kaktüs", "Cactus", "plants_decor", "floor", 0.75, 0.75, 1.25, False, ["living", "office"]),
    ("kayRug", "rug_rectangle_stripes_A", "Çizgili Halı", "Striped Rug", "rugs", "rug", 2, 1.5, 0.05, False, ["living", "bedroom"]),
    ("tileWallTV", None, "Duvar Televizyonu", "Wall Television", "tabletop_accessories", "wall", 1.75, 0.25, 1, False, ["living", "bedroom"]),
]


def material(name, color, roughness=0.45, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = emission
    return mat


def box(name, location, dimensions, mat, bevel):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    modifier = obj.modifiers.new("Soft edges", "BEVEL")
    modifier.width = bevel
    modifier.segments = 3
    obj.modifiers.new("Corner normals", "WEIGHTED_NORMAL")
    return obj


def make_tv():
    bezel = material("Graphite frame", (0.025, 0.036, 0.047), 0.3)
    screen = material("Blue glass", (0.035, 0.21, 0.29), 0.18, 0.25)
    accent = material("Distant hills", (0.07, 0.31, 0.42), 0.35, 0.35)
    foreground = material("Near hills", (0.035, 0.17, 0.22), 0.35, 0.25)
    sun = material("Sun", (0.95, 0.49, 0.17), 0.35, 0.5)
    led = material("Standby light", (0.08, 0.7, 0.45), 0.3, 0.8)
    box("Frame", (0, 0, 0), (1.75, 0.13, 1), bezel, 0.035)
    box("Display", (0, -0.07, 0.015), (1.61, 0.018, 0.84), screen, 0.015)
    def silhouette(name, points, y, mat):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([(x, y, z) for x, z in points], [], [list(range(len(points)))])
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.data.materials.append(mat)

    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.115, depth=0.002,
        location=(0.38, -0.082, 0.25), rotation=(math.pi / 2, 0, 0))
    bpy.context.object.data.materials.append(sun)
    silhouette("Distant hills", [(-0.77, -0.38), (-0.77, -0.12), (-0.36, 0.22),
        (-0.1, -0.02), (0.17, 0.13), (0.77, -0.2), (0.77, -0.38)], -0.085, accent)
    silhouette("Near hills", [(-0.77, -0.38), (-0.77, -0.28), (-0.26, -0.12),
        (0.13, -0.26), (0.48, -0.08), (0.77, -0.22), (0.77, -0.38)], -0.088, foreground)
    box("Status", (0.72, -0.077, -0.455), (0.035, 0.012, 0.018), led, 0.006)


def setup_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 768
    scene.render.resolution_y = 768
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.world.color = (0.35, 0.35, 0.35)
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.55
    bpy.ops.object.camera_add(location=(8, -8, math.sqrt(128) * math.tan(math.asin(0.6952)) + 0.7))
    camera = bpy.context.object
    camera.rotation_euler = (Vector((0, 0, 0.7)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 768 / (104 * math.sqrt(2))
    scene.camera = camera
    for location, power, size in [((1, -4, 8), 850, 5), ((-5, -1, 5), 550, 5), ((2, 5, 6), 700, 4)]:
        bpy.ops.object.light_add(type="AREA", location=location)
        light = bpy.context.object
        light.data.energy = power
        light.data.shape = "DISK"
        light.data.size = size
        light.rotation_euler = (Vector((0, 0, 0)) - light.location).to_track_quat("-Z", "Y").to_euler()
    return scene, camera


def render_item(item, source_dir, out_dir):
    ident, source, tr, en, category, layer, width, depth, height, support, tags = item
    scene, camera = setup_scene()
    if source:
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(source_dir / (source + ".gltf")))
        objects = set(bpy.data.objects) - before
    else:
        before = set(bpy.data.objects)
        make_tv()
        objects = set(bpy.data.objects) - before
    bpy.context.view_layer.update()
    meshes = [obj for obj in objects if obj.type == "MESH"]
    points = [obj.matrix_world @ Vector(corner) for obj in meshes for corner in obj.bound_box]
    lo = Vector(tuple(min(p[i] for p in points) for i in range(3)))
    hi = Vector(tuple(max(p[i] for p in points) for i in range(3)))
    dims = hi - lo
    roots = [obj for obj in objects if obj.parent not in objects]
    normalize = bpy.data.objects.new("Normalize", None)
    scene.collection.objects.link(normalize)
    for obj in roots:
        obj.parent = normalize
    turn = bpy.data.objects.new("Turn", None)
    scene.collection.objects.link(turn)
    normalize.parent = turn
    if source:
        # The source model's X axis is the room's width axis in the SE view.
        scale = min(width / max(dims.x, 0.001), depth / max(dims.y, 0.001), height / max(dims.z, 0.001))
        normalize.scale = (scale,) * 3
        center = (lo + hi) / 2
        normalize.location = (-center.x * scale, -center.y * scale,
                              (-center.z if layer == "wall" else -lo.z) * scale)
        actual_width = math.ceil(dims.x * scale * 4) / 4
        actual_depth = math.ceil(dims.y * scale * 4) / 4
        actual_height = max(0.05, round(dims.z * scale, 3))
    else:
        actual_width, actual_depth, actual_height = width, depth, height
    directions = ({"SE": math.pi / 2, "SW": 0, "NW": -math.pi / 2, "NE": math.pi}
                  if layer == "wall" else
                  {"SE": 0, "SW": math.pi / 2, "NW": math.pi, "NE": -math.pi / 2})
    anchors = {}
    for direction, angle in directions.items():
        turn.rotation_euler.z = angle
        bpy.context.view_layer.update()
        projected = world_to_camera_view(scene, camera, Vector((0, 0, 0)))
        anchors[direction] = [projected.x * 768, (1 - projected.y) * 768]
        scene.render.filepath = str(out_dir / f"{ident}_{direction}.png")
        bpy.ops.render.render(write_still=True)
    return {
        "id": ident, "source": source, "name": {"tr": tr.strip(), "en": en},
        "category": category, "layer": layer, "role": "wall_ceiling" if layer == "wall" else
        "tabletop" if layer == "tabletop" else "decoration" if layer == "rug" or category == "plants_decor" else "furniture",
        "roomTags": tags, "width": actual_width, "depth": actual_depth,
        "height": actual_height, "supportsTabletop": support, "anchors": anchors,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--only", nargs="*")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    args.out.mkdir(parents=True, exist_ok=True)
    result = [render_item(item, args.source, args.out) for item in ITEMS if not args.only or item[0] in args.only]
    (args.out / "anchors.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
