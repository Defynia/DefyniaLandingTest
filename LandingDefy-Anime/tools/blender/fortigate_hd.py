import bpy
import bmesh
import math
import os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else bpy.path.abspath('//')
MM = 0.001
W, D, H = 432 * MM, 380 * MM, 44.45 * MM
FRONT = -D / 2
BEZEL = 3.5 * MM
FACE = FRONT - BEZEL


def px(v):
    return (v - 695) * 0.3224 * MM


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.lights, bpy.data.cameras, bpy.data.images, bpy.data.worlds):
        for d in list(block):
            if d.users == 0:
                block.remove(d)


def coll(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c


def node_mat(name, color, rough, metal=0.0, coat=0.0, emit=None, strength=0.0, bump=0.0, scale=900.0, aniso=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Specular IOR Level'].default_value = spec
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Anisotropic'].default_value = aniso
    if emit:
        p.inputs['Emission Color'].default_value = (*emit, 1)
        p.inputs['Emission Strength'].default_value = strength
    tc = nt.nodes.new('ShaderNodeTexCoord')
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 6
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeMapRange')
    ramp.inputs['To Min'].default_value = rough * 0.85
    ramp.inputs['To Max'].default_value = min(1, rough * 1.15)
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Value'])
    nt.links.new(ramp.outputs['Result'], p.inputs['Roughness'])
    if bump:
        b = nt.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = bump
        b.inputs['Distance'].default_value = 0.0002
        nt.links.new(noise.outputs['Fac'], b.inputs['Height'])
        nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


def mats():
    return {
        'lid': node_mat('lid_paint', (0.62, 0.63, 0.64), 0.38, coat=0.15, bump=0.06, scale=1400),
        'bezel': node_mat('bezel_plastic', (0.72, 0.725, 0.73), 0.48, bump=0.04, scale=2200),
        'ull': node_mat('ull_plate', (0.42, 0.43, 0.44), 0.5, bump=0.04, scale=2200),
        'metal': node_mat('port_nickel', (0.7, 0.7, 0.68), 0.35, metal=1.0, bump=0.02, aniso=0.3),
        'black': node_mat('black_plastic', (0.015, 0.015, 0.016), 0.55),
        'gold': node_mat('gold_contacts', (1.0, 0.76, 0.35), 0.22, metal=1.0),
        'blue': node_mat('usb_blue', (0.02, 0.18, 0.75), 0.4),
        'ink': node_mat('ink_dark', (0.02, 0.02, 0.022), 0.9),
        'logo': node_mat('logo_black', (0.01, 0.01, 0.011), 0.85, spec=0.15),
        'red': node_mat('logo_red', (0.75, 0.04, 0.05), 0.75, spec=0.15),
        'green': node_mat('bars_green', (0.38, 0.62, 0.08), 0.4),
        'led': node_mat('led_green', (0.1, 0.8, 0.2), 0.3, emit=(0.15, 1.0, 0.3), strength=6.0),
        'led_off': node_mat('led_off', (0.35, 0.36, 0.35), 0.3),
        'floor': node_mat('backdrop', (0.92, 0.92, 0.93), 0.6),
        'pcb': node_mat('pcb_green', (0.02, 0.16, 0.06), 0.35, coat=0.6, bump=0.02, scale=600),
        'sink': node_mat('sink_anodized', (0.012, 0.012, 0.014), 0.42, metal=0.5),
        'ihs': node_mat('ihs_nickel', (0.75, 0.75, 0.73), 0.25, metal=1.0, aniso=0.4),
        'chip': node_mat('chip_epoxy', (0.02, 0.02, 0.022), 0.5),
        'alu': node_mat('cap_alu', (0.72, 0.72, 0.74), 0.3, metal=1.0),
        'psu': node_mat('psu_sheet', (0.5, 0.51, 0.52), 0.4, metal=1.0, bump=0.03, scale=1800),
        'silk': node_mat('silk_white', (0.85, 0.85, 0.82), 0.6),
    }


def box(name, size, loc, mat, col, bevel=0.0, segments=2):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    me.materials.append(mat)
    col.objects.link(o)
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL')
        m.width = bevel
        m.segments = segments
        m.limit_method = 'ANGLE'
        m.harden_normals = True
        o.modifiers.new('wn', 'WEIGHTED_NORMAL').keep_sharp = True
    return o


def text(name, body, size, loc, mat, col, rot=(math.pi / 2, 0, 0), align='CENTER', bold=False, extrude=0.00004):
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    cu.size = size
    cu.align_x = align
    cu.align_y = 'CENTER'
    cu.extrude = extrude
    cu.materials.append(mat)
    if bold:
        cu.offset = size * 0.012
    o = bpy.data.objects.new(name, cu)
    o.location = loc
    o.rotation_euler = rot
    col.objects.link(o)
    return o


def frame(prefix, w, h, depth, t, mat, col, y0=0.0):
    parts = [
        ((w, depth, t), (0, y0 + depth / 2, h / 2 - t / 2)),
        ((w, depth, t), (0, y0 + depth / 2, -h / 2 + t / 2)),
        ((t, depth, h), (-w / 2 + t / 2, y0 + depth / 2, 0)),
        ((t, depth, h), (w / 2 - t / 2, y0 + depth / 2, 0)),
    ]
    return [box(f'{prefix}_{i}', s, l, mat, col, bevel=0.00015) for i, (s, l) in enumerate(parts)]


def proto_rj45(m, parent):
    c = bpy.data.collections.new('proto_rj45')
    w, h = 13.6 * MM, 11.0 * MM
    frame('rj_shield', w, h, 14 * MM, 0.35 * MM, m['metal'], c)
    box('rj_back', (w, 1 * MM, h), (0, 13 * MM, 0), m['black'], c)
    box('rj_floor', (w - 1.2 * MM, 13 * MM, 3.2 * MM), (0, 7 * MM, -h / 2 + 1.9 * MM), m['black'], c)
    box('rj_key', (6.4 * MM, 13 * MM, 2.2 * MM), (0, 7 * MM, -h / 2 + 4.3 * MM), m['black'], c)
    box('rj_ceiling', (w - 1.2 * MM, 13 * MM, 2.6 * MM), (0, 7 * MM, h / 2 - 1.6 * MM), m['black'], c)
    for i in range(8):
        x = (i - 3.5) * 1.02 * MM
        box(f'rj_pin_{i}', (0.42 * MM, 7 * MM, 0.3 * MM), (x, 7.5 * MM, h / 2 - 3.05 * MM), m['gold'], c)
    for s in (-1, 1):
        box(f'rj_tab_{s}', (2.2 * MM, 0.6 * MM, 1.2 * MM), (s * 4.6 * MM, -0.15 * MM, -h / 2 + 0.2 * MM), m['metal'], c)
    return c


def proto_sfp(m, parent):
    c = bpy.data.collections.new('proto_sfp')
    w, h = 13.8 * MM, 9.6 * MM
    frame('sfp_cage', w, h, 16 * MM, 0.3 * MM, m['metal'], c)
    box('sfp_back', (w, 1 * MM, h), (0, 15 * MM, 0), m['black'], c)
    box('sfp_conn', (9 * MM, 4 * MM, 2.4 * MM), (0, 13 * MM, 0), m['black'], c)
    box('sfp_edge', (8.2 * MM, 0.6 * MM, 0.4 * MM), (0, 11 * MM, 0), m['gold'], c)
    for i, x in enumerate((-4.5, -1.5, 1.5, 4.5)):
        for z, s in ((h / 2, 1), (-h / 2, -1)):
            o = box(f'sfp_spring_{i}_{s}', (2 * MM, 2.6 * MM, 0.25 * MM), (x * MM, 1.2 * MM, z + s * 0.25 * MM), m['metal'], c)
            o.rotation_euler = (s * math.radians(14), 0, 0)
    return c


def proto_usb(m, parent):
    c = bpy.data.collections.new('proto_usb')
    w, h = 13.2 * MM, 5.8 * MM
    frame('usb_shell', w, h, 12 * MM, 0.3 * MM, m['metal'], c)
    box('usb_back', (w, 1 * MM, h), (0, 11 * MM, 0), m['black'], c)
    box('usb_tongue', (11 * MM, 9 * MM, 1.9 * MM), (0, 6.5 * MM, 0.8 * MM), m['blue'], c)
    for i in range(4):
        box(f'usb_pin_{i}', (1 * MM, 4 * MM, 0.2 * MM), ((i - 1.5) * 2.5 * MM, 4 * MM, -0.25 * MM), m['gold'], c)
    return c


def place(proto, name, x, z, col):
    e = bpy.data.objects.new(name, None)
    e.instance_type = 'COLLECTION'
    e.instance_collection = proto
    e.location = (x, FACE, z)
    col.objects.link(e)
    return e


def cutter_mesh(holes, col):
    me = bpy.data.meshes.new('cutters')
    bm = bmesh.new()
    for x, z, w, h in holes:
        r = bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(w, 30 * MM, h), verts=r['verts'])
        bmesh.ops.translate(bm, vec=(x, FACE + 12 * MM, z), verts=r['verts'])
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('cutters', me)
    col.objects.link(o)
    o.hide_render = True
    o.hide_viewport = True
    return o


def build():
    clear()
    m = mats()
    root = coll('FortiGate_400F')
    protos = None
    body = coll('chassis', root)
    front = coll('front', root)
    rj, sfp, usb = proto_rj45(m, protos), proto_sfp(m, protos), proto_usb(m, protos)

    top, bot = 30.0 * MM, 14.6 * MM
    holes = []
    ports = []

    def add(proto, kind, x, z, name):
        w, h = {'rj': (13.6, 11.0), 'sfp': (13.8, 9.6), 'usb': (13.2, 5.8)}[kind]
        holes.append((x, z, (w + 0.2) * MM, (h + 0.2) * MM))
        ports.append((proto, name, x, z))

    add(rj, 'rj', px(237), top, 'console')
    add(usb, 'usb', px(237), bot + 1.5 * MM, 'usb')
    add(rj, 'rj', px(300), top, 'ha')
    add(rj, 'rj', px(300), bot, 'mgmt')
    for block, start in ((0, 398), (1, 602)):
        for i in range(4):
            x = px(start + i * 44.6)
            n = block * 8 + i * 2 + 1
            add(rj, 'rj', x, top, f'ge{n}')
            add(rj, 'rj', x, bot, f'ge{n + 1}')
    for i, cx in enumerate((852, 898, 961, 1007)):
        add(sfp, 'sfp', px(cx), top, f'x{i * 2 + 1}')
        add(sfp, 'sfp', px(cx), bot, f'x{i * 2 + 2}')
    for i in range(4):
        x = px(1070 + i * 44.3)
        add(sfp, 'sfp', x, top, f'sfp{17 + i * 2}')
        add(sfp, 'sfp', x, bot, f'sfp{18 + i * 2}')

    for cx, cols in ((351, 1), (787, 2), (1262, 3)):
        for c in range(cols):
            for r in range(6):
                holes.append((px(cx) + (c - (cols - 1) / 2) * 6 * MM, 9 * MM + r * 5.2 * MM, 4.2 * MM, 1.4 * MM))

    cut = cutter_mesh(holes, body)

    chassis = box('tray_front', (W, 1 * MM, H - 2 * MM), (0, FRONT + 0.5 * MM, H / 2), m['lid'], body)
    box('tray_floor', (W, D, 1 * MM), (0, 0, 1.5 * MM), m['lid'], body, bevel=1.2 * MM, segments=3)
    for sx in (-1, 1):
        box(f'tray_side_{sx}', (1 * MM, D, H - 2 * MM), (sx * (W / 2 - 0.5 * MM), 0, H / 2), m['lid'], body, bevel=0.4 * MM)
    box('tray_back', (W, 1 * MM, H - 2 * MM), (0, D / 2 - 0.5 * MM, H / 2), m['lid'], body)
    rig = bpy.data.objects.new('cover_rig', None)
    body.objects.link(rig)
    cover = box('cover', (W, D, 1 * MM), (0, 0, H - 0.5 * MM), m['lid'], body, bevel=1.2 * MM, segments=3)
    cover.parent = rig
    bezel = box('front_bezel', (W - 1 * MM, BEZEL, H - 3 * MM), (0, FRONT - BEZEL / 2, H / 2), m['bezel'], front, bevel=0.8 * MM, segments=3)
    for o in (bezel, chassis):
        b = o.modifiers.new('ports', 'BOOLEAN')
        b.object = cut
        b.solver = 'EXACT'
        o.modifiers.move(len(o.modifiers) - 1, 0)
    ull = box('ull_plate', (px(1037) - px(930), 0.4 * MM, H - 5 * MM), ((px(930) + px(1037)) / 2, FACE - 0.2 * MM, H / 2), m['ull'], front)
    ub = ull.modifiers.new('ports', 'BOOLEAN')
    ub.object = cut
    ub.solver = 'MANIFOLD'

    for proto, name, x, z in ports:
        place(proto, f'port_{name}', x, z, front)

    for i in range(3):
        box(f'bar_{i}', (1.1 * MM, 0.3 * MM, 8.5 * MM), (px(48) + i * 2.4 * MM, FACE - 0.1 * MM, 31.5 * MM), m['green'], front, bevel=0.2 * MM)
    text('brand', 'FORTINET', 4.4 * MM, (px(85), FACE - 0.05 * MM, 33 * MM), m['logo'], front, align='LEFT', bold=True)
    text('model', 'FortiGate 400F', 3.0 * MM, (px(85), FACE - 0.05 * MM, 26.5 * MM), m['ink'], front, align='LEFT')
    for i, label in enumerate(('STATUS', 'ALARM', 'HA', 'POWER')):
        z = 19 * MM - i * 3.6 * MM
        box(f'led_{label}', (1.8 * MM, 0.6 * MM, 1.2 * MM), (px(158), FACE - 0.1 * MM, z), m['led'] if label in ('STATUS', 'POWER') else m['led_off'], front, bevel=0.2 * MM)
        text(f'led_label_{label}', label, 1.6 * MM, (px(166), FACE - 0.05 * MM, z), m['ink'], front, align='LEFT')
    box('reset', (1.4 * MM, 0.5 * MM, 1.4 * MM), (px(136), FACE + 0.1 * MM, 11 * MM), m['black'], front)
    labels = [('CONSOLE', px(237), 37.6 * MM), ('USB', px(237), 6.6 * MM), ('HA', px(300), 37.6 * MM), ('MGMT', px(300), 6.6 * MM)]
    for block, start in ((0, 398), (1, 602)):
        for i in range(4):
            n = block * 8 + i * 2 + 1
            labels += [(str(n), px(start + i * 44.6), 37.6 * MM), (str(n + 1), px(start + i * 44.6), 6.6 * MM)]
    labels += [('X1', px(852), 37.6 * MM), ('X3', px(898), 37.6 * MM), ('X2', px(852), 6.6 * MM), ('X4', px(898), 6.6 * MM)]
    labels += [('X5  ULL  X7', px(984), 37.6 * MM), ('X6  ULL  X8', px(984), 6.6 * MM)]
    for i in range(4):
        labels += [(str(17 + i * 2), px(1070 + i * 44.3), 37.6 * MM), (str(18 + i * 2), px(1070 + i * 44.3), 6.6 * MM)]
    for i, (s, x, z) in enumerate(labels):
        text(f'label_{i}', s, 1.7 * MM, (x, FACE - 0.05 * MM, z), m['ink'], front)

    lid = coll('lid_logo', root)
    lx, ly, lz = 0.0, FRONT + 70 * MM, H + 0.25 * MM
    left = text('lid_F', 'F', 22 * MM, (lx - 120 * MM, ly, lz), m['logo'], lid, rot=(0, 0, 0), align='LEFT', bold=True)
    for i in range(2):
        box(f'lid_red_{i}', (19 * MM, 7 * MM, 0.1 * MM), (lx - 92 * MM, ly + (i - 0.5) * 9.5 * MM, lz), m['red'], lid, bevel=0.6 * MM)
    text('lid_rest', 'RTINET', 22 * MM, (lx - 78 * MM, ly, lz), m['logo'], lid, rot=(0, 0, 0), align='LEFT', bold=True)
    for o in lid.objects:
        o.parent = rig
    interior(m, coll('interior', root), ports)

    ears = coll('rack_ears', root)
    ew, t = (482.6 * MM - W) / 2, 2 * MM
    for s in (-1, 1):
        plate = box(f'ear_plate_{s}', (ew, t, H - 0.6 * MM), (s * (W / 2 + ew / 2), FRONT - t / 2, H / 2), m['lid'], ears, bevel=0.5 * MM)
        box(f'ear_side_{s}', (t, 38 * MM, H - 8 * MM), (s * (W / 2 + t / 2), FRONT + 19 * MM, H / 2), m['lid'], ears, bevel=0.5 * MM)
        sm = bpy.data.meshes.new(f'ear_slots_{s}')
        bm = bmesh.new()
        for z in (6.35 * MM, 38.1 * MM):
            r = bmesh.ops.create_cube(bm, size=1.0)
            bmesh.ops.scale(bm, vec=(10 * MM, 10 * MM, 6.5 * MM), verts=r['verts'])
            bmesh.ops.translate(bm, vec=(s * (W / 2 + ew * 0.55), FRONT, z), verts=r['verts'])
        bm.to_mesh(sm)
        bm.free()
        slots = bpy.data.objects.new(f'ear_slots_{s}', sm)
        ears.objects.link(slots)
        slots.hide_render = slots.hide_viewport = True
        b = plate.modifiers.new('slots', 'BOOLEAN')
        b.object = slots
        b.solver = 'EXACT'
        plate.modifiers.move(len(plate.modifiers) - 1, 0)
    return root


def heatsink(name, cx, cy, size, fins_h, m, col):
    z0 = 8 * MM
    box(f'{name}_pkg', (size * 0.75, size * 0.75, 1.2 * MM), (cx, cy, z0 + 0.6 * MM), m['pcb'], col)
    glow = node_mat(f'{name}_glow', (0.75, 0.75, 0.73), 0.25, metal=1.0, emit=(0.70, 0.022, 0.012), strength=0.0)
    box(f'{name}_chip', (size * 0.55, size * 0.55, 1.6 * MM), (cx, cy, z0 + 2.0 * MM), glow, col, bevel=0.6 * MM)
    ring = node_mat(f'{name}_ring', (0.70, 0.022, 0.012), 0.4, emit=(0.70, 0.022, 0.012), strength=0.0)
    ring.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.0
    frame(f'{name}_ring', size * 0.8, size * 0.8, 0.3 * MM, 0.8 * MM, ring, col, y0=0)
    for o in col.objects:
        if o.name.startswith(f'{name}_ring_'):
            o.rotation_euler = (math.pi / 2, 0, 0)
            o.location = (cx + o.location.x, cy - o.location.z, z0 + 1.35 * MM)
    text(f'{name}_mark', name.upper(), size * 0.12, (cx, cy, z0 + 2.81 * MM), m['ink'], col, rot=(0, 0, 0))
    sink = coll(f'{name}_sink', col)
    rig = bpy.data.objects.new(f'{name}_sink_rig', None)
    sink.objects.link(rig)
    base_z = z0 + 3.2 * MM
    parts = [box(f'{name}_sink_base', (size, size, 3 * MM), (cx, cy, base_z + 1.5 * MM), m['sink'], sink, bevel=0.5 * MM)]
    n = int(size / (2.6 * MM))
    for i in range(n):
        x = cx - size / 2 + (i + 0.5) * size / n
        parts.append(box(f'{name}_fin_{i}', (0.9 * MM, size, fins_h), (x, cy, base_z + 3 * MM + fins_h / 2), m['sink'], sink, bevel=0.3 * MM))
    for o in parts:
        o.parent = rig
    return sink


def highlight(name, t, frame=None):
    nickel, red = (0.75, 0.75, 0.73), (0.45, 0.015, 0.01)
    p = bpy.data.materials[f'{name}_glow'].node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*[a + (b - a) * t for a, b in zip(nickel, red)], 1)
    p.inputs['Metallic'].default_value = 1.0 - 0.7 * t
    r = bpy.data.materials[f'{name}_ring'].node_tree.nodes['Principled BSDF']
    socks = [p.inputs['Base Color'], p.inputs['Metallic'], p.inputs['Emission Strength'], r.inputs['Emission Strength'], r.inputs['Alpha']]
    p.inputs['Emission Strength'].default_value = r.inputs['Emission Strength'].default_value = 2.0 * t
    r.inputs['Alpha'].default_value = t
    if frame is not None:
        for sk in socks:
            sk.keyframe_insert('default_value', frame=frame)


def fan(name, cx, cy, m, col):
    s, d = 40 * MM, 28 * MM
    z = 2 * MM + s / 2
    for o in frame(f'{name}_frame', s, s, d, 2.5 * MM, m['chip'], col, y0=cy - d / 2):
        o.location.x += cx
        o.location.z += z
    bpy.ops.mesh.primitive_cylinder_add(radius=11 * MM, depth=d * 0.8, location=(cx, cy, z), rotation=(math.pi / 2, 0, 0))
    hub = bpy.context.active_object
    hub.name = f'{name}_hub'
    hub.data.materials.append(m['chip'])
    for c in hub.users_collection:
        c.objects.unlink(hub)
    col.objects.link(hub)
    for k in range(7):
        a = k * 2 * math.pi / 7
        b = box(f'{name}_blade_{k}', (8 * MM, 1 * MM, 14 * MM), (cx + math.cos(a) * 15 * MM, cy, z + math.sin(a) * 15 * MM), m['chip'], col)
        b.rotation_euler = (0.35, -a + math.pi / 2, 0)


def interior(m, col, ports):
    import random
    rnd = random.Random(400)
    y0, y1 = FRONT + 15 * MM, 5 * MM
    box('pcb', (W - 10 * MM, y1 - y0, 1.6 * MM), (0, (y0 + y1) / 2, 7.2 * MM), m['pcb'], col, bevel=0.3 * MM)
    xs = sorted({round(x, 5) for proto, name, x, z in ports if proto.name.startswith('proto_rj45')})
    for i, x in enumerate(xs):
        box(f'magnetics_{i}', (12 * MM, 9 * MM, 6 * MM), (x, FRONT + 21 * MM, 11 * MM), m['chip'], col, bevel=0.4 * MM)
    heatsink('np7', 55 * MM, -95 * MM, 62 * MM, 20 * MM, m, col)
    heatsink('cp9', -45 * MM, -95 * MM, 42 * MM, 18 * MM, m, col)
    heatsink('cpu', -130 * MM, -60 * MM, 38 * MM, 18 * MM, m, col)
    for i in range(2):
        y = -20 * MM - i * 9 * MM
        box(f'dimm_{i}', (68 * MM, 4 * MM, 30 * MM), (-135 * MM, y, 8 * MM + 15 * MM), m['pcb'], col)
        for k in range(4):
            box(f'dimm_{i}_ic_{k}', (10 * MM, 0.8 * MM, 11 * MM), (-160 * MM + k * 16 * MM, y - 2.4 * MM, 26 * MM), m['chip'], col)
    for i in range(36):
        x, y = rnd.uniform(-200, 200) * MM, rnd.uniform(-150, -10) * MM
        if any(abs(x - cx) < r and abs(y - cy) < r for cx, cy, r in ((55 * MM, -95 * MM, 40 * MM), (-45 * MM, -95 * MM, 30 * MM), (-130 * MM, -40 * MM, 45 * MM))):
            continue
        sz = rnd.choice((4, 6, 8, 10)) * MM
        box(f'ic_{i}', (sz, sz, 1.2 * MM), (x, y, 8.6 * MM), m['chip'], col, bevel=0.2 * MM)
    for i in range(16):
        x, y = rnd.uniform(-60, 140) * MM, rnd.uniform(-40, -12) * MM
        bpy.ops.mesh.primitive_cylinder_add(radius=3 * MM, depth=8 * MM, location=(x, y, 12 * MM))
        c = bpy.context.active_object
        c.name = f'cap_{i}'
        c.data.materials.append(m['alu'])
        for uc in c.users_collection:
            uc.objects.unlink(c)
        col.objects.link(c)
    text('silk_model', 'FG-400F  P2xxxx', 3 * MM, (100 * MM, -40 * MM, 8.05 * MM), m['silk'], col, rot=(0, 0, 0))
    for i in range(4):
        fan(f'fan_{i}', (-170 + i * 46) * MM, 30 * MM, m, col)
    for i in range(2):
        x = (95 + i * 58) * MM
        box(f'psu_{i}', (54 * MM, 170 * MM, 39 * MM), (x, D / 2 - 86 * MM, 2 * MM + 19.5 * MM), m['psu'], col, bevel=0.6 * MM)
        box(f'psu_{i}_handle', (40 * MM, 3 * MM, 8 * MM), (x, D / 2 + 1.5 * MM, 30 * MM), m['chip'], col, bevel=0.8 * MM)


if __name__ == '__main__':
    build()
