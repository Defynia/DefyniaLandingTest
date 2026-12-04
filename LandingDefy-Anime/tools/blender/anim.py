import bpy
import studio

N = 200


def fr(p):
    return 1 + round(p * (N - 1))


def key_loc(o, p, loc):
    o.location = loc
    o.keyframe_insert('location', frame=fr(p))


def camera(col, keys, mobile, shift=-0.12, mobile_lens=0.95):
    tgt = bpy.data.objects.new('cam_target', None)
    col.objects.link(tgt)
    cam = studio.camera(col, keys[0][1], keys[0][2], lens=keys[0][3])
    tc = cam.constraints.new('TRACK_TO')
    tc.target = tgt
    tc.track_axis = 'TRACK_NEGATIVE_Z'
    tc.up_axis = 'UP_Y'
    cam.rotation_euler = (0, 0, 0)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_object = tgt
    cam.data.shift_x = 0.0 if mobile else shift
    for p, loc, target, lens, fstop in keys:
        key_loc(cam, p, loc)
        key_loc(tgt, p, target)
        cam.data.lens = lens * (mobile_lens if mobile else 1.0)
        cam.data.keyframe_insert('lens', frame=fr(p))
        cam.data.dof.aperture_fstop = fstop
        cam.data.dof.keyframe_insert('aperture_fstop', frame=fr(p))
    return cam


def markers(scene, steps, still):
    scene.timeline_markers.clear()
    for i, (a, b) in enumerate(steps, 1):
        scene.timeline_markers.new(f'paso{i}', frame=fr(a))
        scene.timeline_markers.new(f'paso{i}-fin', frame=fr(b))
    scene.timeline_markers.new('fijo', frame=fr(still))


def stage(theme, mobile, samples):
    col = studio.setup(theme, res=(1080, 1200) if mobile else (1920, 1080), samples=samples, transparent=True)
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end = 1, N
    return scene, col


def variant_name(theme, mobile):
    return f"{'m' if mobile else 'd'}-{theme}"
