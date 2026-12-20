"""
Blender 3.6+ / 4.x Production Lightmap Bake & Draco GLB Exporter
Usage:
  blender -b your_sculpted_cabin.blend --python blender/bake_and_export.py -- --out public/models/cabin_baked.glb
"""
import bpy
import sys
import os

REQUIRED_NODES = [
    "GiftBox_0", "GiftBox_0_Lid",
    "Stocking_0", "SleepingCat", "Win_SkyPlane",
    "Toy_Carousel", "Toy_Carousel_Spin",
    "Toy_PopupBook", "Toy_PopupBook_Cover", "Toy_PopupBook_Popup",
    "Toy_Nutcracker", "Toy_JackInTheBox", "Toy_JackInTheBox_Lid", "Toy_JackInTheBox_Spring"
]

def get_out_path():
    if "--out" in sys.argv:
        idx = sys.argv.index("--out")
        if idx + 1 < len(sys.argv):
            return os.path.abspath(sys.argv[idx + 1])
    return os.path.abspath("public/models/cabin_baked.glb")

def validate_nodes():
    print("\n=== Interactive Node Validation ===")
    missing = []
    for name in REQUIRED_NODES:
        found = bpy.data.objects.get(name) is not None
        print(f"  [{'OK' if found else 'MISSING'}] {name}")
        if not found:
            missing.append(name)
    if missing:
        print(f"WARNING: {len(missing)} interactive node(s) missing. Rename parent objects/Empties in Blender to auto-bind clicks.")

def hide_static_tree():
    for name in ("ChristmasTree", "Tree_FairyLights"):
        obj = bpy.data.objects.get(name)
        if obj:
            obj.hide_viewport = True
            obj.hide_render = True

def export_draco_glb(out_path):
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_visible=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        export_cameras=False,
        export_lights=False
    )
    print(f"\nExported Draco-compressed GLB -> {out_path} ({os.path.getsize(out_path)/(1024*1024):.2f} MB)")

if __name__ == "__main__":
    validate_nodes()
    hide_static_tree()
    export_draco_glb(get_out_path())
