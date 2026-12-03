# FortiGate serie 400F (1U para rack, NP7 + CP9) modelado por script.
# Medidas: 432 × 380 × 44,5 mm (ficha de distribuidor; verificar contra el datasheet oficial).
# Panel frontal: 18 GE RJ45, 8 GE SFP, 8 10GE SFP+. Sin logotipos: la marca va en el texto de la página.
# Uso: blender -b --factory-startup --python fortigate.py -- salida.glb
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from lib import reset, mat, box, cyl, part, export, out_path

reset()
W, D, H = 0.432, 0.38, 0.0445
T = 0.0018                       # espesor de lámina
FY = -D / 2                      # plano frontal (frente en -Y)

steel = mat('acero', '#c9ccd2', metal=0.85, rough=0.32)
dark = mat('panel', '#1b1c20', metal=0.3, rough=0.55)
black = mat('negro', '#08090b', rough=0.6)
pcb = mat('pcb', '#123a2c', rough=0.55)
alu = mat('aluminio', '#b8bcc4', metal=0.9, rough=0.28)
gold = mat('oro', '#c9a54a', metal=1.0, rough=0.3)
npu = mat('np7', '#5b21b6', metal=0.4, rough=0.25, emit='#8b5cf6', strength=2.2)
cp9 = mat('cp9', '#1e3a8a', metal=0.4, rough=0.3, emit='#60a5fa', strength=1.5)
led_g = mat('led_verde', '#34d399', emit='#34d399', strength=6)
led_a = mat('led_ambar', '#f59e0b', emit='#f59e0b', strength=6)
fan_m = mat('ventilador', '#222327', rough=0.7)

# ── Cubierta superior (tapa + laterales)
cover = [box((W, D, T), (0, 0, H - T / 2), steel, 0.0006),
         *[box((T, D, H - 2 * T), (s * (W / 2 - T / 2), 0, H / 2), steel) for s in (-1, 1)]]
# rejillas laterales
for s in (-1, 1):
    for i in range(14):
        cover.append(box((0.0006, 0.006, 0.02), (s * (W / 2 + 0.0002), 0.04 + i * 0.01, H / 2), black))
part('cover', cover, explode=(0, 0.3, -0.12), order=0, label=None)

# ── Bandeja inferior + orejas de rack
tray = [box((W, D, T), (0, 0, T / 2), steel),
        *[box((0.02, T, H), (s * (W / 2 + 0.01), FY + T / 2, H / 2), steel, 0.0005) for s in (-1, 1)]]
for s in (-1, 1):
    for z in (0.012, 0.032):
        tray.append(cyl(0.0035, 0.002, (s * (W / 2 + 0.01), FY - 0.0002, z), black, axis='Y', segs=16))
part('tray', tray, explode=(0, -0.07, 0), order=0, label=None, origin='center')

# ── Panel frontal con puertos
front = [box((W - 2 * T, 0.003, H - 2 * T), (0, FY + 0.0015, H / 2), dark, 0.0004)]
PZ = (0.0165, 0.0305)           # alturas de las dos filas de puertos
def jacks(x0, cols, w, h, pitch, material, contacts=False):
    for c in range(cols):
        for z in PZ:
            x = x0 + c * pitch
            front.append(box((w, 0.004, h), (x, FY - 0.0005, z), material))
            if contacts:
                front.append(box((w * 0.6, 0.001, h * 0.2), (x, FY - 0.0026, z + h * 0.28), gold))
# LEDs de estado + consola/USB a la izquierda
for i, m in enumerate((led_g, led_g, led_a, led_g)):
    front.append(box((0.003, 0.002, 0.002), (-0.195 + i * 0.006, FY - 0.001, 0.034), m))
front.append(box((0.012, 0.004, 0.005), (-0.188, FY - 0.0005, 0.018), alu))          # USB
jacks(-0.168, 1, 0.0135, 0.0115, 0.0145, black, True)                                   # MGMT / HA
jacks(-0.145, 8, 0.0135, 0.0115, 0.0145, black, True)                                   # 16 GE RJ45
jacks(-0.012, 4, 0.0135, 0.009, 0.0145, alu)                                            # 8 GE SFP
jacks(0.060, 4, 0.0135, 0.009, 0.0145, alu)                                             # 8 10GE SFP+
for i in range(8):  # LEDs de enlace sobre los RJ45
    front.append(box((0.002, 0.002, 0.0015), (-0.145 + i * 0.0145, FY - 0.001, 0.039), led_g if i % 3 else led_a))
part('front', front, explode=(0, 0, 0.12), order=1, label='18 RJ45 · 8 SFP · 8 SFP+ 10G')

# ── Placa base con memoria, conectores y componentes
board = [box((W - 0.02, D - 0.03, 0.0016), (0, 0.005, 0.008), pcb)]
# cuerpos metálicos de los conectores detrás del panel (mismas X que jacks())
RJ_X = [-0.168] + [-0.145 + i * 0.0145 for i in range(8)]
SFP_X = [-0.012 + i * 0.0145 for i in range(4)] + [0.060 + i * 0.0145 for i in range(4)]
for x in RJ_X:
    board.append(box((0.0135, 0.02, 0.026), (x, FY + 0.014, 0.0235), alu))
for x in SFP_X:
    board.append(box((0.0135, 0.04, 0.026), (x, FY + 0.024, 0.0235), alu))
for i in range(2):  # memoria
    board.append(box((0.006, 0.13, 0.03), (-0.15 + i * 0.012, 0.06, 0.024), mat('dimm', '#0f5132', rough=0.5)))
for x, y, s in ((0.12, 0.02, 0.035), (0.15, -0.07, 0.018), (-0.07, -0.08, 0.016), (0.0, 0.1, 0.02)):
    board.append(box((s, s, 0.002), (x, y, 0.0098), black))
for i in range(24):  # capacitores
    board.append(cyl(0.0025, 0.006, (-0.19 + (i % 12) * 0.006, -0.02 + (i // 12) * 0.008, 0.0118), alu, segs=12))
part('board', board, explode=(0, -0.02, 0), order=2, label=None, origin='center')

# ── NP7 (protagonista): sustrato + chip emisor, separado de su disipador
NX, NY = 0.03, -0.02
part('np7', [box((0.05, 0.05, 0.002), (NX, NY, 0.0098), mat('sustrato', '#14532d', rough=0.5)),
             box((0.036, 0.036, 0.0025), (NX, NY, 0.012), npu, 0.0006)],
     explode=(0, 0.13, 0.06), order=3, label='NP7: procesador de red (NPU)')
hs = [box((0.06, 0.06, 0.004), (NX, NY, 0.0155), alu, 0.0006)]
for i in range(13):
    hs.append(box((0.0012, 0.06, 0.018), (NX - 0.028 + i * 0.0047, NY, 0.0265), alu))
part('np7_sink', hs, explode=(0, 0.24, -0.04), order=2, label=None)

# ── CP9: inspección de contenido
CX, CY = -0.07, 0.03
part('cp9', [box((0.03, 0.03, 0.002), (CX, CY, 0.0098), mat('sustrato', '#14532d')),
             box((0.022, 0.022, 0.0022), (CX, CY, 0.0118), cp9, 0.0005)],
     explode=(-0.04, 0.1, 0.02), order=3, label='CP9: inspección de contenido')
hs2 = [box((0.036, 0.036, 0.003), (CX, CY, 0.0145), alu, 0.0005)]
for i in range(8):
    hs2.append(box((0.0012, 0.036, 0.014), (CX - 0.016 + i * 0.0046, CY, 0.023), alu))
part('cp9_sink', hs2, explode=(-0.04, 0.19, -0.04), order=2, label=None)

# ── Ventiladores (fila trasera)
fans = []
for i in range(4):
    x = -0.12 + i * 0.06
    fans += [box((0.04, 0.028, 0.04), (x, D / 2 - 0.05, 0.023), fan_m, 0.002),
             cyl(0.017, 0.03, (x, D / 2 - 0.05, 0.023), black, axis='Y', segs=24),
             cyl(0.006, 0.031, (x, D / 2 - 0.05, 0.023), alu, axis='Y', segs=16)]
part('fans', fans, explode=(0, 0.03, -0.14), order=2)

# ── Fuente de poder (esquina trasera derecha)
part('psu', [box((0.06, 0.11, 0.036), (0.17, D / 2 - 0.07, 0.021), steel, 0.001),
                box((0.012, 0.002, 0.012), (0.17, D / 2 - 0.014, 0.021), black)],
     explode=(0.12, 0, -0.08), order=2)

export(out_path())
print('OK', out_path())
