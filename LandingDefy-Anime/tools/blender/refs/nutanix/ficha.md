# Nutanix NX (2U, 4 nodos)

Fuente: spec sheet de Nutanix (copia en cdn.blueally.com), `nutanix-specsheet-g6.pdf`, página 3, modelo NX-3060-G6. Es la generación G6: confirmar qué modelo y generación vende defynia.

- Bloque de 2U con 4 nodos (cada nodo es un servidor completo de 2 sockets).
- Por nodo: 2 SSD + 4 HDD (híbrido) o hasta 6 SSD de 2.5", 2 M.2 de arranque, 2 × 10GBase-T integrados y tarjetas de red opcionales.
- Por bloque: 4 ventiladores de 80 mm, 2 fuentes y 2080 W de consumo máximo.
- Medidas según un resultado de búsqueda del mismo spec sheet: 89 × 484 × 800 mm y unos 35 kg. Hay que confirmarlas en el PDF.
- Faltan fotos del chasis (frente con discos, trasera con los 4 nodos y un nodo fuera).

## Fotos del interior (2026-12-03, las dejó el usuario)
- `intel-h2224xxlr3.jpg`: Intel H2224XXLR3, 2U con 4 nodos y 24 bahías SFF al frente (2 nodos por lado, con oreja "NODE 1–4" e ID). Un nodo sale por atrás como charola larga.
  - Dentro del nodo, de atrás hacia adelante: 3 ventiladores dobles negros con aspas grises, luego 2 CPU con disipador de aletas plateado y etiqueta blanca, y 8 DIMM azul/negro a cada lado de cada CPU. Al final, el riser PCIe y los puertos.
- `nutanix-nodos.jpg`: el mismo formato con 12 bahías LFF de 3.5″ (3 filas × 4) y el nodo sacado. Ahí se ven sockets LGA sin disipador.
- `nx-chasis-e5-2600v4.jpg`: nodo NX (E5-2600 v4) visto desde el frente del nodo.
  - Disipador de cobre/níquel con 2 tornillos de resorte.
  - DIMM en ranuras azul y negra intercaladas, con seguros blancos.
  - Atrás: tarjeta PCIe en riser, VGA azul y 2 puertos de red con jaula metálica. Charola de lámina galvanizada.
- Sirve para: los nodos del capítulo Nutanix (4 nodos que forman 1 clúster) y el material de lámina galvanizada.
