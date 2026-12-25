# v70 · Auditoría visual de manos y brazos

**Resultado:** al pasar de la v69 (`60826d5`) a la candidata `969103e`, el dorso, el pulgar y la muñeca se reconocen mejor en primera persona. El cambio más visible del reparto es que las manos libres ya no parecen una bola con puntas. **No se ha alcanzado el fotorrealismo en todos los planos.** Esta revisión no evalúa los otros elementos del inventario gráfico de la v69.

## Cómo contrastarlo

En la recepción, con calidad alta, usar la cámara normal a 960 × 540: Aventura de día, Rescate y Supervivencia de noche. Esperar a que se carguen los materiales antes de comparar; en la v69 el primer fotograma del hacha puede mostrar un brazo casi negro. Comparar primero el cuadro entero en reposo y tras unos pasos, y solo después recortar la misma región de ambos cuadros. No se modificó la cámara para enseñar todos los dedos a la fuerza.

Las vistas de estudio usan la malla del juego con fondo neutro para ver uñas, nudillos y uniones. La luz cálida, fría o rasante muestra los pliegues de forma distinta; en penumbra muchos no se distinguen. Una prueba plana de textura **no** demuestra que el agarre funcione. Para el reparto se compararon 11 personajes con la misma cámara de detalle, en cuatro vistas (mano con objeto, libre, espectador y con guante del Club) y dos fases de pose; no son 11 recorridos de partida. Las capturas son de WebGL de escritorio: los encuadres estrechos simulan pantallas móviles, no certifican el rendimiento de un teléfono.

## Primera persona

| Vista | Qué cambia en el juego | Límite visible |
|---|---|---|
| Aventura · hacha | Los dedos dejan de parecer cuatro barras paralelas separadas por franjas negras. Se ve el dorso con los nudillos y una muñeca continua. | El mango y el dorso ocultan casi todas las yemas; no es una vista para valorar las uñas. |
| Aventura · bate | Pulgar opuesto al grupo de dedos, puntas que rodean el costado y continuidad hasta el puño tejido de la manga. El contacto se mantiene en los dos cuadros de paseo/reposo. | Desde la cámara principal solo asoman algunas puntas; el antebrazo conserva una forma bastante simple. |
| Rescate | Las dos siluetas simétricas en forma de pinza dan paso a un dorso con nudillos por delante y dedos de la otra mano por debajo. En reposo y al caminar no se ven fragmentos de piel aislados sobre el objeto. | La línea oblicua oscura detectada en la revisión anterior se suavizó al corregir las normales del pliegue, verificado a igual encuadre y ampliación. La mano trasera solo se ve en parte; no se puede juzgar entera. |
| Supervivencia | El antebrazo y la mano delantera enlazan sin el bulto angular de la v69; el color y los pliegues continúan por la muñeca. | Los dedos de apoyo se juntan en proyección y la mano trasera queda fuera del encuadre. |
| Guantelete | Los cuatro dedos tienen alturas distintas, el pulgar se une al dorso y se aprecia la articulación al abrir y cerrar. Las placas siguen la mano hasta la muñequera, en lugar de parecer cápsulas sueltas. | Es una armadura de fantasía con metal y gemas estilizados, no una prueba de calidad de piel. |

## Personajes

- **Gonzalo, Eduardo, Esteban, Jeque, Víctor y Forzudo:** el contorno entre palma y dedos deja de ser esférico. Los dedos libres tienen longitudes distintas y pulgar relajado; algunos personajes todavía comparten poses muy parecidas.
- **María, Paco y Manitas:** el asa de María queda junto a los dedos y ya no emerge del centro de la palma; en Paco puede seguir ocultando el pulgar el volumen amarillo; en Manitas se distingue la muñeca entera delante de la carcasa verde. Se contrastó Manitas también desde el reverso.
- **El Ciego y el cocinero:** el primero enlaza la piel del antebrazo con la mano sin el antiguo anillo liso; bajo el bastón, los dedos aún pueden leerse como un grupo abultado. El guante negro del cocinero conserva muñeca y dedos separados. En el Club, ambos codos salen por sus mangas cortas, sin la bocamanga vacía de una versión intermedia.

El color de la piel procede de fotografías registradas sobre la malla. El relieve incorpora datos derivados de un escaneo, no un brazo entero escaneado ni una fotografía pegada a la pantalla. [Fuentes, licencias y alcance del material](hand-skin-sources.md).
