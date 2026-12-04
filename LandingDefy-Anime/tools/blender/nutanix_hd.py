import math
import os
import sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else bpy.path.abspath('//')
if HERE not in sys.path:
    sys.path.insert(0, HERE)
from fortigate_hd import MM, box, clear, coll, frame, mats, node_mat, proto_rj45, text

W, D, H = 438 * MM, 760 * MM, 87.9 * MM
FRONT, BACK = -D / 2, D / 2
BAY_D = 120 * MM
PSU_W = 42 * MM
NODE_W, NODE_H, NODE_L = (W - PSU_W - 4 * MM) / 2, H / 2 - 1 * MM, 600 * MM
ACCENT = (0.135, 0.006, 0.82)


def accent(name, color=ACCENT):
    m = node_mat(name, color, 0.35, emit=color, strength=0.0)
    return m


def glow(name, t, frame=None, peak=4.0):
    p = bpy.data.materials[name].node_tree.nodes['Principled BSDF']
    p.inputs['Emission Strength'].default_value = peak * t
    if frame is not None:
        p.inputs['Emission Strength'].keyframe_insert('default_value', frame=frame)


def instance(proto, name, loc, col, rot=(0, 0, 0)):
    e = bpy.data.objects.new(name, None)
    e.instance_type = 'COLLECTION'
    e.instance_collection = proto
    e.location = loc
    e.rotation_euler = rot
    col.objects.link(e)
    return e


def proto_drive(m):
    c = bpy.data.collections.new('proto_drive')
    w, h = 16.6 * MM, 72 * MM
    box('carrier', (w, 6 * MM, h), (0, 3 * MM, 0), m['drive'], c, bevel=0.6 * MM)
    box('latch', (w * 0.62, 1.2 * MM, h * 0.72), (0, -0.4 * MM, -h * 0.08), m['latch'], c, bevel=0.5 * MM)
    for i in range(9):
        box(f'vent_{i}', (w * 0.5, 0.6 * MM, 1.2 * MM), (0, -1.0 * MM, h * 0.12 + i * 2.6 * MM - 10 * MM), m['black'], c)
    box('body', (w - 2 * MM, BAY_D - 10 * MM, h - 4 * MM), (0, 6 * MM + (BAY_D - 10 * MM) / 2, 0), m['metal'], c)
    return c


def proto_node(m):
    c = bpy.data.collections.new('proto_node')
    w, h, L = NODE_W, NODE_H, NODE_L
    box('tray', (w, L, 1.2 * MM), (0, -L / 2, -h / 2 + 0.6 * MM), m['sheet'], c, bevel=0.4 * MM)
    for s in (-1, 1):
        box(f'wall_{s}', (1.2 * MM, L, h - 2 * MM), (s * (w / 2 - 0.6 * MM), -L / 2, 0), m['sheet'], c)
    box('rear', (w, 1.5 * MM, h), (0, -0.75 * MM, 0), m['sheet'], c, bevel=0.4 * MM)
    box('handle', (w * 0.45, 8 * MM, 9 * MM), (-w * 0.22, 5 * MM, -h / 2 + 9 * MM), m['black'], c, bevel=1.5 * MM)
    box('handle_glow', (w * 0.45, 0.8 * MM, 1.6 * MM), (-w * 0.22, 9.2 * MM, -h / 2 + 13.8 * MM), m['node_glow'], c, bevel=0.3 * MM)
    rj = proto_rj45(m, None)
    for i in range(2):
        instance(rj, f'rj_{i}', (w * 0.12 + i * 15 * MM, 0.5 * MM, -h / 2 + 22 * MM), c, rot=(0, 0, math.pi))
    box('vga', (16 * MM, 2 * MM, 8 * MM), (w * 0.36, 0.5 * MM, -h / 2 + 10 * MM), m['blue'], c, bevel=0.8 * MM)
    box('usb', (12 * MM, 2 * MM, 5 * MM), (w * 0.12 + 7 * MM, 0.5 * MM, -h / 2 + 8 * MM), m['black'], c, bevel=0.4 * MM)
    box('pcie', (w * 0.4, 1.5 * MM, h * 0.55), (w * 0.28, 0.2 * MM, h * 0.12), m['sheet'], c)
    for i in range(6):
        box(f'pcie_slot_{i}', (w * 0.3, 2 * MM, 2.2 * MM), (w * 0.28, 0, h * 0.0 + i * 4.4 * MM), m['black'], c)
    z_pcb = -h / 2 + 5 * MM
    box('pcb', (w - 6 * MM, L - 40 * MM, 1.6 * MM), (0, -L / 2 - 10 * MM, z_pcb), m['pcb'], c)
    for k, cy in enumerate((-0.25, -0.5)):
        y = cy * L
        box(f'cpu{k}_base', (82 * MM, 108 * MM, 4 * MM), (0, y, z_pcb + 3 * MM), m['nickel'], c, bevel=0.6 * MM)
        n = 30
        for i in range(n):
            box(f'cpu{k}_fin_{i}', (0.5 * MM, 104 * MM, h - 18 * MM), (-40 * MM + i * 80 * MM / (n - 1), y, z_pcb + 5 * MM + (h - 18 * MM) / 2), m['nickel'], c)
        for s in (-1, 1):
            for j in range(4):
                x = s * (50 * MM + j * 9.5 * MM)
                box(f'dimm{k}_{s}_{j}_slot', (7 * MM, 140 * MM, 6 * MM), (x, y, z_pcb + 3.8 * MM), m['blue' if j % 2 == 0 else 'black'], c)
                box(f'dimm{k}_{s}_{j}_stick', (1.2 * MM, 133 * MM, 30 * MM), (x, y, z_pcb + 21 * MM), m['pcb'], c)
                for q in range(8):
                    box(f'dimm{k}_{s}_{j}_ic{q}', (0.8 * MM, 11 * MM, 9 * MM), (x - 0.9 * MM, y - 58 * MM + q * 16.5 * MM, z_pcb + 22 * MM), m['chip'], c)
                for e in (-1, 1):
                    box(f'dimm{k}_{s}_{j}_clip{e}', (7.5 * MM, 6 * MM, 10 * MM), (x, y + e * 72 * MM, z_pcb + 7 * MM), m['clip'], c)
    for i in range(3):
        x = -w / 2 + w * (i + 0.5) / 3
        y = -L + 45 * MM
        for o in frame(f'fan{i}', 56 * MM, h - 6 * MM, 38 * MM, 2.5 * MM, m['black'], c, y0=y - 19 * MM):
            o.location.x += x
        bpy.ops.mesh.primitive_cylinder_add(radius=7 * MM, depth=30 * MM, location=(x, y, 0), rotation=(math.pi / 2, 0, 0))
        hub = bpy.context.active_object
        hub.name = f'fan{i}_hub'
        hub.data.materials.append(m['black'])
        for uc in hub.users_collection:
            uc.objects.unlink(hub)
        c.objects.link(hub)
        for b in range(7):
            a = b * 2 * math.pi / 7
            blade = box(f'fan{i}_blade_{b}', (6 * MM, 1 * MM, 10 * MM), (x + math.cos(a) * 11.5 * MM, y, math.sin(a) * 11.5 * MM), m['fan'], c)
            blade.rotation_euler = (0.35, -a + math.pi / 2, 0)
    box('midplane_conn', (w * 0.6, 10 * MM, h * 0.5), (0, -L + 5 * MM, 0), m['black'], c, bevel=0.8 * MM)
    return c


def build():
    clear()
    m = mats()
    m.update({
        'sheet': node_mat('galvanized', (0.62, 0.63, 0.64), 0.46, metal=1.0, bump=0.05, scale=2600, aniso=0.2),
        'drive': node_mat('drive_black', (0.025, 0.025, 0.028), 0.45, bump=0.03, scale=1800),
        'latch': node_mat('latch_gray', (0.18, 0.18, 0.19), 0.4),
        'nickel': node_mat('sink_nickel', (0.78, 0.78, 0.76), 0.22, metal=1.0, aniso=0.5),
        'clip': node_mat('clip_white', (0.85, 0.85, 0.82), 0.5),
        'fan': node_mat('fan_gray', (0.35, 0.36, 0.37), 0.5),
        'ear': node_mat('ear_black', (0.03, 0.03, 0.035), 0.45, metal=0.3),
        'node_glow': accent('node_glow'),
    })
    root = coll('Nutanix_NX')
    body = coll('chassis', root)
    front = coll('front', root)
    rear = coll('nodes', root)

    box('floor', (W, D, 1.2 * MM), (0, 0, 0.6 * MM), m['sheet'], body, bevel=0.5 * MM)
    for s in (-1, 1):
        box(f'side_{s}', (1.2 * MM, D, H), (s * (W / 2 - 0.6 * MM), 0, H / 2), m['sheet'], body, bevel=0.5 * MM)
    rig = bpy.data.objects.new('cover_rig', None)
    body.objects.link(rig)
    cov = box('cover', (W, D, 1.2 * MM), (0, 0, H - 0.6 * MM), m['sheet'], body, bevel=0.8 * MM, segments=3)
    cov.parent = rig
    for i in range(3):
        box(f'cover_seam_{i}', (W - 40 * MM, 0.6 * MM, 0.3 * MM), (0, FRONT + (180 + i * 200) * MM, H + 0.1 * MM), m['black'], body).parent = rig
    box('backplane', (W - 4 * MM, 3 * MM, H - 4 * MM), (0, FRONT + BAY_D + 4 * MM, H / 2), m['pcb'], body)
    box('psu_0', (PSU_W - 2 * MM, 300 * MM, NODE_H - 1 * MM), (0, BACK - 150 * MM, H * 0.25 + 0.5 * MM), m['psu'], body, bevel=0.6 * MM)
    box('psu_1', (PSU_W - 2 * MM, 300 * MM, NODE_H - 1 * MM), (0, BACK - 150 * MM, H * 0.75 - 0.5 * MM), m['psu'], body, bevel=0.6 * MM)
    for i in range(2):
        box(f'psu_{i}_handle', (PSU_W * 0.6, 6 * MM, 6 * MM), (0, BACK + 3 * MM, H * (0.25 + 0.5 * i)), m['black'], body, bevel=1 * MM)

    ear_w = 22 * MM
    bay_w = (W - 2 * ear_w) / 24
    dp = proto_drive(m)
    for g in range(4):
        led = accent(f'disk_led_{g}')
        for k in range(6):
            i = g * 6 + k
            x = -W / 2 + ear_w + (i + 0.5) * bay_w
            instance(dp, f'drive_{i:02d}', (x, FRONT, H / 2), front)
            box(f'drive_{i:02d}_led', (1.2 * MM, 0.6 * MM, 26 * MM), (x + 6.4 * MM, FRONT - 0.9 * MM, H / 2 + 12 * MM), led, front, bevel=0.2 * MM)
    for s in (-1, 1):
        x = s * (W / 2 - ear_w / 2)
        box(f'ear_{s}', (ear_w, 6 * MM, H), (x, FRONT + 3 * MM, H / 2), m['ear'], front, bevel=1 * MM)
        box(f'ear_flange_{s}', (22 * MM, 2 * MM, H), (s * (W / 2 + 11 * MM), FRONT + 1 * MM, H / 2), m['sheet'], front, bevel=0.5 * MM)
        for r, label in enumerate(('NODE 3', 'NODE 1') if s < 0 else ('NODE 4', 'NODE 2')):
            z = H * (0.72 - r * 0.46)
            bpy.ops.mesh.primitive_cylinder_add(radius=4 * MM, depth=2 * MM, location=(x, FRONT - 0.5 * MM, z), rotation=(math.pi / 2, 0, 0))
            b = bpy.context.active_object
            b.name = f'power_{label}'
            b.data.materials.append(m['led'])
            for uc in b.users_collection:
                uc.objects.unlink(b)
            front.objects.link(b)
            text(f'ear_label_{label}', label, 2.2 * MM, (x, FRONT - 0.1 * MM, z - 8 * MM), m['silk'], front)

    np = proto_node(m)
    places = {'node1': (1, 0), 'node2': (-1, 0), 'node3': (1, 1), 'node4': (-1, 1)}
    for name, (sx, row) in places.items():
        x = sx * (PSU_W / 2 + 1 * MM + NODE_W / 2)
        z = H * (0.25 + 0.5 * row)
        e = instance(np, name, (x, BACK, z), rear)
        e['home'] = tuple(e.location)
    return root


if __name__ == '__main__':
    build()
