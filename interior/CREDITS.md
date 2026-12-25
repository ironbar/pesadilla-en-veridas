# Interiores · mallas y materiales

Estas copias locales son recursos redistribuibles, no dependen de un servicio de terceros en tiempo de juego.

**Mallas, UV y texturas originales:** [Poly Haven, CC0 1.0](https://polyhaven.com/license) ([texto legal](https://creativecommons.org/publicdomain/zero/1.0/)). Transformación para el juego: reducción de polígonos, cuantización de vértices, creación de atlas WebP, reasignación de UV y adaptación a los soportes del escenario. Las mallas optimizadas conservan la forma y el desplegado UV del objeto original; no son fotografías planas giradas hacia la cámara.

| Objeto / material de origen | Autoría indicada por Poly Haven | Uso |
|---|---|---|
| [Potted Plant 02](https://polyhaven.com/a/potted_plant_02) | Rico Cilliers | Planta de hoja ancha con mapa recortado y terracota |
| [Potted Plant 04](https://polyhaven.com/a/potted_plant_04) | James Ray Cock | Suculenta compacta sobre mesas e isla |
| [Binder Notebook](https://polyhaven.com/a/binder_notebook) | DaDrood | Cuaderno abierto y cerrado |
| [Wooden Bowl 01](https://polyhaven.com/a/wooden_bowl_01) | Oliver Harries | Cuenco tallado |
| [Vintage Electric Kettle](https://polyhaven.com/a/vintage_electric_kettle) | SV Garip | Hervidor metálico |
| [Modern Arm Chair 01](https://polyhaven.com/a/modern_arm_chair_01) | Vibrant Nordic | Butaca individual de visita |
| [Desk Lamp Arm 01](https://polyhaven.com/a/desk_lamp_arm_01) | Kuutti Siitonen (modelo y texturas); Yann Kervran (articulación) | Lámparas articuladas de algunos puestos |
| [Plastic Thermos](https://polyhaven.com/a/plastic_thermos) | PierreB3D | Termos personales |
| [Stationery Supplies](https://polyhaven.com/a/stationery_supplies) | Mateusz Sadek | Portalápices, bolígrafos y lápices |
| [Granite Tile 02](https://polyhaven.com/a/granite_tile_02) | Charlotte Baglioni | Recorte sin juntas de piedra para la encimera |
| [Denim Fabric 03](https://polyhaven.com/a/denim_fabric_03) | colormass (fotografía); Rico Cilliers (procesado) | Trama en escala de grises, con tintes del juego |

El atlas objects.webp agrupa los albedos y el recorte de hoja. El atlas relief.webp agrupa dos canales de relieve tangencial y la intensidad especular derivada de la rugosidad/metalicidad. El calado preserva las nervaduras y siluetas de las hojas vistas por ambos lados sin ordenar transparencias.

**Recursos propios:** grifos, acero estampado, sillas modeladas, lámparas, tacitas, cama y troneras del billar, dibujos del tablero, teclado y etiquetas de las bolas. El mapa reflections.webp son dos panorámicas pequeñas de la oficina y cocina del propio juego, tomadas en el explorador y suavizadas para el acero y los LCD. Son sondas estáticas locales: ni reproducen personajes dinámicos ni equivalen a trazado de rayos. Las imágenes de los teclados y las notas se rasterizaron con DejaVu Sans; no se distribuye el archivo tipográfico.

Las colisiones y los puntos interactivos usan los mismos descriptores del juego. Las mallas repetidas se instancian, los cinco espacios no cargan mallas glTF sin optimizar y las texturas se solicitan una vez. No hay peticiones a Poly Haven desde GitHub Pages.
