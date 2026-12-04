import os
import sys
import bpy

HERE = os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else bpy.path.abspath('//')
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import anim
import nutanix_hd

STEPS = [(0.06, 0.24), (0.28, 0.46), (0.50, 0.66), (0.70, 0.92)]
STILL = 0.58
FAR = 22.0
NODE4 = (-0.12, 0.55, 0.05)

CAM = [
    (0.00, (-0.80, -1.40, 0.48), (0.0, -0.10, 0.04), 55, FAR),
    (0.06, (-0.74, -1.30, 0.42), (0.0, -0.10, 0.04), 55, FAR),
    (0.22, (-0.62, -1.30, 0.34), (0.0, -0.20, 0.04), 55, FAR),
    (0.30, (-0.36, -1.38, 0.26), (-0.03, -0.36, 0.03), 60, 8.0),
    (0.46, (0.16, -1.38, 0.26), (0.05, -0.36, 0.03), 60, 8.0),
    (0.52, (0.95, 0.95, 0.50), (0.05, 0.45, 0.04), 50, FAR),
    (0.58, (0.12, 1.05, 0.32), NODE4, 50, 4.0),
    (0.66, (-0.05, 1.00, 0.30), NODE4, 50, 4.0),
    (0.74, (1.05, 1.70, 0.62), (0.02, 0.22, -0.065), 50, FAR),
    (0.92, (-0.85, 1.78, 0.62), (0.02, 0.22, -0.065), 50, FAR),
    (1.00, (-0.95, 1.86, 0.64), (0.02, 0.22, -0.065), 50, FAR),
]

SLIDE = [(0.50, 0.0), (0.56, 0.40), (0.68, 0.40), (0.74, 0.0)]
DISKS = [0.30, 0.34, 0.38, 0.42]


def build(theme='light', mobile=False, samples=64):
    nutanix_hd.build()
    scene, col = anim.stage(theme, mobile, samples)
    n4 = bpy.data.objects['node4']
    home = n4.location.copy()
    for p, dy in SLIDE:
        anim.key_loc(n4, p, (home.x, home.y + dy, home.z))
    for g, p in enumerate(DISKS):
        name = f'disk_led_{g}'
        for q, t in ((p - 0.001, 0), (p + 0.02, 1), (0.48, 1), (0.53, 0), (0.72, 0), (0.78, 1)):
            nutanix_hd.glow(name, t, frame=anim.fr(q), peak=10.0)
    for q, t in ((0.72, 0), (0.78, 1)):
        nutanix_hd.glow('node_glow', t, frame=anim.fr(q))
    anim.camera(col, CAM, mobile)
    anim.markers(scene, STEPS, STILL)
    scene.frame_set(1)
    return scene


if __name__ == '__main__' and '--' in sys.argv:
    theme, kind, out = sys.argv[sys.argv.index('--') + 1:][:3]
    samples = int(sys.argv[-1]) if len(sys.argv[sys.argv.index('--') + 1:]) > 3 else 64
    sc = build(theme, kind == 'm', samples)
    v = anim.variant_name(theme, kind == 'm')
    sc.render.filepath = os.path.join(out, v, '')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, f'nutanix_{v}.blend'))
