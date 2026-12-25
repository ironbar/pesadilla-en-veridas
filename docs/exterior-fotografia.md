# Exterior y garaje: fuentes visuales

Los seis archivos de `assets/exterior` se sirven desde el propio repositorio, no desde un CDN. Las fuentes son activos de **Poly Haven**, distribuidos bajo [CC0 1.0](https://polyhaven.com/license). No se emplean miniaturas ni fotografías de las fichas web. En total, los seis derivados de esta primera tabla pesan **1.113.224 bytes**.

| Archivo | Fuente | Transformación y uso |
|---|---|---|
| `road.webp` | [Asphalt 04](https://polyhaven.com/a/asphalt_04), fotografías de Sergej Majboroda, procesadas por Jenelle van Heerden | 768 × 768. Luminancia de albedo en el canal R; normales tangentes X/Y en G/B. El firme determina el microrelieve, el charco y el reflejo. |
| `concrete.webp` | [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02), Rob Tuytel | 768 × 768. Luminancia reajustada para el hormigón sellado del garaje y las aceras. No hay un mosaico de manchas pintado en coordenadas de pantalla. |
| `overcast.webp` | [Overcast Industrial Courtyard](https://polyhaven.com/a/overcast_industrial_courtyard), Grzegorz Wronkowski | Panorama 1024 × 512 comprimido a rango de pantalla; se usa **sólo como sonda de reflexión**, no para reemplazar los edificios de Tajonar. |
| `parking.webp` | [Parking Garage](https://polyhaven.com/a/parking_garage), Greg Zaal | Sonda interior 512 × 256 para la carrocería, cristales y cromados; las luminarias del suelo se colocan en coordenadas del garaje del juego. |
| `clouds.webp` | [Industrial Sunset (Pure Sky)](https://polyhaven.com/a/industrial_sunset_puresky), Sergej Majboroda y Jarod Guest | Panorama 1024 × 512 de cielo sin edificios; sólo se proyectan nubes por encima del horizonte y se colorean para día/tormenta. |
| `canopy.webp` | [Tree Small 02](https://polyhaven.com/a/tree_small_02), Rico Cilliers | Ocho direcciones (seis azimuts y dos vistas verticales), con tres cortes por profundidad. Cada vista se ha rasterizado fuera de línea a partir del modelo glTF y sus materiales de ramas, hojas y tronco, y reducido con antialias. Atlas alfa 1280 × 1920. Se instancian sólo seis triángulos por árbol y no se distribuye el original de 95 MB. Es una representación de vegetación ornamental, no una identificación de la especie de la calle. |

## Refinamiento de proximidad

- `tree-near.bin.gz`: derivado de **Tree Small 02** (Poly Haven / Rico Cilliers, CC0). Conserva posiciones de las hojas reales del modelo, orientación principal, pigmentos muestreados de la textura de cada componente y mallas tridimensionales de corteza y ramas. 25.909 triángulos por ejemplar; 1–3 instancias cercanas según el perfil; los árboles lejanos siguen usando el atlas de 8 direcciones.
- Las tres carrocerías principales son ahora modelos originales de **[Vinish.Dev](https://vinish.dev/free-3d-models/)** bajo [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/):
  - `saloon-car.bin.gz`: [Flagship Luxury Saloon](https://vinish.dev/free-3d-models/premium-vehicles#flagship-luxury-saloon).
  - `estate-car.bin.gz`: [Electric Luxury Fastback](https://vinish.dev/free-3d-models/premium-vehicles#electric-luxury-fastback).
  - `van-car.bin.gz`: [VIP Luxury Van](https://vinish.dev/free-3d-models/premium-vehicles#vip-luxury-van).

  **Crédito de los modelos de automóviles:** Vinish.Dev, *Flagship Luxury Saloon*, *Electric Luxury Fastback*, *VIP Luxury Van*, CC BY 4.0. Modificados para Pesadilla en Veridas: ruedas y partes móviles cerradas en pose de aparcamiento; escala ajustada a las dimensiones de colisión preexistentes; ignoran los proxies de colisión de origen; selección de geometría LOD2, segundo nivel simplificado para distancia, materiales horneados en pigmentos de vértice, compresión y acabado de pintura/vidrio. No reproducen marcas ni modelos comerciales reales.

- Lluvia: más densidad en la zona peatonal expuesta; las gotas son pequeños cuadriláteros afilados con extremos atenuados y luz de las farolas. Sin lluvia bajo la marquesina ni dentro del edificio. Reflejos del suelo mediante normal aproximada y ruptura microfacetada sobre asfalto.
- Los cuatro nuevos datos gzip sólo se cargan al entrar en el juego. Un navegador compatible los descomprime con la API nativa, y conserva las mallas procedimentales/atlas originales mientras llegan o ante un fallo.

**Límites:** las sondas son estáticas (no son reflejos trazados de NPC o coches vecinos). Los tres coches del garaje y los vehículos cercanos de la calle sí tienen habitáculo tras lunas translúcidas. En el garaje las lunas siguen siendo rompibles. Las cúpulas de las motos dejan ver el manillar. Al alejarse de los coches de calle se vuelve a un lote opaco de baja resolución, sin una pasada de vidrio adicional. Las vistas de los árboles lejanos pueden cambiar al rodearlas; las cercanas son geometría 3D real. Las carrocerías de las motos conservan mallas procedimentales. La lluvia del menú se superpone a la fotografía original. No se han alterado audio, colisiones, posición de vehículos, puertas ni reglas.
