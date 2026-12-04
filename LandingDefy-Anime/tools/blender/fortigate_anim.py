import os
import sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else bpy.path.abspath('//')
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import fortigate_hd
import studio

N = 200
STEPS = [(0.06, 0.24), (0.30, 0.48), (0.52, 0.68), (0.74, 0.94)]
STILL = 0.44
NP7, CP9 = (0.055, -0.095, 0.012), (-0.045, -0.095, 0.012)
FAR = 22.0

CAM = [
    (0.00, (-0.50, -0.95, 0.32), (0.0, 0.0, 0.02), 55, FAR),
    (0.06, (-0.46, -0.88, 0.28), (0.0, 0.0, 0.02), 55, FAR),
    (0.12, (-0.14, -0.78, 0.15), (-0.03, -0.19, 0.022), 60, 8.0),
    (0.24, (0.08, -0.78, 0.15), (0.05, -0.19, 0.022), 60, 8.0),
    (0.33, (0.26, -0.58, 0.46), (0.0, -0.05, 0.01), 45, FAR),
    (0.40, (0.17, -0.31, 0.18), NP7, 60, 4.0),
    (0.48, (0.11, -0.26, 0.13), NP7, 70, 4.0),
    (0.53, (0.03, -0.37, 0.23), (0.005, -0.095, 0.012), 50, 5.6),
    (0.68, (-0.07, -0.35, 0.21), (0.005, -0.095, 0.012), 50, 5.6),
    (0.80, (-0.40, -0.86, 0.30), (0.0, 0.0, 0.02), 55, FAR),
    (1.00, (-0.50, -0.96, 0.26), (0.0, 0.0, 0.02), 55, FAR),
]

MOVES = [
    ('cover_rig', [(0.26, (0, 0, 0)), (0.34, (0, 0.12, 0.40)), (0.74, (0, 0.12, 0.40)), (0.82, (0, 0, 0))]),
    ('np7_sink_rig', [(0.34, (0, 0, 0)), (0.40, (0, 0.03, 0.30)), (0.70, (0, 0.03, 0.30)), (0.76, (0, 0, 0))]),
    ('cp9_sink_rig', [(0.50, (0, 0, 0)), (0.55, (0, 0.03, 0.30)), (0.70, (0, 0.03, 0.30)), (0.76, (0, 0, 0))]),
]

GLOW = [('np7', [(0.38, 0), (0.43, 1), (0.70, 1), (0.74, 0)]), ('cp9', [(0.53, 0), (0.58, 1), (0.70, 1), (0.74, 0)])]

PACKETS = 10
PACKET_SPAN = (0.40, 0.50)


def fr(p):
    return 1 + round(p * (N - 1))


def key_loc(o, p, loc):
    o.location = loc
    o.keyframe_insert('location', frame=fr(p))


def packets(col):
    mat = bpy.data.materials.get('packet') or fortigate_hd.node_mat('packet', (0.70, 0.022, 0.012), 0.4, emit=(0.70, 0.022, 0.012), strength=6.0)
    xs = [-0.17, -0.12, -0.07, -0.02, 0.03, 0.08, 0.12, 0.15, 0.17, 0.19]
    a, b = PACKET_SPAN
    dur = 0.04
    for i in range(PACKETS):
        start = (Vector((xs[i], -0.172, 0.0092)))
        end = Vector(NP7) + Vector((0, 0, -0.0028))
        d = end - start
        o = fortigate_hd.box(f'packet_{i}', (0.0012, 0.006, 0.0006), start, mat, col, bevel=0.0003)
        o.rotation_euler = d.to_track_quat('Y', 'Z').to_euler()
        t0 = a + (b - a - dur) * i / (PACKETS - 1)
        o.scale = (0, 0, 0)
        o.keyframe_insert('scale', frame=fr(t0) - 1)
        o.scale = (1, 1, 1)
        key_loc(o, t0, start)
        o.keyframe_insert('scale', frame=fr(t0))
        key_loc(o, t0 + dur, end)
        o.keyframe_insert('scale', frame=fr(t0 + dur))
        o.scale = (0, 0, 0)
        o.keyframe_insert('scale', frame=fr(t0 + dur) + 1)


def camera(col, mobile):
    tgt = bpy.data.objects.new('cam_target', None)
    col.objects.link(tgt)
    cam = studio.camera(col, CAM[0][1], CAM[0][2], lens=CAM[0][3])
    for c in cam.constraints:
        cam.constraints.remove(c)
    tc = cam.constraints.new('TRACK_TO')
    tc.target = tgt
    tc.track_axis = 'TRACK_NEGATIVE_Z'
    tc.up_axis = 'UP_Y'
    cam.rotation_euler = (0, 0, 0)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = tgt
    cam.data.shift_x = 0.0 if mobile else -0.12
    for p, loc, target, lens, fstop in CAM:
        f = fr(p)
        key_loc(cam, p, loc)
        key_loc(tgt, p, target)
        cam.data.lens = lens * (0.95 if mobile else 1.0)
        cam.data.keyframe_insert('lens', frame=f)
        cam.data.dof.aperture_fstop = fstop
        cam.data.dof.keyframe_insert('aperture_fstop', frame=f)
    return cam


def markers(scene):
    scene.timeline_markers.clear()
    for i, (a, b) in enumerate(STEPS, 1):
        scene.timeline_markers.new(f'paso{i}', frame=fr(a))
        scene.timeline_markers.new(f'paso{i}-fin', frame=fr(b))
    scene.timeline_markers.new('fijo', frame=fr(STILL))


def build(theme='light', mobile=False, samples=64):
    fortigate_hd.build()
    col = studio.setup(theme, res=(1080, 1200) if mobile else (1920, 1080), samples=samples, transparent=True)
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end = 1, N
    for name, keys in MOVES:
        o = bpy.data.objects[name]
        for p, loc in keys:
            key_loc(o, p, loc)
    for name, keys in GLOW:
        for p, t in keys:
            fortigate_hd.highlight(name, t, frame=fr(p))
    packets(bpy.data.collections['interior'])
    camera(col, mobile)
    markers(scene)
    scene.frame_set(1)
    return scene


def variant_name(theme, mobile):
    return f"{'m' if mobile else 'd'}-{theme}"


if __name__ == '__main__' and '--' in sys.argv:
    args = sys.argv[sys.argv.index('--') + 1:]
    theme, kind, out = args[0], args[1], args[2]
    samples = int(args[3]) if len(args) > 3 else 64
    sc = build(theme, kind == 'm', samples)
    sc.render.filepath = os.path.join(out, variant_name(theme, kind == 'm'), '')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, f'fortinet_{variant_name(theme, kind == "m")}.blend'))
