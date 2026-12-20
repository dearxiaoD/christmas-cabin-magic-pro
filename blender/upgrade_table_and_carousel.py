"""
Upgrade Coffee Table layout & hand-sculpt a museum-grade Victorian Carousel in Blender 5.2:
1. Re-arrange coffee table props so Toy_PopupBook opens flat with 100% breathing room,
   cookie plate & porcelain tea set are clearly showcased in foreground with zero collision.
2. Aim Toy_Nutcracker & Toy_JackInTheBox directly toward the 'table' preset camera (1.68, 1.85).
3. Hand-sculpt Toy_Carousel with curved ogee bell-dome canopy, gold ribs, scalloped valance,
   16 fairy jewels, hanging tassels, royal crown spire, octagonal mirror center column,
   fluted mahogany/brass pedestal with winding key, spiral-twisted brass poles, and
   4 anatomically sculpted Subdivision-Level-2 prancing horses with jointed legs, manes & Baroque saddles.
"""
import bpy
import bmesh
import mathutils
import math
import os

PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(PROJECT_ROOT, "blender", "my_cabin_pro.blend")
OUT_GLB = os.path.join(PROJECT_ROOT, "public", "models", "cabin_baked.glb")

CAM_X, CAM_Y = 1.68, 1.85  # Blender coordinates of 'table' camera preset

def get_mat(name, color, metallic=0.0, roughness=0.32, sheen=0.0, em=None, em_str=0.0):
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
        if sheen and bsdf.inputs.get("Sheen Weight"):
            bsdf.inputs["Sheen Weight"].default_value = sheen
        if em and bsdf.inputs.get("Emission Color"):
            bsdf.inputs["Emission Color"].default_value = (*em, 1.0)
            bsdf.inputs["Emission Strength"].default_value = em_str
    return m

def smooth_obj(o):
    if o.type == "MESH" and o.data.polygons:
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        o.data.update()

def set_mat(o, mat):
    o.data.materials.clear()
    o.data.materials.append(mat)

def add_prim(name, kind, loc, scale=(1,1,1), rot=(0,0,0), mat=None, parent=None, seg=24, ring=14, r2=0.1):
    if kind == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=1.0, depth=2.0, location=loc, rotation=rot)
    elif kind == "sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=1.0, location=loc, rotation=rot)
    elif kind == "cone":
        bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=1.0, radius2=r2, depth=2.0, location=loc, rotation=rot)
    elif kind == "torus":
        bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.22, major_segments=seg, minor_segments=12, location=loc, rotation=rot)
    elif kind == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    if mat: set_mat(o, mat)
    smooth_obj(o)
    if parent: o.parent = parent
    return o

def build_spiral_pole(name, loc, height, radius, parent, mat):
    bm = bmesh.new()
    segs_z = 36
    segs_r = 10
    rings = []
    for iz in range(segs_z + 1):
        f = iz / segs_z
        z = f * height
        twist = f * math.tau * 4.5
        ring = []
        for ir in range(segs_r):
            a = (ir / segs_r) * math.tau
            # Helical barley-twist ridge
            r = radius * (1.0 + 0.24 * math.sin(a * 2.0 + twist))
            ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
        rings.append(ring)
    for iz in range(segs_z):
        r0, r1 = rings[iz], rings[iz + 1]
        for ir in range(segs_r):
            irn = (ir + 1) % segs_r
            bm.faces.new((r0[ir], r0[irn], r1[irn], r1[ir]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    o.location = loc
    set_mat(o, mat)
    smooth_obj(o)
    o.parent = parent
    return o

def build_loft_tube(name, points, n_seg, mat, parent, subsurf=1, cap_ends=True):
    """Build a smooth lofted organic tube from list of (x, y, z, rx, rz_or_ry) points along X-Z plane."""
    bm = bmesh.new()
    rings = []
    for idx, (cx, cy, cz, r_lat, r_vert) in enumerate(points):
        if idx == 0:
            tang = (mathutils.Vector(points[1][:3]) - mathutils.Vector((cx, cy, cz))).normalized()
        elif idx == len(points) - 1:
            tang = (mathutils.Vector((cx, cy, cz)) - mathutils.Vector(points[idx-1][:3])).normalized()
        else:
            tang = (mathutils.Vector(points[idx+1][:3]) - mathutils.Vector(points[idx-1][:3])).normalized()
        lat = mathutils.Vector((0, 1, 0))
        up = tang.cross(lat)
        if up.length < 1e-4:
            up = mathutils.Vector((0, 0, 1))
        else:
            up.normalize()
        ring = []
        for j in range(n_seg):
            a = (j / n_seg) * math.tau
            p = mathutils.Vector((cx, cy, cz)) + lat * (math.cos(a) * r_lat) + up * (math.sin(a) * r_vert)
            ring.append(bm.verts.new(p))
        rings.append(ring)
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for j in range(n_seg):
            jn = (j + 1) % n_seg
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
    if cap_ends:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    set_mat(o, mat)
    if subsurf > 0:
        mod = o.modifiers.new("Subsurf", "SUBSURF")
        mod.levels = subsurf
        mod.render_levels = subsurf
    smooth_obj(o)
    o.parent = parent
    return o

def build_sculpted_horse(idx, parent, hmat, saddle_mat, gold_mat, mane_mat, dark_mat, gallop_phase):
    hg = bpy.data.objects.new(f"Car_SculptHorse_{idx}", None)
    bpy.context.collection.objects.link(hg)
    hg.parent = parent

    # 1. Continuous anatomical loft: rump -> waist -> muscular barrel chest -> S-curved arched neck -> sculpted head -> muzzle!
    body_spine = [
        (-0.064, 0.0,  0.004, 0.012, 0.014),  # tail root
        (-0.048, 0.0,  0.010, 0.026, 0.028),  # rounded rump
        (-0.018, 0.0,  0.004, 0.025, 0.026),  # saddle waist
        ( 0.018, 0.0,  0.006, 0.027, 0.030),  # deep chest
        ( 0.042, 0.0,  0.022, 0.021, 0.025),  # base of neck
        ( 0.056, 0.0,  0.050, 0.016, 0.020),  # arched mid-neck
        ( 0.062, 0.0,  0.072, 0.014, 0.017),  # crest/poll
        ( 0.078, 0.0,  0.066, 0.015, 0.016),  # brow/cheeks
        ( 0.098, 0.0,  0.046, 0.010, 0.011),  # tapered bridge of nose
        ( 0.106, 0.0,  0.038, 0.007, 0.008),  # velvet muzzle
    ]
    build_loft_tube(f"HorseBody_{idx}", body_spine, 16, hmat, hg, subsurf=2)

    # Pointed alert ears + glossy dark eyes + gilded bridle & reins
    for side, ey in [("L", 0.010), ("R", -0.010)]:
        add_prim(f"HorseEar_{idx}_{side}", "cone", (0.064, ey, 0.088), (0.0055, 0.004, 0.012), rot=(0.25 if ey > 0 else -0.25, 0.15, 0), mat=hmat, parent=hg, seg=10)
        add_prim(f"HorseEye_{idx}_{side}", "sphere", (0.079, ey * 1.25, 0.068), (0.0042, 0.0032, 0.0042), mat=dark_mat, parent=hg, seg=10, ring=8)
    # Golden bridle noseband & browband
    add_prim(f"HorseBridle_{idx}", "torus", (0.095, 0.0, 0.048), (0.011, 0.011, 0.008), rot=(0, 0.85, 0), mat=gold_mat, parent=hg, seg=16)

    # 2. Flowing layered sculpted mane along neck crest & cascading curled tail
    mane_pts = [
        (0.030, 0.0, 0.036, 0.006, 0.011),
        (0.042, 0.0, 0.056, 0.008, 0.013),
        (0.050, 0.0, 0.075, 0.008, 0.012),
        (0.060, 0.0, 0.082, 0.006, 0.009),
    ]
    build_loft_tube(f"HorseMane_{idx}", mane_pts, 10, mane_mat, hg, subsurf=1)
    tail_pts = [
        (-0.064, 0.0,  0.006, 0.009, 0.009),
        (-0.082, 0.0, -0.002, 0.012, 0.014),
        (-0.094, 0.0, -0.024, 0.011, 0.013),
        (-0.088, 0.0, -0.050, 0.008, 0.010),
        (-0.096, 0.0, -0.068, 0.003, 0.004),
    ]
    build_loft_tube(f"HorseTail_{idx}", tail_pts, 10, mane_mat, hg, subsurf=1)

    # 3. Embossed Baroque saddle blanket, cantle & golden chest breastplate
    add_prim(f"HorseBlanket_{idx}", "sphere", (-0.006, 0.0, 0.014), (0.034, 0.029, 0.024), mat=saddle_mat, parent=hg, seg=18, ring=12)
    add_prim(f"HorseSaddleTrim_{idx}", "torus", (-0.006, 0.0, 0.012), (0.032, 0.028, 0.010), rot=(0.0, 0.0, 0.0), mat=gold_mat, parent=hg, seg=24)
    add_prim(f"HorseBreastplate_{idx}", "torus", (0.032, 0.0, 0.014), (0.026, 0.026, 0.008), rot=(0, 1.1, 0), mat=gold_mat, parent=hg, seg=20)

    # 4. Jointed prancing legs (lifted front gallop legs + extended rear legs + gilded hooves!)
    lift = 0.012 * gallop_phase
    leg_specs = [
        # Front left (gracefully tucked & lifted)
        ("FL", [(0.032,  0.014, -0.006, 0.0085, 0.009), (0.054,  0.015, -0.028 + lift, 0.0062, 0.0065), (0.044,  0.015, -0.058 + lift, 0.0052, 0.0055)]),
        # Front right (extended forward prance)
        ("FR", [(0.032, -0.014, -0.006, 0.0085, 0.009), (0.062, -0.015, -0.024 - lift*0.4, 0.0062, 0.0065), (0.072, -0.015, -0.052 - lift*0.4, 0.0052, 0.0055)]),
        # Hind left (swept back)
        ("HL", [(-0.044,  0.015, -0.002, 0.010, 0.011), (-0.062,  0.015, -0.032, 0.0065, 0.0068), (-0.076,  0.015, -0.066, 0.0052, 0.0055)]),
        # Hind right (swept back higher)
        ("HR", [(-0.044, -0.015, -0.002, 0.010, 0.011), (-0.056, -0.015, -0.036, 0.0065, 0.0068), (-0.066, -0.015, -0.070, 0.0052, 0.0055)]),
    ]
    for tag, pts in leg_specs:
        build_loft_tube(f"HorseLeg_{idx}_{tag}", pts, 10, hmat, hg, subsurf=1)
        # Gilded hoof at tip
        hx, hy, hz = pts[-1][:3]
        add_prim(f"HorseHoof_{idx}_{tag}", "cyl", (hx, hy, hz - 0.004), (0.0065, 0.0065, 0.0055), mat=gold_mat, parent=hg, seg=10)

    return hg

def rebuild_museum_carousel():
    car_root = bpy.data.objects.get("Toy_Carousel")
    if not car_root:
        print("Toy_Carousel NOT FOUND")
        return

    for c in list(car_root.children_recursive):
        bpy.data.objects.remove(c, do_unlink=True)

    # Rich curated Victorian materials
    m_mahog  = bpy.data.materials.get("Wood_Walnut") or get_mat("CarPro_Mahogany", (0.14, 0.06, 0.03), 0.0, 0.30)
    m_gold   = get_mat("CarPro_Gold",   (0.96, 0.76, 0.30), 0.96, 0.14)
    m_brass  = get_mat("CarPro_Brass",  (0.80, 0.58, 0.24), 0.92, 0.22)
    m_mirror = get_mat("CarPro_Mirror", (0.94, 0.88, 0.76), 0.98, 0.05)
    m_red    = get_mat("CarPro_RedVel", (0.62, 0.06, 0.09), 0.04, 0.52, sheen=0.92)
    m_cream  = get_mat("CarPro_Cream",  (0.96, 0.92, 0.83), 0.04, 0.24)
    m_navy   = get_mat("CarPro_Navy",   (0.08, 0.16, 0.34), 0.06, 0.45, sheen=0.85)
    m_ivory  = get_mat("CarPro_Ivory",  (0.96, 0.92, 0.85), 0.02, 0.22)
    m_chest  = get_mat("CarPro_Chest",  (0.56, 0.30, 0.15), 0.02, 0.26)
    m_dapple = get_mat("CarPro_Dapple", (0.85, 0.83, 0.81), 0.02, 0.24)
    m_dark   = get_mat("CarPro_Dark",   (0.05, 0.04, 0.04), 0.0, 0.15)
    m_bulb   = get_mat("CarPro_Bulb",   (1.00, 0.86, 0.52), 0.0, 0.10, em=(1.0, 0.82, 0.42), em_str=2.6)

    # 1. Ornate Stepped Pedestal Base (static under Toy_Carousel)
    add_prim("Car_FootPlinth", "cyl", (0, 0, 0.010), (0.228, 0.228, 0.010), mat=m_brass, parent=car_root, seg=48)
    add_prim("Car_FootBead", "torus", (0, 0, 0.020), (0.226, 0.226, 0.032), mat=m_gold, parent=car_root, seg=48)
    add_prim("Car_DrumCore", "cyl", (0, 0, 0.046), (0.208, 0.208, 0.026), mat=m_mahog, parent=car_root, seg=48)
    # 16 decorative vertical antique brass relief pilasters around the mahogany drum
    for i in range(16):
        a = (i / 16) * math.tau
        add_prim(f"Car_DrumCol_{i}", "cyl", (math.cos(a)*0.209, math.sin(a)*0.209, 0.046), (0.006, 0.006, 0.025), mat=m_gold, parent=car_root, seg=10)
    add_prim("Car_DeckRing", "cyl", (0, 0, 0.076), (0.214, 0.214, 0.008), mat=m_gold, parent=car_root, seg=48)
    add_prim("Car_DeckStage", "cyl", (0, 0, 0.086), (0.202, 0.202, 0.005), mat=m_cream, parent=car_root, seg=48)
    # Vintage brass music-box winding key on the front-right side of pedestal
    add_prim("Car_KeyStem", "cyl", (0.222, 0.0, 0.046), (0.005, 0.005, 0.018), rot=(0, 1.5708, 0), mat=m_gold, parent=car_root, seg=10)
    add_prim("Car_KeyBow", "torus", (0.242, 0.0, 0.046), (0.016, 0.010, 0.016), rot=(1.5708, 0, 0), mat=m_gold, parent=car_root, seg=16)

    # 2. Rotating Assembly: Toy_Carousel_Spin
    spin = bpy.data.objects.new("Toy_Carousel_Spin", None)
    bpy.context.collection.objects.link(spin)
    spin.parent = car_root
    spin.location = (0, 0, 0.091)

    # Octagonal mirror-paneled center column with brass capitals & trim rings
    add_prim("Car_CenterMirror", "cyl", (0, 0, 0.155), (0.046, 0.046, 0.152), mat=m_mirror, parent=spin, seg=8)
    for i in range(8):
        a = (i / 8) * math.tau + math.pi / 8
        add_prim(f"Car_MirrorRib_{i}", "cyl", (math.cos(a)*0.047, math.sin(a)*0.047, 0.155), (0.0045, 0.0045, 0.152), mat=m_gold, parent=spin, seg=8)
    for cz, rad in [(0.012, 0.056), (0.032, 0.050), (0.278, 0.050), (0.298, 0.058)]:
        add_prim(f"Car_ColCap_{cz}", "torus", (0, 0, cz), (rad, rad, 0.035), mat=m_gold, parent=spin, seg=24)

    # 3. Curved Ogee / Bell-Dome Scalloped Canopy (16 fluted crimson & cream panels + raised gold ribs!)
    N_PANELS = 16
    # Curved ogee profile: (radius, z_height) from outer rim up to crown spire base
    dome_profile = [
        (0.222, 0.305),
        (0.205, 0.335),
        (0.172, 0.365),
        (0.128, 0.392),
        (0.082, 0.415),
        (0.044, 0.440),
        (0.018, 0.466),
    ]
    for pi in range(N_PANELS):
        a0 = (pi / N_PANELS) * math.tau
        a1 = ((pi + 1) / N_PANELS) * math.tau
        bm = bmesh.new()
        sub_a = 3
        grid = []
        for (pr, pz) in dome_profile:
            row = []
            for s in range(sub_a + 1):
                f = s / sub_a
                a = a0 + (a1 - a0) * f
                # Gentle scalloped puff outward in center of each wedge!
                puff = 1.0 + 0.028 * math.sin(f * math.pi)
                row.append(bm.verts.new((math.cos(a) * pr * puff, math.sin(a) * pr * puff, pz)))
            grid.append(row)
        for r in range(len(grid) - 1):
            for s in range(sub_a):
                bm.faces.new((grid[r][s], grid[r][s+1], grid[r+1][s+1], grid[r+1][s]))
        mesh = bpy.data.meshes.new(f"Car_OgeePanel_{pi}")
        bm.to_mesh(mesh)
        bm.free()
        po = bpy.data.objects.new(f"Car_OgeePanel_{pi}", mesh)
        bpy.context.collection.objects.link(po)
        set_mat(po, m_red if pi % 2 == 0 else m_cream)
        smooth_obj(po)
        po.parent = spin

        # Curved 3D gold piping rib along seam a0 + hanging golden tassel & glowing fairy jewel
        rib_pts = [(math.cos(a0)*pr*1.005, math.sin(a0)*pr*1.005, pz, 0.0036, 0.0036) for (pr, pz) in dome_profile]
        build_loft_tube(f"Car_GoldRib_{pi}", rib_pts, 6, m_gold, spin, subsurf=0, cap_ends=False)

        am = (a0 + a1) * 0.5
        # Scalloped valance medallion drop + glowing Edison bulb at panel center
        add_prim(f"Car_Valance_{pi}", "sphere", (math.cos(am)*0.214, math.sin(am)*0.214, 0.292), (0.024, 0.024, 0.020), mat=(m_red if pi % 2 == 0 else m_gold), parent=spin, seg=12, ring=8)
        add_prim(f"Car_JewelBulb_{pi}", "sphere", (math.cos(am)*0.220, math.sin(am)*0.220, 0.294), (0.0068, 0.0068, 0.0068), mat=m_bulb, parent=spin, seg=10, ring=6)
        # Hanging golden teardrop tassel at seam a0
        add_prim(f"Car_Tassel_{pi}", "cone", (math.cos(a0)*0.218, math.sin(a0)*0.218, 0.278), (0.008, 0.008, 0.016), rot=(math.pi, 0, 0), mat=m_gold, parent=spin, seg=10)

    # Canopy underside ceiling & ornate brass valance molding rim
    add_prim("Car_CanopyUnder", "cyl", (0, 0, 0.304), (0.214, 0.214, 0.004), mat=m_cream, parent=spin, seg=48)
    add_prim("Car_RimMolding", "torus", (0, 0, 0.305), (0.221, 0.221, 0.036), mat=m_gold, parent=spin, seg=48)

    # Royal Crown & Spire Finial atop the ogee dome
    add_prim("Car_CrownBase", "cyl", (0, 0, 0.470), (0.026, 0.026, 0.009), mat=m_gold, parent=spin, seg=24)
    for k in range(8):
        ka = (k / 8) * math.tau
        add_prim(f"Car_CrownPt_{k}", "cone", (math.cos(ka)*0.022, math.sin(ka)*0.022, 0.486), (0.006, 0.006, 0.012), mat=m_gold, parent=spin, seg=8)
    add_prim("Car_FinialOrb", "sphere", (0, 0, 0.502), (0.022, 0.022, 0.022), mat=m_gold, parent=spin, seg=20, ring=12)
    add_prim("Car_FinialSpire", "cone", (0, 0, 0.542), (0.011, 0.011, 0.034), mat=m_gold, parent=spin, seg=16, r2=0.05)

    # 4. 4 Sculpted Prancing Carousel Horses on real spiral-twisted brass poles!
    horse_palettes = [
        (m_ivory,  m_red,  m_gold),
        (m_chest,  m_navy, m_cream),
        (m_dapple, m_red,  m_gold),
        (m_ivory,  m_navy, m_gold),
    ]
    for i in range(4):
        ang = (i / 4) * math.tau + 0.42
        rx, ry = math.cos(ang) * 0.136, math.sin(ang) * 0.136
        hz = 0.128 + (0.026 if i % 2 == 0 else -0.014)
        build_spiral_pole(f"Car_SpiralPole_{i}", (rx, ry, 0.0), 0.304, 0.0056, spin, m_gold)
        hmat, smat, mnmat = horse_palettes[i]
        hg = build_sculpted_horse(i, spin, hmat, smat, m_gold, mnmat, m_dark, 1.0 if i % 2 == 0 else -1.0)
        hg.location = (rx, ry, hz)
        hg.rotation_euler = (0, 0, ang + math.pi * 0.5)

    print("[SCULPTED] Museum-grade Victorian Carousel rebuilt with ogee dome, mirror column, spiral poles & 4 anatomical horses!")

def rearrange_coffee_table():
    table = bpy.data.objects.get("CoffeeTable_Group")
    if not table:
        return
    tx, ty = table.location.x, table.location.y

    # 1. Carousel far-left, PopupBook centered with full clear spread, JackInTheBox & Nutcracker on right!
    car = bpy.data.objects.get("Toy_Carousel")
    if car:
        car.location = (-0.64, -0.02, 0.548)

    book = bpy.data.objects.get("Toy_PopupBook")
    if book:
        book.location = (0.06, -0.10, 0.548)

    jib = bpy.data.objects.get("Toy_JackInTheBox")
    if jib:
        jib.location = (0.64, 0.15, 0.548)
        # Compute exact world angle to face 'table' camera (1.68, 1.85)!
        wx, wy = tx + jib.location.x, ty + jib.location.y
        ang = math.atan2(-(CAM_X - wx), (CAM_Y - wy))
        jib.rotation_euler = (0.0, 0.0, ang)
        print(f"[AIMED] Toy_JackInTheBox at ({wx:.2f},{wy:.2f}) -> rot_z={math.degrees(ang):.1f} deg toward camera!")

    nc = bpy.data.objects.get("Toy_Nutcracker")
    if nc:
        nc.location = (0.70, -0.20, 0.548)
        wx, wy = tx + nc.location.x, ty + nc.location.y
        ang = math.atan2(-(CAM_X - wx), (CAM_Y - wy))
        nc.rotation_euler = (0.0, 0.0, ang)
        print(f"[AIMED] Toy_Nutcracker at ({wx:.2f},{wy:.2f}) -> rot_z={math.degrees(ang):.1f} deg toward camera!")

    # 2. Move carved wooden plate + cookies cleanly to front-left (completely clear of open pop-up book!)
    plate = bpy.data.objects.get("PH_Plate_Root")
    cookies_grp = bpy.data.objects.get("Table_CookiesMilk")
    if plate:
        dx = 1.24 - plate.location.x
        dy = 0.68 - plate.location.y
        plate.location.x = 1.24
        plate.location.y = 0.68
        if cookies_grp:
            cookies_grp.location.x += dx
            cookies_grp.location.y += dy
        print(f"[MOVED] Cookie plate & cookies -> (1.24, 0.68) clear of book!")

    # 3. Move porcelain tea set cleanly to front-center-right & scale up slightly so cups/saucers shine!
    tea = bpy.data.objects.get("PH_TeaSet_Root")
    if tea:
        tea.scale *= 1.22
        tea.location.x = 1.84
        tea.location.y = 0.69
        bpy.context.view_layer.update()
        # Keep resting flush on tabletop z=0.548
        tmeshes = [o for o in tea.children_recursive if o.type == 'MESH']
        min_z = min((o.matrix_world @ mathutils.Vector(b)).z for o in tmeshes for b in o.bound_box)
        tea.location.z += 0.548 - min_z
        print(f"[MOVED] Porcelain Tea Set -> (1.84, 0.69), scale boosted 1.22x, flush on tabletop!")

def rebuild_teddy_bears():
    """Rebuild both TeddyBear_Left and TeddyBear_Right as detailed plush collector bears facing the viewer!"""
    m_fur_warm = get_mat("TeddyPro_Fur",   (0.54, 0.31, 0.16), 0.0, 0.94, sheen=1.0)
    m_fur_honey= get_mat("TeddyPro_Honey", (0.68, 0.43, 0.22), 0.0, 0.94, sheen=1.0)
    m_cream    = get_mat("TeddyPro_Cream", (0.91, 0.80, 0.65), 0.0, 0.92, sheen=0.95)
    m_eye      = get_mat("TeddyPro_Eye",   (0.02, 0.02, 0.02), 0.0, 0.06)
    m_catch    = get_mat("TeddyPro_Catch", (1.00, 1.00, 1.00), 0.0, 0.05, em=(1,1,1), em_str=1.6)
    m_nose     = get_mat("TeddyPro_Nose",  (0.14, 0.07, 0.05), 0.0, 0.42)
    m_bow_red  = get_mat("TeddyPro_Bow",   (0.68, 0.07, 0.10), 0.02, 0.58, sheen=0.95)
    m_gold     = get_mat("TeddyPro_Gold",  (0.94, 0.74, 0.30), 0.92, 0.20)

    # Add cozy plush teddy-fleece bump to fur materials
    for fm in (m_fur_warm, m_fur_honey):
        nt = fm.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf and not bsdf.inputs["Normal"].is_linked:
            ns = nt.nodes.new("ShaderNodeTexNoise")
            ns.inputs["Scale"].default_value = 95.0
            ns.inputs["Detail"].default_value = 7.0
            bm = nt.nodes.new("ShaderNodeBump")
            bm.inputs["Strength"].default_value = 0.48
            bm.inputs["Distance"].default_value = 0.012
            nt.links.new(ns.outputs["Fac"], bm.inputs["Height"])
            nt.links.new(bm.outputs["Normal"], bsdf.inputs["Normal"])

    def build_bear(root_name, fur_mat, target_height, cam_x, cam_y):
        root = bpy.data.objects.get(root_name)
        if not root:
            return
        wx, wy = root.location.x, root.location.y
        for c in list(root.children_recursive):
            bpy.data.objects.remove(c, do_unlink=True)

        # Build at unit seated height (~0.56m) inside a scaled holder, front = +Y!
        holder = bpy.data.objects.new(f"{root_name}_Mesh", None)
        bpy.context.collection.objects.link(holder)
        holder.parent = root
        s = target_height / 0.56
        holder.scale = (s, s, s)

        # Aim straight toward target camera!
        ang = math.atan2(-(cam_x - wx), (cam_y - wy))
        root.rotation_euler = (0.0, 0.0, ang)

        # Plump seated torso + cream belly patch
        add_prim(f"{root_name}_Torso", "sphere", (0, 0, 0.175), (0.145, 0.132, 0.165), mat=fur_mat, parent=holder, seg=28, ring=18)
        add_prim(f"{root_name}_Belly", "sphere", (0, 0.088, 0.165), (0.092, 0.068, 0.115), mat=m_cream, parent=holder, seg=22, ring=14)

        # Sculpted seated legs angled slightly outward forward (+Y) with cream foot pads & 3 toe beans each!
        for side, sgn in [("L", -1), ("R", 1)]:
            leg = add_prim(f"{root_name}_Leg_{side}", "sphere", (sgn * 0.105, 0.125, 0.078), (0.064, 0.112, 0.066), rot=(0.08, 0.0, -sgn * 0.32), mat=fur_mat, parent=holder, seg=22, ring=14)
            add_prim(f"{root_name}_FootPad_{side}", "sphere", (sgn * 0.135, 0.222, 0.074), (0.046, 0.022, 0.052), rot=(0.05, 0.0, -sgn * 0.32), mat=m_cream, parent=holder, seg=18, ring=12)
            # 3 cute little stitched toe pads above main sole pad
            for ti, tx in enumerate([-0.022, 0.0, 0.022]):
                add_prim(f"{root_name}_Toe_{side}_{ti}", "sphere", (sgn * 0.138 + tx, 0.236, 0.105 - abs(tx)*0.25), (0.011, 0.008, 0.011), mat=m_nose, parent=holder, seg=10, ring=8)

        # Expressive curved plush arms resting gently forward
        for side, sgn in [("L", -1), ("R", 1)]:
            add_prim(f"{root_name}_Arm_{side}", "sphere", (sgn * 0.155, 0.065, 0.225), (0.055, 0.095, 0.058), rot=(-0.38, sgn * 0.35, -sgn * 0.32), mat=fur_mat, parent=holder, seg=20, ring=14)
            add_prim(f"{root_name}_Paw_{side}", "sphere", (sgn * 0.175, 0.135, 0.195), (0.036, 0.026, 0.036), mat=m_cream, parent=holder, seg=14, ring=10)

        # Lush velvet crimson bow-tie at neck: center knot, 2 sculpted ribbon loops, 2 draped tails & gold center pin!
        add_prim(f"{root_name}_BowKnot", "sphere", (0, 0.118, 0.315), (0.024, 0.018, 0.022), mat=m_bow_red, parent=holder, seg=16, ring=10)
        add_prim(f"{root_name}_BowPin", "sphere", (0, 0.134, 0.315), (0.008, 0.006, 0.008), mat=m_gold, parent=holder, seg=10, ring=8)
        for side, sgn in [("L", -1), ("R", 1)]:
            add_prim(f"{root_name}_BowLoop_{side}", "torus", (sgn * 0.048, 0.116, 0.316), (0.038, 0.018, 0.026), rot=(1.57, sgn * 0.18, -sgn * 0.25), mat=m_bow_red, parent=holder, seg=22)
            add_prim(f"{root_name}_BowTail_{side}", "cube", (sgn * 0.028, 0.122, 0.268), (0.026, 0.009, 0.072), rot=(0.15, sgn * 0.22, -sgn * 0.12), mat=m_bow_red, parent=holder)

        # Round adorable teddy head with plush ears, cream snout, glossy glass eyes + white catchlights, velvet nose & happy smile!
        add_prim(f"{root_name}_Head", "sphere", (0, 0.012, 0.425), (0.128, 0.118, 0.118), mat=fur_mat, parent=holder, seg=30, ring=18)
        for side, sgn in [("L", -1), ("R", 1)]:
            add_prim(f"{root_name}_Ear_{side}", "sphere", (sgn * 0.102, 0.005, 0.515), (0.044, 0.026, 0.044), rot=(0, sgn * 0.22, 0), mat=fur_mat, parent=holder, seg=18, ring=12)
            add_prim(f"{root_name}_EarIn_{side}", "sphere", (sgn * 0.102, 0.022, 0.514), (0.026, 0.014, 0.026), rot=(0, sgn * 0.22, 0), mat=m_cream, parent=holder, seg=14, ring=10)
            # Glossy dark glass button eyes + bright white specular catchlight!
            add_prim(f"{root_name}_Eye_{side}", "sphere", (sgn * 0.046, 0.114, 0.452), (0.017, 0.014, 0.018), mat=m_eye, parent=holder, seg=16, ring=12)
            add_prim(f"{root_name}_Catch_{side}", "sphere", (sgn * 0.046 + 0.005, 0.126, 0.458), (0.005, 0.004, 0.005), mat=m_catch, parent=holder, seg=8, ring=6)
            # Soft rosy cheek blush
            add_prim(f"{root_name}_Cheek_{side}", "sphere", (sgn * 0.076, 0.098, 0.412), (0.022, 0.010, 0.015), mat=m_bow_red, parent=holder, seg=12, ring=8)

        # Cream snout + dark velvet triangular-oval nose + sweet stitched smile
        add_prim(f"{root_name}_Snout", "sphere", (0, 0.112, 0.402), (0.056, 0.045, 0.044), mat=m_cream, parent=holder, seg=22, ring=14)
        add_prim(f"{root_name}_Nose", "sphere", (0, 0.154, 0.418), (0.024, 0.016, 0.017), mat=m_nose, parent=holder, seg=16, ring=10)
        add_prim(f"{root_name}_SmileV", "cyl", (0, 0.152, 0.398), (0.0035, 0.0035, 0.016), mat=m_nose, parent=holder, seg=8)
        for sgn in (-1, 1):
            add_prim(f"{root_name}_Smile_{sgn}", "torus", (sgn * 0.016, 0.148, 0.390), (0.016, 0.008, 0.012), rot=(1.57, 0, 0), mat=m_nose, parent=holder, seg=14)

        print(f"[SCULPTED] Collector Teddy Bear '{root_name}' (h={target_height}m, aimed {math.degrees(ang):.1f} deg toward viewer)")

    # TeddyBear_Left faces wide camera (0.08, 3.55); TeddyBear_Right faces coffee-table camera (1.68, 1.85)!
    build_bear("TeddyBear_Left",  m_fur_warm,  0.54, 0.08, 3.55)
    build_bear("TeddyBear_Right", m_fur_honey, 0.72, 1.68, 1.85)


def rebuild_floor_lamp():
    """Rebuild FloorLamp into an ornate Victorian antique brass & 32-pleat warm silk standing lamp!"""
    lamp = bpy.data.objects.get("FloorLamp")
    if not lamp:
        return
    for c in list(lamp.children_recursive):
        bpy.data.objects.remove(c, do_unlink=True)

    m_brass = get_mat("LampPro_Brass", (0.82, 0.62, 0.25), 0.94, 0.22)
    m_gold  = get_mat("LampPro_Gold",  (0.95, 0.76, 0.32), 0.96, 0.15)
    m_red   = get_mat("LampPro_Trim",  (0.62, 0.08, 0.10), 0.05, 0.60, sheen=0.9)
    m_silk  = get_mat("LampPro_Silk",  (0.98, 0.91, 0.78), 0.0, 0.65, sheen=0.85, em=(1.0, 0.80, 0.46), em_str=0.68)
    m_bulb  = get_mat("LampPro_Bulb",  (1.00, 0.90, 0.64), 0.0, 0.10, em=(1.0, 0.86, 0.52), em_str=2.5)

    # 1. Stepped carved Victorian brass pedestal base
    add_prim("Lamp_Plinth1", "cyl",   (0, 0, 0.016), (0.215, 0.215, 0.016), mat=m_brass, parent=lamp, seg=36)
    add_prim("Lamp_PlinthBead","torus",(0, 0, 0.034), (0.205, 0.205, 0.045), mat=m_gold,  parent=lamp, seg=36)
    add_prim("Lamp_Plinth2", "cone",  (0, 0, 0.075), (0.190, 0.190, 0.042), mat=m_brass, parent=lamp, seg=36, r2=0.45)
    add_prim("Lamp_Plinth3", "sphere",(0, 0, 0.135), (0.068, 0.068, 0.045), mat=m_gold,  parent=lamp, seg=24, ring=14)

    # 2. Turned brass pole with ornate decorative collars
    add_prim("Lamp_PoleMain", "cyl", (0, 0, 0.84), (0.022, 0.022, 0.72), mat=m_brass, parent=lamp, seg=24)
    for cz, cr in [(0.24, 0.038), (0.82, 0.042), (1.36, 0.036), (1.46, 0.046)]:
        add_prim(f"Lamp_Collar_{cz}", "sphere", (0, 0, cz), (cr, cr, cr * 0.65), mat=m_gold, parent=lamp, seg=20, ring=12)

    # Twin delicate brass pull chains with golden acorn finials hanging under shade
    for side, sgn in [("L", -1), ("R", 1)]:
        add_prim(f"Lamp_Chain_{side}", "cyl", (sgn * 0.055, 0.03, 1.38), (0.0028, 0.0028, 0.10), mat=m_gold, parent=lamp, seg=8)
        add_prim(f"Lamp_Acorn_{side}", "sphere", (sgn * 0.055, 0.03, 1.275), (0.011, 0.011, 0.016), mat=m_gold, parent=lamp, seg=12, ring=8)

    # Warm glowing inner bulb
    add_prim("Lamp_InnerBulb", "sphere", (0, 0, 1.56), (0.052, 0.052, 0.068), mat=m_bulb, parent=lamp, seg=16, ring=12)

    # 3. Real 32-pleat scalloped warm cream-silk lampshade built with bmesh!
    bm = bmesh.new()
    n_pleats = 32
    n_verts = n_pleats * 2
    z_bot, z_top = 1.44, 1.88
    r_bot, r_top = 0.34, 0.17
    bot_ring, mid_ring, top_ring = [], [], []
    for i in range(n_verts):
        a = (i / n_verts) * math.tau
        pleat = 1.0 + (0.045 if i % 2 == 0 else -0.045)
        rb = r_bot * pleat
        rm = (r_bot * 0.48 + r_top * 0.52) * (1.0 + (0.04 if i % 2 == 0 else -0.04)) * 1.03
        rt = r_top * pleat
        bot_ring.append(bm.verts.new((math.cos(a) * rb, math.sin(a) * rb, z_bot)))
        mid_ring.append(bm.verts.new((math.cos(a) * rm, math.sin(a) * rm, (z_bot + z_top) * 0.5)))
        top_ring.append(bm.verts.new((math.cos(a) * rt, math.sin(a) * rt, z_top)))
    for i in range(n_verts):
        inxt = (i + 1) % n_verts
        bm.faces.new((bot_ring[i], bot_ring[inxt], mid_ring[inxt], mid_ring[i]))
        bm.faces.new((mid_ring[i], mid_ring[inxt], top_ring[inxt], top_ring[i]))
    smesh = bpy.data.meshes.new("Lamp_PleatedShade")
    bm.to_mesh(smesh)
    bm.free()
    shade = bpy.data.objects.new("Lamp_PleatedShade", smesh)
    bpy.context.collection.objects.link(shade)
    set_mat(shade, m_silk)
    smooth_obj(shade)
    shade.parent = lamp

    # Braided gold & crimson velvet trim rings at top & bottom of lampshade + brass crown finial!
    add_prim("Lamp_BotTrimGold", "torus", (0, 0, z_bot), (r_bot * 1.01, r_bot * 1.01, 0.045), mat=m_gold, parent=lamp, seg=48)
    add_prim("Lamp_BotTrimRed",  "torus", (0, 0, z_bot + 0.014), (r_bot * 1.00, r_bot * 1.00, 0.032), mat=m_red, parent=lamp, seg=48)
    add_prim("Lamp_TopTrimGold", "torus", (0, 0, z_top), (r_top * 1.01, r_top * 1.01, 0.040), mat=m_gold, parent=lamp, seg=48)
    add_prim("Lamp_TopTrimRed",  "torus", (0, 0, z_top - 0.012), (r_top * 1.01, r_top * 1.01, 0.028), mat=m_red, parent=lamp, seg=48)
    # Finial orb & spire atop lampshade
    add_prim("Lamp_FinialRod",  "cyl",    (0, 0, 1.88), (0.012, 0.012, 0.04), mat=m_gold, parent=lamp, seg=14)
    add_prim("Lamp_FinialOrb",  "sphere", (0, 0, 1.93), (0.022, 0.022, 0.028), mat=m_gold, parent=lamp, seg=18, ring=12)
    add_prim("Lamp_FinialTip",  "cone",   (0, 0, 1.97), (0.010, 0.010, 0.024), mat=m_gold, parent=lamp, seg=14, r2=0.05)

    print("[SCULPTED] Ornate Victorian 32-pleat silk & antique brass FloorLamp rebuilt!")


def build_sidetable_and_phonograph():
    """Remove foreground PH_Ottoman blocking the cat, add a Victorian round walnut side table beside
    the snowman's armchair, and place a genuinely sculpted brass-horn Vintage_Phonograph with spinning vinyl!"""
    # 1. Remove PH_Ottoman from in front of the cat so the hearth rug foreground is crisp & open!
    ot = bpy.data.objects.get("PH_Ottoman")
    if ot:
        for c in list(ot.children_recursive):
            bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(ot, do_unlink=True)
        print("[REMOVED] Foreground PH_Ottoman cleared from in front of cat")

    # Remove any old phonograph/side table if re-running
    for nm in ("Vintage_SideTable", "Vintage_Phonograph"):
        old = bpy.data.objects.get(nm)
        if old:
            for c in list(old.children_recursive):
                bpy.data.objects.remove(c, do_unlink=True)
            bpy.data.objects.remove(old, do_unlink=True)

    m_walnut = bpy.data.materials.get("Wood_Walnut") or get_mat("Phono_Walnut", (0.18, 0.09, 0.04), 0.0, 0.34)
    m_mahog  = get_mat("Phono_Mahog", (0.22, 0.08, 0.04), 0.0, 0.26)
    m_brass  = get_mat("Phono_Brass", (0.94, 0.74, 0.28), 0.96, 0.16)
    m_brass2 = get_mat("Phono_BrassD",(0.78, 0.57, 0.22), 0.92, 0.24)
    m_vinyl  = get_mat("Phono_Vinyl", (0.04, 0.04, 0.05), 0.15, 0.14)
    m_label  = get_mat("Phono_Label", (0.76, 0.10, 0.12), 0.0, 0.45)

    # 2. Victorian Carved Walnut Round Side Table placed right beside/behind the right edge of ArmChair_01
    #    ArmChair_01 sits at world X in [1.45, 2.65], Y in [-1.94, -0.76] -> place side table at (2.88, -1.55, 0.0)!
    st = bpy.data.objects.new("Vintage_SideTable", None)
    bpy.context.collection.objects.link(st)
    st.location = (2.86, -1.58, 0.0)
    # 3 curved tripod feet + turned pedestal column + beveled round tabletop with brass gallery rim
    add_prim("ST_PedBase", "cyl", (0, 0, 0.05), (0.065, 0.065, 0.05), mat=m_walnut, parent=st, seg=20)
    for k in range(3):
        a = (k / 3) * math.tau + 0.5
        add_prim(f"ST_Foot_{k}", "cyl", (math.cos(a)*0.14, math.sin(a)*0.14, 0.045), (0.022, 0.022, 0.14), rot=(math.sin(a)*1.25, -math.cos(a)*1.25, 0), mat=m_walnut, parent=st, seg=12)
        add_prim(f"ST_Claw_{k}", "sphere", (math.cos(a)*0.24, math.sin(a)*0.24, 0.018), (0.022, 0.022, 0.018), mat=m_brass2, parent=st, seg=12, ring=8)
    add_prim("ST_Column", "cyl", (0, 0, 0.36), (0.036, 0.036, 0.31), mat=m_walnut, parent=st, seg=24)
    for cz, cr in [(0.16, 0.058), (0.38, 0.052), (0.58, 0.062)]:
        add_prim(f"ST_Turn_{cz}", "sphere", (0, 0, cz), (cr, cr, cr*0.65), mat=m_walnut, parent=st, seg=20, ring=12)
    add_prim("ST_Top", "cyl", (0, 0, 0.69), (0.285, 0.285, 0.022), mat=m_walnut, parent=st, seg=36)
    add_prim("ST_TopRim", "torus", (0, 0, 0.706), (0.282, 0.282, 0.035), mat=m_brass2, parent=st, seg=36)

    # 3. Interactive Vintage Brass-Horn Phonograph (Vintage_Phonograph) sitting cleanly on top of side table (z=0.712)!
    ph = bpy.data.objects.new("Vintage_Phonograph", None)
    bpy.context.collection.objects.link(ph)
    ph.location = (2.86, -1.58, 0.712)
    # Aim horn nicely toward the living room & camera!
    ph.rotation_euler = (0.0, 0.0, 0.65)

    # Ornate stepped mahogany cabinet box with brass corner moldings & crank handle
    add_prim("Ph_BaseTrim", "cube", (0, 0, 0.014), (0.31, 0.31, 0.028), mat=m_mahog, parent=ph)
    add_prim("Ph_BoxBody",  "cube", (0, 0, 0.095), (0.27, 0.27, 0.14),  mat=m_mahog, parent=ph)
    add_prim("Ph_TopTrim",  "cube", (0, 0, 0.172), (0.30, 0.30, 0.022), mat=m_mahog, parent=ph)
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_prim(f"Ph_Corner_{sx}_{sy}", "cyl", (sx*0.138, sy*0.138, 0.095), (0.012, 0.012, 0.072), mat=m_brass2, parent=ph, seg=12)
    # Winding crank on right side
    add_prim("Ph_CrankRod", "cyl", (0.165, 0.0, 0.095), (0.006, 0.006, 0.032), rot=(0, 1.5708, 0), mat=m_brass, parent=ph, seg=10)
    add_prim("Ph_CrankArm", "cyl", (0.195, 0.0, 0.068), (0.006, 0.006, 0.032), mat=m_brass, parent=ph, seg=10)
    add_prim("Ph_CrankKnob","cyl", (0.218, 0.0, 0.042), (0.010, 0.010, 0.022), rot=(0, 1.5708, 0), mat=m_walnut, parent=ph, seg=12)

    # Spinning Vinyl Turntable & Record (exact node name Phonograph_Disc for src/main.js!)
    disc = bpy.data.objects.new("Phonograph_Disc", None)
    bpy.context.collection.objects.link(disc)
    disc.parent = ph
    disc.location = (0, 0, 0.186)
    add_prim("Ph_Platter", "cyl", (0, 0, 0.006), (0.125, 0.125, 0.006), mat=m_brass2, parent=disc, seg=32)
    add_prim("Ph_Vinyl",   "cyl", (0, 0, 0.014), (0.120, 0.120, 0.003), mat=m_vinyl,  parent=disc, seg=36)
    add_prim("Ph_Label",   "cyl", (0, 0, 0.016), (0.042, 0.042, 0.002), mat=m_label,  parent=disc, seg=24)
    add_prim("Ph_Spindle", "cyl", (0, 0, 0.024), (0.005, 0.005, 0.010), mat=m_brass,  parent=disc, seg=10)
    # Small gold marker stripe on vinyl so spinning is clearly visible!
    add_prim("Ph_VinylGlint", "cube", (0.075, 0.0, 0.0175), (0.045, 0.006, 0.001), mat=m_brass, parent=disc)

    # Brass tonearm & reproducer head resting on record
    add_prim("Ph_Bracket", "cyl", (0.0, -0.115, 0.245), (0.018, 0.018, 0.065), mat=m_brass2, parent=ph, seg=14)
    add_prim("Ph_Tonearm", "cyl", (0.045, -0.045, 0.215), (0.007, 0.007, 0.088), rot=(1.35, 0, -0.55), mat=m_brass, parent=ph, seg=12)
    add_prim("Ph_NeedleHead", "cyl", (0.078, 0.015, 0.206), (0.022, 0.022, 0.010), rot=(0, 1.57, 0.4), mat=m_brass, parent=ph, seg=18)

    # Iconic Fluted Morning-Glory Brass Horn (12 scalloped petals flaring gracefully forward & upward!)
    bm = bmesh.new()
    # Profile along curving horn axis (s from 0 at elbow to 1 at wide flared bell)
    horn_steps = 18
    n_petals = 12
    n_ring = n_petals * 2
    rings = []
    for i in range(horn_steps + 1):
        f = i / horn_steps
        # Curve gracefully from back bracket (0, -0.115, 0.28) up and forward toward +Y
        cy = -0.115 + f * 0.265
        cz = 0.28 + math.sin(f * math.pi * 0.62) * 0.23 + f * 0.08
        # Exponential flare of classic gramophone bell!
        base_r = 0.018 + (f ** 2.35) * 0.195
        # Direction tangent along curve
        pitch = 0.65 - f * 0.42
        ring = []
        for j in range(n_ring):
            a = (j / n_ring) * math.tau
            scallop = 1.0 + (0.075 * (f ** 1.5)) * (1.0 if j % 2 == 0 else -1.0)
            r = base_r * scallop
            lx = math.cos(a) * r
            ly_loc = -math.sin(a) * r * math.sin(pitch)
            lz_loc =  math.sin(a) * r * math.cos(pitch)
            ring.append(bm.verts.new((lx, cy + ly_loc, cz + lz_loc)))
        rings.append(ring)
    for i in range(horn_steps):
        r0, r1 = rings[i], rings[i + 1]
        for j in range(n_ring):
            jn = (j + 1) % n_ring
            bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
    hmesh = bpy.data.meshes.new("Ph_BrassHorn")
    bm.to_mesh(hmesh)
    bm.free()
    horn = bpy.data.objects.new("Ph_BrassHorn", hmesh)
    bpy.context.collection.objects.link(horn)
    set_mat(horn, m_brass)
    smooth_obj(horn)
    horn.parent = ph

    print("[SCULPTED] Added Victorian walnut Side Table + interactive Brass-Horn Phonograph beside snowman armchair!")


def clear_tree_gift_boxes():
    """Place all GiftBox_0..5 and GiftDecor_0..3 outside the Christmas tree's 1.22m ribbon skirt
    (tree center in Blender = (-1.78, -1.78)) so opening lids & pop-up toys NEVER clip the tree!"""
    tree_x, tree_y = -1.78, -1.78
    # Arrange 6 interactive gift boxes in a clean foreground crescent at radius >= 1.48m from tree center!
    # Also keep GiftBox_0..5 comfortably clear of the cream hearth rug (center ~(0.35,-1.55), r~0.68).
    placements = {
        "GiftBox_0":   (-2.82, -0.58,  0.22),  # dist = 1.59m
        "GiftBox_1":   (-2.22, -0.32,  0.10),  # dist = 1.52m
        "GiftBox_2":   (-1.54, -0.26, -0.08),  # dist = 1.54m
        "GiftBox_3":   (-0.92, -0.52, -0.24),  # dist = 1.53m
        "GiftBox_4":   (-3.26, -0.82,  0.34),  # dist = 1.76m
        "GiftBox_5":   (-2.68, -0.10,  0.14),  # dist = 1.90m
        "GiftDecor_0": (-3.32, -1.35,  0.42),  # dist = 1.60m
        "GiftDecor_1": (-0.68, -1.02, -0.35),  # dist = 1.34m (static decor, no opening lid)
        "GiftDecor_2": (-3.45, -0.35,  0.28),  # dist = 2.20m
        "GiftDecor_3": (-3.15, -1.75,  0.50),  # dist = 1.37m
    }
    for name, (gx, gy, rz) in placements.items():
        o = bpy.data.objects.get(name)
        if o:
            o.location = (gx, gy, 0.0)
            o.rotation_euler = (0.0, 0.0, rz)
            d = math.hypot(gx - tree_x, gy - tree_y)
            print(f"[GIFT CLEAR] {name} -> ({gx:.2f}, {gy:.2f}), dist_from_tree={d:.2f}m")


def main():
    bpy.ops.wm.open_mainfile(filepath=BLEND_PATH)
    rebuild_museum_carousel()
    rearrange_coffee_table()
    rebuild_teddy_bears()
    rebuild_floor_lamp()
    build_sidetable_and_phonograph()
    clear_tree_gift_boxes()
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
