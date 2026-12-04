import math
import os
import sys
import bmesh
import bpy

HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else bpy.path.abspath('//')
if HERE not in sys.path:
    sys.path.insert(0, HERE)
from fortigate_hd import MM, box, clear, coll, mats, node_mat, proto_rj45, proto_sfp, text
from nutanix_hd import accent, instance

AP = 240 * MM
AP_H = 56 * MM
SW_W, SW_D, SW_H = 442 * MM, 385 * MM, 44 * MM
AP_POS = (-0.30, 0.10, 0.0)
SW_POS = (0.18, 0.0, 0.0)


def rounded_slab(name, size, height, radius, mat, col, bevel=2 * MM, z0=0.0):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    s = size / 2 - radius
    pts = []
    for cx, cy, a0 in ((s, s, 0), (-s, s, 90), (-s, -s, 180), (s, -s, 270)):
        for i in range(9):
            a = math.radians(a0 + i * 90 / 8)
            pts.append((cx + radius * math.cos(a), cy + radius * math.sin(a)))
    bottom = [bm.verts.new((x, y, z0)) for x, y in pts]
    top = [bm.verts.new((x, y, z0 + height)) for x, y in pts]
    bm.faces.new(list(reversed(bottom)))
    bm.faces.new(top)
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((bottom[i], bottom[j], top[j], top[i]))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    me.materials.append(mat)
    col.objects.link(o)
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width = bevel
        b.segments = 4
        b.limit_method = 'ANGLE'
        o.modifiers.new('wn', 'WEIGHTED_NORMAL').keep_sharp = True
    for p in me.polygons:
        p.use_smooth = True
    return o


def petal_mat():
    m = node_mat('ap_white', (0.9, 0.905, 0.91), 0.28, coat=0.5)
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    ang = nt.nodes.new('ShaderNodeMath')
    ang.operation = 'ARCTAN2'
    nt.links.new(sep.outputs['Y'], ang.inputs[0])
    nt.links.new(sep.outputs['X'], ang.inputs[1])
    flat = nt.nodes.new('ShaderNodeCombineXYZ')
    nt.links.new(sep.outputs['X'], flat.inputs['X'])
    nt.links.new(sep.outputs['Y'], flat.inputs['Y'])
    r = nt.nodes.new('ShaderNodeVectorMath')
    r.operation = 'LENGTH'
    nt.links.new(flat.outputs[0], r.inputs[0])
    tw = nt.nodes.new('ShaderNodeMath')
    tw.operation = 'MULTIPLY_ADD'
    tw.inputs[1].default_value = 22.0
    nt.links.new(r.outputs['Value'], tw.inputs[0])
    nt.links.new(ang.outputs[0], tw.inputs[2])
    k = nt.nodes.new('ShaderNodeMath')
    k.operation = 'MULTIPLY'
    k.inputs[1].default_value = 28 / (2 * math.pi)
    nt.links.new(tw.outputs[0], k.inputs[0])
    fr = nt.nodes.new('ShaderNodeMath')
    fr.operation = 'FRACT'
    nt.links.new(k.outputs[0], fr.inputs[0])
    mask = nt.nodes.new('ShaderNodeMapRange')
    mask.inputs['From Min'].default_value = 0.06
    mask.inputs['From Max'].default_value = 0.095
    nt.links.new(r.outputs['Value'], mask.inputs['Value'])
    h = nt.nodes.new('ShaderNodeMath')
    h.operation = 'MULTIPLY'
    nt.links.new(fr.outputs[0], h.inputs[0])
    nt.links.new(mask.outputs['Result'], h.inputs[1])
    b = nt.nodes.new('ShaderNodeBump')
    b.inputs['Strength'].default_value = 0.45
    b.inputs['Distance'].default_value = 0.0012
    nt.links.new(h.outputs[0], b.inputs['Height'])
    nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


def access_point(m, root):
    col = coll('ap', root)
    rig = bpy.data.objects.new('ap_rig', None)
    rig.location = AP_POS
    col.objects.link(rig)
    parts = [rounded_slab('ap_base', AP - 4 * MM, 14 * MM, 40 * MM, m['ap_black'], col, bevel=2 * MM)]
    for i in range(48):
        a = i * 2 * math.pi / 48
        f = box(f'ap_fin_{i}', (1.4 * MM, 14 * MM, 10 * MM), (math.cos(a) * 104 * MM, math.sin(a) * 104 * MM, 7 * MM), m['ap_black'], col)
        f.rotation_euler = (0, 0, a + math.pi / 2 + 0.5)
        parts.append(f)
    parts.append(box('ap_port', (3 * MM, 14 * MM, 11 * MM), (AP / 2 - 6 * MM, -30 * MM, 8 * MM), m['black'], col, bevel=0.6 * MM))
    shell = coll('ap_shell', col)
    srig = bpy.data.objects.new('ap_shell_rig', None)
    shell.objects.link(srig)
    srig.parent = rig
    top = rounded_slab('ap_cover', AP, AP_H - 14 * MM, 48 * MM, m['ap_white'], shell, bevel=16 * MM, z0=14 * MM)
    top.modifiers['bevel'].segments = 8
    top.parent = srig
    for name, body, size, x, y, bold in (('ap_logo_hpe', 'HPE', 13 * MM, -44 * MM, 2 * MM, True), ('ap_logo_aruba', 'aruba', 11 * MM, -10 * MM, 3 * MM, False), ('ap_logo_net', 'networking', 6 * MM, -10 * MM, -7 * MM, False)):
        t = text(name, body, size, (x, y, AP_H + 0.3 * MM), m['ap_logo'], shell, rot=(0, 0, 0), align='LEFT', bold=bold)
        t.parent = srig
    for i in range(4):
        led = box(f'ap_led_{i}', (2.4 * MM, 0.8 * MM, 1.2 * MM), (-22 * MM + i * 14 * MM, -AP / 2 + 1.2 * MM, 17 * MM), m['ap_led'], shell, bevel=0.3 * MM)
        led.parent = srig
    inner = coll('ap_inner', col)
    parts.append(rounded_slab('ap_pcb', AP - 30 * MM, 1.6 * MM, 22 * MM, m['pcb'], inner, bevel=0, z0=16 * MM))
    parts.append(box('ap_sink', (86 * MM, 72 * MM, 6 * MM), (-20 * MM, 0, 20.6 * MM), m['ap_alu'], inner, bevel=1.2 * MM))
    parts.append(box('ap_pad', (40 * MM, 34 * MM, 0.8 * MM), (-20 * MM, 0, 24 * MM), m['pad'], inner, bevel=0.4 * MM))
    for k, (x, y) in enumerate(((52 * MM, 36 * MM), (52 * MM, -30 * MM))):
        parts.append(box(f'ap_radio_{k}', (50 * MM, 48 * MM, 3.4 * MM), (x, y, 19.4 * MM), m['metal'], inner, bevel=0.4 * MM))
    for k in range(3):
        a = math.radians(90 + k * 120)
        parts.append(box(f'ap_antenna_{k}', (30 * MM, 20 * MM, 1.2 * MM), (math.cos(a) * 80 * MM, math.sin(a) * 80 * MM, 18.6 * MM), m['ant'], inner, bevel=0.3 * MM))
    for o in parts:
        o.parent = rig
    return rig


PORT0 = None


def switch(m, root):
    global PORT0
    col = coll('switch', root)
    rig = bpy.data.objects.new('sw_rig', None)
    rig.location = SW_POS
    col.objects.link(rig)
    front = -SW_D / 2
    depth = 18 * MM
    body = box('sw_body', (SW_W, SW_D - depth, SW_H - 1 * MM), (0, depth / 2, SW_H / 2), m['sw_gray'], col, bevel=1 * MM, segments=3)
    for sx in (-1, 1):
        box(f'sw_cheek_{sx}', (1.2 * MM, depth, SW_H - 1 * MM), (sx * (SW_W / 2 - 0.6 * MM), front + depth / 2, SW_H / 2), m['sw_gray'], col).parent = rig
    box('sw_lid_front', (SW_W, depth, 1.2 * MM), (0, front + depth / 2, SW_H - 0.6 * MM), m['sw_gray'], col).parent = rig
    face = box('sw_face', (SW_W - 2 * MM, 2 * MM, SW_H - 2 * MM), (0, front - 1 * MM, SW_H / 2), m['sw_face'], col, bevel=0)
    parts = [body, face]
    rj, sfp = proto_rj45(m, None), proto_sfp(m, None)
    holes = []
    x0, pitch = -SW_W / 2 + 21 * MM, 14 * MM
    for i in range(24):
        x = x0 + i * pitch + (i // 6) * 8 * MM
        for r, z in enumerate((30 * MM, 15.4 * MM)):
            holes.append((x, z, 12.4 * MM, 10.6 * MM))
            parts.append(instance(rj, f'sw_rj_{i}_{r}', (x, front - 2 * MM, z), col))
            parts.append(box(f'sw_poe_{i}_{r}', (2 * MM, 0.5 * MM, 1.2 * MM), (x + 4.5 * MM, front - 2.3 * MM, z + (7.2 if r == 0 else -7.2) * MM), m['sw_led'], col))
    PORT0 = (SW_POS[0] + x0, SW_POS[1] + front - 2 * MM, 30 * MM)
    parts.append(box('port0_led', (2 * MM, 0.5 * MM, 1.2 * MM), (x0 - 4.5 * MM, front - 2.3 * MM, 37.2 * MM), m['port_led'], col))
    for i in range(4):
        x, z = 168 * MM + (i % 2) * 16 * MM, (30 if i < 2 else 15.4) * MM
        holes.append((x, z, 14 * MM, 9.8 * MM))
        parts.append(instance(sfp, f'sw_sfp_{i}', (x, front - 2 * MM, z), col))
    me = bpy.data.meshes.new('sw_cutters')
    bm = bmesh.new()
    for x, z, w, h in holes:
        r = bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(w, 10 * MM, h), verts=r['verts'])
        bmesh.ops.translate(bm, vec=(x, front - 1 * MM, z), verts=r['verts'])
    bm.to_mesh(me)
    bm.free()
    cut = bpy.data.objects.new('sw_cutters', me)
    col.objects.link(cut)
    cut.hide_render = cut.hide_viewport = True
    cut.parent = rig
    b = face.modifiers.new('ports', 'BOOLEAN')
    b.object = cut
    b.solver = 'EXACT'
    for poly in face.data.polygons:
        poly.use_smooth = False
    parts.append(box('sw_console', (7 * MM, 1 * MM, 3 * MM), (207 * MM, front - 2.4 * MM, 33 * MM), m['metal'], col, bevel=0.6 * MM))
    parts.append(box('sw_mgmt', (12 * MM, 1 * MM, 9 * MM), (207 * MM, front - 2.4 * MM, 20 * MM), m['metal'], col, bevel=0.4 * MM))
    parts.append(box('sw_tab', (12 * MM, 4 * MM, 4 * MM), (207 * MM, front - 3 * MM, 4 * MM), m['orange'], col, bevel=0.8 * MM))
    parts.append(text('sw_model', '6300M', 3 * MM, (200 * MM, front - 2.2 * MM, 40 * MM), m['silk'], col, align='LEFT'))
    parts.append(text('sw_logo', 'aruba', 26 * MM, (0, front + 70 * MM, SW_H + 0.15 * MM), m['orange'], col, rot=(0, 0, 0), bold=True))
    for o in parts:
        o.parent = rig
    return rig


def plug(m, col):
    rig = bpy.data.objects.new('plug_rig', None)
    col.objects.link(rig)
    parts = [
        box('plug_body', (11.6 * MM, 21 * MM, 8 * MM), (0, -10.5 * MM, 0), m['clear'], col, bevel=0.8 * MM),
        box('plug_contacts', (8 * MM, 4 * MM, 0.6 * MM), (0, -2.5 * MM, -3.6 * MM), m['gold'], col),
        box('plug_latch', (6 * MM, 14 * MM, 1.4 * MM), (0, -11 * MM, 4.4 * MM), m['clear'], col, bevel=0.4 * MM),
        box('plug_boot', (10 * MM, 12 * MM, 7.4 * MM), (0, -27 * MM, 0), m['cable'], col, bevel=2.4 * MM),
    ]
    for o in parts:
        o.parent = rig
    return rig


def cable(m, root):
    col = coll('cable', root)
    cu = bpy.data.curves.new('cable', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = 2.6 * MM
    cu.bevel_resolution = 4
    cu.resolution_u = 32
    cu.use_path = True
    sp = cu.splines.new('BEZIER')
    pts = [(-0.188, 0.07, 0.008), (-0.10, 0.03, 0.0026), (-0.11, -0.27, 0.0026), (PORT0[0], -0.333, PORT0[2])]
    sp.bezier_points.add(len(pts) - 1)
    for pt, co in zip(sp.bezier_points, pts):
        pt.co = co
        pt.handle_left_type = pt.handle_right_type = 'AUTO'
    for pt in sp.bezier_points[1:-1]:
        hl, hr = pt.handle_left.copy(), pt.handle_right.copy()
        pt.handle_left_type = pt.handle_right_type = 'ALIGNED'
        pt.handle_left = (hl.x, hl.y, pt.co.z)
        pt.handle_right = (hr.x, hr.y, pt.co.z)
    a, e = sp.bezier_points[0], sp.bezier_points[-1]
    a.handle_left_type = a.handle_right_type = e.handle_left_type = e.handle_right_type = 'FREE'
    a.handle_left, a.handle_right = (pts[0][0] - 0.01, 0.07, 0.008), (pts[0][0] + 0.045, 0.07, 0.008)
    cu.materials.append(m['cable'])
    o = bpy.data.objects.new('cable', cu)
    col.objects.link(o)
    plug(m, col)
    boot = box('ap_boot', (14 * MM, 9 * MM, 8 * MM), (-0.176, 0.07, 0.008), m['cable'], col, bevel=2.5 * MM, segments=3)
    boot.rotation_euler = (0, 0, 1.5708)
    pulses = []
    for i in range(5):
        pl = box(f'pulse_{i}', (5.8 * MM, 16 * MM, 5.8 * MM), (0, 0, 0), m['pulse'], col, bevel=2.8 * MM, segments=4)
        c = pl.constraints.new('FOLLOW_PATH')
        c.target = o
        c.use_fixed_location = True
        c.use_curve_follow = True
        c.forward_axis = 'FORWARD_Y'
        pulses.append(pl)
    return o


def set_plug(frame, loc):
    rig = bpy.data.objects['plug_rig']
    rig.location = loc
    rig.keyframe_insert('location', frame=frame)
    e = bpy.data.objects['cable'].data.splines[0].bezier_points[-1]
    x, y, z = loc
    e.co = (x, y - 0.033, z)
    e.handle_left = (x, y - 0.09, max(z - 0.01, 0.003))
    e.handle_right = (x, y - 0.02, z)
    for prop in ('co', 'handle_left', 'handle_right'):
        e.keyframe_insert(prop, frame=frame)


REST = None


def build():
    clear()
    m = mats()
    m.update({
        'ap_white': petal_mat(),
        'ap_black': node_mat('ap_black', (0.02, 0.02, 0.022), 0.5, bump=0.03, scale=1800),
        'ap_alu': node_mat('ap_alu', (0.7, 0.71, 0.72), 0.3, metal=1.0, bump=0.04, scale=2400, aniso=0.3),
        'ap_logo': node_mat('ap_logo', (0.015, 0.015, 0.017), 0.6, spec=0.2),
        'ap_led': accent('ap_led', (0.02, 0.5, 0.08)),
        'pad': node_mat('thermal_pad', (0.2, 0.45, 0.85), 0.7),
        'ant': node_mat('antenna_pcb', (0.25, 0.42, 0.08), 0.45, coat=0.4),
        'sw_gray': node_mat('sw_gray', (0.03, 0.031, 0.034), 0.42, metal=0.4, bump=0.03, scale=2200),
        'sw_face': node_mat('sw_face', (0.018, 0.018, 0.02), 0.5),
        'sw_led': accent('sw_led', (0.02, 0.5, 0.08)),
        'port_led': accent('port_led', (0.02, 0.5, 0.08)),
        'orange': node_mat('aruba_orange', (0.95, 0.28, 0.02), 0.45, spec=0.3),
        'cable': node_mat('cable', (0.05, 0.052, 0.058), 0.5, bump=0.02, scale=3000),
        'clear': node_mat('plug_clear', (0.9, 0.92, 0.95), 0.12),
        'pulse': accent('pulse_glow'),
    })
    pc = m['clear'].node_tree.nodes['Principled BSDF']
    pc.inputs['Transmission Weight'].default_value = 0.9
    pc.inputs['IOR'].default_value = 1.49
    root = coll('Aruba')
    access_point(m, root)
    switch(m, root)
    cable(m, root)
    global REST
    REST = (PORT0[0] - 0.02, -0.31, 0.004)
    set_plug(1, REST)
    return root


if __name__ == '__main__':
    build()
