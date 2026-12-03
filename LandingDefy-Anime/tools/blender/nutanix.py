# Nutanix NX: chasis 2U con 4 nodos (formato "2U4N" de la serie NX-3000).
# HCI = cómputo + almacenamiento + red en el mismo equipo: el despiece separa justo esas tres capas.
# Proporciones aproximadas (≈ 440 × 740 × 87 mm); sin logotipos. Uso: blender -b --factory-startup --python nutanix.py -- salida.glb
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from lib import reset, mat, box, cyl, part, export, out_path

reset()
W, D, H = 0.44, 0.74, 0.087
FY, RY = -D / 2, D / 2
steel = mat('acero', '#c3c7ce', metal=0.85, rough=0.3)
dark = mat('panel', '#1f2126', metal=0.25, rough=0.5)
black = mat('negro', '#0a0b0d', rough=0.6)
pcb = mat('pcb', '#123a2c', rough=0.55)
alu = mat('aluminio', '#b8bcc4', metal=0.9, rough=0.28)
dimm = mat('dimm', '#0f5132', rough=0.5)
ssd = mat('ssd', '#2a2d34', metal=0.4, rough=0.4)
cpu = mat('cpu', '#4c1d95', metal=0.4, rough=0.3, emit='#8b5cf6', strength=2.2)
nic = mat('nic', '#0e7490', emit='#22d3ee', strength=2.2)
led_g = mat('led', '#34d399', emit='#34d399', strength=6)
led_b = mat('led_azul', '#60a5fa', emit='#60a5fa', strength=6)

part('cover', [box((W, D, 0.002), (0, 0, H - 0.001), steel, 0.0006),
                  *[box((0.002, D, H - 0.004), (s * (W / 2 - 0.001), 0, H / 2), steel) for s in (-1, 1)]],
     explode=(0, 0.5, 0.1), order=0, label=None)
part('base', [box((W, D, 0.002), (0, 0, 0.001), steel),
              *[box((0.02, 0.002, H), (s * (W / 2 + 0.01), FY + 0.001, H / 2), steel, 0.0005) for s in (-1, 1)]],
     explode=(0, -0.08, 0), order=0, label=None, origin='center')

# ── Almacenamiento: 24 bahías de 2,5" al frente (una sola pieza)
bays = [box((W - 0.004, 0.004, H - 0.006), (0, FY + 0.002, H / 2), dark, 0.0005)]
for i in range(24):
    x = -W / 2 + 0.022 + i * 0.0166
    bays += [box((0.0148, 0.09, 0.07), (x, FY + 0.048, H / 2), ssd, 0.0006),
             box((0.0148, 0.003, 0.07), (x, FY - 0.0006, H / 2), black, 0.0004),
             box((0.003, 0.002, 0.003), (x, FY - 0.002, 0.075), led_b if i % 5 else led_g)]
part('storage', bays, explode=(0, 0, 0.3), order=1, label='Almacenamiento distribuido: SSD / NVMe')

# ── Plano medio (une discos con nodos)
part('midplane', [box((W - 0.01, 0.006, H - 0.01), (0, FY + 0.12, H / 2), pcb)], explode=(0, 0, 0.12), order=2, label=None)

# ── Cómputo: 4 nodos en 2 filas × 2 columnas, entran por atrás
for n in range(4):
    cx = (-1 if n % 2 == 0 else 1) * W / 4
    cz = 0.022 if n < 2 else 0.064
    L = 0.55
    y0 = RY - L / 2 - 0.005
    objs = [box((W / 2 - 0.006, L, 0.0016), (cx, y0, cz - 0.016), pcb),
            box((W / 2 - 0.006, 0.004, 0.038), (cx, RY - 0.002, cz), dark, 0.0005)]
    for k in (-1, 1):  # 2 CPU con disipador
        x = cx + k * 0.05
        objs += [box((0.05, 0.05, 0.003), (x, y0 + 0.05, cz - 0.0135), cpu, 0.0006)]
        objs += [box((0.0012, 0.06, 0.022), (x - 0.025 + i * 0.0045, y0 + 0.05, cz - 0.0005), alu) for i in range(12)]
    objs += [box((0.004, 0.1, 0.024), (cx - 0.07 + i * 0.012, y0 - 0.08, cz - 0.003), dimm) for i in range(12)]
    objs += [box((0.004, 0.002, 0.004), (cx + 0.08, RY + 0.0005, cz + 0.01), led_g)]
    # Los nodos salen por atrás y se abren en abanico para que se vea el cómputo de cada uno
    off = (0.1 if n % 2 else -0.1, 0.1 if n >= 2 else 0.0, -0.36 - 0.04 * n)
    part(f'node{n + 1}', objs, explode=off, order=2 + n % 2, label='Cómputo: CPU y memoria' if n == 3 else None)

# ── Red: tarjetas de red (una por nodo) asomando por atrás
nics = []
for n in range(4):
    cx = (-1 if n % 2 == 0 else 1) * W / 4 + 0.07
    cz = 0.022 if n < 2 else 0.064
    nics += [box((0.06, 0.07, 0.0016), (cx, RY - 0.04, cz + 0.008), nic),
             *[box((0.012, 0.004, 0.009), (cx - 0.014 + j * 0.028, RY + 0.001, cz + 0.008), alu) for j in range(2)]]
part('network', nics, explode=(0, 0.3, -0.62), order=3, label='Red integrada en cada nodo')

export(out_path())
print('OK', out_path())
