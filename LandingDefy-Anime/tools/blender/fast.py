import bpy
p = bpy.context.preferences.addons['cycles'].preferences
p.compute_device_type = 'OPTIX'
p.get_devices()
for d in p.devices:
    d.use = d.type == 'OPTIX'
s = bpy.context.scene
s.cycles.device = 'GPU'
s.render.use_persistent_data = True
s.render.use_overwrite = False
s.render.use_placeholder = False
print('DEVICES', [d.name for d in p.devices if d.use])
