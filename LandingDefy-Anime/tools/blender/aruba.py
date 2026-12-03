# HPE Aruba Networking: punto de acceso Wi-Fi 7 (serie 730, antenas internas) junto a un switch CX 6300 (1U, 48 PoE + 4 SFP).
# AP a la izquierda y switch a la derecha, separados: la cámara visita uno y luego el otro (js/scenes/ArubaScene.js).
# Proporciones aproximadas a partir de fotos y fichas del fabricante; sin logotipos.
# Uso: blender -b --factory-startup --python aruba.py -- salida.glb
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from lib import reset, mat, box, cyl, part, export, out_path

reset()
white = mat('blanco', '#f2f3f5', rough=0.35)
grey = mat('gris', '#d5d8de', metal=0.2, rough=0.4)
steel = mat('acero', '#9ea3ab', metal=0.85, rough=0.3)
dark = mat('panel', '#1c1d21', metal=0.2, rough=0.55)
black = mat('negro', '#08090b', rough=0.6)
pcb = mat('pcb', '#123a2c', rough=0.55)
alu = mat('aluminio', '#b8bcc4', metal=0.9, rough=0.28)
orange = mat('naranja', '#ff8300', rough=0.45)                      # acento de la línea CX
r24 = mat('radio24', '#155e75', emit='#22d3ee', strength=2.2)
r5 = mat('radio5', '#1e3a8a', emit='#60a5fa', strength=2.2)
r6 = mat('radio6', '#5b21b6', emit='#a78bfa', strength=2.2)          # protagonista: 6 GHz
asic = mat('asic', '#0e7490', metal=0.4, rough=0.25, emit='#22d3ee', strength=2.2)
led = mat('led', '#34d399', emit='#34d399', strength=6)
glow = mat('enlace', '#7c3aed', emit='#a78bfa', strength=2.2)

# ═══ Punto de acceso (izquierda). ~200 × 200 × 50 mm, apoyado en Z = 0
AX, AZ = -0.42, 0.03
part('ap_cover', [box((0.2, 0.2, 0.012), (AX, 0, AZ + 0.019), white, 0.006),
                  box((0.01, 0.002, 0.003), (AX, -0.07, AZ + 0.026), led)],
     explode=(0, 0.16, 0), order=0, label=None)
part('ap_radio6', [box((0.17, 0.17, 0.0016), (AX, 0, AZ + 0.008), pcb),
                   box((0.03, 0.03, 0.003), (AX + 0.03, 0.02, AZ + 0.0105), r6, 0.0006)],
     explode=(0, 0.11, 0), order=1, label='Radio de 6 GHz (Wi-Fi 7)')
part('ap_radio25', [box((0.17, 0.17, 0.0016), (AX, 0, AZ), pcb),
                    box((0.024, 0.024, 0.003), (AX - 0.04, 0.03, AZ + 0.0025), r5, 0.0006),
                    box((0.02, 0.02, 0.003), (AX + 0.04, -0.03, AZ + 0.0025), r24, 0.0006)],
     explode=(0, 0.065, 0), order=1, label='Radios de 2.4 y 5 GHz')
ant = [box((0.018, 0.004, 0.012), (AX + x, y, AZ + 0.003), alu)
       for x, y in ((-0.075, -0.075), (0.075, -0.075), (-0.075, 0.075), (0.075, 0.075), (0, -0.085), (0, 0.085))]
part('ap_antennas', ant, explode=(0, 0.025, 0), order=2, label='Antenas internas')
part('ap_base', [box((0.2, 0.2, 0.014), (AX, 0, AZ - 0.012), grey, 0.004),
                 box((0.016, 0.006, 0.012), (AX, 0.1, AZ - 0.012), black)],
     explode=(0, -0.03, 0), order=0, label='Puerto de 5 GbE con PoE', origin='center')

# ═══ Switch CX 6300 (derecha). 442,5 × 255 × 44 mm
SX = 0.16
W, D, H = 0.4425, 0.255, 0.044
FY = -D / 2
part('sw_cover', [box((W, D, 0.0018), (SX, 0, H - 0.0009), steel, 0.0005),
                  *[box((0.0018, D, H - 0.004), (SX + s * (W / 2 - 0.0009), 0, H / 2), steel) for s in (-1, 1)]],
     explode=(0, 0.2, -0.05), order=0, label=None)
front = [box((W - 0.004, 0.003, H - 0.004), (SX, FY + 0.0015, H / 2), dark, 0.0004),
         box((0.006, 0.0032, H - 0.006), (SX - W / 2 + 0.012, FY, H / 2), orange)]
for c in range(24):           # 48 RJ45 en 2 filas, en grupos de 12
    x = SX - 0.17 + c * 0.0118 + (c // 6) * 0.004
    for z in (0.014, 0.029):
        front.append(box((0.0108, 0.004, 0.0108), (x, FY - 0.0005, z), black))
    front.append(box((0.002, 0.002, 0.0014), (x, FY - 0.001, 0.0395), led))
for c in range(4):            # 4 SFP56
    front.append(box((0.0135, 0.004, 0.009), (SX + 0.17 + (c % 2) * 0.0155, FY - 0.0005, 0.014 + (c // 2) * 0.015), alu))
part('sw_front', front, explode=(0, 0, 0.12), order=1, label='48 puertos con PoE')
board = [box((W - 0.02, D - 0.02, 0.0016), (SX, 0.005, 0.007), pcb)]
for c in range(24):
    board.append(box((0.0108, 0.018, 0.026), (SX - 0.17 + c * 0.0118 + (c // 6) * 0.004, FY + 0.013, 0.022), alu))
for i in range(4):
    board.append(box((0.04, 0.025, 0.035), (SX - 0.12 + i * 0.05, D / 2 - 0.03, 0.024), black, 0.002))
part('sw_board', board, explode=(0, -0.03, 0), order=2, label=None, origin='center')
part('sw_asic', [box((0.045, 0.045, 0.002), (SX + 0.05, 0.03, 0.0088), pcb),
                 box((0.034, 0.034, 0.003), (SX + 0.05, 0.03, 0.0112), asic, 0.0006)],
     explode=(0, 0.1, 0.02), order=3, label='ASIC de conmutación')
fins = [box((0.055, 0.055, 0.003), (SX + 0.05, 0.03, 0.0145), alu, 0.0005)]
for i in range(10):
    fins.append(box((0.0012, 0.055, 0.016), (SX + 0.05 - 0.025 + i * 0.0055, 0.03, 0.024), alu))
part('sw_sink', fins, explode=(0, 0.17, -0.02), order=2, label=None)

# ═══ Enlace verificado AP ↔ switch (Zero Trust): una barra luminosa que aparece al final
part('link', [box((SX - W / 2 - AX - 0.1, 0.006, 0.006), ((AX + 0.1 + SX - W / 2) / 2, -0.05, 0.02), glow, 0.002)],
     explode=(0, 0, 0), order=0, label='Conexión verificada (ClearPass)', origin='center')

export(out_path())
print('OK', out_path())
