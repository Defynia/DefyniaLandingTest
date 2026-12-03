# Veeam (software) — REPRESENTACIÓN CONCEPTUAL con servidores genéricos: producción → repositorio → sitio alterno.
# Los "paquetes" son cubos luminosos: su `explode` es el vector de viaje (origen → destino); la escena los mueve con el scroll.
# Uso: blender -b --factory-startup --python veeam.py -- salida.glb
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from lib import reset, mat, box, torus, part, export, out_path

reset()
chassis = mat('chasis', '#2a2d34', metal=0.6, rough=0.35)
face = mat('frente', '#1a1c21', metal=0.3, rough=0.5)
bay = mat('bahia', '#7d8798', metal=0.7, rough=0.3)
led_g = mat('led', '#34d399', emit='#34d399', strength=6)
led_b = mat('led_azul', '#60a5fa', emit='#60a5fa', strength=6)
violet = mat('violeta', '#6d28d9', metal=0.3, rough=0.3, emit='#8b5cf6', strength=2.2)
pkt_b = mat('paquete', '#7c3aed', emit='#a78bfa', strength=2.2)
pkt_r = mat('paquete_r', '#0e7490', emit='#22d3ee', strength=2.2)
pkt_s = mat('paquete_s', '#047857', emit='#34d399', strength=2.2)
green = mat('verde', '#065f46', emit='#34d399', strength=2.2)

W, D, U = 0.44, 0.5, 0.0445      # servidor de rack genérico (1U = 44,5 mm)

def server(x, z, units, bays, led, objs):
    """Agrega un servidor de `units` U encima de z y devuelve la nueva altura."""
    h = U * units
    objs += [box((W, D, h - 0.002), (x, 0, z + h / 2), chassis, 0.002),
             box((W - 0.01, 0.004, h - 0.008), (x, -D / 2 - 0.001, z + h / 2), face, 0.001)]
    for i in range(bays):
        objs.append(box((W / bays - 0.008, 0.004, h * 0.6), (x - W / 2 + (i + 0.5) * W / bays, -D / 2 - 0.003, z + h / 2), bay, 0.0008))
    objs.append(box((0.006, 0.003, 0.004), (x + W / 2 - 0.02, -D / 2 - 0.004, z + h - 0.01), led))
    return z + h + 0.004

PX, RX, OX = -0.85, 0.0, 0.85     # producción, repositorio, sitio alterno

def stack(x, n, units, bays, led):
    objs, z = [], 0
    for _ in range(n): z = server(x, z, units, bays, led, objs)
    return objs, z

prod, PZ = stack(PX, 3, 1, 4, led_g)
part('prod', prod, explode=(0, 0, 0), order=0, label='Servidores de producción')
repo, RZ = stack(RX, 2, 2, 12, led_b)
part('repo', repo, explode=(0, 0, 0), order=0, label='Repositorio de respaldos')
off, OZ = stack(OX, 2, 1, 4, led_b)
part('offsite', off, explode=(0, 0, 0), order=0, label='Copia fuera del sitio')

# Candado de inmutabilidad: baja y se asienta sobre el repositorio (explode = hacia arriba)
part('lock', [box((0.12, 0.05, 0.1), (RX, 0, RZ + 0.07), violet, 0.012),
              torus(0.04, 0.011, (RX, 0, RZ + 0.13), violet, axis='Y')],
     explode=(0, 0.35, 0), order=0, label='Copia inmutable')
# Verificación (0 errores): sello sobre producción
part('check', [torus(0.05, 0.01, (PX, 0, PZ + 0.09), green), box((0.016, 0.01, 0.05), (PX + 0.01, 0, PZ + 0.085), green),
               box((0.03, 0.01, 0.016), (PX - 0.016, 0, PZ + 0.07), green)],
     explode=(0, 0.1, 0), order=0, label='Restauración probada', origin='center')

# Paquetes: 3 por ruta. Vector glTF: +X igual, +Y = Z de Blender.
def packets(prefix, x0, z0, x1, z1, material):
    for i in range(3):
        part(f'{prefix}{i + 1}', [box((0.05, 0.05, 0.05), (x0, 0, z0 + 0.06), material, 0.008)],
             explode=(x1 - x0, z1 - z0, 0), order=0, label=None, origin='center')
packets('pk_backup', PX, PZ, RX, RZ, pkt_b)      # respaldo: producción → repositorio
packets('pk_replica', RX, RZ, OX, OZ, pkt_r)     # réplica: repositorio → sitio alterno
packets('pk_restore', RX, RZ, PX, PZ, pkt_s)     # restauración: repositorio → producción

export(out_path())
print('OK', out_path())
