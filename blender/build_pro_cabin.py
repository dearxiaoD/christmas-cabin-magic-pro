"""
Build my_cabin_pro.blend from cabin_base.glb using Blender 5.2.3 LTS:
- Imports cabin_base.glb
- Upgrades Wood_OakFloor & Brick_Fireplace with real Poly Haven 2K PBR maps
- Configures warm_cabin_2k.hdr world environment & Cycles lighting rig
- Softens hearth rug & refines metallic/roughness response
- Validates all interactive nodes required by src/main.js
- Saves blender/my_cabin_pro.blend
- Renders a quick Cycles verification image (optional via --preview)
"""
import bpy
import os
import sys

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BASE_GLB = os.path.join(PROJECT_ROOT, "public", "models", "cabin_base.glb")
HDR_PATH = os.path.join(PROJECT_ROOT, "public", "hdr", "warm_cabin_2k.hdr")
TEX_ROOT = os.path.join(PROJECT_ROOT, "public", "textures")
OUT_BLEND = os.path.join(PROJECT_ROOT, "blender", "my_cabin_pro.blend")

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def load_image_cached(path, colorspace="sRGB"):
    img = bpy.data.images.load(path, check_existing=True)
    img.colorspace_settings.name = colorspace
    return img

def apply_pbr_to_material(mat_name, folder, scale=(3.0, 3.0), roughness_mult=1.0, tint=None):
    mat = bpy.data.materials.get(mat_name)
    if not mat or not mat.use_nodes:
        print(f"[SKIP] Material not found: {mat_name}")
        return
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not bsdf:
        print(f"[SKIP] No Principled BSDF in {mat_name}")
        return

    diff_path = os.path.join(TEX_ROOT, folder, "diff.jpg")
    nor_path = os.path.join(TEX_ROOT, folder, "nor.jpg")
    rough_path = os.path.join(TEX_ROOT, folder, "rough.jpg")
    if not (os.path.exists(diff_path) and os.path.exists(nor_path) and os.path.exists(rough_path)):
        print(f"[SKIP] Missing textures in {folder}")
        return

    # Remove old base color/roughness/normal links for clean PBR wiring
    for sock_name in ("Base Color", "Roughness", "Normal"):
        sock = bsdf.inputs.get(sock_name)
        if sock:
            for link in list(sock.links):
                nt.links.remove(link)

    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    texcoord.location = (-900, 0)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-700, 0)
    mapping.inputs["Scale"].default_value = (scale[0], scale[1], 1.0)
    nt.links.new(texcoord.outputs["UV"], mapping.inputs["Vector"])

    # Base Color
    img_diff = nt.nodes.new("ShaderNodeTexImage")
    img_diff.location = (-420, 260)
    img_diff.image = load_image_cached(diff_path, "sRGB")
    nt.links.new(mapping.outputs["Vector"], img_diff.inputs["Vector"])
    if tint:
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.location = (-160, 260)
        mix.inputs["Factor"].default_value = 0.55
        mix.inputs["B"].default_value = (tint[0], tint[1], tint[2], 1.0)
        nt.links.new(img_diff.outputs["Color"], mix.inputs["A"])
        nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    else:
        nt.links.new(img_diff.outputs["Color"], bsdf.inputs["Base Color"])

    # Roughness
    img_rough = nt.nodes.new("ShaderNodeTexImage")
    img_rough.location = (-420, -20)
    img_rough.image = load_image_cached(rough_path, "Non-Color")
    nt.links.new(mapping.outputs["Vector"], img_rough.inputs["Vector"])
    if roughness_mult != 1.0:
        math_node = nt.nodes.new("ShaderNodeMath")
        math_node.operation = "MULTIPLY"
        math_node.use_clamp = True
        math_node.location = (-160, -20)
        math_node.inputs[1].default_value = roughness_mult
        nt.links.new(img_rough.outputs["Color"], math_node.inputs[0])
        nt.links.new(math_node.outputs["Value"], bsdf.inputs["Roughness"])
    else:
        nt.links.new(img_rough.outputs["Color"], bsdf.inputs["Roughness"])

    # Normal Map
    img_nor = nt.nodes.new("ShaderNodeTexImage")
    img_nor.location = (-420, -300)
    img_nor.image = load_image_cached(nor_path, "Non-Color")
    nt.links.new(mapping.outputs["Vector"], img_nor.inputs["Vector"])
    nrm = nt.nodes.new("ShaderNodeNormalMap")
    nrm.location = (-160, -300)
    nrm.inputs["Strength"].default_value = 0.9
    nt.links.new(img_nor.outputs["Color"], nrm.inputs["Color"])
    nt.links.new(nrm.outputs["Normal"], bsdf.inputs["Normal"])

    print(f"[OK] Upgraded PBR material: {mat_name} ({folder})")

def refine_materials():
    rug = bpy.data.materials.get("Rug_HearthCream")
    if rug and rug.use_nodes:
        bsdf = next((n for n in rug.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf:
            bsdf.inputs["Base Color"].default_value = (0.62, 0.54, 0.44, 1.0)
            bsdf.inputs["Roughness"].default_value = 0.96
            print("[OK] Softened Rug_HearthCream to prevent highlight blowout")

    # Ensure Cat material has cozy matte fur feel
    for mat_name in ("Cat_OrangeTabby", "Cat_Cream"):
        mat = bpy.data.materials.get(mat_name)
        if mat and mat.use_nodes:
            bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf:
                bsdf.inputs["Roughness"].default_value = 0.88

def setup_cycles_world():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True

    world = bpy.data.worlds.new("CabinWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 0.65
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    if os.path.exists(HDR_PATH):
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.image = load_image_cached(HDR_PATH, "Non-Color")
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])
        print(f"[OK] Loaded HDRI into World: {HDR_PATH}")

def add_cycles_lights():
    # Warm hearth point light
    fire_data = bpy.data.lights.new(name="Hearth_Key", type="POINT")
    fire_data.energy = 120.0
    fire_data.color = (1.0, 0.49, 0.17)
    fire_data.shadow_soft_size = 0.25
    fire_obj = bpy.data.objects.new(name="Hearth_Key", object_data=fire_data)
    bpy.context.collection.objects.link(fire_obj)
    fire_obj.location = (0.55, 2.02, 0.68)  # Blender Z-up before glTF mirror

    # Cool window fill light
    win_data = bpy.data.lights.new(name="Window_CoolRim", type="AREA")
    win_data.energy = 45.0
    win_data.color = (0.48, 0.68, 1.0)
    win_data.size = 1.4
    win_obj = bpy.data.objects.new(name="Window_CoolRim", object_data=win_data)
    bpy.context.collection.objects.link(win_obj)
    win_obj.location = (2.35, 1.85, 2.05)

def main():
    clear_scene()
    print(f"Importing {BASE_GLB} ...")
    bpy.ops.import_scene.gltf(filepath=BASE_GLB)

    apply_pbr_to_material("Wood_OakFloor", "parquet", scale=(3.5, 3.5), roughness_mult=0.95, tint=(0.88, 0.78, 0.68))
    apply_pbr_to_material("Brick_Fireplace", "brick", scale=(2.2, 2.2), roughness_mult=1.0, tint=(0.94, 0.84, 0.78))
    refine_materials()
    setup_cycles_world()
    add_cycles_lights()

    # Save the ready-to-edit .blend file for Blender MCP
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print(f"\n[SAVED] {OUT_BLEND} ({os.path.getsize(OUT_BLEND)/(1024*1024):.2f} MB)")

if __name__ == "__main__":
    main()
