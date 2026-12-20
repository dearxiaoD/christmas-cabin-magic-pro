"""
Round 2 Blender polish:
1. Plush_Lion: re-sculpt into a collector plush lion cub (layered sculpted
   mane petals, mohair fur texture, cupped ears, suede muzzle, dual-catchlight
   glass eyes, stitched smile, curved legs & paws, curled tufted tail, tiny
   crimson satin bow & brass bell), aimed straight at the viewer.
2. Star_FloorLamp: rebuild from flat blinding slab into a sculpted faceted 3D
   beveled 5-point Victorian brass/gold star lantern on a delicate floor ring
   stand resting flush at z = 0.
3. Plush_Snowman: raise flush ON TOP of ArmChair_01 cushion (was sunk 10.2 cm!)
   and shift slightly forward clear of backrest.
4. Left floor layout: move TeddyBear_Left & Plush_Lion cleanly IN FRONT of
   GiftBox_0..5, tuck GiftBox_5 neatly behind so NO gift box blocks either plush
   character, and aim both plushies squarely toward the camera.

Run:
  D:\\blender\\blender.exe -b blender\\my_cabin_pro.blend --python blender\\polish_scene_round2.py
"""
import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Euler, Matrix


def ensure_mat(name, color, metallic=0.0, roughness=0.85, sheen=0.0, em=None, em_str=0.0):
    mat = bpy.data.materials.get(name)
    if not mat:
        mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    if em is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*em, 1.0)
        bsdf.inputs["Emission Strength"].default_value = em_str
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_fur_tex_pair(out_dir, prefix, base_rgb, seed=101):
    os.makedirs(out_dir, exist_ok=True)
    size = 128
    rng = random.Random(seed)
    c_path = os.path.join(out_dir, f"{prefix}_albedo.png")
    n_path = os.path.join(out_dir, f"{prefix}_normal.png")
    img_c = bpy.data.images.new(f"{prefix}_albedo", size, size, alpha=False)
    img_n = bpy.data.images.new(f"{prefix}_normal", size, size, alpha=False)
    img_n.colorspace_settings.name = 'Non-Color'
    raw = [[rng.random() for _ in range(size)] for _ in range(size)]
    hmap = [[0.0] * size for _ in range(size)]
    for y in range(size):
        for x in range(size):
            acc = 0.0
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    w = 0.25 if (dx == 0 and dy == 0) else 0.09375
                    acc += raw[(y + dy) % size][(x + dx) % size] * w
            tuft = 0.5 + 0.5 * math.sin(x * 0.55 + raw[y][x] * 2.1)
            hmap[y][x] = acc * 0.62 + tuft * 0.38
    cp, np = [], []
    br, bg, bb = base_rgb
    for y in range(size):
        for x in range(size):
            s = 0.85 + 0.24 * hmap[y][x]
            cp.extend([min(1.0, br * s), min(1.0, bg * s), min(1.0, bb * s), 1.0])
            hx = hmap[y][(x + 1) % size] - hmap[y][(x - 1) % size]
            hy = hmap[(y + 1) % size][x] - hmap[(y - 1) % size][x]
            nx, ny, nz = -hx * 1.4, -hy * 1.4, 1.0
            ln = math.sqrt(nx * nx + ny * ny + nz * nz)
            np.extend([0.5 + 0.5 * nx / ln, 0.5 + 0.5 * ny / ln, 0.5 + 0.5 * nz / ln, 1.0])
    img_c.pixels.foreach_set(cp)
    img_c.filepath_raw = c_path
    img_c.file_format = 'PNG'
    img_c.save()
    img_c.pack()
    img_n.pixels.foreach_set(np)
    img_n.filepath_raw = n_path
    img_n.file_format = 'PNG'
    img_n.save()
    img_n.pack()
    return img_c, img_n


def make_plush_mat(name, out_dir, prefix, base_rgb, seed=101):
    mat = ensure_mat(name, base_rgb, 0.0, 0.93, sheen=1.0)
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    ic, inor = make_fur_tex_pair(out_dir, prefix, base_rgb, seed)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (4.5, 4.5, 4.5)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    t1 = nt.nodes.new("ShaderNodeTexImage")
    t1.image = ic
    nt.links.new(mp.outputs["Vector"], t1.inputs["Vector"])
    nt.links.new(t1.outputs["Color"], bsdf.inputs["Base Color"])
    t2 = nt.nodes.new("ShaderNodeTexImage")
    t2.image = inor
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nm.inputs["Strength"].default_value = 0.65
    nt.links.new(mp.outputs["Vector"], t2.inputs["Vector"])
    nt.links.new(t2.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def link_bm(name, bm, mat, parent, loc=(0, 0, 0), rot=(0, 0, 0), subsurf=0, smooth=True):
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for lp in f.loops:
            co = lp.vert.co
            if az >= ax and az >= ay:
                lp[uv].uv = (co.x * 2.5, co.y * 2.5)
            elif ax >= ay:
                lp[uv].uv = (co.y * 2.5, co.z * 2.5)
            else:
                lp[uv].uv = (co.x * 2.5, co.z * 2.5)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = smooth
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = loc
    obj.rotation_mode = 'XYZ'
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    if subsurf > 0:
        m = obj.modifiers.new("Subsurf", 'SUBSURF')
        m.levels = subsurf
        m.render_levels = subsurf
    return obj


def loft_tube(name, rings, mat, parent, segs=22, subsurf=1):
    bm = bmesh.new()
    rv_all = []
    for c, rx, ry, rot in rings:
        rm = Euler(rot, 'XYZ').to_matrix()
        rv = []
        for i in range(segs):
            a = (i / segs) * math.pi * 2.0
            rv.append(bm.verts.new(c + rm @ Vector((math.cos(a) * rx, math.sin(a) * ry, 0.0))))
        rv_all.append(rv)
    for r in range(len(rv_all) - 1):
        r0, r1 = rv_all[r], rv_all[r + 1]
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    c0 = bm.verts.new(rings[0][0])
    c1 = bm.verts.new(rings[-1][0])
    for i in range(segs):
        bm.faces.new((rv_all[0][(i + 1) % segs], rv_all[0][i], c0))
        bm.faces.new((rv_all[-1][i], rv_all[-1][(i + 1) % segs], c1))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return link_bm(name, bm, mat, parent, subsurf=subsurf)


def sphere_obj(name, loc, scale, mat, parent, rot=(0, 0, 0), seg=20, ring=14):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=ring, radius=1.0)
    for v in bm.verts:
        v.co.x *= scale[0]
        v.co.y *= scale[1]
        v.co.z *= scale[2]
    return link_bm(name, bm, mat, parent, loc=loc, rot=rot)


def curve_tube(name, pts, rad, mat, parent, bev=5, res=12):
    cv = bpy.data.curves.new(name + "_Cv", type='CURVE')
    cv.dimensions = '3D'
    cv.bevel_depth = rad
    cv.bevel_resolution = bev
    cv.use_fill_caps = True
    sp = cv.splines.new('NURBS')
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (p[0], p[1], p[2], 1.0)
    sp.use_endpoint_u = True
    sp.resolution_u = res
    o = bpy.data.objects.new(name, cv)
    bpy.context.collection.objects.link(o)
    o.parent = parent
    o.data.materials.append(mat)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH')
    return o


# ----------------------------------------------------------------------------
# 1. Collector Plush Lion Cub (`Plush_Lion`)
# ----------------------------------------------------------------------------
def sculpt_plush_lion(tex_dir):
    root = bpy.data.objects.get("Plush_Lion")
    if not root:
        print("[SKIP] Plush_Lion not found")
        return
    for c in list(root.children_recursive):
        bpy.data.objects.remove(c, do_unlink=True)

    # Clear unobstructed left-front spot facing straight toward wide camera (0.08, 3.72)!
    root.location = (-3.32, 0.16, 0.0)
    root.rotation_mode = 'XYZ'
    ang = math.atan2(-(0.08 - root.location.x), (3.72 - root.location.y))
    root.rotation_euler = (0.0, 0.0, ang)

    holder = bpy.data.objects.new("Plush_Lion_Mesh", None)
    bpy.context.collection.objects.link(holder)
    holder.parent = root
    holder.scale = (1.10, 1.10, 1.10)

    m_gold   = make_plush_mat("LionPro_Fur", tex_dir, "lion_fur", (0.86, 0.63, 0.28), seed=21)
    m_mane   = make_plush_mat("LionPro_Mane", tex_dir, "lion_mane", (0.48, 0.22, 0.09), seed=45)
    m_cream  = ensure_mat("LionPro_Cream", (0.95, 0.86, 0.70), 0.0, 0.88, sheen=0.9)
    m_eye    = ensure_mat("LionPro_Eye", (0.02, 0.015, 0.015), 0.05, 0.04)
    m_lid    = ensure_mat("LionPro_Lid", (0.42, 0.22, 0.09), 0.0, 0.85)
    m_catch  = ensure_mat("LionPro_Catch", (1.0, 0.99, 0.95), 0.0, 0.05, em=(1, 1, 1), em_str=1.35)
    m_nose   = ensure_mat("LionPro_Nose", (0.18, 0.08, 0.06), 0.0, 0.45)
    m_blush  = ensure_mat("LionPro_Blush", (0.82, 0.44, 0.38), 0.0, 0.92)
    m_bow    = ensure_mat("LionPro_Bow", (0.52, 0.06, 0.08), 0.0, 0.82, sheen=0.95)
    m_bell   = ensure_mat("LionPro_Bell", (0.94, 0.74, 0.28), 0.92, 0.18)

    # Organic seated pear torso + cream belly patch
    torso_rings = [
        (Vector((0, 0.00, 0.005)), 0.088, 0.082, (0, 0, 0)),
        (Vector((0, 0.01, 0.055)), 0.128, 0.120, (0, 0, 0)),
        (Vector((0, 0.018, 0.120)), 0.132, 0.124, (0, 0, 0)),
        (Vector((0, 0.010, 0.195)), 0.106, 0.098, (0, 0, 0)),
        (Vector((0, 0.00, 0.255)), 0.072, 0.066, (0, 0, 0)),
    ]
    loft_tube("LionP_Torso", torso_rings, m_gold, holder, segs=24, subsurf=1)
    sphere_obj("LionP_Belly", (0, 0.090, 0.128), (0.076, 0.048, 0.088), m_cream, holder, rot=(0.18, 0, 0))

    # Seated chubby legs with suede paw pads + toe beans
    for side, sgn in (("L", -1), ("R", 1)):
        leg_rings = [
            (Vector((sgn * 0.078, 0.02, 0.062)), 0.056, 0.054, (1.42, 0, -sgn * 0.28)),
            (Vector((sgn * 0.098, 0.095, 0.058)), 0.058, 0.052, (1.52, 0, -sgn * 0.30)),
            (Vector((sgn * 0.114, 0.168, 0.062)), 0.050, 0.054, (1.56, 0, -sgn * 0.30)),
        ]
        loft_tube(f"LionP_Leg_{side}", leg_rings, m_gold, holder, segs=18, subsurf=1)
        sphere_obj(f"LionP_FootPad_{side}", (sgn * 0.120, 0.194, 0.060), (0.038, 0.014, 0.044), m_cream, holder, rot=(0.06, 0, -sgn * 0.30))
        for ti, (tx, tz) in enumerate([(-0.016, 0.019), (0, 0.026), (0.016, 0.019)]):
            sphere_obj(f"LionP_Toe_{side}_{ti}", (sgn * 0.122 + tx, 0.205, 0.060 + tz), (0.0085, 0.006, 0.0085), m_nose, holder, seg=10, ring=8)

    # Curved plush arms resting playfully forward
    for side, sgn in (("L", -1), ("R", 1)):
        arm_rings = [
            (Vector((sgn * 0.088, 0.01, 0.220)), 0.042, 0.040, (0, sgn * 1.15, 0)),
            (Vector((sgn * 0.128, 0.038, 0.184)), 0.044, 0.041, (0.35, sgn * 0.8, 0)),
            (Vector((sgn * 0.138, 0.088, 0.140)), 0.040, 0.038, (0.78, sgn * 0.4, 0)),
            (Vector((sgn * 0.124, 0.126, 0.118)), 0.036, 0.034, (1.18, -sgn * 0.2, 0)),
        ]
        loft_tube(f"LionP_Arm_{side}", arm_rings, m_gold, holder, segs=18, subsurf=1)
        sphere_obj(f"LionP_PawPad_{side}", (sgn * 0.120, 0.142, 0.115), (0.025, 0.014, 0.026), m_cream, holder, rot=(0.25, 0, sgn * 0.3))

    # Curled playful lion tail with fluffy chestnut tip tuft
    curve_tube("LionP_Tail", [
        (0.0, -0.105, 0.068),
        (0.075, -0.165, 0.078),
        (0.145, -0.128, 0.135),
        (0.162, -0.055, 0.188),
    ], 0.014, m_gold, holder, bev=5, res=10)
    sphere_obj("LionP_TailTuft", (0.164, -0.048, 0.198), (0.032, 0.028, 0.038), m_mane, holder, rot=(0.35, 0.2, 0.2))

    # Small crimson velvet bow collar + brass bell
    sphere_obj("LionP_BowKnot", (0, 0.098, 0.244), (0.018, 0.014, 0.016), m_bow, holder)
    sphere_obj("LionP_Bell", (0, 0.110, 0.228), (0.014, 0.014, 0.014), m_bell, holder)
    for side, sgn in (("L", -1), ("R", 1)):
        sphere_obj(f"LionP_BowLoop_{side}", (sgn * 0.032, 0.096, 0.244), (0.024, 0.012, 0.018), m_bow, holder, rot=(0, sgn * 0.2, 0))

    # Head group (gently tilted) + lush double-ring SCALLOPED PETAL MANE!
    hgrp = bpy.data.objects.new("LionP_HeadGrp", None)
    bpy.context.collection.objects.link(hgrp)
    hgrp.parent = holder
    hgrp.location = (0, 0.008, 0.345)
    hgrp.rotation_mode = 'XYZ'
    hgrp.rotation_euler = (0.03, -0.06, 0.04)

    # Outer fluffy sculpted petal mane ring (14 overlapping rounded tufts!)
    for k in range(14):
        a = (k / 14.0) * math.pi * 2.0
        px = math.cos(a) * 0.118
        pz = math.sin(a) * 0.118
        py = -0.018 + (k % 2) * 0.014
        sphere_obj(f"LionP_ManeOut_{k}", (px, py, pz), (0.056, 0.048, 0.052), m_mane, hgrp, rot=(0, -a, 0), seg=14, ring=10)
    # Inner mane crown ruff
    for k in range(10):
        a = (k / 10.0) * math.pi * 2.0 + 0.16
        px = math.cos(a) * 0.096
        pz = math.sin(a) * 0.096
        sphere_obj(f"LionP_ManeIn_{k}", (px, 0.016, pz), (0.044, 0.042, 0.044), m_mane, hgrp, rot=(0, -a, 0), seg=12, ring=8)
    # Back mane dome so back angle looks lush too
    sphere_obj("LionP_ManeBack", (0, -0.042, 0.0), (0.145, 0.095, 0.145), m_mane, hgrp, seg=20, ring=14)

    # Sculpted cub head + cute rounded ears peeking out from mane
    sphere_obj("LionP_Head", (0, 0.025, 0.0), (0.104, 0.096, 0.098), m_gold, hgrp, seg=24, ring=16)
    for side, sgn in (("L", -1), ("R", 1)):
        sphere_obj(f"LionP_Ear_{side}", (sgn * 0.088, 0.018, 0.086), (0.035, 0.022, 0.035), m_gold, hgrp, rot=(0.1, sgn * 0.25, 0))
        sphere_obj(f"LionP_EarIn_{side}", (sgn * 0.086, 0.034, 0.084), (0.020, 0.010, 0.020), m_cream, hgrp, rot=(0.1, sgn * 0.25, 0))
        # Sweet glossy glass eyes + gentle outward brows + dual catchlights
        sphere_obj(f"LionP_Eye_{side}", (sgn * 0.040, 0.108, 0.022), (0.0155, 0.012, 0.0165), m_eye, hgrp, seg=16, ring=12)
        sphere_obj(f"LionP_Lid_{side}", (sgn * 0.040, 0.105, 0.038), (0.017, 0.009, 0.0048), m_lid, hgrp, rot=(0.08, sgn * 0.16, 0))
        sphere_obj(f"LionP_CatchBig_{side}", (sgn * 0.040 + 0.0045, 0.118, 0.028), (0.0045, 0.003, 0.0045), m_catch, hgrp, seg=8, ring=6)
        sphere_obj(f"LionP_CatchSm_{side}", (sgn * 0.040 - 0.0035, 0.118, 0.018), (0.0022, 0.002, 0.0022), m_catch, hgrp, seg=8, ring=6)
        sphere_obj(f"LionP_Cheek_{side}", (sgn * 0.066, 0.094, -0.012), (0.020, 0.008, 0.012), m_blush, hgrp, rot=(0, 0, -sgn * 0.3))

    # Rounded muzzle + triangular dark nose + stitched smile + whisker dots
    sphere_obj("LionP_Snout", (0, 0.106, -0.016), (0.048, 0.042, 0.038), m_cream, hgrp, seg=20, ring=14)
    sphere_obj("LionP_Nose", (0, 0.146, -0.002), (0.019, 0.014, 0.014), m_nose, hgrp, seg=14, ring=10)
    curve_tube("LionP_SmileV", [(0, 0.147, -0.011), (0, 0.145, -0.025)], 0.0024, m_nose, hgrp, bev=4, res=4)
    curve_tube("LionP_SmileL", [(0, 0.145, -0.025), (-0.012, 0.141, -0.033), (-0.022, 0.134, -0.027)], 0.0022, m_nose, hgrp, bev=4, res=6)
    curve_tube("LionP_SmileR", [(0, 0.145, -0.025), ( 0.012, 0.141, -0.033), ( 0.022, 0.134, -0.027)], 0.0022, m_nose, hgrp, bev=4, res=6)
    print(f"[SCULPTED] Collector Plush Lion Cub rebuilt & aimed {math.degrees(ang):.1f} deg toward viewer!")


# ----------------------------------------------------------------------------
# 2. Sculpted Faceted 3D Beveled 5-Point Star Lantern (`Star_FloorLamp`)
# ----------------------------------------------------------------------------
def rebuild_star_floor_lamp():
    old = bpy.data.objects.get("Star_FloorLamp")
    loc = old.location.copy() if old else Vector((1.42, -1.78, 0.24))
    rot = old.rotation_euler.copy() if old else Euler((0, 0, -0.35), 'XYZ')
    parent = old.parent if old else None
    if old:
        for c in list(old.children_recursive):
            bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(old, do_unlink=True)

    root = bpy.data.objects.new("Star_FloorLamp", None)
    bpy.context.collection.objects.link(root)
    if parent:
        root.parent = parent
    root.location = (loc.x, loc.y, 0.0)
    root.rotation_mode = 'XYZ'
    root.rotation_euler = (0.0, 0.0, -0.35)

    m_gold_face = ensure_mat("Star3D_Gold", (0.95, 0.72, 0.28), 0.72, 0.24, em=(1.0, 0.68, 0.22), em_str=0.45)
    m_brass = ensure_mat("Star3D_Brass", (0.68, 0.48, 0.16), 0.94, 0.22)
    m_core = ensure_mat("Star3D_CoreGlow", (1.0, 0.80, 0.40), 0.1, 0.18, em=(1.0, 0.72, 0.28), em_str=1.05)

    # Faceted 3D beveled 5-pointed star (sharp central front & back pyramid apexes = REAL 3D bevel facets!)
    bm = bmesh.new()
    outer_r = 0.22
    inner_r = 0.092
    depth = 0.095
    cz = 0.265
    ring = []
    for k in range(10):
        r = outer_r if (k % 2 == 0) else inner_r
        a = (k / 10.0) * math.pi * 2.0 + math.pi / 2.0
        ring.append(bm.verts.new(Vector((math.cos(a) * r, 0.0, cz + math.sin(a) * r))))
    apex_f = bm.verts.new(Vector((0.0,  depth, cz)))
    apex_b = bm.verts.new(Vector((0.0, -depth, cz)))
    for k in range(10):
        nk = (k + 1) % 10
        bm.faces.new((ring[k], ring[nk], apex_f))
        bm.faces.new((ring[nk], ring[k], apex_b))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # Flat shading so every 3D diamond facet catches crisp distinct highlights & shadow!
    link_bm("Star3D_Body", bm, m_gold_face, root, smooth=False)

    # Antique brass wireframe ridges along all 10 silhouette edges + front/back apex ridges!
    bm_frame = bmesh.new()
    def add_strut(p0, p1, rad=0.0065):
        v = p1 - p0
        ln = v.length
        if ln < 1e-4:
            return
        mid = (p0 + p1) * 0.5
        q = Vector((0, 0, 1)).rotation_difference(v.normalized())
        bmesh.ops.create_cone(
            bm_frame, cap_ends=True, cap_tris=False, segments=8,
            radius1=rad, radius2=rad, depth=ln,
            matrix=Matrix.Translation(mid) @ q.to_matrix().to_4x4()
        )
    pts = [Vector((math.cos((k / 10.0) * math.pi * 2.0 + math.pi / 2.0) * (outer_r if k % 2 == 0 else inner_r), 0.0, cz + math.sin((k / 10.0) * math.pi * 2.0 + math.pi / 2.0) * (outer_r if k % 2 == 0 else inner_r))) for k in range(10)]
    af = Vector((0.0,  depth, cz))
    ab = Vector((0.0, -depth, cz))
    for k in range(10):
        add_strut(pts[k], pts[(k + 1) % 10], 0.0075)
        add_strut(pts[k], af, 0.0055)
        add_strut(pts[k], ab, 0.0055)
    link_bm("Star3D_BrassFrame", bm_frame, m_brass, root, smooth=True)

    # Tiny warm inner glow finials on front & back apexes
    sphere_obj("Star3D_ApexF", (0,  depth + 0.004, cz), (0.015, 0.015, 0.015), m_core, root, seg=12, ring=8)
    sphere_obj("Star3D_ApexB", (0, -depth - 0.004, cz), (0.015, 0.015, 0.015), m_core, root, seg=12, ring=8)

    # Delicate antique brass pedestal ring stand seated flush on floor (z = 0)
    bm_st = bmesh.new()
    bmesh.ops.create_cone(bm_st, cap_ends=True, segments=24, radius1=0.095, radius2=0.072, depth=0.018, matrix=Matrix.Translation((0, 0, 0.009)))
    bmesh.ops.create_cone(bm_st, cap_ends=True, segments=16, radius1=0.014, radius2=0.011, depth=0.145, matrix=Matrix.Translation((0, 0, 0.088)))
    link_bm("Star3D_Stand", bm_st, m_brass, root, smooth=True)
    print("[SCULPTED] Star_FloorLamp rebuilt as faceted 3D brass-framed Moravian star lantern!")


# ----------------------------------------------------------------------------
# 3. Seat Plush_Snowman flush on ArmChair_01 cushion (zero sinking!)
# ----------------------------------------------------------------------------
def seat_snowman_on_armchair():
    sm = bpy.data.objects.get("Plush_Snowman")
    if not sm:
        return
    # Measured ArmChair seat cushion top Z = 0.527..0.540; SM bottom offset = -0.015 => z = 0.545 sits flush!
    sm.location.z = 0.545
    sm.location.y = 0.115  # slightly forward away from backrest cushion
    print(f"[FIXED] Plush_Snowman seated flush at local {tuple(round(v, 3) for v in sm.location)}")


# ----------------------------------------------------------------------------
# 4. Reposition Left Bear & Gift Boxes (zero occlusion!)
# ----------------------------------------------------------------------------
def arrange_left_floor_gifts_and_bear():
    bear_l = bpy.data.objects.get("TeddyBear_Left")
    if bear_l:
        bear_l.location = (-2.50, 0.14, 0.0)
        bear_l.rotation_mode = 'XYZ'
        ang = math.atan2(-(0.08 - bear_l.location.x), (3.72 - bear_l.location.y))
        bear_l.rotation_euler = (0.0, 0.0, ang)
        print(f"[MOVED] TeddyBear_Left -> {tuple(round(v,2) for v in bear_l.location)}, aimed {math.degrees(ang):.1f} deg")

    # Tuck gift boxes neatly around/under the tree BEHIND TeddyBear_Left & Plush_Lion!
    gift_targets = {
        "GiftBox_0": (-2.82, -0.68, 0.0),
        "GiftBox_1": (-2.04, -0.52, 0.0),
        "GiftBox_2": (-1.38, -0.44, 0.0),
        "GiftBox_3": (-0.86, -0.68, 0.0),
        "GiftBox_4": (-3.28, -1.00, 0.0),
        "GiftBox_5": (-2.46, -1.16, 0.0),
    }
    for name, loc in gift_targets.items():
        g = bpy.data.objects.get(name)
        if g:
            g.location = loc
            print(f"[MOVED] {name} -> {loc}")


if __name__ == "__main__":
    blend_dir = os.path.dirname(bpy.data.filepath) if bpy.data.filepath else os.path.abspath("blender")
    tex_dir = os.path.join(blend_dir, "assets", "plush")
    sculpt_plush_lion(tex_dir)
    rebuild_star_floor_lamp()
    seat_snowman_on_armchair()
    arrange_left_floor_gifts_and_bear()
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_mainfile()
    print("[SAVED] Round 2 Blender polish complete & packed!")
