import bpy
import json
import sys

out = sys.argv[sys.argv.index('--') + 1]
scene = bpy.context.scene
start, end = scene.frame_start, scene.frame_end
marks = {m.name: m.frame - start for m in scene.timeline_markers}
steps = []
n = 1
while f'paso{n}' in marks:
    steps.append([marks[f'paso{n}'], marks.get(f'paso{n}-fin', end - start)])
    n += 1
if not steps:
    raise SystemExit('faltan marcadores paso1, paso1-fin, paso2, ...')
data = {'frames': end - start + 1, 'steps': steps}
if 'fijo' in marks:
    data['still'] = marks['fijo']
with open(out, 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2)
print(json.dumps(data))
