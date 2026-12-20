"""
Blender 5.2.3 LTS Pro Sculpt & PBR Upgrade Pipeline for christmas_cabin_magic_pro:
1. Imports cabin_base.glb
2. Applies real Poly Haven 2K PBR maps (herringbone_parquet, red_bricks_04, dark_wood)
3. Embeds custom Victorian alpine cabin oil painting (Art_OilPainting) & aurora vista (Window_Sky)
4. Refines materials (velvet sheen, antique gold/brass metallic, plush fur, controlled flame glow)
5. Applies genuine Blender geometry upgrades (Catmull-Clark Subsurf on cat & stockings,
   edge Bevels on gift boxes, trims, moldings, beams & window frames, smooth shading)
6. Sets up Cycles HDRI world & warm/cool lighting rig
7. Saves blender/my_cabin_pro.blend
"""
import bpy
import os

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

def set_bsdf_input(bsdf, name, value):
    sock = bsdf.inputs.get(name)
    if sock is not None:
        sock.default_value = value

def apply_pbr_set(mat_name, folder, scale=(3.0, 3.0), roughness_mult=1.0, normal_strength=0.9, tint=None):
    mat = bpy.data.materials.get(mat_name)
    if not mat:
        return
    nt = mat.node_tree
    if not nt:
        return
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not bsdf:
        return

    diff_path = os.path.join(TEX_ROOT, folder, "diff.jpg")
    nor_path = os.path.join(TEX_ROOT, folder, "nor.jpg")
    rough_path = os.path.join(TEX_ROOT, folder, "rough.jpg")
    if not (os.path.exists(diff_path) and os.path.exists(nor_path) and os.path.exists(rough_path)):
        return

    for sock_name in ("Base Color", "Roughness", "Normal"):
        sock = bsdf.inputs.get(sock_name)
        if sock:
            for link in list(sock.links):
                nt.links.remove(link)

    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (scale[0], scale[1], 1.0)
    nt.links.new(texcoord.outputs["UV"], mapping.inputs["Vector"])

    img_diff = nt.nodes.new("ShaderNodeTexImage")
    img_diff.image = load_image_cached(diff_path, "sRGB")
    nt.links.new(mapping.outputs["Vector"], img_diff.inputs["Vector"])
    if tint:
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 0.55
        mix.inputs["B"].default_value = (tint[0], tint[1], tint[2], 1.0)
        nt.links.new(img_diff.outputs["Color"], mix.inputs["A"])
        nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    else:
        nt.links.new(img_diff.outputs["Color"], bsdf.inputs["Base Color"])

    img_rough = nt.nodes.new("ShaderNodeTexImage")
    img_rough.image = load_image_cached(rough_path, "Non-Color")
    nt.links.new(mapping.outputs["Vector"], img_rough.inputs["Vector"])
    if roughness_mult != 1.0:
        mnode = nt.nodes.new("ShaderNodeMath")
        mnode.operation = "MULTIPLY"
        mnode.use_clamp = True
        mnode.inputs[1].default_value = roughness_mult
        nt.links.new(img_rough.outputs["Color"], mnode.inputs[0])
        nt.links.new(mnode.outputs["Value"], bsdf.inputs["Roughness"])
    else:
        nt.links.new(img_rough.outputs["Color"], bsdf.inputs["Roughness"])

    img_nor = nt.nodes.new("ShaderNodeTexImage")
    img_nor.image = load_image_cached(nor_path, "Non-Color")
    nt.links.new(mapping.outputs["Vector"], img_nor.inputs["Vector"])
    nrm = nt.nodes.new("ShaderNodeNormalMap")
    nrm.inputs["Strength"].default_value = normal_strength
    nt.links.new(img_nor.outputs["Color"], nrm.inputs["Color"])
    nt.links.new(nrm.outputs["Normal"], bsdf.inputs["Normal"])
    print(f"[PBR] {mat_name} <- {folder}")

def apply_art_texture(mat_name, rel_path, emissive_strength=0.0, roughness=0.45):
    mat = bpy.data.materials.get(mat_name)
    full_path = os.path.join(TEX_ROOT, rel_path)
    if not mat or not os.path.exists(full_path):
        print(f"[SKIP ART] {mat_name} / {full_path}")
        return
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not bsdf:
        return

    for sock_name in ("Base Color", "Emission Color"):
        sock = bsdf.inputs.get(sock_name)
        if sock:
            for link in list(sock.links):
                nt.links.remove(link)

    img_node = nt.nodes.new("ShaderNodeTexImage")
    img_node.image = load_image_cached(full_path, "sRGB")
    img_node.extension = "EXTEND"
    nt.links.new(img_node.outputs["Color"], bsdf.inputs["Base Color"])
    set_bsdf_input(bsdf, "Roughness", roughness)
    set_bsdf_input(bsdf, "Metallic", 0.0)
    if emissive_strength > 0:
        nt.links.new(img_node.outputs["Color"], bsdf.inputs["Emission Color"])
        set_bsdf_input(bsdf, "Emission Strength", emissive_strength)
    else:
        set_bsdf_input(bsdf, "Emission Strength", 0.0)
    print(f"[ART] {mat_name} <- {rel_path} (emissive={emissive_strength})")

def refine_materials():
    # Soft plush cream hearth rug
    rug = bpy.data.materials.get("Rug_HearthCream")
    if rug and rug.node_tree:
        bsdf = next((n for n in rug.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf:
            set_bsdf_input(bsdf, "Base Color", (0.64, 0.56, 0.46, 1.0))
            set_bsdf_input(bsdf, "Roughness", 0.96)
            set_bsdf_input(bsdf, "Sheen Weight", 0.75)

    # Rich antique metals
    metal_specs = {
        "Metal_Gold": ((0.92, 0.71, 0.31, 1.0), 0.92, 0.24),
        "V3_PolishedGold": ((0.95, 0.76, 0.35, 1.0), 0.95, 0.18),
        "Metal_Brass": ((0.79, 0.59, 0.27, 1.0), 0.90, 0.30),
        "V3_AntiqueBrass": ((0.72, 0.53, 0.25, 1.0), 0.88, 0.34),
        "Metal_Iron": ((0.12, 0.12, 0.13, 1.0), 0.85, 0.48),
        "V3_WroughtIron": ((0.10, 0.10, 0.11, 1.0), 0.86, 0.52),
    }
    for name, (col, met, rgh) in metal_specs.items():
        m = bpy.data.materials.get(name)
        if m and m.node_tree:
            bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf and not bsdf.inputs["Base Color"].is_linked:
                set_bsdf_input(bsdf, "Base Color", col)
                set_bsdf_input(bsdf, "Metallic", met)
                set_bsdf_input(bsdf, "Roughness", rgh)

    # Velvet & Fur sheen
    for name in ("Velvet_Crimson", "V3_VelvetCrimson"):
        m = bpy.data.materials.get(name)
        if m and m.node_tree:
            bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf:
                set_bsdf_input(bsdf, "Roughness", 0.82)
                set_bsdf_input(bsdf, "Sheen Weight", 0.9)

    for name in ("Fur_CuffWhite", "Cat_OrangeTabby", "Cat_Cream", "Plush_TeddyBrown", "Plush_LionGold"):
        m = bpy.data.materials.get(name)
        if m and m.node_tree:
            bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf:
                set_bsdf_input(bsdf, "Roughness", 0.90)
                set_bsdf_input(bsdf, "Sheen Weight", 0.88)

    # Flame richness (warm amber-gold, less clipping)
    for name, col, em in [
        ("Flame_Core", (1.0, 0.82, 0.36, 1.0), 2.1),
        ("Flame_Glow", (1.0, 0.42, 0.08, 1.0), 1.45),
        ("Ember_Glow", (0.95, 0.25, 0.04, 1.0), 1.6),
    ]:
        m = bpy.data.materials.get(name)
        if m and m.node_tree:
            bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf:
                set_bsdf_input(bsdf, "Base Color", col)
                set_bsdf_input(bsdf, "Emission Color", col)
                set_bsdf_input(bsdf, "Emission Strength", em)

def set_smooth(obj):
    if obj.type != "MESH" or not obj.data.polygons:
        return
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()

def add_subsurf(obj, levels=1):
    mod = obj.modifiers.new(name="ProSubsurf", type="SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    set_smooth(obj)

def add_bevel(obj, width=0.008, segments=2):
    mod = obj.modifiers.new(name="ProBevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = 0.5236  # 30 deg
    mod.harden_normals = False
    set_smooth(obj)

def refine_geometry():
    subsurf_count = 0
    bevel_count = 0
    smooth_count = 0

    for obj in bpy.data.objects:
        if obj.type != "MESH":
            continue
        name = obj.name

        # 1. Plush sculpted cat (Catmull-Clark level 2)
        if name.startswith("Cat_") or name == "SleepingCat_Head":
            add_subsurf(obj, levels=2)
            subsurf_count += 1
            continue

        # 2. Stockings (cozy rounded knit & fluffy cuffs)
        if name.startswith("Stocking_") and ("Foot" in name or "Leg" in name or "Cuff" in name or "Heel" in name or "Toe" in name):
            add_subsurf(obj, levels=1)
            subsurf_count += 1
            continue

        # 3. Gift boxes & ribbons — crisp specular edge bevels
        if (name.startswith("GiftBox_") or name.startswith("GiftDecor_")) and (name.endswith("_Base") or name.endswith("_LidBox")):
            add_bevel(obj, width=0.007, segments=2)
            bevel_count += 1
            continue

        # 4. Architectural trims, beams & window frames
        if any(name.startswith(p) for p in ("Baseboard_", "ChairRail_", "CrownMolding_", "CeilingBeam_", "Win_Frame", "Win_Sill", "Win_Mull")):
            add_bevel(obj, width=0.009, segments=2)
            bevel_count += 1
            continue

        # 5. Smooth shading on curved hero toys, candlesticks, clock, logs, flames, bows, ornaments
        if any(k in name for k in ("Candlestick", "Candle_Wax", "Clock_", "Fire_Log", "Flame_", "Bow_", "SM_", "NC_", "JIB_", "Popup_", "Wreath_")):
            set_smooth(obj)
            smooth_count += 1

    print(f"[GEO] Subsurf={subsurf_count}, Bevel={bevel_count}, Smooth={smooth_count}")

def setup_cycles_world_and_lights():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True

    world = bpy.data.worlds.new("CabinWorld")
    scene.world = world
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

    fire_data = bpy.data.lights.new(name="Hearth_Key", type="POINT")
    fire_data.energy = 110.0
    fire_data.color = (1.0, 0.49, 0.17)
    fire_data.shadow_soft_size = 0.25
    fire_obj = bpy.data.objects.new(name="Hearth_Key", object_data=fire_data)
    bpy.context.collection.objects.link(fire_obj)
    fire_obj.location = (0.55, 2.02, 0.68)

    win_data = bpy.data.lights.new(name="Window_CoolRim", type="AREA")
    win_data.energy = 42.0
    win_data.color = (0.48, 0.72, 1.0)
    win_data.size = 1.4
    win_obj = bpy.data.objects.new(name="Window_CoolRim", object_data=win_data)
    bpy.context.collection.objects.link(win_obj)
    win_obj.location = (2.35, 1.85, 2.05)

def main():
    clear_scene()
    bpy.ops.import_scene.gltf(filepath=BASE_GLB)

    # Real 2K Poly Haven PBR maps
    apply_pbr_set("Wood_OakFloor", "parquet", scale=(3.5, 3.5), roughness_mult=0.92, normal_strength=0.9, tint=(0.88, 0.78, 0.68))
    apply_pbr_set("Brick_Fireplace", "brick", scale=(2.2, 2.2), roughness_mult=1.0, normal_strength=1.05, tint=(0.94, 0.84, 0.78))
    apply_pbr_set("Wood_Walnut", "dark_wood", scale=(2.4, 2.4), roughness_mult=0.88, normal_strength=0.75, tint=(0.92, 0.82, 0.74))
    apply_pbr_set("Wood_Wainscot", "dark_wood", scale=(2.0, 2.0), roughness_mult=0.95, normal_strength=0.7, tint=(0.85, 0.74, 0.65))
    apply_pbr_set("V3_WalnutTrim", "dark_wood", scale=(2.4, 2.4), roughness_mult=0.85, normal_strength=0.75)

    # Custom artwork
    apply_art_texture("Art_OilPainting", os.path.join("art", "oil_painting.jpg"), emissive_strength=0.05, roughness=0.46)
    apply_art_texture("Window_Sky", os.path.join("art", "aurora_sky.jpg"), emissive_strength=0.95, roughness=0.85)

    refine_materials()
    refine_geometry()
    setup_cycles_world_and_lights()

    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print(f"\n[SAVED] {OUT_BLEND} ({os.path.getsize(OUT_BLEND)/(1024*1024):.2f} MB)")

if __name__ == "__main__":
    main()
