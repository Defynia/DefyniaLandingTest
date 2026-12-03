# Utilidades para modelar productos por script en Blender (sin interfaz) y exportarlos a GLB
# con una pieza por objeto de primer nivel. js/three/ModelLoader.js lee de cada pieza los extras
# de glTF: explode [x,y,z] en metros (marco glTF: +Y arriba, +Z hacia el frente), order y label.
#
# Ejes en Blender: X = ancho, Y = profundidad (frente en -Y), Z = alto. El exportador pasa a Y-arriba.
import bpy, bmesh, sys
from mathutils import Vector, Matrix

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

_mats = {}
def mat(name, color, metal=0.0, rough=0.5, emit=None, strength=3.0):
    """Material PBR (se reutiliza por nombre). color/emit en hex '#rrggbb'."""
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes['Principled BSDF'] if m.node_tree else None
    if bsdf is None:
        m.use_nodes = True; bsdf = m.node_tree.nodes['Principled BSDF']
    rgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
    srgb = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    bsdf.inputs['Base Color'].default_value = (*[srgb(c) for c in rgb(color)], 1)
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if emit:
        bsdf.inputs['Emission Color'].default_value = (*[srgb(c) for c in rgb(emit)], 1)
        bsdf.inputs['Emission Strength'].default_value = strength
    _mats[name] = m
    return m

def _obj(name, bm, material):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    me.materials.append(material)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o

def box(size, at, material, bevel=0.0, name='box'):
    """Caja de tamaño (x,y,z) centrada en `at`, con bisel opcional (metros)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(at), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect='EDGES', profile=0.5)
    return _obj(name, bm, material)

def cyl(r, depth, at, material, axis='Z', segs=24, name='cyl'):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=depth)
    if axis != 'Z':  # el cilindro nace sobre Z; se acuesta sobre X o Y
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(1.5708, 3, 'Y' if axis == 'X' else 'X'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(at), verts=bm.verts)
    return _obj(name, bm, material)

def sphere(r, at, material, scale=(1, 1, 1), name='sphere'):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector(at), verts=bm.verts)
    for f in bm.faces: f.smooth = True
    return _obj(name, bm, material)

def torus(r, thick, at, material, axis='Y', name='torus'):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=48, minor_segments=12,
                                     location=at, rotation=(1.5708, 0, 0) if axis == 'Y' else (0, 0, 0))
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return o

def part(name, objs, explode, order, label=None, origin='top'):
    """Une `objs` en una sola pieza con su origen arriba al centro (ahí se ancla la etiqueta)."""
    for o in bpy.context.selected_objects: o.select_set(False)
    with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, object=objs[0]):
        bpy.ops.object.join()
    p = objs[0]
    p.name = name
    pts = [p.matrix_world @ v.co for v in p.data.vertices]
    lo = Vector([min(v[i] for v in pts) for i in range(3)]); hi = Vector([max(v[i] for v in pts) for i in range(3)])
    c = (lo + hi) / 2
    if origin == 'top': c.z = hi.z
    # Mueve el origen sin mover la geometría.
    p.data.transform(Matrix.Translation(-c))
    p.location = c
    p['explode'] = list(explode)
    p['order'] = order
    if label: p['label'] = label
    return p

def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_extras=True, export_apply=True,
                              export_yup=True, export_cameras=False, export_lights=False)

def out_path():
    return sys.argv[sys.argv.index('--') + 1]
