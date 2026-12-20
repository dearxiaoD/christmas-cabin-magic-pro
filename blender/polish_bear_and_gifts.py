"""
Upgrade:
1. TeddyBear_Right: hand-sculpted collector plush teddy bear (organic pear torso,
   cupped ears, tilted sweet head, curved huggable arms & bent legs with stitched
   suede paw pads, felt eyelids & dual-catchlight glass eyes, stitched 'w' smile,
   cozy knitted crimson/cream striped winter scarf with fringed ends & brass bell,
   plus packed seamless mohair plush fleece texture!).
2. GiftBox_0..5: true hollow thick-walled gift boxes with recessed cream/champagne/
   velvet inner linings, antique gold inner rim bezel, ruffled silk tissue paper
   flaps around the rim, AND open outer vertical ribbon strips (so the open box
   mouth is 100% clear instead of sealed by flat top ribbons!).

Run:
  D:\\blender\\blender.exe -b blender\\my_cabin_pro.blend --python blender\\polish_bear_and_gifts.py
"""
import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Euler, Matrix

# ----------------------------------------------------------------------------
# Helpers
# ----------------------------------------------------------------------------
def ensure_material(name, color, metallic=0.0, roughness=0.85, sheen=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.get(name)
    if not mat:
        mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (420, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (120, 0)
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    if "Sheen Roughness" in bsdf.inputs:
        bsdf.inputs["Sheen Roughness"].default_value = 0.65
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_plush_textures(out_dir):
    """Generate seamless soft mohair plush color + micro-fuzz normal image maps (pure Python)."""
    os.makedirs(out_dir, exist_ok=True)
    size = 128
    rng = random.Random(42)

    albedo_path = os.path.join(out_dir, "teddy_plush_albedo.png")
    normal_path = os.path.join(out_dir, "teddy_plush_normal.png")

    img_col = bpy.data.images.new("teddy_plush_albedo", width=size, height=size, alpha=False)
    img_nor = bpy.data.images.new("teddy_plush_normal", width=size, height=size, alpha=False)
    img_nor.colorspace_settings.name = 'Non-Color'

    # Generate smooth tileable pseudo-fuzz field
    base_h = [[rng.random() for _ in range(size)] for _ in range(size)]
    smooth_h = [[0.0] * size for _ in range(size)]
    for y in range(size):
        for x in range(size):
            # subtle curly vertical mohair tufts
            acc = 0.0
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    w = 0.25 if (dx == 0 and dy == 0) else 0.09375
                    acc += base_h[(y + dy) % size][(x + dx) % size] * w
            tuft = 0.5 + 0.5 * math.sin(x * 0.6 + base_h[y][x] * 2.2)
            smooth_h[y][x] = acc * 0.65 + tuft * 0.35

    col_px = []
    nor_px = []
    for y in range(size):
        for x in range(size):
            h = smooth_h[y][x]
            # warm honey-caramel plush fur tone with subtle fiber mottling
            shade = 0.84 + 0.26 * h
            r = min(1.0, 0.72 * shade)
            g = min(1.0, 0.46 * shade)
            b = min(1.0, 0.24 * shade)
            col_px.extend([r, g, b, 1.0])

            # finite-difference normal map
            hx = smooth_h[y][(x + 1) % size] - smooth_h[y][(x - 1) % size]
            hy = smooth_h[(y + 1) % size][x] - smooth_h[(y - 1) % size][x]
            nx, ny, nz = -hx * 1.4, -hy * 1.4, 1.0
            ln = math.sqrt(nx * nx + ny * ny + nz * nz)
            nor_px.extend([0.5 + 0.5 * (nx / ln), 0.5 + 0.5 * (ny / ln), 0.5 + 0.5 * (nz / ln), 1.0])

    img_col.pixels.foreach_set(col_px)
    img_nor.pixels.foreach_set(nor_px)
    img_col.filepath_raw = albedo_path
    img_col.file_format = 'PNG'
    img_col.save()
    img_col.pack()

    img_nor.filepath_raw = normal_path
    img_nor.file_format = 'PNG'
    img_nor.save()
    img_nor.pack()
    return img_col, img_nor


def make_plush_fur_material(name, out_dir):
    mat = ensure_material(name, (0.64, 0.40, 0.21), metallic=0.0, roughness=0.92, sheen=1.0)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    img_col, img_nor = make_plush_textures(out_dir)

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (4.5, 4.5, 4.5)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])

    tex_c = nt.nodes.new("ShaderNodeTexImage")
    tex_c.image = img_col
    nt.links.new(mp.outputs["Vector"], tex_c.inputs["Vector"])
    nt.links.new(tex_c.outputs["Color"], bsdf.inputs["Base Color"])

    tex_n = nt.nodes.new("ShaderNodeTexImage")
    tex_n.image = img_nor
    nrm = nt.nodes.new("ShaderNodeNormalMap")
    nrm.inputs["Strength"].default_value = 0.65
    nt.links.new(mp.outputs["Vector"], tex_n.inputs["Vector"])
    nt.links.new(tex_n.outputs["Color"], nrm.inputs["Color"])
    nt.links.new(nrm.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def link_mesh_obj(name, bm, mat, parent, location=(0, 0, 0), rotation=(0, 0, 0), subsurf=0):
    mesh = bpy.data.meshes.new(name)
    # Assign simple box-projected UVs so plush fur texture tiles evenly everywhere
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                loop[uv_layer].uv = (co.x * 2.5, co.y * 2.5)
            elif ax >= ay:
                loop[uv_layer].uv = (co.y * 2.5, co.z * 2.5)
            else:
                loop[uv_layer].uv = (co.x * 2.5, co.z * 2.5)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = location
    obj.rotation_mode = 'XYZ'
    obj.rotation_euler = rotation
    if mat:
        obj.data.materials.append(mat)
    if subsurf > 0:
        mod = obj.modifiers.new("Subsurf", 'SUBSURF')
        mod.levels = subsurf
        mod.render_levels = subsurf
    return obj


def make_lofted_tube(name, rings, mat, parent, segs=24, cap_start=True, cap_end=True, subsurf=1):
    """Build smooth organic lofted plush mesh from list of (center Vector, rx, ry, rot_euler)."""
    bm = bmesh.new()
    ring_verts = []
    for c, rx, ry, rot in rings:
        mat_r = Euler(rot, 'XYZ').to_matrix()
        rv = []
        for i in range(segs):
            a = (i / segs) * math.pi * 2.0
            local = Vector((math.cos(a) * rx, math.sin(a) * ry, 0.0))
            co = c + mat_r @ local
            rv.append(bm.verts.new(co))
        ring_verts.append(rv)
    for r in range(len(ring_verts) - 1):
        r0, r1 = ring_verts[r], ring_verts[r + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    if cap_start:
        c0 = bm.verts.new(rings[0][0])
        for i in range(segs):
            bm.faces.new((ring_verts[0][(i + 1) % segs], ring_verts[0][i], c0))
    if cap_end:
        c1 = bm.verts.new(rings[-1][0])
        for i in range(segs):
            bm.faces.new((ring_verts[-1][i], ring_verts[-1][(i + 1) % segs], c1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return link_mesh_obj(name, bm, mat, parent, subsurf=subsurf)


def make_curve_tube(name, pts, radius, mat, parent, bevel_res=6, res_u=18):
    curve = bpy.data.curves.new(name + "_Curve", type='CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = bevel_res
    curve.use_fill_caps = True
    sp = curve.splines.new('NURBS')
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (p[0], p[1], p[2], 1.0)
    sp.use_endpoint_u = True
    sp.resolution_u = res_u
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.data.materials.append(mat)
    # Convert curve to mesh so Draco exporter handles it cleanly
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target='MESH')
    return obj


def make_sphere_obj(name, loc, scale, mat, parent, rot=(0, 0, 0), seg=24, ring=16):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=1.0)
    for v in bm.verts:
        v.co.x *= scale[0]
        v.co.y *= scale[1]
        v.co.z *= scale[2]
    return link_mesh_obj(name, bm, mat, parent, location=loc, rotation=rot)


# ----------------------------------------------------------------------------
# 1. Collector Plush TeddyBear_Right Sculpt
# ----------------------------------------------------------------------------
def sculpt_teddy_bear_right(tex_dir):
    root = bpy.data.objects.get("TeddyBear_Right")
    if not root:
        print("[SKIP] TeddyBear_Right not found")
        return
    wx, wy = root.location.x, root.location.y
    for c in list(root.children_recursive):
        bpy.data.objects.remove(c, do_unlink=True)

    # Aim gently toward the coffee-table camera (1.68, 1.85) with a friendly slight inward angle
    root.rotation_mode = 'XYZ'
    cam_x, cam_y = 1.68, 1.85
    ang = math.atan2(-(cam_x - wx), (cam_y - wy))
    root.rotation_euler = (0.0, 0.0, ang)

    holder = bpy.data.objects.new("TeddyBear_Right_Mesh", None)
    bpy.context.collection.objects.link(holder)
    holder.parent = root
    s = 0.72 / 0.56
    holder.scale = (s, s, s)

    m_fur   = make_plush_fur_material("TeddySculpt_Fur", tex_dir)
    m_suede = ensure_material("TeddySculpt_Suede", (0.93, 0.84, 0.70), 0.0, 0.88, sheen=0.9)
    m_eye   = ensure_material("TeddySculpt_Eye", (0.02, 0.015, 0.015), 0.05, 0.04)
    m_lid   = ensure_material("TeddySculpt_Lid", (0.28, 0.14, 0.07), 0.0, 0.85, sheen=0.6)
    m_catch = ensure_material("TeddySculpt_Catch", (1.0, 0.99, 0.96), 0.0, 0.05, emission=(1, 1, 1), emission_strength=1.4)
    m_nose  = ensure_material("TeddySculpt_Nose", (0.14, 0.065, 0.045), 0.0, 0.48, sheen=0.3)
    m_blush = ensure_material("TeddySculpt_Blush", (0.76, 0.36, 0.33), 0.0, 0.94, sheen=0.7)
    m_scarf_r = ensure_material("TeddySculpt_ScarfRed", (0.38, 0.032, 0.045), 0.0, 0.95, sheen=0.95)
    m_scarf_c = ensure_material("TeddySculpt_ScarfCream", (0.94, 0.86, 0.72), 0.0, 0.94, sheen=0.95)
    m_gold  = ensure_material("TeddySculpt_BellGold", (0.94, 0.74, 0.28), 0.92, 0.18)

    # 1. Soft organic pear-shaped seated torso (plump belly, cozy narrower shoulders, flat bottom at z=0)
    torso_rings = [
        (Vector((0, 0.00, 0.005)), 0.095, 0.090, (0, 0, 0)),
        (Vector((0, 0.01, 0.055)), 0.145, 0.138, (0, 0, 0)),
        (Vector((0, 0.02, 0.125)), 0.156, 0.150, (0, 0, 0)),
        (Vector((0, 0.015, 0.205)), 0.132, 0.124, (0, 0, 0)),
        (Vector((0, 0.005, 0.275)), 0.096, 0.090, (0, 0, 0)),
        (Vector((0, 0.00, 0.315)), 0.068, 0.065, (0, 0, 0)),
    ]
    make_lofted_tube("TeddyR_Torso", torso_rings, m_fur, holder, segs=26, subsurf=1)
    # Soft cream plush belly patch nestled on front
    make_sphere_obj("TeddyR_Belly", (0, 0.105, 0.148), (0.092, 0.058, 0.105), m_suede, holder, rot=(0.18, 0, 0))

    # 2. Cute chubby seated legs curving smoothly forward + suede paw soles & toe beans
    for side, sgn in (("L", -1), ("R", 1)):
        leg_rings = [
            (Vector((sgn * 0.090, 0.02, 0.072)), 0.066, 0.064, (1.42, 0, -sgn * 0.28)),
            (Vector((sgn * 0.112, 0.10, 0.068)), 0.068, 0.062, (1.50, 0, -sgn * 0.30)),
            (Vector((sgn * 0.132, 0.185, 0.072)), 0.060, 0.064, (1.56, 0, -sgn * 0.32)),
            (Vector((sgn * 0.142, 0.220, 0.078)), 0.048, 0.054, (1.56, 0, -sgn * 0.32)),
        ]
        make_lofted_tube(f"TeddyR_Leg_{side}", leg_rings, m_fur, holder, segs=20, subsurf=1)
        make_sphere_obj(f"TeddyR_FootPad_{side}", (sgn * 0.148, 0.236, 0.074), (0.044, 0.016, 0.052), m_suede, holder, rot=(0.06, 0, -sgn * 0.32))
        for ti, (tx, tz) in enumerate([(-0.020, 0.024), (0.0, 0.032), (0.020, 0.024)]):
            make_sphere_obj(f"TeddyR_Toe_{side}_{ti}", (sgn * 0.151 + tx, 0.249, 0.074 + tz), (0.010, 0.007, 0.010), m_nose, holder, seg=12, ring=8)

    # 3. Smoothly curved huggable arms sweeping organically from shoulders down beside belly!
    for side, sgn in (("L", -1), ("R", 1)):
        arm_rings = [
            (Vector((sgn * 0.105, 0.01, 0.258)), 0.050, 0.048, (0, sgn * 1.15, 0)),
            (Vector((sgn * 0.152, 0.035, 0.220)), 0.052, 0.049, (0.35, sgn * 0.85, 0)),
            (Vector((sgn * 0.168, 0.088, 0.172)), 0.049, 0.046, (0.72, sgn * 0.45, 0)),
            (Vector((sgn * 0.152, 0.138, 0.145)), 0.043, 0.040, (1.15, -sgn * 0.22, 0)),
        ]
        make_lofted_tube(f"TeddyR_Arm_{side}", arm_rings, m_fur, holder, segs=20, subsurf=1)
        make_sphere_obj(f"TeddyR_PawPad_{side}", (sgn * 0.146, 0.158, 0.142), (0.030, 0.018, 0.032), m_suede, holder, rot=(0.25, 0, sgn * 0.35))

    # 4. Cozy knitted crimson & cream striped winter scarf wrapped snugly around neck + fringed ends + brass bell!
    collar_pts = []
    for i in range(18):
        a = (i / 17.0) * math.pi * 2.0
        r = 0.098 + 0.004 * math.sin(a * 3.0)
        collar_pts.append((math.cos(a) * r, math.sin(a) * r + 0.012, 0.300 + 0.008 * math.cos(a * 2.0)))
    make_curve_tube("TeddyR_ScarfCollar", collar_pts, 0.030, m_scarf_r, holder, bevel_res=8, res_u=16)

    # Cream knit ribbed stripes hugging the burgundy collar
    for si in range(8):
        ang_s = (si / 8.0) * math.pi * 2.0 + 0.15
        sx = math.cos(ang_s) * 0.100
        sy = math.sin(ang_s) * 0.100 + 0.012
        make_sphere_obj(f"TeddyR_ScarfStripe_{si}", (sx, sy, 0.300), (0.011, 0.033, 0.031), m_scarf_c, holder, rot=(0, 0, ang_s))

    # Draped fringed scarf tail hanging slightly off-center on the front chest
    tail_pts = [
        (0.032, 0.102, 0.285),
        (0.048, 0.128, 0.242),
        (0.056, 0.142, 0.190),
        (0.062, 0.144, 0.145),
    ]
    make_curve_tube("TeddyR_ScarfTail", tail_pts, 0.022, m_scarf_r, holder, bevel_res=6, res_u=12)
    make_sphere_obj("TeddyR_ScarfTailStripe", (0.058, 0.144, 0.172), (0.024, 0.022, 0.010), m_scarf_c, holder)
    for fi, fx in enumerate((-0.014, 0.0, 0.014)):
        make_curve_tube(f"TeddyR_Fringe_{fi}", [
            (0.062 + fx, 0.144, 0.136),
            (0.064 + fx * 1.15, 0.146, 0.112),
        ], 0.0055, m_scarf_c, holder, bevel_res=4, res_u=4)
    # Little brass sleigh bell stitched to the front knot
    make_sphere_obj("TeddyR_Bell", (0.010, 0.124, 0.282), (0.017, 0.017, 0.017), m_gold, holder, seg=14, ring=10)

    # 5. Sweet slightly tilted plush head with chubby lower cheeks, cupped ears, rounded muzzle & soulful eyes!
    head_grp = bpy.data.objects.new("TeddyR_HeadGrp", None)
    bpy.context.collection.objects.link(head_grp)
    head_grp.parent = holder
    head_grp.location = (0.0, 0.010, 0.415)
    head_grp.rotation_mode = 'XYZ'
    head_grp.rotation_euler = (0.04, 0.09, -0.05)  # adorable slight curious tilt!

    # Sculpted head (wider warm lower cheeks, softly tapered crown)
    head_rings = [
        (Vector((0, -0.004, -0.095)), 0.062, 0.056, (0, 0, 0)),
        (Vector((0, 0.002, -0.055)), 0.118, 0.106, (0, 0, 0)),
        (Vector((0, 0.005,  0.000)), 0.130, 0.118, (0, 0, 0)),
        (Vector((0, 0.000,  0.060)), 0.112, 0.104, (0, 0, 0)),
        (Vector((0, -0.004, 0.105)), 0.068, 0.064, (0, 0, 0)),
    ]
    make_lofted_tube("TeddyR_Head", head_rings, m_fur, head_grp, segs=28, subsurf=1)

    # Cupped rounded plush ears with recessed warm suede inner ear cups
    for side, sgn in (("L", -1), ("R", 1)):
        make_sphere_obj(f"TeddyR_Ear_{side}", (sgn * 0.098, -0.008, 0.092), (0.046, 0.026, 0.046), m_fur, head_grp, rot=(0.1, sgn * 0.28, 0))
        make_sphere_obj(f"TeddyR_EarIn_{side}", (sgn * 0.096, 0.012, 0.090), (0.028, 0.012, 0.028), m_suede, head_grp, rot=(0.1, sgn * 0.28, 0))

        # Glossy obsidian button eyes with gentle sweet outward-tilted plush brows & dual catchlights!
        make_sphere_obj(f"TeddyR_Eye_{side}", (sgn * 0.048, 0.108, 0.025), (0.0175, 0.013, 0.0185), m_eye, head_grp, seg=18, ring=12)
        make_sphere_obj(f"TeddyR_Lid_{side}", (sgn * 0.048, 0.104, 0.042), (0.019, 0.010, 0.0052), m_lid, head_grp, rot=(0.08, sgn * 0.18, 0))
        make_sphere_obj(f"TeddyR_CatchBig_{side}", (sgn * 0.048 + 0.005, 0.119, 0.031), (0.0052, 0.0035, 0.0052), m_catch, head_grp, seg=10, ring=6)
        make_sphere_obj(f"TeddyR_CatchSm_{side}",  (sgn * 0.048 - 0.004, 0.119, 0.020), (0.0026, 0.002, 0.0026), m_catch, head_grp, seg=8, ring=6)
        # Soft dusty-rose airbrushed cheek blush
        make_sphere_obj(f"TeddyR_Cheek_{side}", (sgn * 0.078, 0.092, -0.015), (0.024, 0.009, 0.014), m_blush, head_grp, rot=(0, 0, -sgn * 0.35), seg=14, ring=8)

    # Rounded suede muzzle + sculpted soft nose + stitched curved 'w' smile!
    make_sphere_obj("TeddyR_Snout", (0, 0.106, -0.020), (0.056, 0.048, 0.044), m_suede, head_grp, seg=24, ring=16)
    make_sphere_obj("TeddyR_Nose", (0, 0.152, -0.003), (0.022, 0.015, 0.016), m_nose, head_grp, seg=18, ring=12)
    make_curve_tube("TeddyR_SmileV", [(0, 0.153, -0.014), (0, 0.151, -0.030)], 0.0028, m_nose, head_grp, bevel_res=4, res_u=4)
    make_curve_tube("TeddyR_SmileL", [(0, 0.151, -0.030), (-0.014, 0.147, -0.039), (-0.026, 0.139, -0.032)], 0.0026, m_nose, head_grp, bevel_res=4, res_u=8)
    make_curve_tube("TeddyR_SmileR", [(0, 0.151, -0.030), ( 0.014, 0.147, -0.039), ( 0.026, 0.139, -0.032)], 0.0026, m_nose, head_grp, bevel_res=4, res_u=8)

    print("[SCULPTED] Collector Plush TeddyBear_Right upgraded with mohair fur texture & knitted scarf!")


# ----------------------------------------------------------------------------
# 2. GiftBox_0..5 True Hollow Walls + Satin Inner Lining + Ruffled Tissue
# ----------------------------------------------------------------------------
def upgrade_gift_box_linings():
    m_gold_trim = ensure_material("GiftLiner_GoldTrim", (0.92, 0.74, 0.34), 0.90, 0.22)
    liner_palette = [
        ("GiftLiner_Cream",    (0.96, 0.91, 0.82), 0.82),
        ("GiftLiner_Burgundy", (0.50, 0.12, 0.16), 0.78),
        ("GiftLiner_Emerald",  (0.11, 0.32, 0.22), 0.78),
        ("GiftLiner_Champagne",(0.92, 0.82, 0.64), 0.72),
        ("GiftLiner_Navy",     (0.12, 0.19, 0.34), 0.78),
        ("GiftLiner_Ivory",    (0.98, 0.94, 0.86), 0.84),
    ]
    tissue_palette = [
        ensure_material("GiftTissue_Ivory",     (0.99, 0.97, 0.92), 0.0, 0.56, sheen=0.90),
        ensure_material("GiftTissue_Champagne", (0.97, 0.89, 0.68), 0.0, 0.50, sheen=0.92),
    ]

    for i in range(6):
        box = bpy.data.objects.get(f"GiftBox_{i}")
        base = bpy.data.objects.get(f"GiftBox_{i}_Base")
        if not box or not base:
            continue

        # Measure exact exterior half-extents of the existing GiftBox_i_Base in local coordinates
        xs = [v.co.x for v in base.data.vertices]
        ys = [v.co.y for v in base.data.vertices]
        zs = [v.co.z for v in base.data.vertices]
        hx = (max(xs) - min(xs)) * 0.5
        hy = (max(ys) - min(ys)) * 0.5
        hz = (max(zs) - min(zs)) * 0.5
        base_loc = base.location.copy()
        outer_mat = base.data.materials[0] if base.data.materials else None

        # Grab ribbon material from RibX before removing sealed flat-top ribbons
        rib_x = bpy.data.objects.get(f"GiftBox_{i}_RibX")
        rib_y = bpy.data.objects.get(f"GiftBox_{i}_RibY")
        rib_mat = rib_x.data.materials[0] if (rib_x and rib_x.data.materials) else m_gold_trim

        # Rebuild GiftBox_i_Base as a TRUE HOLLOW thick-walled outer box!
        wall_t = 0.014
        bm = bmesh.new()
        def add_box(bm_obj, cx, cy, cz, sx, sy, sz):
            bmesh.ops.create_cube(
                bm_obj,
                size=1.0,
                matrix=Matrix.Translation((cx, cy, cz)) @ Matrix.Diagonal((sx, sy, sz, 1.0))
            )
        # Floor plate
        add_box(bm, 0, 0, -hz + wall_t * 0.5, hx * 2, hy * 2, wall_t)
        # 4 exterior walls leaving hollow center open at top!
        wall_h = hz * 2 - wall_t
        wall_cz = -hz + wall_t + wall_h * 0.5
        add_box(bm,  hx - wall_t * 0.5, 0, wall_cz, wall_t, hy * 2, wall_h)
        add_box(bm, -hx + wall_t * 0.5, 0, wall_cz, wall_t, hy * 2, wall_h)
        add_box(bm, 0,  hy - wall_t * 0.5, wall_cz, (hx - wall_t) * 2, wall_t, wall_h)
        add_box(bm, 0, -hy + wall_t * 0.5, wall_cz, (hx - wall_t) * 2, wall_t, wall_h)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

        old_mesh = base.data
        base_uv = bm.loops.layers.uv.verify()
        for f in bm.faces:
            for lp in f.loops:
                lp[base_uv].uv = (lp.vert.co.x * 2.5 + 0.5, lp.vert.co.z * 2.5 + 0.5)
        new_mesh = bpy.data.meshes.new(f"GiftBox_{i}_BaseHollow")
        bm.to_mesh(new_mesh)
        bm.free()
        base.data = new_mesh
        if outer_mat:
            base.data.materials.append(outer_mat)
        if old_mesh.users == 0:
            bpy.data.meshes.remove(old_mesh)

        # Remove old sealed solid ribbons and rebuild as 4 crisp outer vertical strips leaving mouth OPEN!
        for r_old in (rib_x, rib_y):
            if r_old:
                bpy.data.objects.remove(r_old, do_unlink=True)
        for old_extra in (f"GiftBox_{i}_Liner", f"GiftBox_{i}_InnerRim", f"GiftBox_{i}_Tissue", f"GiftBox_{i}_RibSides"):
            oo = bpy.data.objects.get(old_extra)
            if oo:
                bpy.data.objects.remove(oo, do_unlink=True)

        bm_rib = bmesh.new()
        rw = 0.044
        rt = 0.006
        add_box(bm_rib,  hx + rt * 0.5, 0, 0, rt, rw, hz * 2.0)
        add_box(bm_rib, -hx - rt * 0.5, 0, 0, rt, rw, hz * 2.0)
        add_box(bm_rib, 0,  hy + rt * 0.5, 0, rw, rt, hz * 2.0)
        add_box(bm_rib, 0, -hy - rt * 0.5, 0, rw, rt, hz * 2.0)
        link_mesh_obj(f"GiftBox_{i}_RibSides", bm_rib, rib_mat, box, location=base_loc)

        # Lush contrasting velvet/satin inner wall & cushioned floor liner!
        lname, lcol, lrough = liner_palette[i % len(liner_palette)]
        m_liner = ensure_material(lname, lcol, 0.0, lrough, sheen=0.85)
        bm_lin = bmesh.new()
        ihx, ihy = hx - wall_t, hy - wall_t
        lt = 0.004
        # Bottom velvet cushion pad (slightly raised for cozy feel)
        add_box(bm_lin, 0, 0, -hz + wall_t + 0.008, ihx * 2 - 0.002, ihy * 2 - 0.002, 0.016)
        # 4 inner velvet walls reaching just below the box lip
        lwh = hz * 2 - wall_t - 0.008
        lcz = -hz + wall_t + lwh * 0.5
        add_box(bm_lin,  ihx - lt * 0.5, 0, lcz, lt, ihy * 2, lwh)
        add_box(bm_lin, -ihx + lt * 0.5, 0, lcz, lt, ihy * 2, lwh)
        add_box(bm_lin, 0,  ihy - lt * 0.5, lcz, (ihx - lt) * 2, lt, lwh)
        add_box(bm_lin, 0, -ihy + lt * 0.5, lcz, (ihx - lt) * 2, lt, lwh)
        link_mesh_obj(f"GiftBox_{i}_Liner", bm_lin, m_liner, box, location=base_loc)

        # Antique gold inner top rim trim bezel framing the open box cavity
        bm_rim = bmesh.new()
        rz = hz - 0.003
        rh = 0.006
        rw_rim = 0.008
        add_box(bm_rim,  ihx, 0, rz, rw_rim, ihy * 2 + rw_rim, rh)
        add_box(bm_rim, -ihx, 0, rz, rw_rim, ihy * 2 + rw_rim, rh)
        add_box(bm_rim, 0,  ihy, rz, ihx * 2 + rw_rim, rw_rim, rh)
        add_box(bm_rim, 0, -ihy, rz, ihx * 2 + rw_rim, rw_rim, rh)
        link_mesh_obj(f"GiftBox_{i}_InnerRim", bm_rim, m_gold_trim, box, location=base_loc)

        # Lush ruffled crinkled silk tissue paper flaps nestled right up to the inner rim
        # (strictly <= hz - 0.002 so closed lid never clips!)
        bm_tis = bmesh.new()
        m_tis = tissue_palette[i % len(tissue_palette)]
        segs = 10
        for side_idx in range(4):
            w_span = (ihx * 1.88) if side_idx < 2 else (ihy * 1.88)
            d_pos = (ihy - 0.034) if side_idx == 0 else (-(ihy - 0.034) if side_idx == 1 else (ihx - 0.034 if side_idx == 2 else -(ihx - 0.034)))
            rows = []
            for r_step in range(3):
                rv = []
                for k in range(segs + 1):
                    u = (k / segs) - 0.5
                    wave = math.sin(k * 1.7 + side_idx * 1.3 + i) * 0.011 * (r_step / 2.0)
                    flare = (r_step * 0.013) + wave
                    z_h = min(hz - 0.002, hz - 0.056 + r_step * 0.024 + abs(math.cos(k * 1.4 + side_idx)) * 0.009)
                    if side_idx == 0:
                        co = Vector((u * w_span, min(ihy - 0.006, d_pos + flare), z_h))
                    elif side_idx == 1:
                        co = Vector((u * w_span, max(-(ihy - 0.006), d_pos - flare), z_h))
                    elif side_idx == 2:
                        co = Vector((min(ihx - 0.006, d_pos + flare), u * w_span, z_h))
                    else:
                        co = Vector((max(-(ihx - 0.006), d_pos - flare), u * w_span, z_h))
                    rv.append(bm_tis.verts.new(co))
                rows.append(rv)
            for r_step in range(2):
                for k in range(segs):
                    bm_tis.faces.new((rows[r_step][k], rows[r_step][k + 1], rows[r_step + 1][k + 1], rows[r_step + 1][k]))
        # 4 delicate corner tissue petals cradling the center cavity floor
        for cx, cy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            c_ang = math.atan2(cy, cx)
            v0 = bm_tis.verts.new(Vector((cx * ihx * 0.25, cy * ihy * 0.25, hz - 0.048)))
            v1 = bm_tis.verts.new(Vector((cx * ihx * 0.86, cy * ihy * 0.42, hz - 0.014)))
            v2 = bm_tis.verts.new(Vector((cx * ihx * 0.90, cy * ihy * 0.88, hz - 0.005)))
            v3 = bm_tis.verts.new(Vector((cx * ihx * 0.42, cy * ihy * 0.86, hz - 0.014)))
            bm_tis.faces.new((v0, v1, v2, v3))
        bmesh.ops.recalc_face_normals(bm_tis, faces=bm_tis.faces)
        link_mesh_obj(f"GiftBox_{i}_Tissue", bm_tis, m_tis, box, location=base_loc)

        print(f"[UPGRADED] GiftBox_{i}: hollow walls + {lname} liner + gold rim + ruffled tissue + open outer ribbons")


if __name__ == "__main__":
    blend_dir = os.path.dirname(bpy.data.filepath) if bpy.data.filepath else os.path.abspath("blender")
    tex_dir = os.path.join(blend_dir, "assets", "plush")
    sculpt_teddy_bear_right(tex_dir)
    upgrade_gift_box_linings()
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_mainfile()
    print("[SAVED] my_cabin_pro.blend updated and packed successfully!")
