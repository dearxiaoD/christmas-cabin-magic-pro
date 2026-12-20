"""
Add bespoke Christmas atmospheric props to my_cabin_pro.blend & re-export Draco GLB:
1. Mantel Scented Pillar & Glass Jar Candles (Mantel_ScentedCandles)
2. Arched Window Winter Frost & Crystal Hanging Icicles (Window_FrostIcicles)
3. Hanging Festive Ornaments from ceiling beams & mantel garland (Festive_Pendants):
   golden bells, crystal snowflakes & crimson/gold baubles on delicate gold cords.
"""
import bpy
import math
import random
import os

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(PROJECT_ROOT, "blender", "my_cabin_pro.blend")
OUT_GLB = os.path.join(PROJECT_ROOT, "public", "models", "cabin_baked.glb")

def get_mat(name, color, metallic=0.0, roughness=0.35, alpha=1.0, em=None, em_str=0.0):
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
    bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf:
        for lk in list(bsdf.inputs["Base Color"].links):
            m.node_tree.links.remove(lk)
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if bsdf.inputs.get("Alpha"):
            bsdf.inputs["Alpha"].default_value = alpha
        if alpha < 0.99:
            m.blend_method = "BLEND" if hasattr(m, "blend_method") else None
        if em and bsdf.inputs.get("Emission Color"):
            bsdf.inputs["Emission Color"].default_value = (*em, 1.0)
            bsdf.inputs["Emission Strength"].default_value = em_str
    return m

def add_p(name, kind, loc, scale=(1,1,1), rot=(0,0,0), mat=None, parent=None, seg=18, ring=12, r2=0.05):
    if kind == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=1.0, depth=2.0, location=loc, rotation=rot)
    elif kind == "sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=1.0, location=loc, rotation=rot)
    elif kind == "cone":
        bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=1.0, radius2=r2, depth=2.0, location=loc, rotation=rot)
    elif kind == "torus":
        bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.22, major_segments=seg, minor_segments=10, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    if mat:
        o.data.materials.clear()
        o.data.materials.append(mat)
    if o.data.polygons:
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        o.data.update()
    if parent:
        o.parent = parent
    return o

def clear_group(name):
    old = bpy.data.objects.get(name)
    if old:
        for c in list(old.children_recursive):
            bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(old, do_unlink=True)

def build_mantel_scented_candles():
    clear_group("Mantel_ScentedCandles")
    grp = bpy.data.objects.new("Mantel_ScentedCandles", None)
    bpy.context.collection.objects.link(grp)

    m_amber_glass = get_mat("Xmas_AmberGlass", (0.92, 0.56, 0.22), 0.05, 0.08, alpha=0.45)
    m_wax_cream   = get_mat("Xmas_WaxCream",   (0.98, 0.92, 0.80), 0.0,  0.55)
    m_wax_red     = get_mat("Xmas_WaxRed",     (0.75, 0.12, 0.14), 0.0,  0.50)
    m_wax_pine    = get_mat("Xmas_WaxPine",    (0.14, 0.36, 0.22), 0.0,  0.52)
    m_brass       = get_mat("Xmas_Brass",      (0.94, 0.74, 0.28), 0.94, 0.18)
    m_flame       = get_mat("Xmas_Flame",      (1.00, 0.85, 0.42), 0.0,  0.10, em=(1.0, 0.72, 0.22), em_str=3.0)

    # Mantel shelf top sits at Z = 1.68, X in [-0.66, 1.76], Y in [-2.68, -2.26]
    # Place cozy scented candle clusters on left (-0.54, -0.42, -0.14) and right (1.18, 1.56, 1.66) clear of painting/clock/snowglobe
    specs = [
        (-0.56, -2.38, 0.042, 0.115, m_wax_red),
        (-0.46, -2.33, 0.034, 0.082, m_wax_cream),
        (-0.12, -2.34, 0.032, 0.075, m_wax_pine),
        ( 1.20, -2.35, 0.036, 0.088, m_wax_cream),
        ( 1.56, -2.38, 0.040, 0.110, m_wax_red),
        ( 1.66, -2.33, 0.030, 0.072, m_wax_pine),
    ]
    for i, (cx, cy, r, h, wmat) in enumerate(specs):
        # Brass coaster rim
        add_p(f"SC_Tray_{i}", "cyl", (cx, cy, 1.684), (r*1.12, r*1.12, 0.004), mat=m_brass, parent=grp, seg=20)
        # Inner scented wax body
        add_p(f"SC_Wax_{i}", "cyl", (cx, cy, 1.688 + h*0.44), (r*0.86, r*0.86, h*0.44), mat=wmat, parent=grp, seg=20)
        # Amber frosted jar shell + gold rim
        add_p(f"SC_Jar_{i}", "cyl", (cx, cy, 1.688 + h*0.50), (r, r, h*0.50), mat=m_amber_glass, parent=grp, seg=22)
        add_p(f"SC_Rim_{i}", "torus", (cx, cy, 1.688 + h), (r*0.98, r*0.98, 0.03), mat=m_brass, parent=grp, seg=22)
        # Glowing teardrop flame
        add_p(f"SC_Flame_{i}", "cone", (cx, cy, 1.688 + h*0.92 + 0.022), (0.009, 0.009, 0.024), mat=m_flame, parent=grp, seg=12, r2=0.05)

    print("[ADDED] 6 Mantel Scented Glass Candles with brass trays & glowing flames!")

def build_window_frost_and_icicles():
    clear_group("Window_FrostIcicles")
    grp = bpy.data.objects.new("Window_FrostIcicles", None)
    bpy.context.collection.objects.link(grp)

    m_ice   = get_mat("Xmas_CrystalIce", (0.84, 0.94, 1.00), 0.10, 0.06, alpha=0.68, em=(0.45, 0.72, 0.95), em_str=0.25)
    m_frost = get_mat("Xmas_WindowFrost",(0.92, 0.96, 1.00), 0.00, 0.75, alpha=0.72, em=(0.55, 0.78, 0.96), em_str=0.14)

    # Arched window frame spans X in [1.72, 3.58], Y ≈ -2.92, horizontal mullions around Z = 1.62, 2.26, 2.90, arch top ~3.68
    random.seed(25)
    # 1. Crystal hanging icicles along the curved arch crest & top horizontal mullion
    # Arch center around X=2.65, Z=2.88, radius ~0.92
    for i in range(13):
        ang = math.radians(22 + i * (136 / 12))
        ix = 2.65 + math.cos(ang) * 0.88
        iz = 2.88 + math.sin(ang) * 0.88
        ilen = random.uniform(0.08, 0.21)
        irad = random.uniform(0.011, 0.019)
        add_p(f"Ice_Arch_{i}", "cone", (ix, -2.86, iz - ilen), (irad, irad, ilen), rot=(math.pi, 0, 0), mat=m_ice, parent=grp, seg=8, r2=0.04)

    # Delicate row of smaller icicles along upper mullion (Z = 2.89)
    for i in range(11):
        ix = 1.82 + i * (1.66 / 10)
        ilen = random.uniform(0.05, 0.14)
        irad = random.uniform(0.008, 0.014)
        add_p(f"Ice_Mull_{i}", "cone", (ix, -2.85, 2.88 - ilen), (irad, irad, ilen), rot=(math.pi, 0, 0), mat=m_ice, parent=grp, seg=8, r2=0.04)

    # 2. Soft snow-frost drifts along the window sill & lower mullion corners
    for i in range(14):
        fx = 1.78 + i * (1.74 / 13)
        fr = random.uniform(0.055, 0.095)
        add_p(f"Frost_Sill_{i}", "sphere", (fx, -2.86, 1.00 + random.uniform(0.0, 0.02)), (fr * 1.4, fr * 0.55, fr * 0.38), mat=m_frost, parent=grp, seg=12, ring=8)
    for cx in (1.78, 3.52):
        for fz in (1.64, 2.28, 2.90):
            add_p(f"Frost_Corner_{cx}_{fz}", "sphere", (cx, -2.86, fz), (0.075, 0.025, 0.045), mat=m_frost, parent=grp, seg=10, ring=8)

    print("[ADDED] Arched Window Crystal Icicles & Soft Corner Frost!")

def build_festive_pendants():
    clear_group("Festive_Pendants")
    grp = bpy.data.objects.new("Festive_Pendants", None)
    bpy.context.collection.objects.link(grp)

    m_gold   = get_mat("Xmas_PendGold",  (0.96, 0.77, 0.30), 0.96, 0.14)
    m_red    = get_mat("Xmas_PendRed",   (0.76, 0.07, 0.10), 0.78, 0.18)
    m_emr    = get_mat("Xmas_PendGreen", (0.09, 0.42, 0.22), 0.80, 0.20)
    m_ice    = get_mat("Xmas_PendSnow",  (0.92, 0.97, 1.00), 0.20, 0.10, em=(0.75, 0.88, 1.0), em_str=0.65)

    def make_snowflake_ornament(name, x, y, z, cord_len):
        # Gold hanging cord
        add_p(f"{name}_Cord", "cyl", (x, y, z + cord_len * 0.5), (0.0022, 0.0022, cord_len * 0.5), mat=m_gold, parent=grp, seg=6)
        # 3 intersecting crystal spokes (6-pointed snowflake!) + gold center jewel
        for k in range(3):
            add_p(f"{name}_Spoke_{k}", "cyl", (x, y, z), (0.007, 0.005, 0.075), rot=(0, k * math.pi / 3, 0), mat=m_ice, parent=grp, seg=8)
        add_p(f"{name}_Hub", "sphere", (x, y, z), (0.018, 0.014, 0.018), mat=m_gold, parent=grp, seg=12, ring=8)

    def make_bell_ornament(name, x, y, z, cord_len):
        add_p(f"{name}_Cord", "cyl", (x, y, z + cord_len * 0.5), (0.0022, 0.0022, cord_len * 0.5), mat=m_gold, parent=grp, seg=6)
        add_p(f"{name}_Bell", "cone", (x, y, z), (0.044, 0.044, 0.052), mat=m_gold, parent=grp, seg=18, r2=0.38)
        add_p(f"{name}_Rim",  "torus",(x, y, z - 0.048), (0.046, 0.046, 0.016), mat=m_gold, parent=grp, seg=20)
        add_p(f"{name}_Clap", "sphere",(x, y, z - 0.056), (0.014, 0.014, 0.014), mat=m_red, parent=grp, seg=10, ring=8)

    def make_bauble_ornament(name, x, y, z, cord_len, mat):
        add_p(f"{name}_Cord", "cyl", (x, y, z + cord_len * 0.5), (0.0022, 0.0022, cord_len * 0.5), mat=m_gold, parent=grp, seg=6)
        add_p(f"{name}_Cap",  "cyl", (x, y, z + 0.046), (0.014, 0.014, 0.012), mat=m_gold, parent=grp, seg=12)
        add_p(f"{name}_Ball", "sphere",(x, y, z), (0.044, 0.044, 0.044), mat=mat, parent=grp, seg=18, ring=12)

    # Hang festive crystal snowflakes, golden bells & metallic baubles cleanly from upper ceiling beam (Z=3.85) across upper frame!
    # Left-center, above painting flanks, and across the arched window top so they frame the whole composition!
    hanging_specs = [
        ("snow",  -0.55, -2.05, 3.35, 0.55, None),
        ("bauble",-0.28, -2.10, 3.50, 0.40, m_red),
        ("bell",   1.42, -2.08, 3.38, 0.52, None),
        ("snow",   1.72, -2.25, 3.18, 0.72, None),
        ("bauble", 2.15, -2.35, 3.45, 0.45, m_gold),
        ("bell",   2.65, -2.30, 3.22, 0.68, None),
        ("bauble", 3.15, -2.35, 3.44, 0.46, m_emr),
        ("snow",   3.50, -2.20, 3.16, 0.74, None),
    ]
    for i, (kind, hx, hy, hz, clen, mat) in enumerate(hanging_specs):
        if kind == "snow":
            make_snowflake_ornament(f"Pend_Snow_{i}", hx, hy, hz, clen)
        elif kind == "bell":
            make_bell_ornament(f"Pend_Bell_{i}", hx, hy, hz, clen)
        else:
            make_bauble_ornament(f"Pend_Ball_{i}", hx, hy, hz, clen, mat)

    print("[ADDED] Hanging Festive Crystal Snowflakes, Golden Bells & Metallic Baubles!")

def main():
    bpy.ops.wm.open_mainfile(filepath=BLEND_PATH)
    build_mantel_scented_candles()
    build_window_frost_and_icicles()
    build_festive_pendants()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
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
    print(f"[EXPORTED] {OUT_GLB} ({os.path.getsize(OUT_GLB)/(1024*1024):.2f} MB)")

if __name__ == "__main__":
    main()
