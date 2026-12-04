import os
import sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else bpy.path.abspath('//')
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import anim
import aruba_hd
import nutanix_hd

STEPS = [(0.08, 0.30), (0.38, 0.58), (0.62, 0.76), (0.80, 0.96)]
STILL = 0.20
FAR = 22.0
AP = (-0.30, 0.10, 0.02)

PORT = (-0.02, -0.21, 0.03)
CAM = [
    (0.00, (-0.10, -1.55, 0.62), (0.02, 0.0, 0.0), 45, FAR),
    (0.08, (-0.62, -0.62, 0.55), AP, 55, FAR),
    (0.16, (-0.58, -0.50, 0.62), (-0.30, 0.10, 0.0), 50, 5.6),
    (0.30, (-0.10, -0.52, 0.60), (-0.30, 0.10, 0.0), 50, 5.6),
    (0.40, (0.00, -0.95, 0.20), (0.14, -0.19, 0.022), 55, 8.0),
    (0.56, (0.28, -0.95, 0.20), (0.22, -0.19, 0.022), 55, 8.0),
    (0.62, (-0.24, -0.62, 0.16), PORT, 55, 5.6),
    (0.70, (-0.17, -0.56, 0.12), PORT, 60, 5.6),
    (0.80, (0.10, -1.50, 1.00), (0.0, 0.0, -0.16), 45, FAR),
    (1.00, (0.28, -1.45, 1.02), (0.0, 0.0, -0.16), 45, FAR),
]

PLUG = [(0.60, None), (0.645, (0.0, -0.30, 0.045)), (0.675, (0.0, -0.225, 0.030)), (0.70, (0.0, -0.1845, 0.030))]
PULSES = (0.71, 0.84)


def build(theme='light', mobile=False, samples=64):
    aruba_hd.build()
    scene, col = anim.stage(theme, mobile, samples)
    shell = bpy.data.objects['ap_shell_rig']
    for p, z in ((0.10, 0.0), (0.16, 0.30), (0.32, 0.30), (0.38, 0.0)):
        anim.key_loc(shell, p, (0, 0, z))
    for q, t in ((0.12, 0), (0.18, 1), (0.32, 1), (0.36, 0), (0.70, 0), (0.74, 1)):
        nutanix_hd.glow('ap_led', t, frame=anim.fr(q), peak=6.0)
    for q, t in ((0.42, 0), (0.50, 1)):
        nutanix_hd.glow('sw_led', t, frame=anim.fr(q), peak=6.0)
    for q, t in ((0.70, 0), (0.71, 1)):
        nutanix_hd.glow('port_led', t, frame=anim.fr(q), peak=8.0)
    x0 = aruba_hd.PORT0[0]
    for q, loc in PLUG:
        loc = aruba_hd.REST if loc is None else (x0 + loc[0], loc[1], loc[2])
        aruba_hd.set_plug(anim.fr(q), loc)
    a, b = PULSES
    for i in range(5):
        pl = bpy.data.objects[f'pulse_{i}']
        t0 = a + (b - a - 0.05) * i / 4
        path = 'constraints["Follow Path"].offset_factor'
        pl.scale = (0, 0, 0)
        pl.keyframe_insert('scale', frame=anim.fr(t0) - 1)
        pl.keyframe_insert('scale', frame=anim.fr(t0 + 0.05) + 1)
        pl.scale = (1, 1, 1)
        pl.keyframe_insert('scale', frame=anim.fr(t0))
        pl.keyframe_insert('scale', frame=anim.fr(t0 + 0.05))
        c = pl.constraints['Follow Path']
        c.offset_factor = 0.98
        pl.keyframe_insert(path, frame=anim.fr(t0))
        c.offset_factor = 0.02
        pl.keyframe_insert(path, frame=anim.fr(t0 + 0.05))
    anim.camera(col, CAM, mobile, mobile_lens=1.3)
    anim.markers(scene, STEPS, STILL)
    scene.frame_set(1)
    return scene


if __name__ == '__main__' and '--' in sys.argv:
    args = sys.argv[sys.argv.index('--') + 1:]
    theme, kind, out = args[:3]
    samples = int(args[3]) if len(args) > 3 else 64
    sc = build(theme, kind == 'm', samples)
    v = anim.variant_name(theme, kind == 'm')
    sc.render.filepath = os.path.join(out, v, '')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, f'aruba_{v}.blend'))
