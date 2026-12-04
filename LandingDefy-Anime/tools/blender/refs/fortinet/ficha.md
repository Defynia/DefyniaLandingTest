# FortiGate 400F

Fuente: datasheet oficial `fortigate-400f-series.pdf` (fortinet.com/content/dam/fortinet/assets/data-sheets/fortigate-400f-series.pdf), páginas 6–7. Foto del frente: `frente-400f.jpg` (sacada del mismo PDF, solo referencia).

## Medidas
- 44.45 × 432 × 380 mm (alto × ancho × fondo), 1U, montaje en rack EIA.
- 6.4 kg (400F), 6.5 kg (401F, con 2 SSD de 480 GB).

## Panel frontal, de izquierda a derecha (según la foto)
1. Logo FORTINET y "FortiGate 400F" con tres barras verdes. LEDs STATUS, ALARM, HA y POWER, más un botón de reset.
2. Puerto de consola RJ45 arriba y USB tipo A (azul) abajo.
3. 2 × GE RJ45: HA arriba y MGMT abajo.
4. Rejilla de ventilación vertical.
5. 16 × GE RJ45 (1–16) en dos bloques de 2 × 4, impares arriba y pares abajo.
6. Rejilla.
7. 4 × 1/10GE SFP+ (X1–X4).
8. 4 × 10GE SFP+ de ultra baja latencia (X5–X8). Su bloque va enmarcado en gris y lleva la etiqueta "ULL".
9. 8 × GE SFP (17–24).
10. Rejilla.

- Color: lámina blanca o gris muy claro, con un frente de plástico blanco.
- La tapa superior lleva "FORTINET" grande en negro, con el bloque rojo del logo.

## Panel trasero
- Fuentes AC dobles, redundantes y de cambio en caliente (1+1).
- El flujo de aire va de los lados y el frente hacia atrás.

## Interior (diagrama del datasheet)
- Bloques: CP9, NP7, TPM. Se necesitan fotos reales del interior para modelar la placa (teardown).

## Cifras verificadas (datasheet)
| Medida | Valor |
|---|---|
| Firewall IPv4 (1518 / 512 / 64 bytes, UDP) | 79.5 / 78.5 / 70 Gbps |
| IPsec VPN (512 bytes) | 55 Gbps |
| Threat Protection | 9 Gbps |
| NGFW | 10 Gbps |
| IPS | 12 Gbps |
| Inspección SSL | 8 Gbps |
| Latencia | 4.19 μs (2.5 μs en puertos ULL) |
| Sesiones concurrentes | 7.8 millones |
| Consumo | 154.8 W promedio |

- NP7: firewall a hiperescala, sesiones aceleradas, latencia ultra baja, VPN y VXLAN.
- CP9: descifrado SSL/TLS 1.3, IPS e identificación de aplicaciones.
- El "Security Compute Rating" (9×, 7×, 4×) NO aparece en este datasheet. Falta verificarlo en la página de gama media de Fortinet.
