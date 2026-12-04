# Modelos 3D de producto

## Estado actual

| Escena | Tipo | Fuente actual | ¿Es el producto real? |
|---|---|---|---|
| `fortinet` | Hardware | Modelo procedural (`js/scenes/FortinetScene.js`) | **Formato sí, marca no.** Proporciones y puertos de la serie FortiGate 60F, sin logotipos. Interior ilustrativo. |
| `aruba` | Hardware | Modelo procedural (`js/scenes/ArubaScene.js`) | **Formato sí, marca no.** Proporciones y puertos de la serie AP-510 (AP-515), sin logotipos. Interior ilustrativo. |
| `sentinelone` | Software → conceptual | Procedural | No aplica: SentinelOne no fabrica hardware. |
| `veeam` | Software | Sin modelo: diagrama SVG en `index.html` (`js/layers.js`) | No aplica |
| `vulnerabilities` | Conceptual | Procedural | No aplica. |

La página lo dice en el pie de cada escena: «Modelo 3D ilustrativo, sin marcas del fabricante» o «Representación 3D conceptual».

## Qué se buscó y por qué no hay GLB oficial (nov 2026)

- **Fortinet / FortiGate:** no hay archivo 3D publicado por Fortinet. Hay modelos de terceros de pago (CGTrader, con licencia *editorial*, que no sirve para uso comercial en un sitio) y un kit imprimible para montar en rack (MakerWorld, licencia CC BY-NC-SA, que excluye el uso comercial). En 3D Warehouse hay un modelo «Fortigate» de 2010 con licencia y fidelidad no verificadas.
- **Aruba (AP-505/515/635…):** no se encontró CAD/GLB oficial del equipo. Solo hay soportes imprimibles y un AP-155 en 3dcadbrowser con licencia sujeta a los términos del sitio y que requiere cuenta.
- Ningún recurso encontrado viene **separado por piezas** (carcasa, panel frontal, puertos…), que es lo que requiere la vista explosionada.

Descargar estos archivos requiere crear cuentas y aceptar términos, y en algunos casos pagar. Eso lo tiene que hacer DEFYNIA.

## Cómo conectar un GLB autorizado (sin tocar código)

1. Coloca el archivo en `assets/models/fortinet/` o `assets/models/aruba/`.
2. Declara la entrada en `assets/models/manifest.json`:

```json
{
  "fortinet": {
    "file": "assets/models/fortinet/fortigate-60f.glb",
    "credit": "FortiGate 60F · © Fortinet, uso autorizado",
    "size": 3,
    "parts": ["TopCover", "FrontPanel", "RearPanel", "Ports", "PCB", "BottomChassis"]
  }
}
```

- `size`: tamaño de la arista mayor en unidades de escena (el modelo se centra y escala solo).
- `parts` (opcional): nombres de los nodos que se separan. Si se omite, cada hijo directo de la escena es una pieza.
- Cada nodo puede traer *extras* de glTF (en Blender, «Custom Properties»): `explode: [x, y, z]` (desplazamiento), `order` (0 = se separa primero) y `label` (etiqueta técnica). Si no los trae, la pieza se separa radialmente desde el centro.

3. Recarga la página: `ModelLoader` usa el GLB y el pie cambia a «Modelo 3D · <credit>». Si el archivo falla, vuelve al modelo procedural y escribe un aviso en la consola.

**Requisitos del recurso:** licencia que permita uso comercial en web, nodos separados por pieza, menos de ~5 MB (reducir con `gltf-transform` usando texturas WebP y simplificación; **no** con Draco ni Meshopt, porque el cargador todavía no tiene esos decodificadores configurados) y que corresponda al SKU que DEFYNIA vende.
