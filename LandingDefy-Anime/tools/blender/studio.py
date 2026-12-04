import bpy
import bmesh
import math
import os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
HDRI = os.path.join(HERE, 'textures', 'studio_small_09_2k.hdr')
THEMES = {
    'light': {'floor': (0.86, 0.86, 0.87), 'world': 0.3, 'key': 55, 'rim': 70, 'exposure': -0.7},
    'dark': {'floor': (0.0, 0.0, 0.0), 'world': 0.08, 'key': 45, 'rim': 160, 'exposure': 0.0},
}


def studio_coll():
    c = bpy.data.collections.get('studio')
    if c:
        for o in list(c.objects):
            bpy.data.objects.remove(o, do_unlink=True)
    else:
        c = bpy.data.collections.new('studio')
        bpy.context.scene.collection.children.link(c)
    return c


def world(strength):
    w = bpy.data.worlds.get('studio') or bpy.data.worlds.new('studio')
    bpy.context.scene.world = w
    nt = w.node_tree
    nt.nodes.clear()
    env = nt.nodes.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(HDRI, check_existing=True)
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = strength
    out = nt.nodes.new('ShaderNodeOutputWorld')
    lp = nt.nodes.new('ShaderNodeLightPath')
    mix = nt.nodes.new('ShaderNodeMixShader')
    flat = nt.nodes.new('ShaderNodeBackground')
    flat.inputs['Color'].default_value = (0, 0, 0, 1)
    nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    nt.links.new(lp.outputs['Is Camera Ray'], mix.inputs['Fac'])
    nt.links.new(bg.outputs['Background'], mix.inputs[1])
    nt.links.new(flat.outputs['Background'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])


def backdrop(col, color):
    me = bpy.data.meshes.new('cyclorama')
    bm = bmesh.new()
    r, depth, width, height = 0.6, 4.0, 8.0, 3.0
    pts = [(-depth, 0.0)] + [(1.2 + r * math.sin(a), r - r * math.cos(a)) for a in [i * math.pi / 2 / 12 for i in range(13)]] + [(1.2 + r, height)]
    rows = []
    for x in (-width / 2, width / 2):
        rows.append([bm.verts.new((x, y, z)) for y, z in pts])
    for i in range(len(pts) - 1):
        bm.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.new('cyclorama', me)
    m = bpy.data.materials.get('cyclorama') or bpy.data.materials.new('cyclorama')
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*color, 1)
    p.inputs['Roughness'].default_value = 0.7
    p.inputs['Specular IOR Level'].default_value = 0.0 if max(color) < 0.01 else 0.5
    me.materials.append(m)
    col.objects.link(o)
    return o


def area(col, name, loc, target, size, power, color=(1, 1, 1)):
    li = bpy.data.lights.new(name, 'AREA')
    li.shape = 'RECTANGLE'
    li.size, li.size_y = size
    li.energy = power
    li.color = color
    o = bpy.data.objects.new(name, li)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    col.objects.link(o)
    return o


def camera(col, loc, target, lens=50, fstop=0.0, focus=None):
    cam = bpy.data.cameras.new('cam')
    cam.lens = lens
    cam.sensor_width = 36
    if fstop:
        cam.dof.use_dof = True
        cam.dof.aperture_fstop = fstop
        cam.dof.focus_distance = focus or (Vector(target) - Vector(loc)).length
    o = bpy.data.objects.new('cam', cam)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    col.objects.link(o)
    bpy.context.scene.camera = o
    return o


def setup(theme='light', res=(1920, 1080), samples=128, transparent=False):
    t = THEMES[theme]
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    cp = bpy.context.preferences.addons['cycles'].preferences
    s.cycles.device = 'GPU' if cp.compute_device_type != 'NONE' and any(d.use for d in cp.devices) else 'CPU'
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 8
    s.render.resolution_x, s.render.resolution_y = res
    s.render.resolution_percentage = 100
    s.render.film_transparent = transparent
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = t['exposure']
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    world(t['world'])
    col = studio_coll()
    backdrop(col, t['floor']).is_shadow_catcher = transparent
    area(col, 'key', (-0.7, -1.2, 0.55), (0, 0, 0.02), (1.2, 0.9), t['key'])
    area(col, 'fill', (1.0, -0.9, 0.35), (0, 0, 0.02), (1.0, 1.0), t['key'] * 0.4)
    area(col, 'top', (0.2, 0.4, 1.3), (0, 0, 0), (1.2, 0.5), t['key'] * 0.18)
    area(col, 'rim', (0.4, 1.1, 0.35), (0, 0, 0.03), (1.6, 0.2), t['rim'], (0.92, 0.94, 1.0))
    return col
